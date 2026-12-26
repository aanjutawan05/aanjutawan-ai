// Menyusun satu desa 3D dari kode wilayahnya. Kode yang sama selalu menghasilkan desa yang sama.
import * as T from '../vendor/three.js';
import { Pahat, rumahWarga, rumahAdat, LAYANAN, gapura, mobil, POHON } from './bangunan.js';
import { acak } from './data.js';
const ringan = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const BATAS = { x: 90, z0: -84, z1: 57 };
export const bahan = new T.MeshLambertMaterial({ vertexColors: true });
export const bahanCahaya = new T.MeshBasicMaterial({ vertexColors: true });
const WARNA = { pesisir: ['#7fb356', '#94bf62', '#6aa24b'], kota: ['#86ab62', '#93b56c', '#769c55'], pegunungan: ['#5f9f4a', '#74ae55', '#4e8c40'], sabana: ['#c9b566', '#d6c274', '#b3a357'], sungai: ['#5c9a48', '#6ea854', '#4b873c'], persawahan: ['#79b04e', '#8dbd59', '#689f43'] };
const derau = (x, z) => Math.sin(x * .031 + 1.3) * Math.cos(z * .027 - .6) + .5 * Math.sin(x * .067 - z * .053 + 2) + .25 * Math.sin(x * .13 + z * .11);

export function bangunDesa(l) {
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
  const aspal = '#6f747a', gang = l.kota ? '#8b8f94' : '#b99f78';
  const jalan = (x, z, w, d, c, y = .04) => { b.set(0, 0, 0); const nx = Math.ceil(w / 8), nz = Math.ceil(d / 8); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = x - w / 2 + i * w / nx, x1 = x0 + w / nx, z0 = z - d / 2 + j * d / nz, z1 = z0 + d / nz; b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, .95 + r() * .07); } };
  jalan(0, 0, 230, 7, aspal, .05); for (let x = -112; x < 112; x += 6) jalan(x, 0, 2.6, .22, '#f4f1e4', .07); for (const s of [-1, 1]) jalan(0, s * 3.9, 230, .7, '#b9b2a4', .06);
  for (const z of [-36, 36]) jalan(0, z, 180, 4.6, gang, .035); for (const x of [-50, 50]) jalan(x, 0, 4.6, 76, gang, .03); jalan(0, 9, 4.6, laut ? 90 : 96, gang, .032);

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
  layan('kandang', -26, -46, S, { w: 9, d: 7, id: 'kandang', nama: 'Kandang ayam', jauh: 4.6, warna: '#c98a2a' });

  // ---- rumah warga ----
  const rumah = [], rw = (x, z, ry, o) => { taruh(x, z, ry, () => rumahWarga(b, g, r, { panggung: ['melayu', 'bugis', 'dayak'].includes(nm) && !l.kota && r() > .45, kayu: nm === 'papua' || nm === 'dayak', ...o }), { w: 10, d: 10 }); rumah.push({ x: M(x) + Math.sin(cermin < 0 ? -ry : ry) * 6.6, z: z + Math.cos(ry) * 6.6 }); };
  taruh(-11, -45, S, () => rumahWarga(b, g, r, { w: 9, cat: '#f7d774' }), { w: 11, d: 10, id: 'rumah', nama: 'Rumahmu', jauh: 6.2, warna: '#d8202a', papan: ['RUMAH SAYA', 5.35, 2.85, 0, 3.4] });
  for (const x of [-41, -29, -15]) rw(x, 27 + r(), S); for (const x of [14, 27, 40]) rw(x, 27.5 + r() * .5, S);
  for (const x of [-42, -57, -73]) rw(x + r() * 2, -46 - r(), S); for (const x of [-74, -60, -40, -26, -12, 13, 28, 42, 60, 75]) if (r() > .12) rw(x + r() * 2, 45 + r() * .6, U);
  rw(-61, 12, TT); rw(-61, 26, TT); rw(-78, -14, TT); rw(-78, 14, TT); rw(78, 15, B); rw(78, -16, B); rw(61, 28, B); if (r() > .3) rw(60, -29, B);

  // ---- lapangan ----
  const lap = { x: M(25), z: -19, hw: 18, hd: 11.5 }; jalan(lap.x, lap.z, 38, 25, '#6fb04a', .03);
  for (let i = 0; i < 6; i++) jalan(lap.x - 15 + i * 6, lap.z, 3, 23, '#7dbd55', .04);
  const garis = (x, z, w, d) => jalan(lap.x + x, lap.z + z, w, d, '#ffffff', .055); garis(0, -11.5, 36, .16); garis(0, 11.5, 36, .16); garis(-18, 0, .16, 23); garis(18, 0, .16, 23); garis(0, 0, .16, 23);
  for (const s of [-1, 1]) { garis(s * 13.5, 0, .16, 11); garis(s * 15.7, -5.5, 4.5, .16); garis(s * 15.7, 5.5, 4.5, .16); b.set(lap.x + s * 18, 0, lap.z); for (const z of [-2.4, 2.4]) b.box(0, 0, z, .14, 2.2, .14, '#fff'); b.box(0, 2.1, 0, .14, .14, 4.9, '#fff'); for (let i = -4; i <= 4; i++) b.box(s * .9, 0, i * .58, .03, 1.9, .03, '#e8e8e8'); for (let i = 0; i < 5; i++) b.box(s * .9, i * .45, 0, .03, .03, 4.8, '#e8e8e8'); }
  b.set(0, 0, 0); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, e = (i + 1) / 24 * 6.283, P = (q, R) => [lap.x + Math.cos(q) * R, .06, lap.z - Math.sin(q) * R]; b.quad(P(a, 3), P(e, 3), P(e, 2.85), P(a, 2.85), '#fff', 1); b.quad(P(a, 2.85), P(e, 2.85), P(e, 3), P(a, 3), '#fff', 1); }
  isi.push([lap.x, lap.z, 41, 27]); tempat.push({ id: 'bola', nama: 'Lapangan bola', x: lap.x, z: -5.4, bx: lap.x, bz: lap.z, r: 4, warna: '#2f9e5a', ket: 'Lapangan bola' });

  // ---- kebun pemain + sawah ----
  const petak = [], bx = 13; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = M(bx + i * 6.4), z = -45 - j * 6; petak.push({ x, z }); b.set(x, 0, z); b.box(0, 0, 0, 5.4, .22, 4.8, '#8a5f3c', '#7a4f30'); for (const s of [-1, 1]) { b.box(s * 2.7, 0, 0, .3, .34, 5, '#94683f'); b.box(0, 0, s * 2.4, 5.6, .34, .3, '#94683f'); } }
  isi.push([M(21), -51, 34, 22]); tempat.push({ id: 'kebun', nama: 'Kebunmu', x: M(9), z: -41, bx: M(22), bz: -51, r: 3, warna: '#4f8f2f', ket: 'Kebunmu' }); papan.push({ t: 'KEBUN SAYA', x: M(9.2), y: 1.5, z: -42.6, ry: 0, w: 3.2, bg: '#4f8f2f', kaki: 1 });
  const padi = []; const basah = ['persawahan', 'pegunungan', 'pesisir'].includes(l.alam) && nm !== 'papua';
  if (l.alam !== 'kota' && l.alam !== 'sabana') for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const w = 13, d = 9, x = M(47 + i * 13.4), z = -44 - j * 9.4, y = j < 5 ? 0 : (j - 4) * (l.alam === 'pegunungan' ? 1.7 : .7); if (x * cermin < 40) continue; b.set(x, y, z); const mud = r() > .5; b.box(0, -3, 0, w + .5, 3.28, d + .5, '#7a6238', '#8da24a'); b.box(0, 0, 0, w - .5, .32, d - .5, '#7a6238', basah ? (mud ? '#8fb8b4' : '#9fb06a') : '#8a6a3c'); const tua = r() > .55; for (let a = 0; a < 15; a++) for (let c = 0; c < 8; c++) if (!ringan || (a + c) % 2) padi.push([x - w / 2 + .9 + a * .82 + (r() - .5) * .2, y + .3, z - d / 2 + .9 + c * 1.02 + (r() - .5) * .2, tua ? 1 : 0, .7 + r() * .5]); }
  if (l.alam !== 'kota' && l.alam !== 'sabana') { isi.push([M(80), -80, 82, 86]); }

  // ---- air, pantai, dermaga ----
  b.set(0, 0, 0); for (let i = 0; i < 12; i++) b.box(0, .5, zAir - 6 + i * 1.7, 3.2, .16, 1.55, i % 2 ? '#a5784c' : '#94683f'); for (let i = 0; i < 6; i++) for (const s of [-1.6, 1.6]) b.box(s, -1.5, zAir - 6 + i * 3.6, .22, 3.1, .22, '#6f4a30'); b.box(0, .2, zAir - 7.4, 3, .16, 1.2, '#94683f');
  tempat.push({ id: 'pancing', nama: laut ? 'Dermaga nelayan' : 'Tepian pancing', x: 0, z: zAir + 11, bx: 0, bz: zAir + 9, r: 3.4, warna: '#2374ab', ket: laut ? 'Dermaga nelayan' : 'Tempat memancing' });
  const perahu = (x, z, ry, c) => { b.set(M(x), -.25, z, ry); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const f = k => { const t = k / 6 * 2 - 1; return [t * 3.6, .35 + t * t * .9, s * .85 * (1 - t * t * t * t)]; }, p = f(i), q = f(i + 1), w = .3; const e = [[p[0] * .85, 0, p[2] * .45], [q[0] * .85, 0, q[2] * .45], q, p]; s > 0 ? b.quad(...e, c) : b.quad(e[1], e[0], e[3], e[2], c); s > 0 ? b.quad(e[1], e[0], e[3], e[2], '#e8dcc3') : b.quad(...e, '#e8dcc3'); } b.box(0, .15, 0, 5, .1, 1, '#a5784c'); for (const x of [-1.4, 1.4]) b.box(x, .3, 0, .12, .12, 5.4, '#f7f0df'); for (const s of [-1, 1]) b.batang([-2.8, .1, s * 2.7], [2.8, .1, s * 2.7], .1, '#ffc93c'); b.tiang(.3, .2, 0, .06, 2.6, '#8a6238'); };
  perahu(8, zAir + 7, .3, '#2f7fc4'); perahu(-9, zAir + 9, -.4, '#d8202a'); perahu(19, zAir + 15, 1.1, '#2f9e5a'); perahu(-26, zAir + 24, .2, '#ffc93c');

  // ---- gapura, lampu jalan, tiang listrik, kendaraan parkir ----
  for (const s of [-1, 1]) { b.set(s * 84, 0, 0, Math.PI / 2); gapura(b, l.budaya.gaya); kotak(s * 84, 5, .9, 1, 5); kotak(s * 84, -5, .9, 1, 5); if (l.budaya.gaya !== 'bali') papan.push({ t: `SELAMAT DATANG|DI ${sebutan}`, x: s * 83.7, y: 5.45, z: 0, ry: -s * Math.PI / 2, w: 8.2, bg: '#f7f5ec', fg: '#b3161f' }); else papan.push({ t: `${sebutan}`, x: s * 80, y: 1.5, z: 6.4, ry: -s * Math.PI / 2, w: 6, bg: '#b5653f', kaki: 1 }); }
  for (let x = -72; x <= 72; x += 24) { const z = x % 48 ? 4.9 : -4.9, s = -Math.sign(z); b.set(x, 0, z); b.tiang(0, 0, 0, .1, 5, '#5c6670'); b.batang([0, 4.9, 0], [0, 5.3, s * 1.6], .07, '#5c6670'); g.set(x, 0, z); g.box(0, 5.12, s * 1.6, .35, .14, .7, '#ffe9a8'); lampu.push([x, z + s * 1.6]); }
  for (const z of [-33, 39]) for (let x = -70; x <= 80; x += 25) { b.set(x, 0, z); b.tiang(0, 0, 0, .13, 7, '#8d8a80'); b.box(0, 6.4, 0, .1, .12, 1.6, '#8d8a80'); g.set(x, 0, z); g.box(0, 4.6, z < 0 ? -.3 : -.3, .3, .3, .3, '#ffe9a8'); lampu.push([x, z]); if (x < 80) for (const k of [-.7, .7]) { let p = [0, 6.55, k]; b.set(x, 0, z); for (let i = 1; i <= 5; i++) { const t = i / 5, q = [t * 25, 6.55 - Math.sin(t * Math.PI) * 1.1, k]; b.batang(p, q, .025, '#2a2a2e'); p = q; } } }
  b.set(M(66), 0, -6.8); g.set(M(66), 0, -6.8); mobil(b, g, 0, 0, '#f27a3c'); kotak(M(66), -6.8, 2.6, 1.1, 2.4);
  // lingkungan luar: bukit atau gedung
  if (l.alam === 'kota') for (let i = 0; i < 80; i++) { const a = r() * 6.283, R = 125 + r() * 95, x = Math.cos(a) * R, z = Math.sin(a) * R; if (z > 40 || (Math.abs(z) < 14)) continue; const w = 9 + r() * 9, h = 8 + r() * r() * 46, d = 9 + r() * 8, c = ['#d9dde0', '#e8dcc3', '#c4d2da', '#e6c7b0', '#b9c6c0'][i % 5]; b.set(x, 0, z, 0); b.box(0, 0, 0, w, h, d, c); g.set(x, 0, z, 0); for (let y = 2; y < h - 2; y += 3.2) for (const s of [-1, 1]) { g.box(0, y, s * d / 2, w * .84, 1.2, .1, r() > .4 ? '#a9c8d8' : '#ffd98a'); g.box(s * w / 2, y, 0, .1, 1.2, d * .84, r() > .4 ? '#a9c8d8' : '#ffd98a'); } }

  // ---- permukaan tanah ----
  const W = WARNA[l.alam], N = 110, UK = 760, tg = new T.PlaneGeometry(UK, UK, N, N); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position, tc = [], kol = new T.Color(), pasir = new T.Color('#f0dba6'), W3 = W.map(c => new T.Color(c)), batu = new T.Color('#8a9a78'), tinggi = { pesisir: 9, kota: 0, pegunungan: 34, sabana: 14, sungai: 6, persawahan: 7 }[l.alam], halus = (a, b2, x) => { x = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), n = derau(x, z), jauh = Math.max(halus(96, 210, Math.abs(x)), halus(92, 200, -z)); let y = 0;
    if (Math.abs(z) < 30 && z > -30) y = jauh * halus(8, 34, Math.abs(z)) * tinggi * (.7 + n * .4); else y = jauh * tinggi * (.9 + n * .5) * (z > 0 ? .8 : 1);
    if (laut) { y *= 1 - halus(20, 60, z); y -= halus(zAir - 3, zAir + 12, z) * 5; } else { const s = halus(zAir - 1, zAir + 6, z) * (1 - halus(zAir + 34, zAir + 42, z)); y = y * (1 - s) - s * 4; if (z > zAir + 40) y += tinggi * .5 * halus(zAir + 42, zAir + 130, z) * (1 + n * .4) + .3; }
    tp.setY(i, y - .02); kol.copy(W3[0]).lerp(n > 0 ? W3[1] : W3[2], Math.min(1, Math.abs(n))); if (laut) kol.lerp(pasir, halus(zAir - 11, zAir - 5, z + n * 1.6)); else kol.lerp(new T.Color('#b59b6c'), halus(zAir - 4, zAir + 1, z) * (1 - halus(zAir + 38, zAir + 44, z))); if (y > 14) kol.lerp(batu, halus(14, 40, y) * .5); kol.offsetHSL(0, 0, (r() - .5) * .025); tc.push(kol.r, kol.g, kol.b); }
  tg.setAttribute('color', new T.Float32BufferAttribute(tc, 3)); tg.computeVertexNormals(); const tanah = new T.Mesh(tg, bahan); tanah.receiveShadow = true; grup.add(tanah);
  const air = new T.Mesh(new T.PlaneGeometry(1200, laut ? 700 : 60, laut ? 60 : 40, laut ? 40 : 8).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: laut ? '#2aa3b8' : '#5b9a94', transparent: true, opacity: .86 })); air.position.set(0, -.62, laut ? zAir + 340 : zAir + 21); grup.add(air);
  // gunung bernama, di arah sebenarnya (utara = -z)
  if (l.gunung) { const q = l.gunung, R = 330, dekat = 1 - q.km / 60, h = 60 + q.t / 3400 * 120 * dekat, x = Math.sin(q.arah) * R, z = -Math.cos(q.arah) * R, m = new Pahat(); m.goyang = .12; m.set(x, -8, z); const prof = []; for (let i = 0; i <= 9; i++) { const t = i / 9; prof.push([h * 1.9 * Math.pow(1 - t, 1.55) + (i === 9 ? 5 : 6), h * t]); } prof.push([2, h - 4]); m.putar(0, 0, prof, 26, ['#5b8a5a', '#58855a', '#5f8763', '#66886c', '#6e8875', '#77897d', '#808b84', '#8a8f8a', '#949692', '#6b5a50']); const me = new T.Mesh(m.geo(), new T.MeshLambertMaterial({ vertexColors: true, fog: false })); me.userData.gunung = 1; grup.add(me); q.pos = [x, h, z]; }

  // ---- pohon & tanaman (instanced) ----
  const kosong = (x, z, k) => { if (Math.abs(z) < 5.5 + k || (Math.abs(Math.abs(z) - 36) < 3.4 + k && Math.abs(x) < 92) || (Math.abs(Math.abs(x) - 50) < 3.4 + k && Math.abs(z) < 40) || (Math.abs(x) < 3.6 + k && z > -40)) return false; return !isi.some(([a, c, w, d]) => Math.abs(x - a) < w / 2 + k && Math.abs(z - c) < d / 2 + k); };
  const jenis = { pesisir: ['kelapa', 'kelapa', 'kelapa', 'pisang', 'rindang'], kota: ['rindang', 'rindang', 'kelapa', 'pisang'], pegunungan: ['pinus', 'pinus', 'bambu', 'rindang', 'pisang'], sabana: ['lontar', 'lontar', 'rindang', 'kelapa'], sungai: ['rindang', 'rindang', 'bambu', 'kelapa', 'pisang'], persawahan: ['kelapa', 'pisang', 'rindang', 'bambu', 'kelapa'] }[l.alam], daftar = {}, rapat = { kota: 120, sabana: 150, sungai: 420 }[l.alam] || 260;
  const tanam = (x, z, j, y = 0) => { (daftar[j] ||= []).push([x, y, z, .8 + r() * .5, r() * 6.28]); if (Math.abs(x) < 92 && z > -86 && z < 60) kolider.push({ x, z, rr: j === 'bambu' ? .8 : .4, h: 3 }); };
  const yTanah = (x, z) => { const i = Math.round((x + UK / 2) / UK * N), j = Math.round((z + UK / 2) / UK * N); return tp.getY(Math.max(0, Math.min(N, j)) * (N + 1) + Math.max(0, Math.min(N, i))); };
  isi.push([M(-11), -29, 20, 14]);
  for (let i = 0, n = 0; i < 900 && n < 74; i++) { const x = (r() - .5) * 176, z = -82 + r() * 134; if (kosong(x, z, 1.6)) { tanam(x, z, jenis[Math.floor(r() * jenis.length)]); isi.push([x, z, 3, 3]); n++; } }
  for (let i = 0; i < rapat; i++) { const a = r() * 6.283, R = 98 + r() * r() * 170, x = Math.cos(a) * R * 1.05, z = Math.sin(a) * R; if ((Math.abs(x) < 94 && z > -90 && z < (laut ? 60 : zAir + 40)) || Math.abs(z) < 9 || (z > 40 && (laut || z < zAir + 42)) || (x * cermin > 36 && x * cermin < 128 && z < -38 && z > -130 && l.alam !== 'kota' && l.alam !== 'sabana')) continue; tanam(x, z, jenis[Math.floor(r() * jenis.length)], yTanah(x, z) - .3); }
  const ob = new T.Object3D(); for (const j in daftar) { const q = new Pahat(); q.goyang = .14; POHON[j](q); const im = new T.InstancedMesh(q.geo(), bahan, daftar[j].length); daftar[j].forEach(([x, y, z, k, a], i) => { ob.position.set(x, y, z); ob.rotation.set(0, a, 0); ob.scale.setScalar(k); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.castShadow = true; im.receiveShadow = true; grup.add(im); }
  const rumpun = (w1, w2, h) => { const q = new Pahat(); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * .2, z = Math.sin(a) * .2; q.tri([x * .3 - z * .3, 0, z * .3 + x * .3], [x * .3 + z * .3, 0, z * .3 - x * .3], [x * 1.5, h, z * 1.5], i % 2 ? w1 : w2); } return q.geo(); }, bahanDaun = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const isiInst = (geo, arr, f) => { if (!arr.length) return; const im = new T.InstancedMesh(geo, bahanDaun, arr.length); arr.forEach((a, i) => { f(a); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.receiveShadow = true; grup.add(im); };
  for (const tua of [0, 1]) isiInst(tua ? rumpun('#e0c04a', '#c9ad3c', .85) : rumpun('#6fbf3f', '#5aa836', .7), padi.filter(p => p[3] === tua), p => { ob.position.set(p[0], p[1], p[2]); ob.rotation.set(0, p[4] * 9, 0); ob.scale.setScalar(p[4] * 1.25); });
  const rumput = []; for (let i = 0; i < 2600 && rumput.length < (ringan ? 380 : 900); i++) { const x = (r() - .5) * 184, z = -86 + r() * 134; if (kosong(x, z, .3)) rumput.push([x, z, .5 + r() * .8]); } isiInst(rumpun(W[0], W[2], .55), rumput, p => { ob.position.set(p[0], 0, p[1]); ob.rotation.set(0, p[2] * 20, 0); ob.scale.setScalar(p[2]); });

  // ---- gabung geometri diam ----
  for (const p of papan) { const h = p.w / 4 * (p.w > 5 ? .8 : 1); b.set(p.x, p.y, p.z, p.ry); b.box(0, 0, -.03, p.w, h, .1, '#8a5f3e'); }
  for (const p of papan) if (p.kaki) { b.set(p.x, 0, p.z, p.ry); for (const s of [-1, 1]) b.box(s * (p.w / 2 - .3), 0, -.1, .16, p.y + .5, .12, '#7d4e2d'); }
  const diam = new T.Mesh(b.geo(), bahan); diam.castShadow = diam.receiveShadow = true; grup.add(diam); const cahaya = new T.Mesh(g.geo(), bahanCahaya); grup.add(cahaya);
  // papan nama: satu atlas
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 2048; const c2 = cv.getContext('2d'), P = [], UV = [], NN = [], th = 128; c2.textAlign = 'center'; c2.textBaseline = 'middle';
  papan.slice(0, 32).forEach((p, i) => { const u = (i % 2) * 512, v = (i >> 1) * th; c2.fillStyle = p.bg; c2.fillRect(u, v, 512, th); c2.strokeStyle = p.fg || '#fff6df'; c2.lineWidth = 6; c2.strokeRect(u + 9, v + 9, 494, th - 18); c2.fillStyle = p.fg || '#fff6df'; const bs = p.t.toUpperCase().split('|'); bs.forEach((t, k) => { let s = bs.length > 1 ? 40 : 54; do c2.font = `${s}px "Titan One", "Arial Black", sans-serif`; while (c2.measureText(t).width > 462 && (s -= 2) > 14); c2.fillText(t, u + 256, v + th / 2 + (k - (bs.length - 1) / 2) * 46 + 3); });
    const h = p.w / 4 * (p.w > 5 ? .8 : 1), c = Math.cos(p.ry), s = Math.sin(p.ry), q = (a, y) => [p.x + a * c + s * .06, p.y + y, p.z - a * s + c * .06], A = q(-p.w / 2, 0), B2 = q(p.w / 2, 0), C = q(p.w / 2, h), D = q(-p.w / 2, h), U0 = u / 1024, U1 = (u + 512) / 1024, V1 = 1 - v / 2048, V0 = 1 - (v + th) / 2048; for (const [a, e] of [[A, [U0, V0]], [B2, [U1, V0]], [C, [U1, V1]], [A, [U0, V0]], [C, [U1, V1]], [D, [U0, V1]]]) { P.push(...a); UV.push(...e); NN.push(s, 0, c); } });
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); pg.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; grup.add(new T.Mesh(pg, new T.MeshLambertMaterial({ map: tx })));
  // genangan cahaya lampu
  const lc = document.createElement('canvas'); lc.width = lc.height = 64; const lx = lc.getContext('2d'), gr = lx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#b98236'); gr.addColorStop(.3, '#7d5520'); gr.addColorStop(.65, '#2c1c08'); gr.addColorStop(1, '#000'); lx.fillStyle = gr; lx.fillRect(0, 0, 64, 64); const lm = new T.InstancedMesh(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(lc), { colorSpace: T.SRGBColorSpace }), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }), lampu.length); lampu.forEach(([x, z], i) => { ob.position.set(x, .12, z); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); ob.updateMatrix(); lm.setMatrixAt(i, ob.matrix); }); grup.add(lm);

  const simpul = []; for (const x of [-72, -50, -34, -18, 0, 18, 34, 50, 72]) for (const z of [-36, 0, 36]) simpul.push({ x, z: z === 0 ? (r() > .5 ? 4.2 : -4.2) : z });
  return { l, grup, kolider, tempat, petak, lap, simpul, rumah, air, zAir, laut, cermin, lampu: lm, bangunan: isi.filter(q => q[2] !== 3 && q[1] !== -29), cari: id => tempat.find(t => t.id === id),
    buang() { grup.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && m !== bahan && m !== bahanCahaya) { m.map?.dispose(); m.dispose(); } o.isInstancedMesh && o.dispose(); }); } };
}
