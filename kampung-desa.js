// Tempat nyata di satu desa (masjid, sekolah, toko, kafe, dan lain-lain) untuk membentuk bangunannya di game.
// Sumbernya daftar pengelola lebih dulu, lalu OpenStreetMap lewat Overpass. Hasil disimpan di disk: satu desa ditanyakan sekali saja.
import fs from 'node:fs';
import path from 'node:path';
import { jenisOsm, jenisTempat, JENIS_T } from './public/kampung/js/jenis.js';
const SUMBER = (process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter').split(','), UMUR = 60 * 864e5, KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/;
const km = (a, b) => 111.2 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180)), rata = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const wilayah = new Map(); // berkas provinsi yang sama dengan yang dipakai game
function desa(kode, data) {
  if (!KODE.test(kode)) return null; const [p, k, c, d] = kode.split('.'); if (!wilayah.has(p)) { try { wilayah.set(p, JSON.parse(fs.readFileSync(path.join(data, p + '.json'), 'utf8'))); } catch { return null; } if (wilayah.size > 3) wilayah.delete(wilayah.keys().next().value); }
  const kec = wilayah.get(p)?.find(x => x[0] === k)?.[5].find(x => x[0] === c); if (!kec?.[5]) return null;
  const x = (Array.isArray(kec[5]) ? kec[5] : String(kec[5]).split(';')).map(v => Array.isArray(v) ? v : [v.slice(0, 4), v.slice(4)]).find(v => v[0] === d); return x ? { nama: String(x[1]).trim(), kec: kec[1], lon: kec[2], lat: kec[3] } : null;
}
const aman = s => s.replace(/[^A-Za-z0-9 .'-]/g, '').replace(/[.]/g, '\\\\.').replace(/[ '-]+/g, "[ '-]*");
/* batas desa di OpenStreetMap bila ada; kalau tidak, sekitar titik namanya */
export const tanyaOverpass = d => { const n = aman(d.nama), r = `(around:14000,${d.lat.toFixed(4)},${d.lon.toFixed(4)})`, f = '[name][~"^(amenity|shop|tourism|office|healthcare)$"~"."]';
  return `[out:json][timeout:20];rel${r}[boundary=administrative][admin_level~"^[789]$"][name~"^((desa|kelurahan|kampung|nagari|gampong) )?${n}$",i]->.r;.r map_to_area->.a;node${r}[place~"^(village|suburb|town|quarter|neighbourhood|hamlet)$"][name~"^${n}$",i]->.p;(nwr(area.a)${f};nwr(around.p:1300)${f};);out tags center 250;`; };
export function saring(elemen, d) {
  const lihat = new Set(), per = {}, semua = [];
  for (const e of elemen || []) { const t = e.tags || {}, n = String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 48), k = rata(n); if (k.length < 3 || lihat.has(k) || /^(atm|toilet|parkir|parking)/i.test(n) || /^(parking|bench|toilets|atm|waste|drinking|shelter|information|grave)/.test(t.amenity || t.tourism || '')) continue; const g = ['shop', 'amenity', 'tourism', 'office', 'healthcare'].find(x => t[x]), j = jenisOsm(g, t[g], t.religion, n); if (!JENIS_T[j]) continue; lihat.add(k); const p = e.center || e; semua.push({ n, j, m: Number.isFinite(p.lat) ? km(d, p) : 99, w: t.wikidata || t.website || t.phone ? 0 : 1 }); }
  semua.sort((a, b) => a.w - b.w || a.m - b.m || (a.n < b.n ? -1 : 1)); return semua.filter(x => (per[x.j] = (per[x.j] || 0) + 1) <= JENIS_T[x.j][2] + 1).slice(0, 36).map(({ n, j }) => ({ n, j }));
}
export function tempatDesa({ folder, data, daftar, batas }) {
  const dir = path.join(folder, 'kampung-desa'), jalan = new Map(), gagal = new Map(); let giliran = Promise.resolve(), antre = 0;
  const berkas = k => path.join(dir, k + '.json'), baca = k => { try { return JSON.parse(fs.readFileSync(berkas(k), 'utf8')); } catch { return null; } };
  async function ambil(kode, d) { let salah; for (const u of SUMBER) { try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'KampungGame/1.0' }, body: 'data=' + encodeURIComponent(tanyaOverpass(d)), signal: AbortSignal.timeout(24000) }); if (!r.ok) throw new Error('status ' + r.status); const j = await r.json(); if (j.remark && !j.elements?.length) throw new Error('belum selesai'); const v = { t: Date.now(), a: saring(j.elements, d) }; fs.mkdirSync(dir, { recursive: true }); const s = berkas(kode) + '.' + process.pid; fs.writeFileSync(s, JSON.stringify(v)); fs.renameSync(s, berkas(kode)); return v; } catch (e) { salah = e; } } gagal.set(kode, Date.now()); if (gagal.size > 500) gagal.delete(gagal.keys().next().value); throw salah; }
  return async (req, res) => {
    const kode = String(req.query.kode || ''), d = desa(kode, data); if (!d) return res.status(400).json({ error: 'Desa tidak dikenal.' });
    // tempat yang didaftarkan pengelola: nama wilayahnya cocok dan letaknya memang dekat
    const milik = daftar().filter(t => km(d, t) < 14 && (t.w || []).some(w => rata(w) === rata(d.nama))).slice(0, 8).map(t => ({ n: t.n, j: jenisTempat(t.n, t.jt || t.j), m: 1 }));
    let v = baca(kode), baru = false; if (!v || Date.now() - v.t > UMUR) {
      if (!jalan.has(kode) && antre < 12 && Date.now() - (gagal.get(kode) || 0) > 6e5 && !batas(req)) { antre++; const p = giliran.then(() => ambil(kode, d)).finally(() => { antre--; jalan.delete(kode); }); p.catch(() => {}); giliran = p.then(() => {}, () => {}); jalan.set(kode, p); }
      if (jalan.has(kode)) { try { v = await jalan.get(kode); } catch { baru = true; } } else baru = !v;
    }
    const nm = new Set(milik.map(t => rata(t.n))); res.setHeader('Cache-Control', baru ? 'no-store' : 'private, max-age=900'); res.json({ tempat: [...milik, ...(v?.a || []).filter(t => !nm.has(rata(t.n)))], lengkap: !baru });
  };
}
