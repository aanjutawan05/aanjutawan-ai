// Tempat pendidikan: tiap jenjang punya bentuk dan warna sendiri, atapnya mengikuti daerah.
// Warna mengikuti seragam nasional: SD merah, SMP biru, SMA dan SMK abu-abu. Madrasah dan pesantren hijau.
import { LAYANAN, pintu, jendela, bendera, pot } from './bangunan.js';
import { M, alas, kacaDepan, datar } from './kios.js';
import { atapDaerah } from './umum.js';
import { ikut } from './pahat.js';
const PT = '#f6f4ec plester', BT = '#a9a294 batualam', KY = '#7a4a2a kayu', ulang = (n, f) => { for (let i = 0; i < n; i++) f(i); }, kepala = l => l || { budaya: {}, kode: '' };
export function jenjang(n = '') {
  const s = n.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
  if (/perpustakaan|taman baca/.test(s)) return 'perpus';
  if (/pesantren|ponpes|pondok|dayah/.test(s)) return 'pesantren';
  if (/universitas|kampus|institut\b|politeknik|poltek|akademi\b|sekolah tinggi|stikes|\b(stai|stie|stmik|stkip|uin|iain|ugm|itb|ipb|its|unpad|undip|unair)\b/.test(s)) return 'kampus';
  if (/madrasah|\b(mi|min|mis|mts|mtsn|mtss|ma|man|mas|mdta?|tpq|tpa)\b/.test(s)) return 'madrasah';
  if (/\bsmks?\b|\bsmkn\b|\bstm\b|kejuruan/.test(s)) return 'smk';
  if (/\bsma(n|s|it|k)?\b|\bsmu\b|menengah atas/.test(s)) return 'sma';
  if (/\bsmp(n|s|it|k)?\b|\bsltp\b|menengah pertama/.test(s)) return 'smp';
  // singkatan universitas terakhir, sebab sekolah laboratorium juga memakainya (SMA UM, SD Laboratorium UM)
  if (/\bsd(n|s|it|k)?\b|sekolah dasar/.test(s)) return 'sd';
  if (/\b(fakultas|univ|pascasarjana|rektorat|unand|unri|unja|unsri|unila|unib|usu|unimed|unsyiah|usk|undip|unnes|uns|unsoed|uny|unesa|um|ub|unej|udayana|undiksha|unram|undana|untan|ulm|unmul|unhas|unm|untad|uho|unsrat|unpatti|uncen|unipa|untirta|unj|ui)\b/.test(s)) return 'kampus';
  return 'sd';
}
export const WARNA = { sd: '#b23a30', smp: '#27508a', sma: '#7b838b', smk: '#5b6b7d', madrasah: '#1f8a5b', pesantren: '#2f7d4f', kampus: '#c98a2a', perpus: '#8a5a34' };
export const SERAGAM = { sd: '#a9131c', smp: '#1f3a6b', sma: '#7d838a', smk: '#7d838a', madrasah: '#1f6b48', pesantren: '#3a5a4a', kampus: '#2b3038', perpus: '#7d838a' };
const kubah = (b, x, z, y, R, c) => { b.putar(x, z, [[R * .92, y], [R, y + R * .35], [R * .94, y + R * .8], [R * .62, y + R * 1.3], [R * .2, y + R * 1.62], [0, y + R * 1.8]], 18, c + ' cat'); b.tiang(x, y + R * 1.75, z, .04, .6, '#e8c14a emas'); b.bola(x, y + R * 1.75 + .65, z, .09, '#e8c14a emas'); };
/* bidang lengkung lancip di atas bukaan, menghadap +z */
const lancip = (b, x, y, z, w, h, c) => { const P = [[-w / 2, 0], [-w * .4, h * .5], [0, h], [w * .4, h * .5], [w / 2, 0]]; for (let i = 0; i < 4; i++) b.tri([x + P[i + 1][0], y + P[i + 1][1], z], [x + P[i][0], y + P[i][1], z], [x, y, z], c); };
/* deretan kelas berselasar: lt lantai, k petak */
function kelas(b, g, l, { w, d, lt, k, c, z = 0, lengkung, y0 = .3, h = 1.8, tl = 3.1 }) {
  const mu = z + d / 2, C = c + ' cat', q = w / k;
  ulang(lt, i => { const y = y0 + i * (tl + .1); b.box(0, y, z, w, tl, d, PT); b.box(0, y, z, w + .05, .95, d + .05, C);
    ulang(k, j => { const x = -w / 2 + (j + .5) * q; if (!i && j === (k >> 1)) pintu(b, g, x, y, mu + .04, 1.4, 2.2, c); else jendela(b, g, x, y + 1.05, mu + .04, q * .56, 1.1, '#ffffff'); if (lengkung) lancip(b, x, y + 2.3, mu + .07, q * .62, .62, C); });
    if (i) { b.box(0, y - .16, mu + .75, w + .1, .2, 1.6, '#d8d1c2 beton'); b.box(0, y + .85, mu + 1.45, w, .07, .08, C); for (let x = -w / 2 + .2; x < w / 2; x += .32) b.box(x, y, mu + 1.45, .04, .85, .04, C); } });
  const H = y0 + lt * (tl + .1); ulang(k + 1, j => { const x = -w / 2 + .15 + j * (w - .3) / k; b.box(x, y0, mu + 1.4, .24, H - y0, .24, PT); b.box(x, y0, mu + 1.4, .29, .8, .29, C); }); b.box(0, H - .22, mu + 1.4, w, .22, .16, C);
  return atapDaerah(b, l, { w, d: d + 1.7, z: z + .75, y: H, h }), H;
}
const gapura = (b, z, w, c) => { for (const s of [-1, 1]) { b.box(s * w / 2, 0, z, .42, 2.6, .42, PT); b.box(s * w / 2, 0, z, .48, .7, .48, c + ' cat'); } b.box(0, 2.6, z, w + .9, .5, .5, c + ' cat'); };
/* Balairung UGM: pilar tinggi berderet di muka dan atap bertumpuk; Aula Barat ITB: rangka lengkung, atap sirap bertumpang; rektorat UI: atap limas curam bertingkat */
function kampusTernama(b, g, n, w, d) {
  if (/gadjah mada|gajah mada|\bugm\b/i.test(n)) { b.box(0, .3, -.6, w, 5, d - 1.2, PT); pintu(b, g, 0, .3, d / 2 - 1.16, 1.8, 2.8, '#5a3a24'); for (const s of [-1, 1]) for (const y of [.9, 3.3]) jendela(b, g, s * 3, y, d / 2 - 1.16, 1.6, 1.4, '#ffffff'); ulang(8, i => { const x = -w / 2 + .5 + i * (w - 1) / 7; b.box(x, .3, d / 2 + .7, .4, 5, .4, '#f7f5ee plester'); b.box(x, .3, d / 2 + .7, .52, .5, .52, BT); }); b.box(0, 5.3, .2, w + .5, .4, d + 1.6, '#e9e3d2 plester'); b.atap({ z: 0, w, d, y: 5.7, h: 1.2, hip: .8, ov: .5, c: '#8a4b3a genteng', c2: '#7a4032 genteng' }); b.atap({ z: 0, w: w * .48, d: d * .5, y: 6.7, h: 1.4, hip: .9, ov: .3, c: '#8a4b3a genteng', c2: '#7a4032 genteng' }); return 8; }
  if (/teknologi bandung|\bitb\b/i.test(n)) { b.box(0, .3, -.2, w, 2.4, d - .4, '#8d8d86 batualam'); pintu(b, g, 0, .3, d / 2 - .36, 1.8, 2.2, '#5a3a24'); for (const s of [-1, 1]) for (const x of [1.9, 3.5]) jendela(b, g, s * x, 1.1, d / 2 - .36, 1, 1.2, '#7a4a2a'); ulang(5, i => { const x = -w / 2 + .3 + i * (w - .6) / 4; b.pipa([[x, .3, d / 2 + .7], [x, 2, d / 2 + .3], [x, 3.4, d / 2 - .8]], [.2, .17, .13], KY); }); let y = 2.7; for (const [W, D, h, o] of [[w, d, 1.7, .8], [w * .74, d * .62, 1.5, .5], [w * .46, d * .34, 1.7, .4]]) { b.atap({ w: W, d: D, y, h, ov: o, hip: .35, c: '#5a4a3e ijuk', c2: '#4d4036 ijuk', dinding: KY }); y += h * .72; } return 8; }
  if (/universitas indonesia\b(?! timur)/i.test(n)) { b.box(0, .3, 0, w * .86, 3, d * .9, '#a9553a bata'); kacaDepan(b, g, 0, .3, d * .45 + .03, 4, 2.4); let y = 3.3, W = w, D = d; ulang(4, i => { b.atap({ w: W, d: D, y, h: 1.3, hip: .95, ov: .3, baris: 3, c: '#a9553a genteng', c2: '#94472f genteng' }); y += .95; W *= .72; D *= .72; b.box(0, y - .1, 0, W * .8, .5, D * .8, '#cfe6ea kaca'); y += .3; }); return 8.4; }
  return 0;
}
M.sekolah = (b, g, r, ak, l0, n = '') => {
  const l = kepala(l0), t = jenjang(n), c = WARNA[t], w = 9.2, d = 5.2; alas(b, w, d, t === 'kampus' ? '#d9d4ca keramik' : undefined); const tiang = () => b.sub(3.7, 0, d / 2 + 1.7, 0, () => bendera(b, 0, 0), .7);
  if (t === 'kampus') {
    const H = kampusTernama(b, g, n, w, d); if (H) return { h: H, papan: [2.9, d / 2 + 1.2, 5], w: '#5a3a24' };
    b.box(0, .3, -.3, w, 7.4, d - .6, PT); for (const y of [.5, 3, 5.4]) { if (y < 1) kacaDepan(b, g, 0, .3, d / 2 - .56, 3.2, 2.5); for (const x of y < 1 ? [-3.4, 3.4] : [-3.4, -1.1, 1.1, 3.4]) g.box(x, y + .5, d / 2 - .57, 1.5, 1.5, .05, '#cfe6ea'); } for (const x of [-4.4, -2.3, 2.3, 4.4]) b.box(x, .3, d / 2 - .4, .36, 6.9, .5, '#e2dccb plester'); b.box(0, 2.9, d / 2 + .8, 4.4, .3, 2.6, c + ' cat'); for (const x of [-1.9, 1.9]) b.box(x, .3, d / 2 + 1.8, .3, 2.6, .3, PT); atapDaerah(b, l, { w, d: d - .6, z: -.3, y: 7.7, h: 1.9 }); pot(b, -4, d / 2 + 1.3, r); tiang(); return { h: 9.4, papan: [3.3, d / 2 + 2.14, 4.2], w: c };
  }
  if (t === 'perpus') { b.box(0, .3, -.3, w, 3.6, d - .6, '#efe3c8 plester'); pintu(b, g, 0, .3, d / 2 - .56, 1.6, 2.4, '#5a3a24'); for (const s of [-1, 1]) { kacaDepan(b, g, s * 2.9, .9, d / 2 - .56, 2.6, 1.9); ulang(12, i => b.box(s * 2.9 - 1.1 + i * .2, .95, d / 2 - .7, .15, .7 + (i % 3) * .1, .08, ['#b23a30', '#27508a', '#1f8a5b', '#c98a2a'][i % 4] + ' cat')); } for (const x of [-4, -1.6, 1.6, 4]) b.tiang(x, .3, d / 2 + .9, .15, 3.3, KY); atapDaerah(b, l, { w, d: d + .8, z: .3, y: 3.8, h: 2.1 }); return { h: 6, papan: [3.2, d / 2 + 1.1, 4.6], w: c }; }
  if (t === 'pesantren') { /* asrama berselasar, musala kecil berkubah di sisi, gapura */ b.sub(-1.5, 0, -.3, 0, () => kelas(b, ikut(b, g), l, { w: 6.2, d: 3.6, lt: 2, k: 3, c, lengkung: 1, h: 1.5 })); b.box(3.4, .3, .2, 2.6, 3, 3.4, '#f7f5ec plester'); b.box(3.4, .3, .2, 2.66, .7, 3.46, c + ' keramik'); b.box(3.4, 3.3, .2, 2.9, .25, 3.7, c + ' cat'); kubah(b, 3.4, .2, 3.5, 1.05, c); pintu(b, g, 3.4, .3, 1.94, 1.1, 2, c); lancip(b, 3.4, 2.4, 1.97, 1.4, .7, c + ' cat'); gapura(b, d / 2 + 2, 3.4, c); return { h: 7, papan: [2.62, d / 2 + 2.28, 3.8], w: c }; }
  if (t === 'smk') { /* bengkel praktik beratap lengkung di samping kelas */ b.sub(-1.6, 0, -.2, 0, () => kelas(b, ikut(b, g), l, { w: 6, d: 3.8, lt: 2, k: 3, c, h: 1.5 })); b.box(3.3, .3, -.3, 2.8, 2.9, 4.2, '#dfe3e6 plester'); g.box(3.3, .3, 1.83, 2.1, 2.2, .05, '#cfd6dc'); ulang(7, i => b.box(3.3, .45 + i * .3, 1.86, 2.1, .04, .04, '#8a8f94 logam')); b.kisi(1, 8, (i, j) => { const a = -1.571 + j / 8 * 3.142; return [3.3 + Math.sin(a) * 1.6, 3.15 + Math.cos(a) * .9, i ? -2.6 : 2.1]; }, () => ['#4a7fa0 seng', 1], { buka: 1 }); b.kisi(1, 8, (i, j) => { const a = 1.571 - j / 8 * 3.142; return [3.3 + Math.sin(a) * 1.58, 3.12 + Math.cos(a) * .9, i ? -2.6 : 2.1]; }, () => ['#6b8fa6 seng', .8], { buka: 1 }); tiang(); return { h: 7.4, papan: [3.15, d / 2 + .75, 4], w: c }; }
  if (t === 'sd') { kelas(b, g, l, { w, d: d - 1.4, z: -.6, lt: 1, k: 5, c, h: 2 }); tiang(); return { h: 5.8, papan: [3, d / 2 + .35, 4.8], w: c }; }
  kelas(b, g, l, { w, d: d - 1.2, z: -.6, lt: 2, k: t === 'sma' ? 4 : 5, c, lengkung: t === 'madrasah' }); if (t === 'madrasah') kubah(b, 0, d / 2 + .9, 6.7, .5, c); tiang(); return { h: 7.6, papan: [3.05, d / 2 + .55, 4.6], w: c };
};
/* sekolah utama desa: SD memakai deretan kelas khas SD negeri; jenjang lain ikut warna dan bentuknya */
{ const sd = LAYANAN.sekolah; LAYANAN.sekolah = (b, g, r, l, n = '') => { const t = jenjang(n), c = WARNA[t]; if (t === 'sd') return sd(b, g, r, l); const w = 18, d = 6; b.box(0, 0, .9, w + 1, .4, d + 3, '#c7bfae beton'); const lt = t === 'perpus' ? 1 : t === 'kampus' ? 3 : 2, H = kelas(b, g, l, { w, d: d - .6, lt, k: 7, c, y0: .4, h: 2.3, lengkung: ['madrasah', 'pesantren'].includes(t) }); if (['madrasah', 'pesantren'].includes(t)) for (const s of [-1, 1]) { b.box(s * 9.9, 0, 3, 1, 7.4, 1, PT); b.box(s * 9.9, 7.4, 3, 1.3, .2, 1.3, c + ' cat'); kubah(b, s * 9.9, 3, 7.6, .5, c); } b.box(0, 0, 9.4, 2, .3, 2, '#b9b2a4 beton'); b.sub(0, .3, 9.4, 0, () => bendera(b, 0, 0)); return { hw: w / 2 + .2, hd: d / 2 + .2, h: H + 2 }; }; }
/* TK tetap warna-warni, atapnya ikut daerah */
{ const tk = M.tk; M.tk = (b, g, r, ak, l, n) => { if (!l || !(['gadang', 'tongkonan', 'joglo', 'kebaya', 'sulah'].includes(l.budaya.gaya) || l.budaya.nama === 'bali')) return tk(b, g, r, ak, l, n); b.atap = o => { delete b.atap; atapDaerah(b, l, { ...o, dinding: '#bfe3f4' }); }; try { return tk(b, g, r, ak, l, n); } finally { delete b.atap; } }; }
