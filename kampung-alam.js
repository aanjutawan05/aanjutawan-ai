// Alam asli di sekitar satu petak desa: tutupan lahan, sungai dan laut, pohon yang tercatat, tinggi tanah, dan garis bukit di cakrawala.
// Sumber: ESA WorldCover 2021 (CC BY 4.0, 10 meter), Overture Maps base (OpenStreetMap), dan Terrain Tiles (SRTM dan lainnya).
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { bentuk, mentah } from './kampung-ubin.js';
const kempis = promisify(zlib.inflate), M = 111200, cosd = l => Math.cos(l * Math.PI / 180);
const LAHAN = process.env.LAHAN_URL || 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map', TANAH = process.env.TANAH_URL || 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium';
async function ambil(u, a, n) { const r = await fetch(u, { headers: n ? { Range: `bytes=${a}-${a + n - 1}` } : {}, signal: AbortSignal.timeout(30000) }); if (!r.ok || (n && r.status !== 206)) { await r.body?.cancel(); if (r.status === 404 || r.status === 403) return Buffer.alloc(0); throw new Error('alam ' + r.status); } const b = Buffer.from(await r.arrayBuffer()); if (b.length > 8e6) throw new Error('alam terlalu besar'); return b; }
const ulang = f => f().catch(f);

/* ---- tutupan lahan: satu berkas 3 x 3 derajat, 36000 piksel, dibagi potongan 1024 piksel ---- */
const sudut = (lat, lon) => { const a = Math.floor(lat / 3) * 3, b = Math.floor(lon / 3) * 3; return { a, b, n: `${a < 0 ? 'S' : 'N'}${String(Math.abs(a)).padStart(2, '0')}${b < 0 ? 'W' : 'E'}${String(Math.abs(b)).padStart(3, '0')}` }; };
async function potongan(s, i) {
  const u = `${LAHAN}/ESA_WorldCover_10m_2021_v200_${s.n}_Map.tif`, h = await mentah('lahan-' + s.n, () => ulang(() => ambil(u, 0, 65536))); if (!h.length) return null; // berkas tidak ada: seluruhnya laut
  if (h.toString('latin1', 0, 2) !== 'II' || h.readUInt16LE(2) !== 42) throw new Error('bukan TIFF'); const o = h.readUInt32LE(4), t = {}; for (let k = 0, n = h.readUInt16LE(o); k < n; k++) { const p = o + 2 + k * 12; t[h.readUInt16LE(p)] = h.readUInt16LE(p + 2) === 3 ? h.readUInt16LE(p + 8) : h.readUInt32LE(p + 8); }
  if (t[256] !== 36000 || t[322] !== 1024 || t[259] !== 8 || t[317] !== 1) throw new Error('susunan lahan lain'); const a = h.readUInt32LE(t[324] + i * 4), n = h.readUInt32LE(t[325] + i * 4); if (!n || n > 4e6) return null; return kempis(await mentah(`lahan-${s.n}-${i}`, () => ulang(() => ambil(u, a, n))));
}
export async function petaLahan(c, r) {
  const m = new Map(), kunci = (lat, lon) => { const s = sudut(lat, lon), x = Math.min(35999, Math.floor((lon - s.b) * 12000)), y = Math.min(35999, Math.floor((s.a + 3 - lat) * 12000)); return [s, (y >> 10) * 36 + (x >> 10), (y & 1023) * 1024 + (x & 1023)]; }, dx = r / M / cosd(c[0]), dy = r / M, tugas = [];
  const kk = Math.max(1, Math.ceil(r / 9000)); for (let a = -kk; a <= kk; a++) for (let b = -kk; b <= kk; b++) { const [s, i] = kunci(c[0] + a / kk * dy, c[1] + b / kk * dx), k = s.n + i; if (!m.has(k)) { m.set(k, null); tugas.push(potongan(s, i).then(v => m.set(k, v))); } } await Promise.all(tugas);
  return (lat, lon) => { const [s, i, p] = kunci(lat, lon), v = m.get(s.n + i); return v ? v[p] : 80; };
}
export const HURUF = { 10: '1', 20: '2', 30: '3', 40: '4', 50: '5', 60: '6', 70: '7', 80: '8', 90: '9', 95: '0', 100: '3' };

/* ---- tinggi tanah: PNG 256 x 256, tinggi = merah * 256 + hijau + biru / 256 - 32768 ---- */
async function png(b) {
  let p = 8, w = 0, h = 0, ch = 3; const d = []; while (p < b.length) { const n = b.readUInt32BE(p), j = b.toString('latin1', p + 4, p + 8), v = b.subarray(p + 8, p + 8 + n); if (j === 'IHDR') { w = v.readUInt32BE(0); h = v.readUInt32BE(4); if (w !== 256 || h !== 256 || v[8] !== 8 || (v[9] !== 2 && v[9] !== 6) || v[12]) throw new Error('PNG lain'); ch = v[9] === 6 ? 4 : 3; } else if (j === 'IDAT') d.push(v); p += 12 + n; }
  const q = await kempis(Buffer.concat(d)), L = w * ch, o = Buffer.alloc(L * h), t = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const f = q[y * (L + 1)]; for (let i = 0; i < L; i++) { const x = q[y * (L + 1) + 1 + i], a = i >= ch ? o[y * L + i - ch] : 0, u = y ? o[(y - 1) * L + i] : 0, k = y && i >= ch ? o[(y - 1) * L + i - ch] : 0; let e = 0; if (f === 1) e = a; else if (f === 2) e = u; else if (f === 3) e = (a + u) >> 1; else if (f === 4) { const g = a + u - k, A = Math.abs(g - a), B = Math.abs(g - u), C = Math.abs(g - k); e = A <= B && A <= C ? a : B <= C ? u : k; } o[y * L + i] = x + e; } }
  for (let i = 0; i < w * h; i++) t[i] = o[i * ch] * 256 + o[i * ch + 1] + o[i * ch + 2] / 256 - 32768; return t;
}
export async function petaTanah(c, r, z) {
  const N = 2 ** z, X = lon => (lon + 180) / 360 * N, Y = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N, dx = r / M / cosd(c[0]), dy = r / M, m = new Map(), t = [];
  for (let x = Math.floor(X(c[1] - dx)); x <= X(c[1] + dx); x++) for (let y = Math.floor(Y(c[0] + dy)); y <= Y(c[0] - dy); y++) t.push(mentah(`tanah-${z}-${x}-${y}`, () => ulang(() => ambil(`${TANAH}/${z}/${x}/${y}.png`))).then(async b => m.set(x + '_' + y, b.length ? await png(b) : null)));
  await Promise.all(t); const satu = (i, j) => { const v = m.get((i >> 8) + '_' + (j >> 8)); return v ? Math.max(0, v[(j & 255) * 256 + (i & 255)]) : 0; };
  return (lat, lon) => { const x = X(lon) * 256 - .5, y = Y(lat) * 256 - .5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (satu(i, j) * (1 - a) + satu(i + 1, j) * a) * (1 - b) + (satu(i, j + 1) * (1 - a) + satu(i + 1, j + 1) * a) * b; };
}

const didalam = (g, x, z) => { let d = false; for (const r of g) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; return d; };
const keGaris = (g, x, z) => { let d = 1e9; for (const r of g) for (let i = 1; i < r.length; i++) { const [a, b] = r[i - 1], u = r[i][0] - a, v = r[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1e-9))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
/* potong bidang pada kotak */
const potong = (r, X, Z) => { for (const [k, s, b] of [[0, 1, X], [0, -1, X], [1, 1, Z], [1, -1, Z]]) { const h = []; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], a = p[k] * s <= b, e = q[k] * s <= b; if (a) h.push(p); if (a !== e) { const t = (b * s - p[k]) / (q[k] - p[k]); h.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } r = h; if (r.length < 3) return []; } return r; };
const LEBAR = { river: 9, stream: 2.6, canal: 4, drain: 1.6, ditch: 1.2 }, bulat = v => Math.round(v * 2) / 2;
export const KISI = [46, 10, 30, 60]; // petak: 46 sel 10 meter; sekitar: 30 sel 60 meter
/* c = pusat petak [lat, lon]. Kelas: 1 pohon, 2 semak, 3 rumput, 4 ladang/sawah, 5 permukiman, 6 tanah terbuka, 8 air, 9 rawa, 0 bakau, a kebun, b pantai */
export async function alamSekitar(c) {
  const la = z => c[0] - z / M, lo = x => c[1] + x / M / cosd(c[0]), ke = p => [(p.lon - c[1]) * M * cosd(c[0]), (c[0] - p.lat) * M], kotak = r => ({ s: la(r), u: la(-r), b: lo(-r), t: lo(r) });
  const [lahan, dekat, jauh, dasar, luas] = await Promise.all([petaLahan(c, 1000), petaTanah(c, 1000, 13), petaTanah(c, 36000, 9), bentuk('base', kotak(236), n => /^(water|land|land_use)$/.test(n)), bentuk('base', kotak(3000), n => n === 'water', 11)]);
  const [n, s, N, S] = KISI, tepi = 232, air = [], garis = [], pohon = [], bidang = [], lihat = new Set();
  for (const e of dasar) {
    const k = e.p.class || '', g = e.g.map(r => r.map(ke)); if (e.nama === 'water') { if (/swimming_pool|fountain|sewage|wastewater|reflecting/.test(k) || e.p.is_intermittent && e.j === 3) continue; if (e.j === 3) { const r = g.map(q => potong(q, tepi, tepi)).filter(q => q.length > 2); if (r.length) air.push(r); } else if (e.j === 2 && LEBAR[k]) for (const r of g) if (r.some(p => Math.abs(p[0]) < tepi && Math.abs(p[1]) < tepi)) garis.push([LEBAR[k] / 2, r]); }
    else if (e.nama === 'land' && e.j === 1 && k === 'tree') { const p = g[0][0], q = p.map(Math.round).join(); if (!lihat.has(q)) { lihat.add(q); pohon.push(p); } }
    else if (e.nama === 'land' && e.j === 2 && k === 'tree_row') for (const r of g) for (let i = 1; i < r.length; i++) { const l = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); for (let d = 4; d < l; d += 8) pohon.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * d / l, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * d / l]); }
    else if (e.j === 3) { const h = /^(orchard|plant_nursery|vineyard)$/.test(k) ? 'a' : /^(beach|sand|dune)$/.test(k) ? 'b' : /^(farmland|paddy|allotments)$/.test(k) ? '4' : ''; if (h) bidang.push([h, g]); }
  }
  let l = '', j = '', t = []; const basah = (x, z) => air.some(g => didalam(g, x, z));
  for (let q = 0; q < n; q++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s, z = (q - (n - 1) / 2) * s; let h = HURUF[lahan(la(z), lo(x))] || '3'; for (const [k, g] of bidang) if ((k !== '4' || '236'.includes(h)) && !'58'.includes(h) && didalam(g, x, z)) h = k; l += h; }
  const h0 = dekat(c[0], c[1]); for (let q = 0; q < N; q++) for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * S, z = (q - (N - 1) / 2) * S; j += HURUF[lahan(la(z), lo(x))] || '3'; t.push(Math.round(dekat(la(z), lo(x)) - h0)); }
  // garis cakrawala: sudut pandang tertinggi ke 120 arah, dari 1 sampai 35 kilometer, dengan lengkung bumi
  const u = [], uk = []; for (let i = 0; i < 120; i++) { const a = i * Math.PI / 60; let b = 0, k = 0; for (let d = 1000; d < 35000; d *= 1.035) { const v = (jauh(la(-Math.cos(a) * d), lo(Math.sin(a) * d)) - h0 - d * d / 1.48e7) / d; if (v > b) { b = v; k = d; } } u.push(Math.round(b * 1000)); uk.push(Math.round(k / 1000)); }
  let ls = 3000; for (const e of luas) if (e.j === 3 && (e.p.class === 'ocean' || e.p.subtype === 'ocean')) { const g = e.g.map(r => r.map(ke)); ls = didalam(g, 0, 0) ? 0 : Math.min(ls, keGaris(g.map(r => [...r, r[0]]), 0, 0)); if (!ls) break; }
  const titik = r => r.flatMap(p => [bulat(p[0]), bulat(p[1])]), dalam = pohon.filter(p => Math.abs(p[0]) < 200 && Math.abs(p[1]) < 150); return { v: 1, h: Math.round(h0), l, j, t, u, uk, ls: Math.round(ls), a: air.map(g => g.map(titik)), g: garis.map(([w, r]) => [w, titik(r)]), ph: dalam.slice(0, 400).flatMap(p => [Math.round(p[0]), Math.round(p[1])]) };
}
