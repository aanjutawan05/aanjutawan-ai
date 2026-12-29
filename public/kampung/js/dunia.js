// Dunia menyambung: kisi desa per pulau, jalur penyeberangan, dan pemandangan jauh di luar desa yang dimuat.
import * as T from '../vendor/three.js';
import { ambil, dariUrut, acak, bagian, wilayahDesa } from './data.js';
import { Pahat, hutan, wujud } from './bangunan.js';
import { bahanCahaya, bahanTanah, bahanAir, warnaTanah, rangkai, bongkar } from './bahan.js';
import { WARNA, derau, halus, SEL } from './desa.js';
const G0 = SEL - 100, S3 = SEL * 3; // jalur air dan tepi luar petak tetangga
let PL = null; const IDX = new Map(), kotor = [];
export async function muatPulau() { if (PL) return; const a = await ambil('pulau'), mulai = new Map(); a.forEach((p, i) => { kotor[i] = p[2].split(';').map((b, r) => { let c = 0; return b.split(' ').map(t => { const k = t.slice(0, 6), n = +t.slice(6), s = mulai.get(k) || 0; mulai.set(k, s + n); const o = { k, n, s, c, i, r }; (IDX.get(k) || IDX.set(k, []).get(k)).push(o); c += n; return o; }); }); }); PL = a; }
export function sel(l) { const k = l.kode.slice(0, 8).replaceAll('.', ''), o = (IDX.get(k) || []).find(o => l.urut >= o.s && l.urut < o.s + o.n); return o ? { i: o.i, r: o.r, c: o.c + l.urut - o.s, pulau: PL[o.i][0], n: kotor[o.i].reduce((a, b) => a + b.reduce((q, x) => q + x.n, 0), 0) } : null; }
const di = async (i, r, c) => { const b = kotor[i][r]; if (!b || c < 0) return null; const o = b.find(o => c >= o.c && c < o.c + o.n); return o ? dariUrut(o.k, o.s + c - o.c) : null; };
/* sisi selatan desa pesisir adalah laut, jadi tidak ada jalan darat ke sana */
export async function tetangga(l, tunggu = 9000) {
  const n = await desaSebelah(l), w = await Promise.race([wilayahDesa(l.induk), new Promise(q => setTimeout(q, tunggu, null))]); if (!w) return n; const [i, j] = l.bg || [0, 0], cari = (dx, dz) => { for (let k = 1; k < 182; k++) { const a = i + dx * k, b = j + dz * k; if (w.ada.has(a + '_' + b)) return bagian(l, a, b); } return null; }, h = { b: cari(-1, 0) || n.b, t: cari(1, 0) || n.t, u: cari(0, -1) || n.u, s: l.pesisir ? null : cari(0, 1) || n.s }; if (h.u?.pesisir) h.u = null; return h;
}
async function desaSebelah(l) { await muatPulau(); const s = sel(l); if (!s) return {}; const [b, t, u, d] = await Promise.all([di(s.i, s.r, s.c - 1), di(s.i, s.r, s.c + 1), di(s.i, s.r - 1, s.c), l.pesisirInduk ?? l.pesisir ? null : di(s.i, s.r + 1, s.c)]); return { b, t, u: u && !u.pesisir ? u : null, s: d }; }
export async function penyeberangan(l) { await muatPulau(); const s = sel(l); return s ? Promise.all(PL[s.i][3].map(async ([j, k]) => ({ pulau: PL[j][0], l: await dariUrut(k, 0) }))) : []; }

export function bangunLatar(l, tet) {
  const r = acak(l.kode + 'latar'), grup = new T.Group(), W = WARNA[l.alam].map(c => new T.Color(c)), A = { pesisir: 10, kota: 5, pegunungan: 38, sabana: 16, sungai: 8, persawahan: 9 }[l.alam], N = 116, UK = 1740, tg = new T.PlaneGeometry(UK, UK, N, N); tg.rotateX(-Math.PI / 2); const p = tg.attributes.position, c = [], cw = [], k = new T.Color(), batu = new T.Color('#8a9a78');
  const laut = (x, z) => z > 50 + G0 && ((l.pesisir && !(z < SEL && ((x < -SEL && tet.b && !tet.b.pesisir) || (x > SEL && tet.t && !tet.t.pesisir)))) || (x < -SEL && tet.b?.pesisir) || (x > SEL && tet.t?.pesisir));
  const h = (x, z) => { const n = derau(x, z), ax = Math.abs(x), az = Math.abs(z); if (laut(x, z)) return -8; if (ax <= SEL + 1 && az <= SEL + 1) return z > 50 + G0 ? -8 : -1.4; const tx = x < 0 ? tet.b : tet.t, tz = z < 0 ? tet.u : tet.s; if (z > 55 + G0 && z < SEL + 1) return tx || ax > 0 ? -8 : 0; let q; if (az <= SEL + 1) q = tx ? halus(S3, S3 + 100, ax) : halus(SEL + 6, SEL + 90, ax); else if (ax <= SEL + 1) q = tz ? halus(S3, S3 + 100, az) : halus(SEL + 6, SEL + 90, az); else q = halus(SEL + 4, SEL + 100, Math.min(ax, az)); return q * A * (.85 + n * .5) * (l.pesisir ? 1 - halus(G0 - 20, G0 + 60, z) * .8 : 1) - (q > 0 ? 0 : 1.4) * (ax <= S3 + 1 && az <= S3 + 1 ? 1 : 0); };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = derau(x, z), y = h(x, z); p.setY(i, y); k.copy(W[0]).lerp(n > 0 ? W[1] : W[2], Math.min(1, Math.abs(n))); if (y > 14) k.lerp(batu, halus(14, 42, y) * .5); k.offsetHSL(0, 0, (r() - .5) * .03); c.push(k.r, k.g, k.b); cw.push(y > 14 ? halus(14, 42, y) * .6 : .12); }
  warnaTanah(tg, c, cw); tg.computeVertexNormals(); grup.add(new T.Mesh(tg, bahanTanah.tanah));
  const air = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), bahanAir(l.pesisir ? '#0f6f82' : '#3f6f5c', { transparent: true, opacity: .9 })); air.position.y = -.62; grup.add(air);
  const bebas = (x, z) => { const ax = Math.abs(x), az = Math.abs(z); const D = SEL + 4; return !(ax < D && az < D) && !laut(x, z) && !(z > 50 + G0 && z < D) && !(az < D && ax < S3 + 4 && (x < 0 ? tet.b : tet.t)) && !(ax < D && az < S3 + 4 && (z < 0 ? tet.u : tet.s)); };
  const b = new Pahat(), g = new Pahat();
  if (l.alam === 'kota') for (let i = 0; i < 260; i++) { const a = r() * 6.283, R = SEL + 25 + r() * 260, x = Math.cos(a) * R, z = Math.sin(a) * R; if (!bebas(x, z)) continue; const w = 9 + r() * 9, t = 9 + r() * r() * 50, d = 9 + r() * 8; b.set(x, h(x, z) - 1, z); g.set(x, h(x, z) - 1, z); b.box(0, 0, 0, w, t, d, ['#d9dde0', '#e8dcc3', '#c4d2da', '#e6c7b0', '#b9c6c0'][i % 5] + ' plester'); for (let y = 2; y < t - 2; y += 3.2) for (const s of [-1, 1]) { g.box(0, y, s * d / 2, w * .84, 1.2, .1, r() > .4 ? '#a9c8d8' : '#ffd98a'); g.box(s * w / 2, y, 0, .1, 1.2, d * .84, r() > .4 ? '#a9c8d8' : '#ffd98a'); } }
  if (b.p.length) { wujud(b, grup, false); grup.add(new T.Mesh(g.geo(), bahanCahaya)); }
  const jn = { pesisir: ['kelapa', 'rindang'], kota: ['rindang'], pegunungan: ['pinus', 'rindang'], sabana: ['lontar', 'rindang'], sungai: ['rindang', 'bambu'], persawahan: ['rindang', 'kelapa'] }[l.alam];
  jn.forEach((j, q) => { const a = []; for (let i = 0; i < 1200 && a.length < 190; i++) { const t = r() * 6.283, R = SEL + 14 + r() * 300, x = Math.cos(t) * R, z = Math.sin(t) * R; if (bebas(x, z)) a.push([x, h(x, z) - .4, z, .9 + r() * .7]); } if (a.length) hutan(j, a, grup, false); });
  if (l.gunung) { const q = l.gunung, R = 640, dekat = 1 - q.km / 60, t = 110 + q.t / 3400 * 215 * dekat, x = Math.sin(q.arah) * R, z = -Math.cos(q.arah) * R, m = new Pahat(); m.goyang = .12; m.set(x, -8, z); const f = []; for (let i = 0; i <= 9; i++) f.push([t * 1.9 * Math.pow(1 - i / 9, 1.55) + (i === 9 ? 6 : 7), t * i / 9]); f.push([2, t - 5]); m.putar(0, 0, f, 26, ['#5b8a5a', '#58855a', '#5f8763', '#66886c', '#6e8875', '#77897d', '#808b84', '#8a8f8a', '#949692', '#6b5a50'].map(w => w + ' tanah')); grup.add(new T.Mesh(m.geo(), rangkai(new T.MeshStandardMaterial({ vertexColors: true, fog: false }), 'umum'))); q.pos = [x, t, z]; }
  return { grup, buang() { bongkar(grup); } };
}
