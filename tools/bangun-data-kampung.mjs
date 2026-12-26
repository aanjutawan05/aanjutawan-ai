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
// pulau = kumpulan poligon provinsi yang berbagi garis batas darat
const bagian = []; for (const g of pt.geo) g.poly.forEach((p, i) => bagian.push({ kode: g.kode, ring: p[0], arc: g.raw[i].flat().map(a => a < 0 ? ~a : a), a: Math.abs(luas(p[0])) }));
const induk = bagian.map((_, i) => i), akar = i => induk[i] === i ? i : induk[i] = akar(induk[i]), punya = new Map();
bagian.forEach((b, i) => { for (const a of b.arc) { if (punya.has(a)) induk[akar(i)] = akar(punya.get(a)); else punya.set(a, i); } });
const dalam = (r, x, y) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const pulauDari = (kp, x, y) => { let b = -1, m = 1e9; bagian.forEach((g, i) => { if (g.kode !== kp) return; const d = dalam(g.ring, x, y) ? 0 : Math.min(...g.ring.map(c => Math.hypot(c[0] - x, c[1] - y))); if (d < m) { m = d; b = i; } }); return akar(b); };
const pulau = new Map();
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
      if (ds.length) { const i = pulauDari(kp, ...cc); (pulau.get(i) || pulau.set(i, []).get(i)).push({ k: ck.replaceAll('.', ''), n: cn, x: cc[0], y: cc[1], p, d: ds.length }); }
      return [ck.slice(6), cn, ...cc, p, ds.map(d => { if (/[;]/.test(d[1])) throw d; return d[0].slice(9) + d[1]; }).join(';')];
    });
    return [kk.slice(3), nk, ...kc, jalur(kpoly, 0.006, 0.0004, r3), kec];
  });
  fs.writeFileSync(path.join(OUT, kp + '.json'), '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
}
fs.writeFileSync(path.join(OUT, 'peta.json'), '[\n' + peta.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
// Dunia menyambung: tiap pulau menjadi kisi. Desa diurutkan utara-selatan lalu dipotong menjadi baris sama panjang,
// tiap baris diurutkan barat-timur. Tetangga di kisi = tetangga di lapangan (perkiraan dari titik kecamatan).
const NAMA = [['Jawa', 110, -7.2], ['Sumatra', 101.5, -.5], ['Kalimantan', 114, -1], ['Sulawesi', 120.3, -2.5], ['Papua', 138, -4], ['Bali', 115.15, -8.4], ['Lombok', 116.3, -8.6], ['Sumbawa', 117.4, -8.75], ['Flores', 121, -8.7], ['Timor', 124.3, -9.8], ['Sumba', 119.9, -9.7], ['Madura', 113.4, -7.05], ['Halmahera', 127.9, 1.2], ['Seram', 129.2, -3.1], ['Buru', 126.6, -3.4], ['Bangka', 106, -2.3], ['Belitung', 107.9, -2.9], ['Nias', 97.6, 1.1], ['Batam', 104.03, 1.08], ['Bintan', 104.5, 1.05], ['Ambon', 128.2, -3.65], ['Biak', 136, -1], ['Yapen', 136.2, -1.8], ['Muna', 122.6, -4.9], ['Buton', 122.95, -5.1], ['Alor', 124.6, -8.3], ['Lembata', 123.5, -8.4], ['Simeulue', 96.1, 2.6], ['Siberut', 98.9, -1.4], ['Natuna', 108.2, 3.95]];
const milik = new Map(); for (const [n, x, y] of NAMA) { let b = -1, m = .25; bagian.forEach((g, i) => { const d = dalam(g.ring, x, y) ? 0 : Math.min(...g.ring.map(c => Math.hypot(c[0] - x, c[1] - y))); if (d < m) { m = d; b = i; } }); if (b >= 0 && !milik.has(akar(b))) milik.set(akar(b), n); }
const daftar = [...pulau].map(([i, ks]) => ({ nama: milik.get(i) || 'Pulau ' + ks.slice().sort((a, b) => b.d - a.d)[0].n, ks, n: ks.reduce((a, k) => a + k.d, 0) })).sort((a, b) => b.n - a.n);
const kis = daftar.map(({ nama, ks, n }, me) => {
  ks.sort((a, b) => b.y - a.y || a.x - b.x); const tg = ks[0].y - ks.at(-1).y + .05; let lb = 0, q = Math.max(1, Math.min(10, ks.length >> 2)); for (let i = 0; i < q; i++) { const s = ks.slice(i * ks.length / q | 0, (i + 1) * ks.length / q | 0).map(k => k.x); lb += (Math.max(...s) - Math.min(...s) + .05) / q; }
  const B = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * tg / lb)))), C = Math.ceil(n / B), baris = []; let isi = C, r = null;
  for (const k of ks) { let s = k.d; while (s) { if (isi === C) { baris.push(r = []); isi = 0; } const m = Math.min(s, C - isi); r.push([k, m]); isi += m; s -= m; } }
  // penyeberangan: pulau terdekat, dari pesisir ke pesisir
  const ps = ks.filter(k => k.p), sb = daftar.map((o, j) => { if (j === me) return null; let m = 1e9, e = null; for (const a of ps) for (const b of o.ks) if (b.p) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < m) { m = d; e = b; } } return e && { j, m, k: e.k }; }).filter(Boolean).sort((a, b) => a.m - b.m);
  const pilih = new Map(sb.slice(0, 5).map(e => [e.j, e])); for (const e of sb.filter(e => e.j < 12).slice(0, 4)) pilih.set(e.j, e);
  return [nama, C, baris.map(r => r.sort((a, b) => a[0].x - b[0].x || (a[0].k < b[0].k ? -1 : 1)).map(([k, m]) => k.k + m).join(' ')).join(';'), [...pilih.values()].map(e => [e.j, e.k])];
});
fs.writeFileSync(path.join(OUT, 'pulau.json'), '[\n' + kis.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log('pulau', kis.length, daftar.slice(0, 14).map((d, i) => `${d.nama}:${d.n}(${kis[i][1]})`).join(' '));
console.log({ provinsi: prov.length, kecamatan: jk, pesisir: jp, desa: jd });
