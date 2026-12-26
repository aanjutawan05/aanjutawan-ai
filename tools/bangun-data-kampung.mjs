// Membangun data wilayah game Kampung Indonesia (public/kampung/data) dari paket terbuka:
//   npm pack @nusawilayah/data        (MIT, Kepmendagri No. 300.2.2-2430 Tahun 2025)
//   npm pack @nusawilayah/geo-data    (CC BY 3.0 IGO, batas wilayah BPS 2020 via HDX)
// Pakai: node tools/bangun-data-kampung.mjs <dist data> <dist geo-data>
import fs from 'node:fs';
import path from 'node:path';
const [, , D, G] = process.argv;
if (!D || !G) { console.error('Pakai: node tools/bangun-data-kampung.mjs <dist data> <dist geo-data>'); process.exit(1); }
const OUT = path.join(import.meta.dirname, '..', 'public', 'kampung', 'data');
const baca = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;

function topo(f) {
  const t = baca(f), { scale: s, translate: o } = t.transform;
  const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * s[0] + o[0], y * s[1] + o[1]]; }); });
  const ring = r => { const c = []; for (const i of r) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; c.push(...(c.length ? a.slice(1) : a)); } return c; };
  const geo = Object.values(t.objects)[0].geometries.map(g => ({ kode: g.properties.kode, raw: g.type === 'Polygon' ? [g.arcs] : g.arcs || [] }));
  for (const g of geo) g.poly = g.raw.map(p => p.map(ring));
  return { arcs, geo };
}
const luas = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
function pusat(poly) { // titik berat poligon terbesar
  let b = null, m = 0; for (const p of poly) { const a = Math.abs(luas(p[0])); if (a >= m) { m = a; b = p[0]; } }
  if (!b) return null; let x = 0, y = 0, s = 0;
  for (let i = 0, j = b.length - 1; i < b.length; j = i++) { const k = b[j][0] * b[i][1] - b[i][0] * b[j][1]; s += k; x += (b[i][0] + b[j][0]) * k; y += (b[i][1] + b[j][1]) * k; }
  return s ? [x / (3 * s), y / (3 * s)] : b[0];
}
function sederhana(p, e) { // Douglas-Peucker
  if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, l = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = l ? Math.abs(dx * (ay - p[i][1]) - (ax - p[i][0]) * dy) / l : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > m) { m = d; k = i; } }
    if (m > e) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
// jalur SVG: x = bujur, y = -lintang
function jalur(poly, e, min, bulat) {
  const rs = poly.map(p => p[0]).sort((a, b) => Math.abs(luas(b)) - Math.abs(luas(a)));
  return rs.filter((r, i) => i === 0 || Math.abs(luas(r)) > min).map(r => { const q = sederhana(r, e).map(([x, y]) => [bulat(x), bulat(-y)]); return q.length > 3 ? 'M' + q.slice(0, -1).map(c => c.join(' ')).join('L') + 'Z' : ''; }).join('');
}

const prov = baca(path.join(D, 'provinsi.json'));
const pt = topo(path.join(G, 'provinsi.topo.json'));
// garis pantai = garis batas yang hanya dimiliki satu provinsi, dikurangi batas darat negara
const pakai = new Map();
for (const g of pt.geo) for (const p of g.raw) for (const r of p) for (const i of r) { const k = i < 0 ? ~i : i; pakai.set(k, [...(pakai.get(k) || []), g.kode]); }
const pantai = new Map(), S = 0.05;
const darat = (k, x, y) => (['61', '64', '65'].includes(k) && x > 109.75 && x < 117.2 && y > 0.8) || (k[0] === '9' && x > 140.8 && y < -2.7 && y > -9) || (k === '53' && ((x > 124.92 && y > -9.45 && y < -9.02) || (x > 123.95 && x < 124.45 && y > -9.55 && y < -9.2)));
for (const [k, o] of pakai) if (o.length === 1) { const a = pt.arcs[k]; for (let i = 1; i < a.length; i++) { const n = Math.ceil(Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]) / 0.02);
  for (let j = 0; j < n; j++) { const x = a[i - 1][0] + (a[i][0] - a[i - 1][0]) * j / n, y = a[i - 1][1] + (a[i][1] - a[i - 1][1]) * j / n; if (darat(o[0], x, y)) continue; const q = `${Math.floor(x / S)},${Math.floor(y / S)}`; (pantai.get(q) || pantai.set(q, []).get(q)).push([x, y]); } } }
const pesisir = poly => { let n = 0; for (const p of poly) for (const [x, y] of p[0]) { const cx = Math.floor(x / S), cy = Math.floor(y / S); a: for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of pantai.get(`${cx + i},${cy + j}`) || []) if (Math.hypot(c[0] - x, c[1] - y) < 0.012) { n++; break a; } if (n > 2) return 1; } return 0; };

fs.mkdirSync(OUT, { recursive: true });
const peta = []; let jd = 0, jk = 0, jp = 0;
for (const [kp, np] of prov) {
  const g = pt.geo.find(x => x.kode === kp), c = pusat(g.poly).map(r2);
  peta.push([kp, np.replace('Daerah Khusus Ibukota ', 'DKI ').replace('Daerah Istimewa ', 'DI '), ...c, jalur(g.poly, 0.03, 0.004, r2)]);
  const kt = new Map(topo(path.join(G, 'kabupaten', kp + '.topo.json')).geo.map(x => [x.kode, x.poly]));
  const ct = new Map(topo(path.join(G, 'kecamatan', kp + '.topo.json')).geo.map(x => [x.kode, x.poly]));
  const out = baca(path.join(D, 'kabupaten', kp + '.json')).map(([kk, nk]) => {
    const kpoly = kt.get(kk) || [], kc = (pusat(kpoly) || c).map(r2);
    const kec = baca(path.join(D, 'kecamatan', kk + '.json')).map(([ck, cn]) => {
      const poly = ct.get(ck), cc = ((poly && pusat(poly)) || kc).map(r2), p = poly ? pesisir(poly) : 0;
      const ds = baca(path.join(D, 'desa', ck + '.json')); jd += ds.length; jk++; jp += p;
      return [ck.slice(6), cn, ...cc, p, ds.map(d => { if (/[;]/.test(d[1])) throw d; return d[0].slice(9) + d[1]; }).join(';')];
    });
    return [kk.slice(3), nk, ...kc, jalur(kpoly, 0.006, 0.0004, r3), kec];
  });
  fs.writeFileSync(path.join(OUT, kp + '.json'), '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
}
fs.writeFileSync(path.join(OUT, 'peta.json'), '[\n' + peta.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log({ provinsi: prov.length, kecamatan: jk, pesisir: jp, desa: jd });
