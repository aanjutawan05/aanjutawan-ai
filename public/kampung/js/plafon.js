// Penutup ruangan dari dalam: plafon rata berlampu atau rangka genteng yang tampak, serta dinding depan dengan pintu dan jendela.
import { jendelaDalam } from './bangunan.js';
const PUTIH = '#f3ecdc cat';
/* jenis: 'plafon' atau bahan atap yang tampak dari bawah, mis. '#a8482f genteng' */
export function atapDalam(b, { x0, x1, z0, z1, H, jenis = 'plafon', warna = '#f1ece0', kayu = '#7d4e2d kayu' }) {
  const lebar = x1 - x0, dalam = z1 - z0, zm = (z0 + z1) / 2;
  if (jenis === 'plafon') {
    for (let x = x0; x < x1 - .01; x += 2) for (let z = z0; z < z1 - .01; z += 2) { const X = Math.min(x1, x + 2), Z = Math.min(z1, z + 2); b.quad([x, H, z], [X, H, z], [X, H, Z], [x, H, Z], warna + ' plester', 1); }
    const nx = Math.max(2, Math.round(lebar / 2.6)), nz = Math.max(2, Math.round(dalam / 2.6)); for (let i = 0; i <= nx; i++) b.box(x0 + lebar * i / nx, H - .035, zm, .07, .035, dalam, PUTIH); for (let i = 0; i <= nz; i++) b.box((x0 + x1) / 2, H - .035, z0 + dalam * i / nz, lebar, .035, .07, PUTIH);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if ((i + k) % 2 === 0) { const x = x0 + lebar * (i + .5) / nx, z = z0 + dalam * (k + .5) / nz; b.box(x, H - .03, z, .34, .03, .34, PUTIH); b.box(x, H - .04, z, .26, .012, .26, '#fff1cf nyala'); }
    return;
  }
  const t = dalam * .2, y = z => H + t * (1 - Math.abs(z - zm) / (dalam / 2));
  for (let x = x0; x < x1 - .01; x += 2) { const X = Math.min(x1, x + 2); for (let k = 0; k < 6; k++) { const a = z0 + dalam * k / 6, e = z0 + dalam * (k + 1) / 6; b.quad([x, y(a), a], [X, y(a), a], [X, y(e), e], [x, y(e), e], jenis, 1); } }
  for (let x = x0 + .3; x < x1; x += .95) for (const s of [-1, 1]) b.batang([x, y(zm) - .06, zm], [x, H - .02, zm + s * dalam / 2], .035, kayu);
  for (const q of [0, .5]) for (const s of q ? [-1, 1] : [1]) { const z = zm + s * q * dalam / 2; b.box((x0 + x1) / 2, y(z) - .2, z, lebar, .12, .1, kayu); }
  const n = Math.max(1, Math.round(lebar / 4.6)); for (let i = 1; i < n; i++) { const x = x0 + lebar * i / n; b.box(x, H - .08, zm, .12, .15, dalam, kayu); b.box(x, H, zm, .11, t - .12, .11, kayu); for (const s of [-1, 1]) b.batang([x, H + .02, zm + s * dalam * .12], [x, y(zm + s * dalam * .25) - .1, zm + s * dalam * .25], .04, kayu); }
  for (const x of [x0, x1]) { const p = [x, H, z0], q = [x, H, z1], r = [x, H + t, zm]; b.tri(p, q, r, warna + ' plester', 1); b.tri(q, p, r, warna + ' plester', 1); }
}
/* dinding depan dilihat dari dalam: kusen, daun pintu, dan jendela di kanan kirinya */
export function mukaDalam(b, { D, x = 0, lebar = 1.7, tinggi = 2.15, warna, jendela = [], y = 1.15 }) {
  b.sub(x, 0, D, Math.PI, () => { b.box(0, 0, .02, lebar, tinggi, .03, '#bfe3f4 nyala'); for (const s of [-1, 1]) { b.box(s * (lebar / 2 + .05), 0, .06, .12, tinggi + .1, .12, PUTIH); b.sub(s * lebar / 2, 0, .1, s * .03, () => { b.empuk(-s * lebar / 4, .02, 0, lebar / 2 - .03, tinggi - .05, .05, warna + ' kayu', .012); for (const q of [.18, 1.12]) b.empuk(-s * lebar / 4, q, .025, lebar / 2 - .24, .8, .025, warna + ' kayu', .012); b.bola(-s * (lebar / 2 - .12), 1.02, .07, .035, '#e8c14a logam'); }); } b.box(0, tinggi, .06, lebar + .22, .12, .13, PUTIH); });
  b.sub(0, 0, 0, Math.PI, () => { for (const q of jendela) jendelaDalam(b, -q, y, -D, warna); });
}
