// Tempat nyata di satu desa (masjid, sekolah, toko, kafe, dan lain-lain) untuk membentuk bangunannya di game.
// Sumbernya daftar pengelola lebih dulu, lalu OpenStreetMap lewat Overpass. Hasil disimpan di disk: satu desa ditanyakan sekali saja.
// Jalan, gang, dan bangunan di sekitar pusat desa ikut diambil supaya denahnya sama dengan peta.
import fs from 'node:fs';
import path from 'node:path';
import { jenisOsm, jenisTempat, JENIS_T } from './public/kampung/js/jenis.js';
const SUMBER = (process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter').split(','), UMUR = 14 * 864e5, KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/;
const km = (a, b) => 111.2 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180)), rata = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const wilayah = new Map(); // berkas provinsi yang sama dengan yang dipakai game
function desa(kode, data) {
  if (!KODE.test(kode)) return null; const [p, k, c, d] = kode.split('.'); if (!wilayah.has(p)) { try { wilayah.set(p, JSON.parse(fs.readFileSync(path.join(data, p + '.json'), 'utf8'))); } catch { return null; } if (wilayah.size > 3) wilayah.delete(wilayah.keys().next().value); }
  const kec = wilayah.get(p)?.find(x => x[0] === k)?.[5].find(x => x[0] === c); if (!kec?.[5]) return null;
  const x = (Array.isArray(kec[5]) ? kec[5] : String(kec[5]).split(';')).map(v => Array.isArray(v) ? v : [v.slice(0, 4), v.slice(4)]).find(v => v[0] === d); return x ? { nama: String(x[1]).trim(), kec: kec[1], lon: kec[2], lat: kec[3] } : null;
}
const aman = s => s.replace(/[^A-Za-z0-9 .'-]/g, '').replace(/[.]/g, '\\\\.').replace(/[ '-]+/g, "[ '-]*");
/* batas desa di OpenStreetMap bila ada; kalau tidak, sekitar titik namanya */
export const tanyaOverpass = d => { const n = aman(d.nama), r = `(around:14000,${d.lat.toFixed(4)},${d.lon.toFixed(4)})`, f = '[name][~"^(amenity|shop|tourism|office|healthcare)$"~"."]';
  return `[out:json][timeout:20];rel${r}[boundary=administrative][admin_level~"^[789]$"][name~"^((desa|kelurahan|kampung|nagari|gampong) )?${n}$",i]->.r;.r map_to_area->.a;node${r}[place~"^(village|suburb|town|quarter|neighbourhood|hamlet)$"][name~"^${n}$",i]->.p;.p out;.r out tags center;(nwr(area.a)${f};nwr(around.p:1300)${f};);out tags center 250;`; };
// ---------- jalan, gang, dan bangunan di sekitar pusat desa ----------
const JARI = 620, KELAS = { trunk: 0, primary: 0, secondary: 0, tertiary: 0, trunk_link: 0, primary_link: 0, secondary_link: 0, tertiary_link: 0, residential: 1, unclassified: 1, living_street: 1, road: 1, service: 2, pedestrian: 2, footway: 2, path: 2, track: 2, steps: 2, cycleway: 2 };
const tanyaPeta = (lat, lon) => { const a = `(around:${JARI},${lat.toFixed(5)},${lon.toFixed(5)})`; return `[out:json][timeout:20];way${a}[highway~"^(${Object.keys(KELAS).join('|')})$"][footway!~"^(sidewalk|crossing)$"];out tags geom 420;way${a}[building];out tags geom 900;way${a}[waterway~"^(river|stream|canal)$"];out tags geom 30;`; };
const tanyaRamai = d => { const n = aman(d.nama); return `[out:json][timeout:20];rel(around:14000,${d.lat.toFixed(4)},${d.lon.toFixed(4)})[boundary=administrative][admin_level~"^[789]$"][name~"^((desa|kelurahan|kampung|nagari|gampong) )?${n}$",i];map_to_area->.a;way(area.a)[highway~"^(residential|living_street|tertiary|secondary|unclassified)$"];out center 500;`; };
const meter = (c, p) => [(p.lon - c[1]) * 111200 * Math.cos(c[0] * Math.PI / 180), (c[0] - p.lat) * 111200], angka = Number.isFinite;
/* titik yang hampir segaris dibuang supaya berkas kecil */
function ringkas(t, e = 1.6) { if (t.length < 3) return t; const [a, z] = [t[0], t[t.length - 1]], l = Math.hypot(z[0] - a[0], z[1] - a[1]); let k = 0, m = 0; for (let i = 1; i < t.length - 1; i++) { const d = l < .01 ? Math.hypot(t[i][0] - a[0], t[i][1] - a[1]) : Math.abs((z[0] - a[0]) * (a[1] - t[i][1]) - (a[0] - t[i][0]) * (z[1] - a[1])) / l; if (d > m) { m = d; k = i; } } return m > e ? [...ringkas(t.slice(0, k + 1), e).slice(0, -1), ...ringkas(t.slice(k), e)] : [a, z]; }
/* kotak terkecil yang memuat denah bangunan: [x, z, sisi panjang, sisi pendek, arah sisi panjang 0-179 derajat] */
export function kotakDenah(t) {
  let k = null; for (let i = 1; i < t.length; i++) { const dx = t[i][0] - t[i - 1][0], dz = t[i][1] - t[i - 1][1], l = Math.hypot(dx, dz); if (l < .5) continue; const c = dx / l, s = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of t) { const p = x * c + z * s, q = z * c - x * s; a0 = Math.min(a0, p); a1 = Math.max(a1, p); b0 = Math.min(b0, q); b1 = Math.max(b1, q); } const w = a1 - a0, d = b1 - b0; if (k && w * d >= k.l) continue; const p = (a0 + a1) / 2, q = (b0 + b1) / 2, m = Math.atan2(s, c) * 180 / Math.PI + (w < d ? 90 : 0); k = { l: w * d, h: [p * c - q * s, p * s + q * c, Math.max(w, d), Math.min(w, d), ((Math.round(m) % 180) + 180) % 180] }; }
  return k && k.h;
}
export function susunPeta(elemen, c) {
  const j = [], b = [], u = [], w = []; for (const e of elemen || []) { const t = e.tags || {}; if (e.center && !e.geometry) { const q = meter(c, e.center); if (q.every(angka)) { b.push(Math.round(q[0]), Math.round(q[1])); u.push(0, 0, 0, 0); } continue; } if (!e.geometry) continue; if (t.building) { const h = kotakDenah(e.geometry.filter(p => p && angka(p.lat) && angka(p.lon)).map(p => meter(c, p))); if (h) { b.push(Math.round(h[0]), Math.round(h[1])); u.push(Math.round(h[2]), Math.round(h[3]), h[4], Math.min(60, Math.max(0, Math.round(+t['building:levels']) || 0))); } continue; } const g = ringkas(e.geometry.filter(p => p && angka(p.lat) && angka(p.lon)).map(p => meter(c, p))).flatMap(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]); if (g.length < 4) continue; if (t.waterway) w.push(g); else j.push([KELAS[t.highway] ?? 1, String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), g]); } return { j, b, u, w };
}
export const pusatDesa = (elemen, d) => { const dekat = a => a.map(p => p.center || p).filter(p => angka(p.lat) && angka(p.lon)).sort((a, b) => km(d, a) - km(d, b))[0], p = dekat((elemen || []).filter(e => e.tags?.place && e.type === 'node')), r = dekat((elemen || []).filter(e => e.tags?.boundary)); return { pasti: p && [p.lat, p.lon], kira: r && [r.lat, r.lon] }; };
/* titik nama desa sering jauh dari keramaiannya; pindah bila tempat umum jelas mengumpul di lain sisi */
export function geserPusat(elemen, c) { const a = (elemen || []).filter(e => e.tags?.name && !e.tags.place && !e.tags.boundary).map(e => e.center || e).filter(p => angka(p.lat)), n = p => a.filter(q => km(p, q) < .28).length; if (a.length < 5) return c; const t = a.map(p => [n(p), p]).sort((x, y) => y[0] - x[0])[0], n0 = c ? n({ lat: c[0], lon: c[1] }) : 0; if (t[0] < 5 || t[0] < n0 * 2) return c; const k = a.filter(q => km(t[1], q) < .28); return [k.reduce((s, q) => s + q.lat, 0) / k.length, k.reduce((s, q) => s + q.lon, 0) / k.length]; }
/* pusat dengan jalan terbanyak bila titik nama desanya tidak ada di peta */
export function palingRamai(elemen) { const a = (elemen || []).map(e => e.center).filter(Boolean); let t, n = 0; for (const p of a) { const k = a.filter(q => km(p, q) < .3).length; if (k > n) { n = k; t = p; } } return t && [t.lat, t.lon]; }
export function saring(elemen, d, c) {
  const lihat = new Set(), per = {}, semua = [];
  for (const e of elemen || []) { const t = e.tags || {}, n = String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 48), k = rata(n); if (k.length < 3 || lihat.has(k) || /^(atm|toilet|parkir|parking)/i.test(n) || /^(parking|bench|toilets|atm|waste|drinking|shelter|information|grave)/.test(t.amenity || t.tourism || '')) continue; const g = ['shop', 'amenity', 'tourism', 'office', 'healthcare'].find(x => t[x]), j = jenisOsm(g, t[g], t.religion, n); if (!JENIS_T[j]) continue; lihat.add(k); const p = e.center || e; semua.push({ n, j, m: Number.isFinite(p.lat) ? km(c ? { lat: c[0], lon: c[1] } : d, p) : 99, q: c && Number.isFinite(p.lat) ? meter(c, p).map(Math.round) : null, w: t.wikidata || t.website || t.phone ? 0 : 1 }); }
  semua.sort((a, b) => a.w - b.w || a.m - b.m || (a.n < b.n ? -1 : 1)); return semua.filter(x => (per[x.j] = (per[x.j] || 0) + 1) <= JENIS_T[x.j][2] + 1).slice(0, 36).map(({ n, j, q }) => q ? { n, j, x: q[0], z: q[1] } : { n, j });
}
export function tempatDesa({ folder, data, daftar, batas }) {
  const dir = path.join(folder, 'kampung-desa'), jalan = new Map(), gagal = new Map(); let giliran = Promise.resolve(), antre = 0;
  const berkas = k => path.join(dir, k + '.json'), baca = k => { try { return JSON.parse(fs.readFileSync(berkas(k), 'utf8')); } catch { return null; } };
  async function tanya(q) { let salah; for (const u of SUMBER) { try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'KampungGame/1.0' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(24000) }); if (!r.ok) throw new Error('status ' + r.status); const j = await r.json(); if (j.remark && !j.elements?.length) throw new Error('belum selesai'); return j.elements || []; } catch (e) { salah = e; } } throw salah; }
  /* tempat dulu, lalu jalan dan bangunan di sekitar pusatnya; keduanya disimpan bersama */
  async function ambil(kode, d) {
    try {
      const e = await tanya(tanyaOverpass(d)), { pasti, kira } = pusatDesa(e, d), dk = daftar().filter(t => km(d, t) < 14 && (t.w || []).some(w => rata(w) === rata(d.nama)))[0]; let c = geserPusat(e, pasti || kira || (dk && [dk.lat, dk.lon])), p = null, utuh = true;
      try { if (c) p = susunPeta(await tanya(tanyaPeta(...c)), c); if (kira && !pasti && (p?.j.length || 0) < 8) { const c2 = palingRamai(await tanya(tanyaRamai(d))); if (c2) { const p2 = susunPeta(await tanya(tanyaPeta(...c2)), c2); if (p2.j.length > (p?.j.length || 0)) { p = p2; c = c2; } } } } catch { utuh = false; }
      const v = { v: 4, t: utuh ? Date.now() : Date.now() - UMUR + 36e5, c, a: saring(e.filter(x => !x.tags?.place && !x.tags?.boundary), d, c), p }; fs.mkdirSync(dir, { recursive: true }); const s = berkas(kode) + '.' + process.pid; fs.writeFileSync(s, JSON.stringify(v)); fs.renameSync(s, berkas(kode)); return v;
    } catch (e) { gagal.set(kode, Date.now()); if (gagal.size > 500) gagal.delete(gagal.keys().next().value); throw e; }
  }
  return async (req, res) => {
    const kode = String(req.query.kode || ''), d = desa(kode, data); if (!d) return res.status(400).json({ error: 'Desa tidak dikenal.' });
    // tempat yang didaftarkan pengelola: nama wilayahnya cocok dan letaknya memang dekat
    const milik = daftar().filter(t => km(d, t) < 14 && (t.w || []).some(w => rata(w) === rata(d.nama))).slice(0, 8);
    let v = baca(kode), baru = false; if (v && ![3, 4].includes(v.v)) v = null; if (!v || v.v !== 4 || Date.now() - v.t > UMUR) {
      if (!jalan.has(kode) && antre < 12 && Date.now() - (gagal.get(kode) || 0) > 6e5 && !batas(req)) { antre++; const p = giliran.then(() => ambil(kode, d)).finally(() => { antre--; jalan.delete(kode); }); p.catch(() => {}); giliran = p.then(() => {}, () => {}); jalan.set(kode, p); }
      if (jalan.has(kode)) { try { v = await jalan.get(kode); } catch { baru = !v; } } else baru = !v;
    }
    const punya = milik.map(t => { const q = v?.c && Number.isFinite(t.lat) ? meter(v.c, t).map(Math.round) : null; return { n: t.n, j: jenisTempat(t.n, t.jt || t.j), m: 1, ...(t.wa || t.ket ? { u: [t.wa || '', t.ket || ''] } : {}), ...(q && { x: q[0], z: q[1] }) }; }), nm = new Set(punya.map(t => rata(t.n))); res.setHeader('Cache-Control', baru ? 'no-store' : 'private, max-age=900'); res.json({ pusat: v?.c || null, peta: v?.p?.j?.length ? v.p : null, tempat: [...punya, ...(v?.a || []).filter(t => !nm.has(rata(t.n)))], lengkap: !baru });
  };
}
