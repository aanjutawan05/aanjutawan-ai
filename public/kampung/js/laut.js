// Menyeberang: laut terbuka dengan pulau tujuan di arah sebenarnya (jaraknya dipadatkan).
import * as T from '../vendor/three.js';
import { Pahat, hutan, wujud, rumahWarga } from './bangunan.js';
import { acak, jarak } from './data.js';
import { bahan, bahanCahaya, bahanAir, bongkar } from './bahan.js';
export function bangunLaut(l, tujuan) {
  const r = acak(l.kode + 'laut'), grup = new T.Group(), b = new Pahat(), g = new Pahat(), kolider = [], tempat = [], pulau = [], P = 6.2832;
  const sudut = a => ((a % P) + P) % P, beda = (a, c) => Math.min(sudut(a - c), sudut(c - a)), taruh = [];
  const arah = tujuan.map(t => ({ ...t, km: jarak(l, t.l), a: sudut(Math.atan2(t.l.lon - l.lon, t.l.lat - l.lat)) })).sort((x, y) => x.km - y.km);
  for (const t of arah) { let a = t.a; for (let i = 1; i < 40 && taruh.some(q => beda(q.a, a) < .52); i++) a = t.a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .16; taruh.push({ ...t, a: sudut(a), R: 170 + Math.min(150, Math.sqrt(t.km) * 6) }); }
  let asal = 0, m = -1; for (let a = 0; a < P; a += .1) { const d = Math.min(...taruh.map(t => beda(t.a, a)), 9); if (d > m) { m = d; asal = a; } }
  const pohon = { kelapa: [], rindang: [] };
  const buat = (x, z, R, menghadap) => { const n = 26, H = R * .24, w = ['#e8d49a pasir', '#e3d096 pasir', '#7fa356 rumput', '#6a9a4b rumput', '#5a8a44 rumput']; b.set(x, 0, z); b.goyang = .1; b.putar(0, 0, [[R * 1.12, -2.4], [R, .3], [R * .82, 1.4], [R * .5, H * .7], [R * .2, H], [0, H * 1.05]], n, w); const [dx, dz] = menghadap; for (let i = 0; i < 9; i++) { b.set(x + dx * (R * .94 + i * 1.6), 0, z + dz * (R * .94 + i * 1.6), Math.atan2(dx, dz)); b.box(0, .7, 0, 2.6, .16, 1.5, i % 2 ? '#a5784c' : '#94683f'); if (i % 2) for (const s of [-1.2, 1.2]) b.box(s, -2, 0, .2, 2.8, .2, '#6f4a30'); }
    for (let i = 0; i < 3; i++) { const s = (i - 1) * .5, a = Math.atan2(dx, dz) + s, q = R * .78, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; b.set(X, 1.3, Z, a); g.set(X, 1.3, Z, a); rumahWarga(b, g, r, { w: 7 }); } for (let i = 0; i < 22; i++) { const a = r() * P, q = R * (.3 + r() * .62), X = Math.sin(a) * q, Z = Math.cos(a) * q; if (beda(a, Math.atan2(dx, dz)) < .75 && q > R * .5) continue; pohon[q > R * .7 ? 'kelapa' : 'rindang'].push([x + X, q > R * .82 ? .6 : q > R * .5 ? 1.4 + (R * .82 - q) / (R * .32) * (H * .7 - 1.4) - .2 : H * .7, z + Z, .8 + r() * .5]); } kolider.push({ x, z, rr: R * 1.02, h: 0 }); };
  const ax = Math.sin(asal), az = -Math.cos(asal); buat(ax * 58, az * 58, 34, [-ax, -az]); tempat.push({ id: 'pulanglaut', nama: `Kembali ke ${l.desa}`, x: ax * 12, z: az * 12, r: 5, warna: '#1f8a4c' });
  for (const t of taruh) { const x = Math.sin(t.a), z = -Math.cos(t.a), R = 26 + r() * 10; buat(x * (t.R + R), z * (t.R + R), R, [-x, -z]); tempat.push({ id: 'mendarat', nama: `${t.pulau}, ${Math.round(t.km).toLocaleString('id-ID')} km`, x: x * (t.R - 16), z: z * (t.R - 16), y: 0, r: 8, warna: '#d8202a', l: t.l, km: t.km }); }
  for (let i = 0; i < 3; i++) { const a = r() * P, q = 90 + r() * 60, x = Math.sin(a) * q, z = -Math.cos(a) * q; b.set(x, 0, z); for (let k = 0; k < 5; k++) b.batang([-2 + k, .1, -2], [-2 + k, .1, 2], .18, '#c9a765'); b.tiang(0, .2, 0, .05, 2.6, '#7d4e2d'); b.box(.4, 2.2, 0, .8, .5, .04, '#ffc93c'); tempat.push({ id: 'rumpon', nama: 'Rumpon ikan', x, z, r: 5, warna: '#2374ab' }); }
  for (const j in pohon) if (pohon[j].length) hutan(j, pohon[j], grup, false);
  const benda = []; for (let i = 0; i < 16; i++) { const a = r() * P, q = 45 + r() * 200, x = Math.sin(a) * q, z = -Math.cos(a) * q; if (kolider.some(k => Math.hypot(k.x - x, k.z - z) < k.rr + 6)) continue; const e = new Pahat(); e.box(0, -.3, 0, 1.3, 1, 1.3, '#a5784c'); e.box(0, .3, 0, 1.36, .16, 1.36, '#e8c14a'); const k = new T.Mesh(e.geo(), bahan); k.position.set(x, 0, z); grup.add(k); benda.push({ m: k, w: 'Peti', x, z }); }
  wujud(b, grup); grup.add(new T.Mesh(g.geo(), bahanCahaya));
  const ag = new T.PlaneGeometry(1500, 1500, 60, 60).rotateX(-Math.PI / 2), air = new T.Mesh(ag, bahanAir('#0d6a80')), ap = ag.attributes.position; grup.add(air);
  return { grup, kolider, tempat, benda, petak: [], jenis: 'laut', airY: -.25, menghadap: Math.atan2(-ax, -az), ombak(w) { for (let i = 0; i < ap.count; i++) ap.setY(i, -.25 + Math.sin(ap.getX(i) * .05 + w * 1.1) * .22 + Math.cos(ap.getZ(i) * .06 + w * .8) * .22); ap.needsUpdate = true; }, cari: i => tempat.find(t => t.id === i), batas(p) { const q = Math.hypot(p.x, p.z); if (q > 420) { p.x *= 420 / q; p.z *= 420 / q; } }, tinggi: () => -.1, buang() { bongkar(grup); } };
}
