// Menyusun satu desa 3D dari kode wilayahnya. Kode yang sama selalu menghasilkan desa yang sama.
import * as T from '../vendor/three.js';
import { Pahat, rumahWarga, rumahMilik, rumahAdat, LAYANAN, gapura, mobil, hutan, wujud } from './bangunan.js';
import { bahan, bahanCahaya, bahanDaun, bahanTanah, warnaTanah, petakDaun, bongkar } from './bahan.js';
import { acak } from './data.js';
const ringan = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const SEL = 100; // setengah lebar satu desa; desa tetangga menempel tepat di tepinya
export const halus = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const WARNA = { pesisir: ['#7fb356', '#94bf62', '#6aa24b'], kota: ['#86ab62', '#93b56c', '#769c55'], pegunungan: ['#5f9f4a', '#74ae55', '#4e8c40'], sabana: ['#c9b566', '#d6c274', '#b3a357'], sungai: ['#5c9a48', '#6ea854', '#4b873c'], persawahan: ['#79b04e', '#8dbd59', '#689f43'] };
export const derau = (x, z) => Math.sin(x * .031 + 1.3) * Math.cos(z * .027 - .6) + .5 * Math.sin(x * .067 - z * .053 + 2) + .25 * Math.sin(x * .13 + z * .11);

export function perahuGeo(b, c) { c = c + ' cat'; const f = (q, m) => (i, j) => { const t = i / 16 * 2 - 1, v = Math.abs(j - 4) / 4, l = (1 - Math.pow(Math.abs(t), 2.6)) * .86 * q, y = .32 + Math.pow(Math.abs(t), 2.6) * 1.05; return [t * 3.7 * (.9 + v * .1), y * v * v * (.98 + .02 * q) + (1 - v * v) * (.02 + Math.pow(Math.abs(t), 4) * .6 + m), (j - 4 > 0 ? 1 : -1) * l * Math.pow(v, .55)]; }; b.kisi(16, 8, f(1, 0), (i, j) => [Math.abs(j - 4) > 3.2 ? '#f7f0df cat' : c, 1], { buka: 1 }); const d = f(.93, .05); b.kisi(16, 8, (i, j) => d(16 - i, j), '#b98a5c kayu', { buka: 1 });
  for (const s of [-1, 1]) { const t = []; for (let i = 0; i <= 12; i++) { const p = f(1, 0)(i / 12 * 16, 4 + s * 4); t.push([p[0], p[1] + .02, p[2]]); } b.pipa(t, .045, '#8a5a34 kayu', 6); } for (const x of [-1.9, -.5, .9, 2.1]) b.empuk(x, .3, 0, .34, .05, 1.36 - Math.abs(x) * .14, '#a5784c kayu', .015); for (const x of [-1.4, 1.4]) b.pipa([[x, .1, -2.75], [x, .5, -1.9], [x, .62, 0], [x, .5, 1.9], [x, .1, 2.75]], .05, '#e8dcc3 kayu', 7); for (const s of [-1, 1]) b.pipa([[-2.9, .24, s * 2.75], [-2.3, .06, s * 2.75], [2.3, .06, s * 2.75], [2.9, .26, s * 2.75]], .09, '#e8c53a cat', 8); b.empuk(-3.05, .75, 0, .3, .42, .26, '#26262a cat', .06); b.batang([-3.05, .8, 0], [-3.3, -.35, 0], .035, '#c9ced2'); }
/* tet = desa tetangga {b,t,u,s} (barat, timur, utara, selatan) atau null; lv = tingkat rumah pemain (-1 = rumah singgah) */
export function bangunDesa(l, tet = {}, lv = -1) {
  const r = acak(l.kode), grup = new T.Group(), b = new Pahat(), g = new Pahat(), kolider = [], tempat = [], papan = [], isi = [], lampu = [], cermin = r() > .5 ? -1 : 1;
  const M = x => x * cermin, laut = l.pesisir, zAir = laut ? 56 : 60, sebutan = `${l.sebut} ${l.desa}`;
  const kotak = (x, z, hw, hd, h, ry = 0) => { const q = Math.abs(Math.sin(ry)) > .5; kolider.push({ x, z, hw: q ? hd : hw, hd: q ? hw : hd, h }); };
  // taruh bangunan: f mengembalikan ukuran tabrakan lokal; menghadap ry (0 = selatan)
  function taruh(x, z, ry, f, o = {}) {
    x = M(x); if (cermin < 0) ry = -ry; b.set(x, 0, z, ry); g.set(x, 0, z, ry);
    const u = f(), c = Math.cos(ry), s = Math.sin(ry), px = (a, d) => [x + a * c + d * s, z - a * s + d * c], [kx, kz] = px(u.dx || 0, u.dz || 0); kotak(kx, kz, u.hw, u.hd, u.h, ry); if (u.lain) { const [a, d, w, h] = u.lain, [lx, lz] = px(a, d); kotak(lx, lz, w, w, h); }
    const q = Math.abs(s) > .5; isi.push([x, z, q ? (o.d || 6) + 2 : (o.w || 6) + 1.5, q ? (o.w || 6) + 1.5 : (o.d || 6) + 2]);
    if (o.id) { const [a, d] = px(o.ox || 0, o.jauh || 6); tempat.push({ id: o.id, nama: o.nama, x: a, z: d, bx: x, bz: z, r: o.r || 3.2, warna: o.warna || '#d8202a', ket: o.ket || o.nama }); }
    if (o.papan) { const [a, d] = px(o.papan[3] || 0, o.papan[1]); papan.push({ t: o.papan[0], x: a, y: o.papan[2], z: d, ry, w: o.papan[4] || 5, bg: o.warna || '#d8202a' }); }
  }
  const layan = (n, x, z, ry, o) => taruh(x, z, ry, () => LAYANAN[n](b, g, r, l), o), S = 0, U = Math.PI, B = -Math.PI / 2, TT = Math.PI / 2;
  const nm = l.budaya.nama, ibu = ['Sri', 'Yanti', 'Ani', 'Dewi', 'Ina', 'Rina', 'Mama Yos'][Math.floor(r() * (nm === 'papua' || nm === 'timur' ? 7 : 6))], tempatIbadah = { masjid: 'Masjid', gereja: 'Gereja', pura: 'Pura' }[l.budaya.ibadah];

  // ---- jalan ----
  const aspal = '#6f747a', gang = l.kota ? '#a3a49e beton' : '#b99f78 tanah';
  const jalan = (x, z, w, d, c, y = .04) => { b.set(0, 0, 0); const nx = Math.ceil(w / 8), nz = Math.ceil(d / 8); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = x - w / 2 + i * w / nx, x1 = x0 + w / nx, z0 = z - d / 2 + j * d / nz, z1 = z0 + d / nz; b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, .95 + r() * .07); } };
  jalan(0, 0, 200, 7, aspal, .05); for (let x = -97; x < 100; x += 6) jalan(x, 0, 2.6, .16, '#e9e6d8 aspal', .06); for (const s of [-1, 1]) jalan(0, s * 3.9, 200, .7, '#b9b2a4', .06);
  for (const z of [-36, 36]) jalan(0, z, 180, 4.6, gang, .035); for (const x of [-50, 50]) jalan(x, 0, 4.6, 76, gang, .03); jalan(0, 9, 4.6, laut ? 90 : 96, gang, .032); if (tet.u) jalan(0, -69, 4.6, 62, gang, .032); if (tet.s) jalan(0, 98.6, 4.6, 2.8, gang, .032);

  // ---- bangunan umum ----
  taruh(-25, -19, S, () => rumahAdat(b, g, l.budaya.gaya, r), { w: 24, d: 14, id: 'balai', nama: 'Balai ' + l.sebut, jauh: 9.5, r: 4, ket: `Balai ${l.sebut} bergaya ${l.budaya.rumah}` });
  papan.push({ t: `BALAI ${sebutan}`, x: M(-25), y: 1.5, z: -5.2, ry: 0, w: 8.4, bg: '#1d6b45', kaki: 1 });
  layan('ronda', -7, -8, S, { w: 4, d: 3, id: 'ronda', nama: 'Pos ronda', jauh: 3.2, warna: '#7a5bbf', papan: ['POS RONDA', 1.95, 2.75, 0, 2.6] });
  layan('warung', -39, 10.5, U, { w: 8, d: 7, id: 'warung', nama: `Warung ${ibu.startsWith('Mama') ? ibu : 'Bu ' + ibu}`, jauh: 6, warna: '#d8202a', papan: [`WARUNG ${ibu.startsWith('Mama') ? ibu : 'BU ' + ibu}`, 3.75, 3, 0, 6] });
  layan('pasar', -20, 12, U, { w: 20, d: 11, id: 'pasar', nama: 'Pasar desa', jauh: 7, r: 4.5, warna: '#e07a1f', papan: [`PASAR ${l.desa}`, 5.3, 2.75, 0, 5.6] });
  layan(l.budaya.ibadah, 16, l.budaya.ibadah === 'gereja' ? 15 : 14.5, U, { w: 18, d: 15, id: 'ibadah', nama: tempatIbadah, jauh: 9.6, warna: '#1f8a5b' });
  layan('sekolah', 37, 17, U, { w: 18, d: 9, id: 'sekolah', nama: 'Sekolah dasar', jauh: 7.4, ox: 4, warna: '#c23b2c', papan: [`SD NEGERI ${l.desa}`, 5.4, 4.05, 0, 8.4] });
  const luar = [['puskesmas', { w: 13, d: 9, id: 'puskesmas', nama: 'Puskesmas', jauh: 7.4, warna: '#25a58a', papan: ['PUSKESMAS ' + l.kec, 6.3, 3.62, 0, 7] }], ['panggung', { w: 12, d: 9, id: 'seni', nama: 'Panggung seni', jauh: 7.4, r: 4, warna: '#b0245c', papan: [`SANGGAR ${l.budaya.seni}`, 5, 5.35, 0, 8] }], ['terminal', { w: 14, d: 9, id: 'terminal', nama: 'Terminal', jauh: 6, r: 4, warna: '#2f7fc4', papan: ['TERMINAL ' + l.kec, -.55, 3.75, 0, 7] }]];
  luar.sort(() => r() - .5); [[-61, -16, TT], [61, -16, B], [61, 15, B]].forEach(([x, z, ry], i) => layan(luar[i][0], x, z, ry, luar[i][1]));
  layan('toko', -76, 13, U, { w: 15, d: 9, id: 'toko', nama: 'Pertokoan', jauh: 7, r: 4, warna: '#b0245c', papan: ['BAJU  PERABOT  BANGUNAN', 3.62, 3.35, 0, 11] });
  layan('dealer', 76, 12.5, U, { w: 15, d: 10, id: 'dealer', nama: 'Dealer kendaraan', jauh: 6.6, r: 4, warna: '#2f7fc4', papan: ['DEALER NUSANTARA', 3.98, 3.75, 0, 5] });
  const bc = l.gunung && l.gunung.km < 20; layan('basecamp', -73, -48, S, { w: 11, d: 10, id: 'gunung', nama: bc ? `Basecamp Gunung ${l.gunung.n}` : 'Pos hutan dan bukit', jauh: 4.4, r: 3.6, warna: '#3f6b4a' }); papan.push({ t: bc ? `PENDAKIAN|GUNUNG ${l.gunung.n}` : 'JELAJAH HUTAN|DAN BUKIT', x: M(-67), y: 1.5, z: -42, ry: 0, w: 4.6, bg: '#3f6b4a', kaki: 1 });
  layan('kandang', -26, -46, S, { w: 9, d: 7, id: 'kandang', nama: 'Kandang ayam', jauh: 4.6, warna: '#c98a2a' });

  // ---- rumah warga ----
  const rumah = [], rw = (x, z, ry, o) => { taruh(x, z, ry, () => rumahWarga(b, g, r, { panggung: ['melayu', 'bugis', 'dayak'].includes(nm) && !l.kota && r() > .45, kayu: nm === 'papua' || nm === 'dayak', ...o }), { w: 10, d: 10 }); rumah.push({ n: rumah.length, x: M(x) + Math.sin(cermin < 0 ? -ry : ry) * 6.6, z: z + Math.cos(ry) * 6.6 }); };
  taruh(-11, -45, S, () => rumahMilik(b, g, acak(l.kode + 'r'), lv < 0 ? 1 : lv), { w: 11, d: 10, id: 'rumah', nama: lv < 0 ? 'Rumah singgah' : 'Rumahmu', jauh: 6.2, warna: '#d8202a', papan: [lv < 0 ? 'RUMAH SINGGAH' : 'RUMAH SAYA', 5.35, 2.85, 0, 3.4] });
  for (const x of [-41, -29, -15]) rw(x, 27 + r(), S); for (const x of [14, 27, 40]) rw(x, 27.5 + r() * .5, S);
  for (const x of [-42, -57]) rw(x + r() * 2, -46 - r(), S); for (const x of [-74, -60, -40, -26, -12, 13, 28, 42, 60, 75]) if (r() > .12) rw(x + r() * 2, 45 + r() * .6, U);
  rw(-61, 12, TT); rw(-61, 26, TT); rw(-78, -14, TT);  rw(78, -16, B); rw(61, 28, B); if (r() > .3) rw(60, -29, B);

  // ---- lapangan ----
  const lap = { x: M(25), z: -19, hw: 18, hd: 11.5 }; jalan(lap.x, lap.z, 38, 25, '#6fa646 rumput', .03);
  for (let i = 0; i < 6; i++) jalan(lap.x - 15 + i * 6, lap.z, 3, 23, '#82b858 rumput', .04);
  const garis = (x, z, w, d) => jalan(lap.x + x, lap.z + z, w, d, '#ffffff rumput', .055); garis(0, -11.5, 36, .16); garis(0, 11.5, 36, .16); garis(-18, 0, .16, 23); garis(18, 0, .16, 23); garis(0, 0, .16, 23);
  for (const s of [-1, 1]) { garis(s * 13.5, 0, .16, 11); garis(s * 15.7, -5.5, 4.5, .16); garis(s * 15.7, 5.5, 4.5, .16); b.set(lap.x + s * 18, 0, lap.z); for (const z of [-2.4, 2.4]) b.box(0, 0, z, .14, 2.2, .14, '#fff'); b.box(0, 2.1, 0, .14, .14, 4.9, '#fff'); for (let i = -4; i <= 4; i++) b.box(s * .9, 0, i * .58, .03, 1.9, .03, '#e8e8e8'); for (let i = 0; i < 5; i++) b.box(s * .9, i * .45, 0, .03, .03, 4.8, '#e8e8e8'); }
  b.set(0, 0, 0); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, e = (i + 1) / 24 * 6.283, P = (q, R) => [lap.x + Math.cos(q) * R, .06, lap.z - Math.sin(q) * R]; b.quad(P(a, 3), P(e, 3), P(e, 2.85), P(a, 2.85), '#fff', 1); b.quad(P(a, 2.85), P(e, 2.85), P(e, 3), P(a, 3), '#fff', 1); }
  isi.push([lap.x, lap.z, 41, 27]); tempat.push({ id: 'bola', nama: 'Lapangan bola', x: lap.x, z: -5.4, bx: lap.x, bz: lap.z, r: 4, warna: '#2f9e5a', ket: 'Lapangan bola' });

  // ---- kebun pemain + sawah ----
  const petak = [], bx = 13; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = M(bx + i * 6.4), z = -45 - j * 6; petak.push({ x, z }); b.set(x, 0, z); b.box(0, 0, 0, 5.4, .22, 4.8, '#8a5f3c tanah', '#7a4f30 tanah'); for (const s of [-1, 1]) { b.box(s * 2.7, 0, 0, .3, .34, 5, '#94683f'); b.box(0, 0, s * 2.4, 5.6, .34, .3, '#94683f'); } }
  isi.push([M(21), -51, 34, 22]); tempat.push({ id: 'kebun', nama: 'Kebunmu', x: M(9), z: -41, bx: M(22), bz: -51, r: 3, warna: '#4f8f2f', ket: 'Kebunmu' }); papan.push({ t: 'KEBUN SAYA', x: M(9.2), y: 1.5, z: -42.6, ry: 0, w: 3.2, bg: '#4f8f2f', kaki: 1 });
  const padi = []; const basah = ['persawahan', 'pegunungan', 'pesisir'].includes(l.alam) && nm !== 'papua';
  if (l.alam !== 'kota' && l.alam !== 'sabana') for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const w = 12.2, d = 9, x = M(46.6 + i * 12.6), z = -44 - j * 9.3, y = 0; if (x * cermin < 40) continue; b.set(x, y, z); const mud = r() > .5; b.box(0, -3, 0, w + .5, 3.28, d + .5, '#7a6238 tanah', '#7f9a44 rumput'); b.box(0, 0, 0, w - .5, .32, d - .5, '#7a6238 tanah', basah ? (mud ? '#6d7f78 kaca' : '#66724a kaca') : '#8a6a3c tanah'); const tua = r() > .55; for (let a = 0; a < 15; a++) for (let c = 0; c < 8; c++) if (!ringan || (a + c) % 2) padi.push([x - w / 2 + .9 + a * .82 + (r() - .5) * .2, y + .3, z - d / 2 + .9 + c * 1.02 + (r() - .5) * .2, tua ? 1 : 0, .7 + r() * .5]); }
  if (l.alam !== 'kota' && l.alam !== 'sabana') { isi.push([M(80), -80, 82, 86]); }

  // ---- air, pantai, dermaga ----
  const dmX = tet.s ? M(-17) : 0; b.set(dmX, 0, 0); for (let i = 0; i < 12; i++) b.box(0, .5, zAir - 6 + i * 1.7, 3.2, .16, 1.55, i % 2 ? '#a5784c' : '#94683f'); for (let i = 0; i < 6; i++) for (const s of [-1.6, 1.6]) b.box(s, -1.5, zAir - 6 + i * 3.6, .22, 3.1, .22, '#6f4a30'); b.box(0, .2, zAir - 7.4, 3, .16, 1.2, '#94683f');
  tempat.push({ id: 'pancing', nama: laut ? 'Dermaga penyeberangan' : 'Tepian pancing', x: dmX, z: zAir + 11, bx: dmX, bz: zAir + 9, r: 3.4, warna: '#2374ab', ket: '' });
  if (tet.s) { b.set(0, 0, 0); for (let i = 0; i < 22; i++) b.box(0, .4, 54.6 + i * 2, 5, .26, 1.96, i % 2 ? '#b9b2a4' : '#aea797'); for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) b.box(s * 2.5, .5, 54 + i * 4, .25, 1.25, .25, '#d8202a'); b.box(s * 2.5, 1.6, 76, .16, .14, 44.4, '#f7f5ec'); b.box(s * 2.5, 1.1, 76, .1, .1, 44.4, '#f7f5ec'); for (let i = 0; i < 4; i++) b.box(s * 2, -5, 60 + i * 11, .8, 5.5, .8, '#8d8d86'); } b.quad([-2.5, .04, 53.6], [2.5, .04, 53.6], [2.5, .66, 53.6], [-2.5, .66, 53.6], '#aea797'); }
  const perahu = (x, z, ry, c) => { b.set(M(x), -.25, z, ry); perahuGeo(b, c); }; perahu(tet.s ? -8 : 8, zAir + 7, .3, '#2f7fc4'); perahu(-28, zAir + 9, -.4, '#d8202a'); perahu(21, zAir + 15, 1.1, '#2f9e5a'); perahu(-40, zAir + 24, .2, '#ffc93c');

  // ---- gapura, lampu jalan, tiang listrik, kendaraan parkir ----
  for (const s of [-1, 1]) { b.set(s * 84, 0, 0, Math.PI / 2); gapura(b, l.budaya.gaya); kotak(s * 84, 5, .9, 1, 5); kotak(s * 84, -5, .9, 1, 5); if (l.budaya.gaya !== 'bali') { papan.push({ t: `SELAMAT DATANG|DI ${sebutan}`, x: s * 84.4, y: 5.45, z: 0, ry: s * Math.PI / 2, w: 8.2, bg: '#f7f5ec', fg: '#b3161f' }); const t = s > 0 ? tet.t : tet.b; papan.push({ t: t ? `KE ${t.sebut}|${t.desa}` : 'UJUNG JALAN', x: s * 83.6, y: 5.45, z: 0, ry: -s * Math.PI / 2, w: 8.2, bg: '#1d6b45' }); } else papan.push({ t: `${sebutan}`, x: s * 80, y: 1.5, z: 6.4, ry: -s * Math.PI / 2, w: 6, bg: '#b5653f', kaki: 1 }); }
  for (let x = -72; x <= 72; x += 24) { const z = x % 48 ? 4.9 : -4.9, s = -Math.sign(z); b.set(x, 0, z); b.tiang(0, 0, 0, .1, 5, '#5c6670'); b.batang([0, 4.9, 0], [0, 5.3, s * 1.6], .07, '#5c6670'); g.set(x, 0, z); g.box(0, 5.12, s * 1.6, .35, .14, .7, '#ffe9a8'); lampu.push([x, z + s * 1.6]); }
  for (const z of [-33, 39]) for (let x = -70; x <= 80; x += 25) { b.set(x, 0, z); b.tiang(0, 0, 0, .13, 7, '#8d8a80'); b.box(0, 6.4, 0, .1, .12, 1.6, '#8d8a80'); g.set(x, 0, z); g.box(0, 4.6, z < 0 ? -.3 : -.3, .3, .3, .3, '#ffe9a8'); lampu.push([x, z]); if (x < 80) for (const k of [-.7, .7]) { let p = [0, 6.55, k]; b.set(x, 0, z); for (let i = 1; i <= 5; i++) { const t = i / 5, q = [t * 25, 6.55 - Math.sin(t * Math.PI) * 1.1, k]; b.batang(p, q, .025, '#2a2a2e'); p = q; } } }
  b.set(M(66), 0, -6.8); g.set(M(66), 0, -6.8); mobil(b, g, 0, 0, '#f27a3c'); kotak(M(66), -6.8, 2.6, 1.1, 2.4);
  if (tet.u) papan.push({ t: `UTARA: ${tet.u.sebut}|${tet.u.desa}`, x: 5.6, y: 1.5, z: -86, ry: 0, w: 5.2, bg: '#1d6b45', kaki: 1 }); if (tet.s) papan.push({ t: `JEMBATAN KE|${tet.s.desa}`, x: 5.4, y: 1.5, z: 51, ry: Math.PI, w: 4.8, bg: '#1d6b45', kaki: 1 });
  // ---- permukaan tanah ----
  const W = WARNA[l.alam], N = ringan ? 66 : 100, tg = new T.PlaneGeometry(200, 200, N, N); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position, tc = [], tw = [], kol = new T.Color(), pasir = new T.Color('#f0dba6'), lumpur = new T.Color('#b59b6c'), W3 = W.map(c => new T.Color(c));
  // di tepi barat/timur profil air dicampur dengan milik tetangga supaya garis pantai menyambung
  const bobot = x => { const o = laut ? 1 : 0, n = x < 0 ? tet.b : tet.t; return o + ((n ? (n.pesisir ? 1 : 0) : o) - o) * .5 * halus(60, 100, Math.abs(x)); };
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), n = derau(x, z), w = bobot(x), s = halus(59, 66, z) * (1 - halus(90, 97, z)) * 4, m = halus(53, 68, z) * 5; tp.setY(i, -.02 - s * (1 - w) - m * w);
    kol.copy(W3[0]).lerp(n > 0 ? W3[1] : W3[2], Math.min(1, Math.abs(n))); const ps = w * halus(45, 51, z + n * 1.6), lp = (1 - w) * halus(56, 61, z) * (1 - halus(94, 99, z)), ax = Math.abs(x), az = Math.abs(z), dj = Math.min(Math.max(0, az - 4.2), ax < 92 ? Math.abs(az - 36) - 2.2 : 9, az < 39 ? Math.abs(ax - 50) - 2.2 : 9, z > -100 && z < 56 ? ax - 2.2 : 9), tp2 = Math.max(0, 1 - Math.max(0, dj) / 2.6) * (.45 + n * .3), u = Math.max(ps, lp, Math.min(1, tp2)); kol.lerp(laut && ps > lp ? pasir : lumpur, u); kol.offsetHSL(0, 0, (r() - .5) * .02); tc.push(kol.r, kol.g, kol.b); tw.push(u); }
  warnaTanah(tg, tc, tw); tg.computeVertexNormals(); const tanah = new T.Mesh(tg, laut ? bahanTanah.pasir : bahanTanah.tanah); tanah.receiveShadow = true; grup.add(tanah);

  // ---- pohon & tanaman (instanced) ----
  const kosong = (x, z, k) => { if (Math.abs(z) < 5.5 + k || (Math.abs(Math.abs(z) - 36) < 3.4 + k && Math.abs(x) < 92) || (Math.abs(Math.abs(x) - 50) < 3.4 + k && Math.abs(z) < 40) || (Math.abs(x) < 3.6 + k)) return false; return !isi.some(([a, c, w, d]) => Math.abs(x - a) < w / 2 + k && Math.abs(z - c) < d / 2 + k); };
  const jenis = { pesisir: ['kelapa', 'kelapa', 'kelapa', 'pisang', 'rindang'], kota: ['rindang', 'rindang', 'kelapa', 'pisang'], pegunungan: ['pinus', 'pinus', 'bambu', 'rindang', 'pisang'], sabana: ['lontar', 'lontar', 'rindang', 'kelapa'], sungai: ['rindang', 'rindang', 'bambu', 'kelapa', 'pisang'], persawahan: ['kelapa', 'pisang', 'rindang', 'bambu', 'kelapa'] }[l.alam], daftar = {}, detail = [];
  const tanam = (x, z, j, y = 0) => { (daftar[j] ||= []).push([x, y, z, .8 + r() * .5, r() * 6.28]); kolider.push({ x, z, rr: j === 'bambu' ? .8 : .4, h: 3 }); };
  isi.push([M(-11), -29, 20, 14]);
  for (let i = 0, n = 0; i < 900 && n < (l.alam === 'kota' ? 70 : 105); i++) { const x = (r() - .5) * 194, z = -97 + r() * 148; if (kosong(x, z, 1.6)) { tanam(x, z, jenis[Math.floor(r() * jenis.length)]); isi.push([x, z, 3, 3]); n++; } }
  const ob = new T.Object3D(); for (const j in daftar) hutan(j, daftar[j], grup);
  const rumpun = (petak, w, h, lb) => { const q = new Pahat(); for (let i = 0; i < (ringan ? 2 : 3); i++) { const a = i * (ringan ? 1.57 : 1.05), s = Math.sin(a), k = Math.cos(a); q.lembar([s * .04, -.03, k * .04], [s * .1, h, k * .1], lb, [k, 0, -s], petakDaun(petak), w, [0, -1.4, 0]); } return q.geo(); };
  const isiInst = (geo, arr, f) => { if (!arr.length) return; const im = new T.InstancedMesh(geo, bahanDaun, arr.length); arr.forEach((a, i) => { f(a); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.receiveShadow = true; grup.add(im); detail.push(im); };
  for (const tua of [0, 1]) isiInst(tua ? rumpun(5, '#f5e2a0', .95, .95) : rumpun(4, '#cfe8a0', .8, .9), padi.filter(p => p[3] === tua), p => { ob.position.set(p[0], p[1], p[2]); ob.rotation.set(0, p[4] * 9, 0); ob.scale.setScalar(p[4] * 1.25); });
  const rumput = []; for (let i = 0; i < 2600 && rumput.length < (ringan ? 700 : 2200); i++) { const x = (r() - .5) * 198, z = -99 + r() * 150; if (kosong(x, z, .3)) rumput.push([x, z, .5 + r() * .8]); } const wr = '#' + new T.Color(W[1]).lerp(new T.Color('#ffffff'), .45).getHexString(), letak = p => { ob.position.set(p[0], 0, p[1]); ob.rotation.set(0, p[2] * 20, 0); ob.scale.setScalar(p[2]); }; isiInst(rumpun(4, wr, .5, .85), rumput.filter((p, i) => i % 9), letak); isiInst(rumpun(7, ['#fff3c4', '#f4c9d8', '#ffffff', '#ffd6a0'][r() * 4 | 0], .55, .7), rumput.filter((p, i) => i % 9 === 0), letak);

  // ---- gabung geometri diam ----
  for (const p of papan) { const h = p.w / 4 * (p.w > 5 ? .8 : 1); b.set(p.x, p.y, p.z, p.ry); b.box(0, 0, -.03, p.w, h, .1, '#8a5f3e'); }
  for (const p of papan) if (p.kaki) { b.set(p.x, 0, p.z, p.ry); for (const s of [-1, 1]) b.box(s * (p.w / 2 - .3), 0, -.1, .16, p.y + .5, .12, '#7d4e2d'); }
  wujud(b, grup, true, 50); const cahaya = new T.Mesh(g.geo(), bahanCahaya); grup.add(cahaya);
  // papan nama: satu atlas
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.ceil(Math.min(32, papan.length) / 2) * 128; const c2 = cv.getContext('2d'), P = [], UV = [], NN = [], th = 128; c2.textAlign = 'center'; c2.textBaseline = 'middle';
  papan.slice(0, 32).forEach((p, i) => { const u = (i % 2) * 512, v = (i >> 1) * th; c2.fillStyle = p.bg; c2.fillRect(u, v, 512, th); c2.strokeStyle = p.fg || '#fff6df'; c2.lineWidth = 6; c2.strokeRect(u + 9, v + 9, 494, th - 18); c2.fillStyle = p.fg || '#fff6df'; const bs = p.t.toUpperCase().split('|'); bs.forEach((t, k) => { let s = bs.length > 1 ? 40 : 54; do c2.font = `${s}px "Titan One", "Arial Black", sans-serif`; while (c2.measureText(t).width > 462 && (s -= 2) > 14); c2.fillText(t, u + 256, v + th / 2 + (k - (bs.length - 1) / 2) * 46 + 3); });
    const h = p.w / 4 * (p.w > 5 ? .8 : 1), c = Math.cos(p.ry), s = Math.sin(p.ry), q = (a, y) => [p.x + a * c + s * .06, p.y + y, p.z - a * s + c * .06], A = q(-p.w / 2, 0), B2 = q(p.w / 2, 0), C = q(p.w / 2, h), D = q(-p.w / 2, h), U0 = u / 1024, U1 = (u + 512) / 1024, V1 = 1 - v / cv.height, V0 = 1 - (v + th) / cv.height; for (const [a, e] of [[A, [U0, V0]], [B2, [U1, V0]], [C, [U1, V1]], [A, [U0, V0]], [C, [U1, V1]], [D, [U0, V1]]]) { P.push(...a); UV.push(...e); NN.push(s, 0, c); } });
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); pg.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const pn = new T.Mesh(pg, new T.MeshStandardMaterial({ map: tx, roughness: .38 })); pn.receiveShadow = true; grup.add(pn);
  // genangan cahaya lampu
  const lc = document.createElement('canvas'); lc.width = lc.height = 64; const lx = lc.getContext('2d'), gr = lx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#b98236'); gr.addColorStop(.3, '#7d5520'); gr.addColorStop(.65, '#2c1c08'); gr.addColorStop(1, '#000'); lx.fillStyle = gr; lx.fillRect(0, 0, 64, 64); const lm = new T.InstancedMesh(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(lc), { colorSpace: T.SRGBColorSpace }), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }), lampu.length); lampu.forEach(([x, z], i) => { ob.position.set(x, .12, z); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); ob.updateMatrix(); lm.setMatrixAt(i, ob.matrix); }); grup.add(lm);

  const simpul = []; for (const x of [-72, -50, -34, -18, 0, 18, 34, 50, 72]) for (const z of [-36, 0, 36]) simpul.push({ x, z: z === 0 ? (r() > .5 ? 4.2 : -4.2) : z });
  return { l, tet, grup, kolider, tempat, petak, lap, simpul, rumah, detail, dmX, zAir, jenis: 'desa',
    // batas jalan: tepi yang punya tetangga terbuka, sungai hanya lewat jembatan
    batas(p) { if (!tet.b) p.x = Math.max(p.x, -97); if (!tet.t) p.x = Math.min(p.x, 97); if (!tet.u) p.z = Math.max(p.z, -97); const bibir = zAir - 2.6; if (p.z > bibir && (laut || p.z < 97)) { if (tet.s && Math.abs(p.x) < 2.7) { if (p.z > 54) p.x = Math.max(-1.9, Math.min(1.9, p.x)); } else if (Math.abs(p.x - dmX) < 1.9 && p.z < zAir + 20) { p.x = Math.max(dmX - 1.2, Math.min(dmX + 1.2, p.x)); p.z = Math.min(p.z, zAir + 13); } else p.z = p.z > 88 && !laut ? 97 : bibir; } if (!tet.s) p.z = Math.min(p.z, 97); },
    tinggi(p) { if (tet.s && Math.abs(p.x) < 2.6 && p.z > 53.6 && p.z < 98.6) return .66; if (p.z > zAir - 7.6 && p.z < zAir + 15 && Math.abs(p.x - dmX) < 1.75) return p.z > zAir - 6.8 ? .66 : .36; return petak.some(q => Math.abs(q.x - p.x) < 2.8 && Math.abs(q.z - p.z) < 2.6) ? .22 : 0; }, laut, cermin, lampu: lm, titikLampu: lampu, bangunan: isi.filter(q => q[2] !== 3 && q[1] !== -29), cari: id => tempat.find(t => t.id === id),
    buang() { bongkar(grup); } };
}
