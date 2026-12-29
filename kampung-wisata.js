// Wisata alam di tempat aslinya: garis air, tinggi tanah, tutupan lahan, warna pasir dan air dari satelit, bangunan, dan jalan di titik itu.
// Sumber: Overture Maps (OpenStreetMap dan lainnya), Terrain Tiles, ESA WorldCover 2021 dan mosaik Sentinel-2 miliknya (CC BY 4.0).
import fs from 'node:fs';
import path from 'node:path';
import { alamSekitar, petaLahan, petaTanah, HURUF } from './kampung-alam.js';
import { petaWarna, siapkanWarna, b36, sandiWarna } from './kampung-warna.js';
import { bentuk } from './kampung-ubin.js';
import { unsurSekitar, ukurTinggi } from './kampung-peta.js';
import { susunPeta } from './kampung-desa.js';
const M = 111200, cosd = l => Math.cos(l * Math.PI / 180), jepit = (v, a, b) => v < a ? a : v > b ? b : v;
/* jarak ke tepi air: negatif di dalam air. Garis lurus tegak atau mendatar adalah sambungan antarubin peta, bukan tepi air */
const sambungan = (u, v) => Math.abs(u) < .4 && Math.abs(v) > 12 || Math.abs(v) < .4 && Math.abs(u) > 12;
const jarakRuas = (x, z, r) => { let d = 1e9, dl = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[j], u = r[i][0] - a, v = r[i][1] - b, t = jepit(((x - a) * u + (z - b) * v) / (u * u + v * v || 1e-9), 0, 1); if (!sambungan(u, v)) d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); if (r[i][1] > z !== b > z && x < (a - r[i][0]) * (z - r[i][1]) / (b - r[i][1]) + r[i][0]) dl = !dl; } return [d, dl]; };
const potong = (r, L) => { for (const [k, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const h = []; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], a = p[k] * s <= L, e = q[k] * s <= L; if (a) h.push(p); if (a !== e) { const t = (L * s - p[k]) / (q[k] - p[k]); h.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } r = h; if (r.length < 3) return []; } return r; };
export const LUAS = 300, RAPAT = 101, JAUH = 1200, RENGGANG = 61, AIR = ['pantai', 'pantaipink', 'pantaibatu', 'karang', 'pulau', 'rajaampat', 'danau', 'mangrove', 'padar'];
const TAWAR = { danau: 1 };
async function perairan(c, r, z) {
  const ke = p => [(p.lon - c[1]) * M * cosd(c[0]), (c[0] - p.lat) * M], a = await bentuk('base', { s: c[0] - r / M, u: c[0] + r / M, b: c[1] - r / M / cosd(c[0]), t: c[1] + r / M / cosd(c[0]) }, n => n === 'water', z), bidang = [], garis = [];
  for (const e of a) { const k = e.p.class || '', s = e.p.subtype || ''; if (/swimming_pool|fountain|sewage|wastewater|reflecting/.test(k)) continue; if (e.j === 3) { const g = e.g.map(q => potong(q.map(ke), r + 60)).filter(q => q.length > 2); if (g.length) bidang.push({ laut: k === 'ocean' || s === 'ocean' || /^(bay|strait|sea|lagoon)$/.test(k) && s === 'ocean', sungai: /river|canal|stream/.test(k + s), g }); } else if (e.j === 2 && !e.p.is_intermittent) { const w = { river: 9, stream: 2.4, canal: 3 }[k]; if (w) for (const q of e.g) garis.push([w / 2, q.map(ke)]); } }
  return { bidang, garis };
}
/* titik yang tercatat sering jatuh di jalan atau tempat parkir: geser ke tepi air terdekat, sejauh paling banyak 3 kilometer. Bila tidak ada air sedekat itu, titiknya tidak digeser */
async function keTepi(c, jenis) {
  if (!AIR.includes(jenis)) return c; const { bidang } = await perairan(c, 3000, 12); let b = null; const cocok = bidang.filter(q => TAWAR[jenis] ? !q.laut && !q.sungai : jenis === 'mangrove' ? 1 : q.laut), pakai = cocok.length ? cocok : bidang; if (!pakai.length) return c;
  for (const q of pakai) for (const r of q.g) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, z] = r[j], u = r[i][0] - a, v = r[i][1] - z; if (sambungan(u, v)) continue; const t = jepit((-a * u - z * v) / (u * u + v * v || 1e-9), 0, 1), x = a + u * t, y = z + v * t, d = Math.hypot(x, y); if (Math.max(Math.abs(x), Math.abs(y)) > 2990) continue; if (!b || d < b.d) b = { d, x, y }; }
  if (!b) return c; if (b.d < 40 && !pakai.some(q => q.g.some(r => jarakRuas(0, 0, r)[1]))) return c; return [c[0] - b.y / M, c[1] + b.x / M / cosd(c[0])];
}
export async function susunWisata(c0, jenis) {
  if (AIR.includes(jenis)) siapkanWarna(c0, JAUH + 20); const t0 = Date.now(), ms = {}, catat = (n, p) => p.finally(() => { ms[n] = Date.now() - t0; }), c = await catat('tepi', keTepi(c0, jenis));
  const la = z => c[0] - z / M, lo = x => c[1] + x / M / cosd(c[0]), t = { lat: c[0], lon: c[1] }, L = LUAS, N = RAPAT, s = 2 * L / (N - 1), S = 2 * JAUH / (RENGGANG - 1);
  const [al, lahan, tanah, tanahJ, dekat, luas, warna, unsur] = await Promise.all([catat('alam', alamSekitar(c)), catat('lahan', petaLahan(c, 1300)), catat('tanah', petaTanah(c, 420, 14)), catat('tanahJauh', petaTanah(c, 1400, 12)), catat('air', perairan(c, L + 20, 14)), catat('airJauh', perairan(c, JAUH + 20, 13)), catat('warna', petaWarna(c, JAUH + 20)).catch(e => { console.error('warna', e.message); return null; }), catat('bangunan', unsurSekitar(t, L)).catch(() => [])]), siap = Date.now();
  const jarakAir = (b, x, z) => { let d = 1e9, w = null; for (const q of b) { let dm = 1e9, dl = false; for (const r of q.g) { const [e, f] = jarakRuas(x, z, r); dm = Math.min(dm, e); if (f) dl = !dl; } const v = dl ? -Math.min(dm, 900) : dm; if (v < d) { d = v; w = q; } } return [d, w]; };
  // permukaan air tiap badan air: laut nol, danau dari tinggi tanah di tengahnya, sungai mengikuti lereng
  const h0 = tanah(c[0], c[1]); for (const q of dekat.bidang) { if (q.laut) { q.y = 0; continue; } const v = []; for (let z = -L; z <= L; z += 12) for (let x = -L; x <= L; x += 12) { let dl = false; for (const r of q.g) if (jarakRuas(x, z, r)[1]) dl = !dl; if (dl) v.push(tanah(la(z), lo(x))); } v.sort((a, b) => a - b); q.y = v.length ? v[v.length >> 1] : h0; }
  const H = [], W = [], D = []; let l = ''; const wr = []; let ada = 0, lo0 = 1e9, hi0 = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -L + i * s, z = -L + j * s, y = tanah(la(z), lo(x)), [d, q] = jarakAir(dekat.bidang, x, z), w = q ? q.sungai ? y : q.y : -999; H.push(y); W.push(w); D.push(d); if (d < 0) ada++; lo0 = Math.min(lo0, y, w > -900 ? w : y); hi0 = Math.max(hi0, y); }
  // tutupan lahan dan warna, tiap 10 meter
  for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) { const x = -L + 5 + i * 10, z = -L + 5 + j * 10; l += HURUF[lahan(la(z), lo(x))] || '3'; const p = warna?.(la(z), lo(x)); wr.push(p && p[0] + p[1] + p[2] ? p : null); }
  const TJ = [], DJ = [], wj = []; let lj = ''; for (let j = 0; j < RENGGANG; j++) for (let i = 0; i < RENGGANG; i++) { const x = -JAUH + i * S, z = -JAUH + j * S; TJ.push(tanahJ(la(z), lo(x))); DJ.push(jarakAir(luas.bidang.filter(q => q.laut || !q.sungai), x, z)[0]); lj += HURUF[lahan(la(z), lo(x))] || '3'; const p = warna?.(la(z), lo(x)); wj.push(p && p[0] + p[1] + p[2] ? p : null); }
  const kode = sandiWarna, lo1 = Math.min(lo0, ...TJ), hi1 = Math.max(hi0, ...TJ, lo1 + 1), tg = a => a.map(v => b36((v - lo1) / (hi1 - lo1) * 1295)).join('');
  const p = susunPeta(unsur.filter(e => e.geometry), c); try { const a = p.g.map(g => ({ g, pg: g[3] })); await ukurTinggi(t, [L, L], a); for (const { g, tinggi } of a) if (tinggi) (g[4] ||= {}).s = tinggi; } catch { }
  ms.hitung = Date.now() - siap; const dl = q => { let n = 0; for (let i = 0; i < q.length; i += 2) if (Math.max(Math.abs(q[i]), Math.abs(q[i + 1])) < L) n++; return n; };
  return { v: 1, ms, c: c.map(v => +v.toFixed(5)), geser: Math.round(Math.hypot((c[0] - c0[0]) * M, (c[1] - c0[1]) * M * cosd(c[0]))), h: Math.round(h0), lo: +lo1.toFixed(1), hi: +hi1.toFixed(1), t: tg(H), a: ada || dekat.bidang.length ? tg(W.map(w => Math.max(lo1, w))) : '', d: D.map(v => b36(jepit(v, -90, 60) / 150 * 1295 + 777)).join(''), l, w: warna ? kode(wr) : '', tj: tg(TJ), dj: DJ.map(v => v < -20 ? '2' : v < 20 ? '1' : '0').join(''), lj, wj: warna ? kode(wj) : '', laut: dekat.bidang.some(q => q.laut) ? 1 : 0, g: dekat.garis.map(([w, r]) => [w, r.flatMap(q => q.map(v => Math.round(v * 2) / 2))]), u: al.u, uk: al.uk, ph: al.ph, ls: al.ls, j: p.j.filter(q => dl(q[2])).slice(0, 160), b: p.g.filter(q => dl(q[3]) * 2 === q[3].length).sort((a, b) => Math.hypot(a[3][0], a[3][1]) - Math.hypot(b[3][0], b[3][1])).slice(0, 90) };
}
const polos = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
export function wisataGame({ folder, akar, batas }) {
  const dir = path.join(folder, 'kampung-wisata'), jalan = new Map(), gagal = new Map(); let titik = null; setTimeout(() => { try { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (/^[\w-]+\.json$/.test(f) && Date.now() - fs.statSync(p).mtimeMs > 90 * 864e5) fs.unlinkSync(p); } } catch { } }, 9e4).unref();
  /* tempat yang paling dikenal disiapkan satu per satu saat server senggang, supaya pemain pertama tidak menunggu */
  const buat = (k, q, j, f) => { const p = susunWisata(q, j).then(v => { const s = JSON.stringify(v); try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + '.' + process.pid, s); fs.renameSync(f + '.' + process.pid, f); } catch { } return s; }).finally(() => jalan.delete(f)); p.catch(e => { gagal.set(f, Date.now()); if (gagal.size > 500) gagal.delete(gagal.keys().next().value); console.error('wisata', k, e.message); }); jalan.set(f, p); return p; }, letak = (k, j) => path.join(dir, `${k.slice(0, 90)}-${AIR.includes(j) ? j : 'x'}.json`);
  const antre = []; function siapkan() { try { titik ||= JSON.parse(fs.readFileSync(path.join(akar, 'kampung-titik.json'), 'utf8')); for (const v of Object.values(JSON.parse(fs.readFileSync(path.join(akar, 'public', 'kampung', 'data', 'wisata.json'), 'utf8')))) for (const [n, j, kd] of v) { const k = kd + polos(n); if (Object.hasOwn(titik, k)) antre.push([k, j]); } } catch { return; } const maju = async () => { let a; while ((a = antre.shift())) { const [k, j] = a, f = letak(k, j); if (fs.existsSync(f) || jalan.size) { if (jalan.size) antre.push(a); else continue; } else await buat(k, titik[k], j, f).catch(() => {}); break; } if (antre.length) setTimeout(maju, +process.env.SIAP_MS || 3e4).unref(); }; maju(); } if (!process.env.TANPA_SIAP) setTimeout(siapkan, +process.env.SIAP_MS || 18e4 + Math.random() * 6e4).unref();
  return async (req, res) => {
    titik ||= JSON.parse(fs.readFileSync(path.join(akar, 'kampung-titik.json'), 'utf8')); const k = String(req.query.k || '').replace(/\D/g, '').slice(0, 10) + polos(String(req.query.n || '').slice(0, 80)), q = Object.hasOwn(titik, k) ? titik[k] : null, j = String(req.query.b || '').replace(/[^a-z]/g, '').slice(0, 14); if (!q) return res.status(404).json({ error: 'Belum ada titiknya.' });
    const f = letak(k, j), kirim = v => { res.setHeader('Cache-Control', 'public, max-age=86400'); res.type('json').send(v); }; try { return kirim(fs.readFileSync(f, 'utf8')); } catch { }
    if (!jalan.has(f)) { if (jalan.size > 5 || Date.now() - (gagal.get(f) || 0) < 6e4 || batas(req)) return res.status(503).json({ error: 'Sebentar lagi.' }); buat(k, q, j, f); }
    try { kirim(await jalan.get(f)); } catch { res.status(503).json({ error: 'Medan tempat ini belum bisa diambil.' }); }
  };
}
