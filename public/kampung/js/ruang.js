// Bagian dalam rumah: dilihat seperti rumah boneka (dinding sisi kamera tidak tampak), semua perabot bisa dipakai.
import * as T from '../vendor/three.js';
import { Pahat } from './bangunan.js';
import { acak } from './data.js';
import { bahan } from './desa.js';
export function bangunRuang({ kode, lv = 1, perabot = {}, tamu = false, budaya }) {
  const r = acak(kode), b = new Pahat(), kolider = [], tempat = [], W = 8, D = 5.6, H = 2.9; b.goyang = .04;
  const [lt, lt2, dd, ak] = tamu ? [['#c98a5a', '#bd7f50', '#f2dfb8', '#1f8a5b'], ['#b9b2a4', '#aea797', '#cfe3d6', '#2f7fc4'], ['#b5764a', '#a96c42', '#f4cdb8', '#b0245c'], ['#d8d3c6', '#ccc6b7', '#d8e2ee', '#d8202a']][r() * 4 | 0] : [['#a5784c', '#9a6e44', '#d9b98a', '#8a4b3a'], ['#c98a5a', '#bd7f50', '#f7e3ae', '#d8202a'], ['#e3ddd0', '#d8d1c2', '#dcebe2', '#1f8a5b'], ['#8a5a38', '#7f5232', '#f3ede0', '#0b6477']][Math.max(0, lv)];
  // lantai per ruang
  for (let x = -W; x < W; x++) for (let z = -6; z < 6; z++) { const Z = Math.max(-D, z), Z1 = Math.min(D, z + 1), mandi = x >= 4 && z < -1; if (Z1 <= Z) continue; b.quad([x, 0, Z1], [x + 1, 0, Z1], [x + 1, 0, Z], [x, 0, Z], mandi ? ((x + z) & 1 ? '#cfe8ee' : '#ffffff') : (x + z) & 1 ? lt : lt2); }
  b.box(0, -.4, 0, W * 2 + .5, .38, D * 2 + .5, '#6b4630');
  const din = (a, c, w1 = dd) => { b.quad([a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], H, c[1]], [a[0], H, a[1]], w1, 1); b.quad([a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], .28, c[1]], [a[0], .28, a[1]], ak, 1); };
  din([-W, -D], [W, -D]); din([W, -D], [W, D]); din([-W, D], [-W, -D]); din([W, D], [-W, D]);
  // geser lis bawah sedikit supaya tidak bertumpuk
  const sekat = (x, z, w, d, h = 1.25) => { b.box(x, 0, z, w, h, d, dd, '#fffaf0'); kolider.push({ x, z, hw: w / 2, hd: d / 2, h: 0 }); };
  sekat(-2.6, -3.4, .16, 4.4); sekat(-2.6, 4, .16, 3.2); sekat(4, -4.4, .16, 2.4); sekat(6.9, -1, 2.2, .16); sekat(3.4, 3.9, .16, 3.4);
  const jendela = (x, y = 1.2) => { b.box(x, y, -D + .05, 1.9, 1.2, .08, '#fffaf0'); b.box(x, y + .1, -D + .1, 1.7, 1, .05, '#aee0f0'); b.box(x, y + .1, -D + .14, .06, 1, .05, '#fffaf0'); for (const s of [-1, 1]) b.box(x + s * 1.05, y - .1, -D + .17, .42, 1.45, .1, ak); b.box(x, y + 1.38, -D + .17, 2.7, .08, .1, '#7d4e2d'); }; jendela(-5.4); jendela(.6);
  const taruh = (id, nama, x, z, w, d, ax, az, f, o = {}) => { b.set(x, 0, z, o.ry || 0); f(); b.set(0, 0, 0); const q = Math.abs(Math.sin(o.ry || 0)) > .5; if (w) kolider.push({ x, z, hw: (q ? d : w) / 2, hd: (q ? w : d) / 2, h: 0 }); if (id) tempat.push({ id, nama, x: ax, z: az, bx: x, bz: z, r: o.r || 1.25, warna: ak }); };
  const kayu = '#8a5a34', tua = '#6b4427';
  // kamar tidur
  const bagus = perabot.kasur; taruh('kasur', tamu ? 'Kamar tamu' : 'Kasur', -6.4, -3.6, 2.4, 3.2, -4.6, -3.2, () => { b.box(0, 0, 0, 2.4, .35, 3.2, kayu); b.box(0, 0, -1.55, 2.4, bagus ? 1.4 : .9, .14, tua); b.box(0, .35, .05, 2.2, bagus ? .4 : .22, 3, '#fffaf0'); b.box(0, bagus ? .72 : .52, .55, 2.24, .1, 2, bagus ? '#0b6477' : ak); for (const s of [-1, 1]) b.box(s * .55, bagus ? .75 : .57, -1.05, .9, .16, .55, '#ffffff'); });
  taruh('lemari', 'Lemari baju', -7.4, .2, .9, 2, -6.3, .2, () => { b.box(0, 0, 0, .9, 2.3, 2, kayu); for (const s of [-1, 1]) { b.box(.46, .12, s * .49, .04, 2.05, .9, '#a5784c'); b.box(.5, 1.1, s * .12, .05, .22, .05, '#e8c14a'); } b.box(0, 2.3, 0, .8, .3, .7, '#c9a765'); });
  taruh('rak', 'Rak buku', -5.6, 4.9, 2.4, .7, -5.6, 3.8, () => { b.box(0, 0, 0, 2.4, 1.6, .5, tua); for (const y of [.1, .6, 1.1]) for (let i = 0; i < 11; i++) b.box(-1.05 + i * .2, y, .06, .15, .3 + r() * .12, .46, ['#d8202a', '#2f7fc4', '#ffc93c', '#1f8a4c', '#f7f0df'][r() * 5 | 0]); }, { ry: Math.PI });
  // ruang tamu
  b.set(.4, .012, -1.4); b.quad([-2, 0, 1.4], [2, 0, 1.4], [2, 0, -1.4], [-2, 0, -1.4], ak); b.quad([-1.7, .006, 1.1], [1.7, .006, 1.1], [1.7, .006, -1.1], [-1.7, .006, -1.1], '#f4d9a0'); b.set(0, 0, 0);
  const sofa = c => { b.box(0, 0, 0, 2.8, .45, .95, c); b.box(0, .4, -.38, 2.8, .65, .22, c); for (const s of [-1, 1]) b.box(s * 1.35, .1, 0, .24, .62, .95, c); for (const s of [-1, 1]) b.box(s * .6, .45, .02, 1.05, .14, .72, '#fffaf0'); }; taruh('sofa', lv >= 2 || tamu ? 'Sofa' : 'Bangku', .4, .7, 2.8, .95, 2.3, .4, () => lv >= 2 || (tamu && r() > .4) ? sofa(['#2f7fc4', '#1f8a5b', '#b0245c'][r() * 3 | 0]) : (b.box(0, .4, 0, 2.6, .1, .7, kayu), b.box(0, .5, -.32, 2.6, .5, .08, kayu), [-1, 1].forEach(s => b.box(s * 1.2, 0, 0, .1, .4, .6, tua))), { ry: Math.PI });
  taruh('meja', '', .4, -1.5, 1.5, .8, 0, 0, () => { b.box(0, .38, 0, 1.5, .08, .8, kayu); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * .65, 0, z * .3, .08, .38, .08, tua); b.putar(-.3, 0, [[.12, .46], [.16, .66], [0, .68]], 8, '#fff'); b.putar(.3, .1, [[.2, .46], [.24, .5], [0, .52]], 8, '#e8c14a'); }); tempat.pop();
  taruh('tv', perabot.tv ? 'Televisi' : 'Radio', .4, -4.9, 2.4, .7, .4, -3.5, () => { b.box(0, 0, 0, 2.4, .55, .6, tua); if (perabot.tv) { b.box(0, .62, 0, 1.9, 1.1, .1, '#1b1b1f'); b.box(0, .68, .06, 1.75, .96, .02, '#4fb3e8'); b.box(-.3, .8, .08, .5, .5, .01, '#ffc93c'); } else { b.box(0, .55, 0, .9, .5, .3, '#a5482f'); b.putar(-.2, .16, [[.14, .7], [.14, .95], [0, .95]], 8, '#2b2b30'); b.batang([.35, 1.05, 0], [.6, 1.7, 0], .015, '#c9ced2'); } });
  if (lv >= 3 || (tamu && r() > .7)) { taruh('gitar', 'Gitar', 2.9, -4.9, .7, .6, 2.6, -3.8, () => { b.batang([0, .35, 0], [0, .35, .18], .34, '#c98a4a'); b.batang([0, .72, 0], [0, .72, .16], .24, '#c98a4a'); b.box(0, .8, .08, .09, .9, .06, tua); }); }
  b.box(-1.6, 1.35, -D + .06, .8, .62, .06, tua); b.box(-1.6, 1.4, -D + .1, .68, .5, .04, '#8cc665');
  // dapur dan ruang makan
  taruh('kompor', 'Dapur', 7.3, 1.6, 1, 3.2, 6.1, 1.4, () => { b.box(0, 0, 0, 1, .9, 3.2, '#fffaf0', '#8d8d86'); b.box(-.1, .9, -.9, .7, .1, .9, '#2b2b30'); b.putar(-.1, -.9, [[.24, 1], [.34, 1.2], [.3, 1.2], [0, 1.05]], 10, '#8a8f94'); b.box(0, .91, .6, .7, .04, .8, '#c9ced2'); b.batang([.35, .9, .6], [.35, 1.35, .6], .04, '#c9ced2'); b.batang([.35, 1.35, .6], [.05, 1.3, .6], .04, '#c9ced2'); b.box(.3, 1.7, 0, .4, .7, 3, kayu); });
  taruh('makan', 'Meja makan', 5.6, 4.2, 1.7, 1.2, 4.3, 3.2, () => { b.box(0, .7, 0, 1.7, .08, 1.2, kayu); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.box(x * .72, 0, z * .48, .1, .7, .1, tua); b.box(x * 1.25, .42, 0, .45, .07, .5, '#a5784c'); b.box(x * 1.44, .42, 0, .07, .6, .5, '#a5784c'); } b.putar(0, 0, [[.34, .8], [.36, .86], [.06, 1.06], [0, 1.08]], 12, '#c9a765'); });
  if (perabot.kulkas) taruh('kulkas', 'Kulkas', 7.4, -.35, .9, .9, 6.3, -.1, () => { b.box(0, 0, 0, .9, 1.9, .86, '#dfe9ef'); b.box(-.46, 1.2, 0, .03, .02, .84, '#8a8f94'); b.box(-.48, 1.3, -.32, .05, .4, .05, '#8a8f94'); });
  // kamar mandi
  taruh('mandi', 'Kamar mandi', 7.2, -4.7, 1.4, 1.5, 5.9, -3.6, () => { b.box(0, 0, 0, 1.4, .95, 1.5, '#5bb7c9', '#2a8fa8'); b.box(0, .9, 0, 1.15, .07, 1.25, '#7fd3e0'); b.putar(-.45, .5, [[.13, .98], [.16, 1.14], [0, 1.1]], 8, '#d8202a'); b.batang([.4, 0, -.76], [.4, 1.7, -.76], .04, '#c9ced2'); });
  taruh('', '', 5, -4.9, .7, .8, 0, 0, () => { b.box(0, 0, -.2, .6, .8, .25, '#fff'); b.putar(0, .15, [[.18, 0], [.3, .4], [0, .42]], 10, '#fff'); });
  taruh('sapu', 'Sapu', -3.3, -5, .4, .4, -3.5, -4, () => { b.batang([0, .3, 0], [.08, 1.7, -.2], .03, '#c9a765'); b.putar(0, 0, [[.22, 0], [.1, .4], [0, .42]], 7, '#a98c5a'); });
  // pintu keluar
  b.set(.4, .02, D - .5); b.quad([-1, 0, .5], [1, 0, .5], [1, 0, -.4], [-1, 0, -.4], '#d8202a'); b.box(0, 0, .55, 1.6, .1, .2, tua); b.set(0, 0, 0); tempat.push({ id: 'keluar', nama: 'Pintu keluar', x: .4, z: D - .6, bx: .4, bz: D, r: 1.2, warna: '#d8202a' });
  const grup = new T.Group(), m = new T.Mesh(b.geo(), bahan); m.receiveShadow = m.castShadow = true; grup.add(m);
  return { grup, kolider, tempat, petak: [], rumah: [], jenis: 'rumah', tamu, cari: id => tempat.find(t => t.id === id), batas(p) { p.x = Math.max(-W + .35, Math.min(W - .35, p.x)); p.z = Math.max(-D + .35, Math.min(D - .3, p.z)); }, tinggi: () => 0, buang() { grup.removeFromParent(); m.geometry.dispose(); } };
}
