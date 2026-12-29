// Warna permukaan dari satelit di titik mana pun di Indonesia: mosaik Sentinel-2 tahun 2021 milik ESA WorldCover (CC BY 4.0).
import zlib from 'node:zlib';
import { promisify } from 'node:util';
const kempis = promisify(zlib.inflate), M = 111200, cosd = l => Math.cos(l * Math.PI / 180), jepit = (v, a, b) => v < a ? a : v > b ? b : v, S2 = process.env.WARNA_URL || 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021';
/* warna permukaan dari satelit: rata-rata setahun tanpa awan, 10 meter per titik, empat kanal (merah, hijau, biru, inframerah dekat) */
async function sepotong(u, a, n) { for (let i = 0; ; i++) try { const r = await fetch(u, { headers: { Range: `bytes=${a}-${a + n - 1}` }, signal: AbortSignal.timeout(30000) }); if (r.status !== 206) { await r.body?.cancel(); if (r.status === 404 || r.status === 403) return null; throw new Error('warna ' + r.status); } return Buffer.from(await r.arrayBuffer()); } catch (e) { if (i) throw e; } }
/* server jauh dari sumbernya: potongan besar diambil beberapa bagian sekaligus */
async function sepotongBesar(u, a, n) { const k = Math.min(14, Math.ceil(n / 25e4)), s = Math.ceil(n / k), h = await Promise.all(Array.from({ length: k }, (_, i) => sepotong(u, a + i * s, Math.min(s, n - i * s)))); return h.every(Boolean) ? Buffer.concat(h) : null; }
/* potongan yang baru dipakai diingat sebentar: tempat dan desa yang berdekatan memakai potongan yang sama */
const potongC = new Map(); function potongan(u, o, n) { const k = u + o; let p = potongC.get(k); if (p) potongC.delete(k); else { p = sepotongBesar(u, o, n); p.catch(() => potongC.delete(k)); } potongC.set(k, p); if (potongC.size > 8) potongC.delete(potongC.keys().next().value); return p; }
const kepala = new Map();
/* mulai mengunduh lebih dulu, hasilnya diingat untuk petaWarna */
export const siapkanWarna = (c, r) => { petaWarna(c, r, true).catch(() => {}); };
export async function petaWarna(c, r, siap) {
  const m = new Map(), kunci = (lat, lon) => { const a = Math.floor(lat), b = Math.floor(lon), x = jepit(Math.floor((lon - b) * 12000), 0, 11999), y = jepit(Math.floor((a + 1 - lat) * 12000), 0, 11999); return [a, b, (y >> 10) * 12 + (x >> 10), y & 1023, x & 1023]; }, tugas = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const [a, b, k] = kunci(c[0] + i * r / M, c[1] + j * r / M / cosd(c[0])), id = `${a}_${b}_${k}`; if (m.has(id)) continue; m.set(id, null); tugas.push((async () => {
    const s = `${a < 0 ? 'S' : 'N'}${String(Math.abs(a)).padStart(2, '0')}`, u = `${S2}/${s}/ESA_WorldCover_10m_2021_v200_${s}E${String(b).padStart(3, '0')}_S2RGBNIR.tif`; let t = kepala.get(u);
    if (!t) { const h = await sepotong(u, 0, 16384); if (!h) return; const o = h.readUInt32LE(4), q = {}; for (let n = 0; n < h.readUInt16LE(o); n++) { const p = o + 2 + n * 12, j = h.readUInt16LE(p + 2); q[h.readUInt16LE(p)] = j === 3 && h.readUInt32LE(p + 4) === 1 ? h.readUInt16LE(p + 8) : h.readUInt32LE(p + 8); } if (q[256] !== 12000 || q[322] !== 1024 || q[277] !== 4 || q[317] !== 2) throw new Error('susunan warna lain'); t = Array.from({ length: 144 }, (_, n) => [h.readUInt32LE(q[324] + n * 4), h.readUInt32LE(q[325] + n * 4)]); kepala.set(u, t); if (kepala.size > 60) kepala.delete(kepala.keys().next().value); }
    const [o, n] = t[k]; if (!n || n > 9e6) return; const z = await potongan(u, o, n); if (z && !siap) m.set(id, { b: await kempis(z, { maxOutputLength: 9e6 }), baris: new Map() }); })()); }
  await Promise.all(tugas); if (![...m.values()].some(Boolean)) return null;
  return (lat, lon) => { const [a, b, k, y, x] = kunci(lat, lon), v = m.get(`${a}_${b}_${k}`); if (!v) return null; let d = v.baris.get(y); if (!d) { d = new Uint16Array(4096); const o = y * 8192; for (let e = 0; e < 4; e++) { let s = 0; for (let i = 0; i < 1024; i++) d[i * 4 + e] = s = (s + v.b.readUInt16LE(o + i * 8 + e * 2)) & 65535; } v.baris.set(y, d); } return [d[x * 4], d[x * 4 + 1], d[x * 4 + 2], d[x * 4 + 3]]; };
}
export const b36 = (v, n = 2) => jepit(Math.round(v), 0, 36 ** n - 1).toString(36).padStart(n, '0');
/* tiga huruf tiap titik: merah, hijau, biru; '...' bila tidak ada datanya */
export const sandiWarna = a => a.map(p => p ? p.slice(0, 3).map(v => b36(Math.sqrt(jepit(v, 0, 5200) / 5200) * 35, 1)).join('') : '...').join('');
/* petak desa: n x n titik berjarak s meter, susunannya sama dengan tutupan lahan di kampung-alam.js */
export async function warnaPetak(c, n, s) { const w = await petaWarna(c, n * s / 2); if (!w) return ''; const a = []; for (let q = 0; q < n; q++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s, z = (q - (n - 1) / 2) * s, p = w(c[0] - z / M, c[1] + x / M / cosd(c[0])); a.push(p && p[0] + p[1] + p[2] ? p : null); } return sandiWarna(a); }
