// Pendakian ke gunung mana pun di Indonesia: bentuknya dari data ketinggian asli, jalurnya dari jalan setapak di Overture Maps (OpenStreetMap).
// Bila jalan setapaknya belum ada di peta, jalurnya dihitung: memilih punggungan dan tanjakan yang wajar, seperti pembuat jalur sungguhan.
import fs from 'node:fs';
import path from 'node:path';
import { petaLahan, petaTanah, HURUF } from './kampung-alam.js';
import { bentuk } from './kampung-ubin.js';
const M = 111200, U = 50, cosd = l => Math.cos(l * Math.PI / 180), jepit = (v, a, b) => v < a ? a : v > b ? b : v;
const SETAPAK = new Set(['path', 'footway', 'track', 'steps', 'pedestrian', 'bridleway', 'unknown']);
/* angka-angka ini dicocokkan dengan 148 jalur asli yang sudah tercatat di peta */
export const ATUR = { tanjak: 1.2, curam: 26, batas: .42, punggung: .2, lereng: 4, air: 60 };
/* satu ubin jalan sekitar 2,4 km; hanya yang di dalam lingkaran */
async function jalanSekitar(c, r) {
  const N = 2 ** 14, X = lon => (lon + 180) / 360 * N, Y = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N, L = x => x / N * 360 - 180, A = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) * 180 / Math.PI, dx = r / M / cosd(c[0]), dz = r / M, t = [], h = [], e = 1e-6;
  for (let x = Math.floor(X(c[1] - dx)); x <= X(c[1] + dx); x++) for (let y = Math.floor(Y(c[0] + dz)); y <= Y(c[0] - dz); y++) if (jarakM(c, [A(y + .5), L(x + .5)]) < r + 1500) t.push([x, y]);
  let q = 0; await Promise.all(Array.from({ length: 10 }, async () => { while (q < t.length) { const [x, y] = t[q++], k = { s: A(y + 1 - e), u: A(y + e), b: L(x + e), t: L(x + 1 - e) }, f = () => bentuk('transportation', k, n => n === 'segment'); h.push(...await f().catch(f)); } })); return h;
}
/* medan di sekitar puncak: kisi 50 meter */
export async function medan(c, n, { jalan = true, garis = null } = {}) {
  const N = 2 * n + 1, r = n * U, la = j => c[0] - (j - n) * U / M, lo = i => c[1] + (i - n) * U / M / cosd(c[0]), [tanah, seg] = await Promise.all([petaTanah(c, r + 200, 12), jalan ? garis || jalanSekitar(c, r) : []]), H = new Float32Array(N * N), J = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = tanah(la(j), lo(i));
  for (const e of seg) { if (e.j !== 2 || (e.p.subtype && e.p.subtype !== 'road')) continue; const v = SETAPAK.has(e.p.class || 'unknown') ? 1 : 2; for (const g of e.g) for (let a = 1; a < g.length; a++) { const x0 = (g[a - 1].lon - c[1]) * M * cosd(c[0]) / U + n, z0 = (c[0] - g[a - 1].lat) * M / U + n, x1 = (g[a].lon - c[1]) * M * cosd(c[0]) / U + n, z1 = (c[0] - g[a].lat) * M / U + n, k = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2)); for (let q = 0; q <= k; q++) { const i = Math.round(x0 + (x1 - x0) * q / k), j = Math.round(z0 + (z1 - z0) * q / k); if (i >= 0 && j >= 0 && i < N && j < N) J[j * N + i] = Math.max(J[j * N + i], v); } } }
  return { c, n, N, H, J, la, lo, tanah, ke: (lat, lon) => [Math.round((lon - c[1]) * M * cosd(c[0]) / U) + n, Math.round((c[0] - lat) * M / U) + n] };
}
/* menonjol atau tidaknya tiap titik terhadap sekitarnya (250 meter): punggungan positif, lembah negatif */
function tonjolan(H, N) { const S = new Float64Array((N + 1) * (N + 1)), T = new Float32Array(N * N), R = 5; for (let j = 0; j < N; j++) { let b = 0; for (let i = 0; i < N; i++) { b += H[j * N + i]; S[(j + 1) * (N + 1) + i + 1] = S[j * (N + 1) + i + 1] + b; } } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.max(0, i - R), e = Math.min(N, i + R + 1), p = Math.max(0, j - R), q = Math.min(N, j + R + 1); T[j * N + i] = H[j * N + i] - (S[q * (N + 1) + e] - S[p * (N + 1) + e] - S[q * (N + 1) + a] + S[p * (N + 1) + a]) / ((e - a) * (q - p)); } return T; }
const ARAH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]].map(([x, z]) => [x, z, Math.hypot(x, z) * U]);
/* ongkos jalan kaki dari puncak ke semua titik */
export function sebar(m, puncak, w = ATUR) {
  const { H, J, N } = m, T = tonjolan(H, N), D = new Float32Array(N * N).fill(1e12), dari = new Int32Array(N * N).fill(-1), tp = [], ti = []; let u = 0;
  const naik = (d, i) => { let k = u++; while (k) { const p = (k - 1) >> 1; if (tp[p] <= d) break; tp[k] = tp[p]; ti[k] = ti[p]; k = p; } tp[k] = d; ti[k] = i; }, ambil = () => { const i = ti[0], d = tp[--u], v = ti[u]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= u) break; if (c + 1 < u && tp[c + 1] < tp[c]) c++; if (tp[c] >= d) break; tp[k] = tp[c]; ti[k] = ti[c]; k = c; } tp[k] = d; ti[k] = v; return i; };
  const gx = i => (H[Math.min(N * N - 1, i + 1)] - H[Math.max(0, i - 1)]) / (2 * U), gz = i => (H[Math.min(N * N - 1, i + N)] - H[Math.max(0, i - N)]) / (2 * U), L = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { const s = Math.hypot(gx(i), gz(i)); L[i] = (1 + w.lereng * s * s) * (1 - w.punggung * jepit(T[i] / 22, -1, 1)) + (H[i] <= 0 ? w.air : 0); }
  D[puncak] = 0; naik(0, puncak); const beres = new Uint8Array(N * N);
  while (u) { const p = ambil(); if (beres[p]) continue; beres[p] = 1; const px = p % N, pz = p / N | 0; for (const [x, z, l] of ARAH) { const X = px + x, Z = pz + z; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const q = Z * N + X; if (beres[q]) continue; const g = Math.abs(H[q] - H[p]) / l, a = J[p], b = J[q], v = l * (a && b ? (a === 2 && b === 2 ? .35 : .24) + Math.min(.1, g * .1) : (L[p] + L[q]) / 2 + w.tanjak * g + w.curam * Math.max(0, g - w.batas) ** 2) + D[p]; if (v < D[q]) { D[q] = v; dari[q] = p; naik(v, q); } } }
  return { D, dari };
}
export const telusur = (m, dari, i) => { const p = []; for (let k = i; k >= 0; k = dari[k]) p.push([k % m.N, k / m.N | 0]); return p; };

const b36 = v => { v = Math.round(v); return (v / 36 | 0).toString(36) + (v % 36).toString(36); }, bulat = (v, n) => +v.toFixed(n), jarakM = (a, b) => Math.hypot((a[0] - b[0]) * M, (a[1] - b[1]) * M * cosd(a[0]));
const DANAU = /^(lake|pond|reservoir|lagoon|basin|oxbow)$/;
/* satu gunung: { n, t, f, c, jalur } seperti berkas di public/kampung/data/gunung. mulai = [[nama, lat, lon, tetap]] atau kosong untuk dicari sendiri */
export async function susunGunung({ n: nama, t, lat, lon, f = '', pos = [], mulai = null, tepat = false, garis = null, luas = 8500 }) {
  let c = [lat, lon]; const jauh = mulai ? Math.max(...mulai.map(m => jarakM(c, [m[1], m[2]]))) + 1500 : luas, n = Math.min(620, Math.ceil(jauh / U)), m = await medan(c, n, { garis }), { H, J, N } = m;
  // puncak sebenarnya: titik tertinggi di dekat titik yang tercatat
  let pi = n, pj = n; for (let k = 0, q = tepat ? 2 : 6; k < 1; k++) for (let j = n - q; j <= n + q; j++) for (let i = n - q; i <= n + q; i++) if (H[j * N + i] > H[pj * N + pi]) { pi = i; pj = j; } const puncak = pj * N + pi, hp = H[puncak], tt = t || Math.round(hp), { D, dari } = sebar(m, puncak); let asal = [];
  if (mulai) asal = mulai.map(([a, y, x, tetap]) => [a, ...m.ke(y, x), tetap]).filter(q => q[1] >= 0 && q[2] >= 0 && q[1] < N && q[2] < N);
  else {
    const desa = (await bentuk('divisions', { s: c[0] - jauh / M, u: c[0] + jauh / M, b: c[1] - jauh / M / cosd(c[0]), t: c[1] + jauh / M / cosd(c[0]) }, k => k === 'division', 11).catch(() => [])).filter(e => e.j === 1 && e.p['@name'] && !/^(country|region|county|localadmin)$/.test(e.p.subtype)).map(e => [String(e.p['@name']).slice(0, 40), ...m.ke(e.g[0][0].lat, e.g[0][0].lon)]).filter(e => !/\b(RT|RW)\b/.test(e[0]));
    const calon = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, r = Math.hypot(i - pi, j - pj); if (J[k] === 2 && r > 10 && H[k] > 0 && H[k] < hp - Math.min(60, hp * .1)) calon.push([D[k], i, j]); } if (!calon.length && luas < 9000) return susunGunung({ n: nama, t, lat, lon, f, pos, luas: 15000 }); if (!calon.length) for (const e of desa) { const [, i, j] = e, k = j * N + i; if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i - pi, j - pj) > 10) calon.push([D[k], i, j]); }
    // tidak ada jalan maupun kampung di sekitarnya: mulai dari titik rendah yang paling mudah dicapai, 5 kilometer dari puncak
    if (!calon.length) for (let a = 0; a < 72; a++) { const r = Math.min(n - 2, 100), i = Math.round(pi + Math.sin(a * .0873) * r), j = Math.round(pj + Math.cos(a * .0873) * r); if (i >= 0 && j >= 0 && i < N && j < N && H[j * N + i] > 0) calon.push([D[j * N + i], i, j]); } if (!calon.length) for (let a = 0; a < 72; a++) for (const r of [60, 40, 25, 14, 8]) { const i = Math.round(pi + Math.sin(a * .0873) * r), j = Math.round(pj + Math.cos(a * .0873) * r); if (i >= 0 && j >= 0 && i < N && j < N && H[j * N + i] > 0) { calon.push([D[j * N + i] - r * 200, i, j]); break; } }
    calon.sort((a, b) => a[0] - b[0]); const nm = new Set(); for (const [d, i, j] of calon) { if (asal.length === 3 || (asal.length && d > Math.max(1500, D[asal[0][2] * N + asal[0][1]]) * 2.2)) break; const a = Math.atan2(i - pi, j - pj); if (asal.some(q => Math.cos(a - q[4]) > .35)) continue; const k = desa.map(e => [Math.hypot(e[1] - i, e[2] - j), e[0]]).sort((x, y) => x[0] - y[0]).find(e => e[0] < 130 && !nm.has(e[1])), s = k?.[1] || (Math.abs(i - pi) > Math.abs(j - pj) ? i > pi ? 'Sisi timur' : 'Sisi barat' : j > pj ? 'Sisi selatan' : 'Sisi utara'); if (nm.has(s)) continue; nm.add(s); asal.push([s, i, j, 1, a]); }
  }
  const jalur = []; for (const [label, i0, j0, tetap] of asal) {
    let p = telusur(m, dari, j0 * N + i0); if (p.length < 4) continue; if (!tetap) { let a = 0; p.forEach(([i, j], z) => { if (J[j * N + i] === 2 && H[j * N + i] < hp * .86 && p.length - z > 18) a = z; }); p = p.slice(a); }
    const ada = p.map(([i, j]) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (J[(j + a) * N + i + b] === 1) return 1; return 0; }), tr = ada.reduce((a, b) => a + b, 0) / p.length; let q = p.map(a => [...a]); for (let k = 0; k < 2; k++) q = q.map((a, i) => i && i < q.length - 1 ? [(q[i - 1][0] + a[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + a[1] * 2 + q[i + 1][1]) / 4] : a);
    const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const T = [], P = []; for (let i = 0, k = 0; i < 120; i++) { const s = L[L.length - 1] * i / 119; while (k < L.length - 2 && L[k + 1] < s) k++; const a = jepit((s - L[k]) / (L[k + 1] - L[k] || 1), 0, 1); T.push([q[k][0] + (q[k + 1][0] - q[k][0]) * a, q[k][1] + (q[k + 1][1] - q[k][1]) * a]); }
    const xs = T.map(a => a[0]), zs = T.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), ci = (x0 + x1) / 2, cj = (z0 + z1) / 2, sisi = Math.max(x1 - x0, z1 - z0, 16) * 1.42, K = 60, h = [], pc = [m.la(cj), m.lo(ci)], hs = sisi * U, [tanah, lahan] = await Promise.all([petaTanah(pc, hs / 2 + 100, hs > 5000 ? 12 : 13), petaLahan(pc, hs / 2 + 50)]); let l = '', lo = 1e9, hi = -1e9;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const la = m.la(cj + (j / (K - 1) - .5) * sisi), ln = m.lo(ci + (i / (K - 1) - .5) * sisi), v = tanah(la, ln); h.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); l += HURUF[lahan(la, ln)] || '3'; } for (const a of T) P.push(bulat((a[0] - ci) / sisi, 4), bulat((a[1] - cj) / sisi, 4)); hi = Math.max(hi, lo + 1);
    const kt = { s: m.la(cj + sisi / 2), u: m.la(cj - sisi / 2), b: m.lo(ci - sisi / 2), t: m.lo(ci + sisi / 2) }, air = []; for (const e of await bentuk('base', kt, k => k === 'water', hs > 6000 ? 12 : 13).catch(() => [])) { if (e.j !== 3 || !DANAU.test(e.p.class || e.p.subtype || '')) continue; let A = 0, x = 0, z = 0; const g = e.g[0].map(o => [(o.lon - pc[1]) * M * cosd(pc[0]) / hs, (pc[0] - o.lat) * M / hs]); g.forEach((a, i) => { const b = g[(i + 1) % g.length], w = a[0] * b[1] - b[0] * a[1]; A += w / 2; x += (a[0] + b[0]) * w; z += (a[1] + b[1]) * w; }); const r = Math.sqrt(Math.abs(A) / Math.PI); if (r < .009) continue; x /= 6 * A; z /= 6 * A; if (Math.abs(x) < .47 && Math.abs(z) < .47) air.push([bulat(x, 3), bulat(z, 3), bulat(r, 3), Math.round(tanah(m.la(cj + z * sisi), m.lo(ci + x * sisi))), e.p['@name'] ? String(e.p['@name']).slice(0, 40) : '']); }
    jalur.push({ n: label, km: bulat(L[L.length - 1] * U / 1000, 1), sisi: Math.round(hs), lo: Math.round(lo), hi: Math.round(hi), tr: bulat(tr, 2), awal: Math.round(H[p[0][1] * N + p[0][0]]), c: pc.map(v => bulat(v, 5)), j: P, t: h.map(v => b36((v - lo) / (hi - lo) * 1295)).join(''), l, air: air.sort((a, b) => b[2] - a[2]).slice(0, 4) });
  }
  return { v: 2, n: nama, t: tt, f, pos, lat: bulat(m.la(pj), 5), lon: bulat(m.lo(pi), 5), jalur };
}

/* ---- alamat server: /api/kampung/gunung?i=nomor urut di puncak.json ---- */
export function gunungGame({ folder, data, batas }) {
  const dir = path.join(folder, 'kampung-gunung'); let isi = null, antre = Promise.resolve(), n = 0; const jalan = new Map(), daftar = () => isi ||= JSON.parse(fs.readFileSync(path.join(data, 'puncak.json'), 'utf8')).d;
  // simpanan paling banyak 1.500 gunung; yang paling lama tidak ditulis ulang dibuang
  const rapikan = () => { try { const a = fs.readdirSync(dir).filter(f => /^[\w-]+\.json$/.test(f)); if (a.length > 1500) a.map(f => [f, fs.statSync(path.join(dir, f)).mtimeMs]).sort((x, y) => x[1] - y[1]).slice(0, a.length - 1200).forEach(([f]) => fs.unlinkSync(path.join(dir, f))); } catch { } };
  return async (req, res) => {
    const i = String(req.query.i || ''), g = /^\d{1,5}$/.test(i) && daftar()[+i]; if (!g) return res.status(400).json({ error: 'Gunung tidak dikenal.' }); const [nama, t, lat, lon] = g, k = `${lat}_${lon}`.replace(/\./g, 'd').replace(/-/g, 'm'), f = path.join(dir, k + '.json'); let v = null; try { v = JSON.parse(fs.readFileSync(f, 'utf8')); if (v.v !== 2 || v.n !== nama) v = null; } catch { }
    if (!v) { if (!jalan.has(k)) { if (n >= 6 || batas(req)) return res.status(503).json({ error: 'Sedang ramai. Coba lagi sebentar.' }); n++; const p = antre = antre.catch(() => { }).then(() => susunGunung({ n: nama, t, lat, lon, f: (t > 2300 ? 'e' : '') + (t > 4600 && lon > 130 ? 's' : '') })).then(h => { if (!h.jalur.length) throw new Error('tanpa jalur'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + '.' + process.pid, JSON.stringify(h)); fs.renameSync(f + '.' + process.pid, f); rapikan(); return h; }).finally(() => { n--; jalan.delete(k); }); p.catch(e => console.error('gunung', nama, e.message)); jalan.set(k, p); } try { v = await jalan.get(k); } catch { return res.status(503).json({ error: 'Gunung ini belum bisa dibuka.' }); } }
    res.set('Cache-Control', 'public, max-age=86400').json(v);
  };
}
