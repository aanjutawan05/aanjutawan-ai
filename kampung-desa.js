// Tempat nyata di satu desa (masjid, sekolah, toko, kafe, dan lain-lain) untuk membentuk bangunannya di game.
// Urutannya: daftar pengelola, lalu Overture Maps dan tinggi dari satelit (kampung-peta.js), lalu rincian OpenStreetMap lewat Overpass.
// Hasil disimpan di disk: satu desa ditanyakan sekali saja.
// Jalan, gang, dan bangunan di sekitar pusat desa ikut diambil supaya denahnya sama dengan peta.
import fs from 'node:fs';
import path from 'node:path';
import { jenisOsm, jenisTempat, JENIS_T } from './public/kampung/js/jenis.js';
import { warnaPetak } from './kampung-warna.js';
import { alamSekitar } from './kampung-alam.js';
import { simpananUbin } from './kampung-ubin.js';
import { BATAS, geserPetak, susunWilayah } from './kampung-wilayah.js';
import { kelompok, letakDesa, sikukan, ukurTinggi, unsurSekitar } from './kampung-peta.js';
const SUMBER = (process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter').split(','), UMUR = 14 * 864e5, KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/, BAGIAN = /^(.{13})~(-?\d{1,2})_(-?\d{1,2})$/;
const km = (a, b) => 111.2 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180)), rata = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const wilayah = new Map(); // berkas provinsi yang sama dengan yang dipakai game
function desa(kode, data) {
  if (!KODE.test(kode)) return null; const [p, k, c, d] = kode.split('.'); if (!wilayah.has(p)) { try { wilayah.set(p, JSON.parse(fs.readFileSync(path.join(data, p + '.json'), 'utf8'))); } catch { return null; } if (wilayah.size > 3) wilayah.delete(wilayah.keys().next().value); }
  const kec = wilayah.get(p)?.find(x => x[0] === k)?.[5].find(x => x[0] === c); if (!kec?.[5]) return null;
  const x = (Array.isArray(kec[5]) ? kec[5] : String(kec[5]).split(';')).map(v => Array.isArray(v) ? v : [v.slice(0, 4), v.slice(4)]).find(v => v[0] === d); return x ? { kel: String(x[0])[0] === '1', nama: String(x[1]).trim(), kec: kec[1], lon: kec[2], lat: kec[3], saudara: () => (Array.isArray(kec[5]) ? kec[5] : String(kec[5]).split(';')).map(v => Array.isArray(v) ? v[1] : v.slice(4)).map(n => String(n).trim()) } : null;
}
const aman = s => s.replace(/[^A-Za-z0-9 .'-]/g, '').replace(/[.]/g, '\\\\.').replace(/[ '-]+/g, "[ '-]*");
const tanyaDekat = (lat, lon) => `[out:json][timeout:20];nwr(around:700,${lat.toFixed(5)},${lon.toFixed(5)})[name][~"^(amenity|shop|tourism|office|healthcare)$"~"."];out tags center 160;`;
// ---------- jalan, gang, dan bangunan di sekitar pusat desa ----------
const KELAS = { trunk: 0, primary: 0, secondary: 0, tertiary: 0, trunk_link: 0, primary_link: 0, secondary_link: 0, tertiary_link: 0, residential: 1, unclassified: 1, living_street: 1, road: 1, service: 2, pedestrian: 2, footway: 2, path: 2, track: 2, steps: 2, cycleway: 2 };
/* petak desa di game berukuran sama dengan aslinya: 394 x 294 meter di sekitar titik yang dipilih, ditambah sedikit tepian */
export const PETAK = [197, 147]; const TEPI = 14, JALAN = `[highway~"^(${Object.keys(KELAS).join('|')})$"][footway!~"^(sidewalk|crossing)$"]`;
const tanyaPeta = (lat, lon) => { const x = (PETAK[0] + TEPI) / 111200 / Math.cos(lat * Math.PI / 180), z = (PETAK[1] + TEPI) / 111200, a = `(${(lat - z).toFixed(6)},${(lon - x).toFixed(6)},${(lat + z).toFixed(6)},${(lon + x).toFixed(6)})`; return `[out:json][timeout:22];way${a}${JALAN};out tags geom 900;(way${a}[building];rel${a}[building][type=multipolygon];way${a}["building:part"];);out tags geom 3500;way${a}[waterway~"^(river|stream|canal)$"];out tags geom 40;`; };
const meter = (c, p) => [(p.lon - c[1]) * 111200 * Math.cos(c[0] * Math.PI / 180), (c[0] - p.lat) * 111200], angka = Number.isFinite;
/* titik yang hampir segaris dibuang supaya berkas kecil */
function ringkas(t, e = 1.6) { if (t.length < 3) return t; const [a, z] = [t[0], t[t.length - 1]], l = Math.hypot(z[0] - a[0], z[1] - a[1]); let k = 0, m = 0; for (let i = 1; i < t.length - 1; i++) { const d = l < .01 ? Math.hypot(t[i][0] - a[0], t[i][1] - a[1]) : Math.abs((z[0] - a[0]) * (a[1] - t[i][1]) - (a[0] - t[i][0]) * (z[1] - a[1])) / l; if (d > m) { m = d; k = i; } } return m > e ? [...ringkas(t.slice(0, k + 1), e).slice(0, -1), ...ringkas(t.slice(k), e)] : [a, z]; }
/* "12", "12.5 m", atau "40'" menjadi meter; 0 bila tidak tertulis */
export const tinggiTag = v => { const m = /^\s*~?(\d+(?:[.,]\d+)?)\s*(m|meter|metre|ft|'|feet)?/i.exec(String(v ?? '')); if (!m) return 0; const n = +m[1].replace(',', '.') * (/^(ft|'|feet)/i.test(m[2] || '') ? .3048 : 1); return n > 1 && n < 900 ? Math.round(n * 10) / 10 : 0; };
const luas = t => { let a = 0; for (let i = 0; i < t.length; i++) { const [p, q] = [t[i], t[(i + 1) % t.length]]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); }, teks = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n), sat = v => Math.round(v * 10) / 10;
/* satu bangunan: [jenis, tinggi meter, jumlah lantai, denah x,z,..., keterangan lain yang tercatat]. Denahnya garis tepi asli, bukan kotak. */
export function susunBangunan(e, c) {
  const t = e.tags || {}, hasil = [], garis = e.type === 'relation' || e.members ? (e.members || []).filter(m => m.geometry && m.role !== 'inner').map(m => m.geometry) : e.geometry ? [e.geometry] : [];
  for (const g of garis) { let p = g.filter(q => q && angka(q.lat) && angka(q.lon)).map(q => meter(c, q)); if (e.ubin) { p = sikukan(p); p.push(p[0]); } if (p.length < 4 || Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) > .5) continue; p = ringkas(p, .25).slice(0, -1); if (p.length < 3 || luas(p) < 4) continue; if (p.length > 60) p = ringkas([...p, p[0]], 1).slice(0, -1);
    const bg = String(t.building || t['building:part'] || ''), n = teks(t.name, 48), gol = ['amenity', 'shop', 'tourism', 'office', 'healthcare'].find(k => t[k]), umum = /^(yes|residential|house|detached|semidetached_house|terrace|apartments|bungalow|hut|no)$/.test(bg), j = jenisOsm(gol, gol ? t[gol] : umum ? '' : bg, t.religion, n), x = {};
    if (n) x.n = n; if (t['roof:shape']) x.a = teks(t['roof:shape'], 16); for (const [k, v] of [['w', t['building:colour']], ['ca', t['roof:colour']]]) if (/^(#[0-9a-f]{3,6}|[a-z]{3,20})$/i.test(v || '')) x[k] = v.toLowerCase(); if (t['building:material']) x.m = teks(t['building:material'], 16); if (tinggiTag(t.kira)) x.k = tinggiTag(t.kira); const ha = tinggiTag(t['roof:height']); if (ha) x.ha = ha; if (t['building:part'] && !t.building) x.p = tinggiTag(t.min_height) || (+t['building:min_level'] || 0) * 3.2 || .01;
    hasil.push([j && JENIS_T[j] ? j : bg === 'yes' ? '' : teks(bg, 16), tinggiTag(t.height || t['building:height']), Math.min(150, Math.max(0, Math.round(+t['building:levels']) || 0)), p.flatMap(q => [sat(q[0]), sat(q[1])]), ...(Object.keys(x).length ? [x] : [])]); }
  return hasil;
}
export function susunPeta(elemen, c) {
  const j = [], g = [], w = []; for (const e of elemen || []) { const t = e.tags || {}; if (t.building || t['building:part']) { if (t.building !== 'no') g.push(...susunBangunan(e, c)); continue; } if (!e.geometry) continue; const q = ringkas(e.geometry.filter(p => p && angka(p.lat) && angka(p.lon)).map(p => meter(c, p)), .8).flatMap(q => [sat(q[0]), sat(q[1])]); if (q.length < 4) continue; if (t.waterway) w.push(q); else if (t.highway) j.push([KELAS[t.highway] ?? 1, teks(t.name, 40), q]); } return { j, g, w };
}
/* bagian desa yang ditampilkan: petak dengan jalan, bangunan, dan tempat bernama terbanyak, tidak jauh dari titik pusatnya */
export function pilihPetak(elemen, tempat, c) {
  const a = []; for (const e of elemen || []) { if (e.center && !e.geometry) { a.push([...meter(c, e.center), 2.5]); continue; } const g = (e.geometry || []).filter(p => p && angka(p.lat)).map(p => meter(c, p)); for (let i = 1; i < g.length; i++) { const l = Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]), n = Math.max(1, Math.round(l / 12)); for (let q = 0; q < n; q++) a.push([g[i - 1][0] + (g[i][0] - g[i - 1][0]) * (q + .5) / n, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * (q + .5) / n, l / n * (e.tags?.name ? 1.4 : .8)]); } }
  for (const t of tempat) if (angka(t.x)) a.push([t.x, t.z, 45]); let b = null; for (let x = -400; x <= 400; x += 40) for (let z = -400; z <= 400; z += 40) { let v = 0; for (const q of a) if (Math.abs(q[0] - x) < PETAK[0] && Math.abs(q[1] - z) < PETAK[1]) v += q[2]; v *= 1 - Math.hypot(x, z) / 1500; if (!b || v > b.v) b = { v, x, z }; }
  return b && b.v ? [c[0] - b.z / 111200, c[1] + b.x / 111200 / Math.cos(c[0] * Math.PI / 180)] : c;
}
export function saring(elemen, d, c) {
  const lihat = new Set(), per = {}, semua = [];
  for (const e of elemen || []) { const t = e.tags || {}, n = String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 48), k = rata(n); if (k.length < 3 || lihat.has(k) || /^(atm|toilet|parkir|parking)/i.test(n) || /^(parking|bench|toilets|atm|waste|drinking|shelter|information|grave)/.test(t.amenity || t.tourism || '')) continue; const g = ['shop', 'amenity', 'tourism', 'office', 'healthcare'].find(x => t[x]), dl = q => q && Math.abs(q[0]) < PETAK[0] && Math.abs(q[1]) < PETAK[1], j = jenisOsm(g, t[g], t.religion, n); if (!JENIS_T[j]) continue; lihat.add(k); const p = e.center || e; semua.push({ n, j, m: Number.isFinite(p.lat) ? km(c ? { lat: c[0], lon: c[1] } : d, p) : 99, q: c && Number.isFinite(p.lat) ? meter(c, p).map(Math.round) : null, d: c && Number.isFinite(p.lat) && dl(meter(c, p)) ? 3 : 1, w: t.wikidata || t.website || t.phone ? 0 : 1 }); }
  semua.sort((a, b) => a.w - b.w || a.m - b.m || (a.n < b.n ? -1 : 1)); return semua.filter(x => (per[x.j + x.d] = (per[x.j + x.d] || 0) + 1) <= JENIS_T[x.j][2] * x.d + 1).sort((a, b) => b.d - a.d).slice(0, 60).map(({ n, j, q }) => q ? { n, j, x: q[0], z: q[1] } : { n, j });
}
/* batas RT dan RW yang sudah dipetakan warga (Overture Maps, dari OpenStreetMap): dimuat sekali, dicari menurut kotaknya */
let RTRW = null; export function batasRt(c) {
  if (!RTRW) { try { RTRW = JSON.parse(fs.readFileSync(new URL('./kampung-rtrw.json', import.meta.url), 'utf8')).map(([n, r]) => { const p = []; let x = 0, y = 0, a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; p.push(x, y); a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); } return { n: (/^(?:RT|RW)[\s./\dIVX]*(?:RW[\s./\dIVX]*)?/i.exec(n)?.[0] || n).replace(/[\s,/]+$/, '').slice(0, 20), p, k: [a, b, d, e] }; }); } catch (e) { console.error('rtrw', e.message); RTRW = []; } }
  const f = Math.cos(c[0] * Math.PI / 180) * 1.112, X = c[1] * 1e5, Y = c[0] * 1e5, w = PETAK[0] / f, h = PETAK[1] / 1.112; return RTRW.filter(({ k }) => k[1] > X - w && k[0] < X + w && k[3] > Y - h && k[2] < Y + h).slice(0, 60).map(({ n, p }) => [n, p.map((v, i) => Math.round(i % 2 ? (Y - v) * 1.112 : (v - X) * f))]);
}
export function tempatDesa({ folder, data, daftar, batas }) {
  const dir = path.join(folder, 'kampung-desa'), jalan = new Map(), gagal = new Map(); let antre = 0;
  const berkas = k => path.join(dir, k + '.json'), baca = k => { try { return JSON.parse(fs.readFileSync(berkas(k), 'utf8')); } catch { return null; } };
  async function tanya(q) { let salah; for (const u of SUMBER) { try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'KampungGame/1.0' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(24000) }); if (!r.ok) throw new Error('status ' + r.status); const j = await r.json(); if (j.remark && !j.elements?.length) throw new Error('belum selesai'); return j.elements || []; } catch (e) { salah = e; } } throw salah; }
  simpananUbin(path.join(dir, '..', 'kampung-ubin'));
  // simpanan yang lama tidak dibuka dihapus supaya disk tidak penuh
  const rapikan = () => { try { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (/^[\w.~-]+\.json$/.test(f) && Date.now() - fs.statSync(p).mtimeMs > 60 * 864e5) fs.unlinkSync(p); } } catch { } }; setTimeout(rapikan, 6e4).unref(); setInterval(rapikan, 864e5).unref();
  /* alam asli di sekitar petak; bila sumbernya sedang tidak bisa dibuka, dicoba lagi pada kunjungan berikutnya */
  const aJalan = new Map(), aGagal = new Map(); function beriAlam(kode, c) { if (aJalan.has(kode)) return aJalan.get(kode); if (Date.now() - (aGagal.get(kode) || 0) < 6e5) return Promise.resolve(null); const p = alamSekitar(c).catch(e => { aGagal.set(kode, Date.now()); if (aGagal.size > 500) aGagal.delete(aGagal.keys().next().value); console.error('alam', kode, e.message); return null; }).finally(() => aJalan.delete(kode)); aJalan.set(kode, p); return p; }
  const simpan = (kode, v) => { fs.mkdirSync(dir, { recursive: true }); const s = berkas(kode) + '.' + process.pid; fs.writeFileSync(s, JSON.stringify(v)); fs.renameSync(s, berkas(kode)); return v; };
  const titik = c => ({ lat: c[0], lon: c[1] }), sekotak = (e, c, x, z) => { let a = 1e9, b = -1e9, p = 1e9, q = -1e9; for (const o of e.geometry || []) { const [m, n] = meter(c, o); a = Math.min(a, m); b = Math.max(b, m); p = Math.min(p, n); q = Math.max(q, n); } return b > -x && a < x && q > -z && p < z; };
  /* letak desa, petak teramainya, bangunan, jalan, tempat, dan tinggi dari satelit; biasanya selesai dalam dua sampai empat detik */
  async function ambilBagian(kode, d, c) {
    try { const u = await unsurSekitar(titik(c), 330), p = susunPeta(u.filter(e => e.geometry && sekotak(e, c, PETAK[0] + TEPI, PETAK[1] + TEPI)), c); const [m] = await Promise.all([beriAlam(kode, c), isiTinggi(p, c)]); return simpan(kode, { v: 6, m, t: p.tanpaTinggi ? Date.now() - UMUR + 864e5 : Date.now(), c, a: saring(u.filter(e => e.type === 'node'), d, c).filter(t => angka(t.x) && Math.abs(t.x) < PETAK[0] && Math.abs(t.z) < PETAK[1]), p }); } catch (e) { gagal.set(kode, Date.now()); console.error('bagian desa', kode, e.message); throw e; }
  }
  const isiTinggi = async (p, c) => { p.s = 1; try { const a = p.g.map(g => ({ g, pg: g[3] })); await ukurTinggi(titik(c), [PETAK[0] + TEPI, PETAK[1] + TEPI], a); for (const { g, tinggi } of a) if (tinggi) (g[4] ||= {}).s = tinggi; } catch { p.tanpaTinggi = 1; } };
  /* seluruh wilayah: dihitung sekali sesudah petak pusatnya ada */
  const wJalan = new Map(); async function wilayah(kode, d) { const v = baca(kode); if (v?.v !== 6 || !v.c) return null; const k = 'w-' + kode, a = baca(k), sama = a?.v >= 1 && a.c?.join() === v.c.join(); if (sama && a.v === 3 && Date.now() - a.t < UMUR * 4) return a; if (wJalan.has(k)) return wJalan.get(k); if (wJalan.size >= 4 || Date.now() - (gagal.get(k) || 0) < 3e5) return sama ? a : null; const p = susunWilayah(v.c, d).then(h => simpan(k, { ...h, c: v.c })).catch(e => { gagal.set(k, Date.now()); console.error('wilayah', kode, e.message); return sama ? a : null; }).finally(() => wJalan.delete(k)); wJalan.set(k, p); return p; }
  async function ambil(kode, d) {
    try {
      const dk = daftar().filter(t => km(d, t) < 14 && (t.w || []).some(w => rata(w) === rata(d.nama)))[0], w = await letakDesa(d, d.saudara()), kira = w.kira && !dk; let c = w.kira && dk ? [dk.lat, dk.lon] : [w.lat, w.lon], u = await unsurSekitar(titik(c), 620); const rumah = a => a.filter(e => e.tags.building).length;
      // titik nama kadang jatuh di sawah atau hutan: cari permukiman di sekitarnya
      if (rumah(u) < 25) { const b = (await kelompok(titik(c), { minimal: 12, lingkar: 1 }))[0] || (rumah(u) < 6 && (await kelompok(titik(c), { minimal: 4 }))[0]); if (b && b.n > rumah(u) * 1.3) { c = [b.lat, b.lon]; u = await unsurSekitar(titik(c), 620); } }
      const tempat = u.filter(e => e.type === 'node'), c3 = pilihPetak(u.filter(e => e.tags.highway || e.tags.building).map(e => e.tags.building ? { tags: e.tags, center: e.geometry[0] } : e), saring(tempat, d, c), c), p = susunPeta(u.filter(e => e.geometry && sekotak(e, c3, PETAK[0] + TEPI, PETAK[1] + TEPI)), c3); if (kira) p.kira = 1; const [m] = await Promise.all([beriAlam(kode, c3), isiTinggi(p, c3)]);
      const v = simpan(kode, { v: 6, m, t: p.tanpaTinggi ? Date.now() - UMUR + 864e5 : Date.now(), c: c3, a: saring(tempat, d, c3), p }); rinci(kode, d); return v;
    } catch (e) { gagal.set(kode, Date.now()); if (gagal.size > 500) gagal.delete(gagal.keys().next().value); console.error('peta desa', kode, e.message); throw e; }
  }
  /* sesudahnya, tanpa ditunggu pemain: denah OpenStreetMap yang lebih teliti (0,1 meter) dan nama tempatnya, bila Overpass sedang longgar */
  const coba = new Map(); let antreR = 0, giliranR = Promise.resolve(); function rinci(kode, d) {
    if (antreR >= 20 || process.env.TANPA_RINCI || Date.now() - (coba.get(kode) || 0) < 36e5) return; coba.set(kode, Date.now()); if (coba.size > 500) coba.delete(coba.keys().next().value); antreR++; giliranR = giliranR.then(async () => { const v = baca(kode); if (v?.v !== 6 || v.r) return; const [e, q] = [await tanya(tanyaPeta(...v.c)), await tanya(tanyaDekat(...v.c))], o = susunPeta(e, v.c), tg = a => { let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; } return [x * 2 / a.length, z * 2 / a.length]; }, lk = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return luas(p); };
      if (o.g.length) { const lama = v.p.g.map(g => ({ g, c: tg(g[3]), l: lk(g[3]) })), baru = o.g.map(g => ({ g, c: tg(g[3]), l: lk(g[3]) })); for (const b of baru) for (const a of lama) if (!a.x && Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) < Math.min(6, .35 * Math.sqrt(Math.max(a.l, b.l))) + .5) { a.x = 1; const t = a.g[4]; if (t?.s) (b.g[4] ||= {}).s ??= t.s; if (!b.g[0] && a.g[0]) b.g[0] = a.g[0]; } v.p.g = [...baru.map(b => b.g), ...lama.filter(a => !a.x && !baru.some(b => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) < .45 * Math.sqrt(b.l))).map(a => a.g)]; }
      if (o.j.length >= v.p.j.length * .7) { v.p.j = o.j; v.p.w = o.w; } const osm = saring(q, d, v.c), nm = new Set(osm.map(t => rata(t.n))); v.a = [...osm, ...v.a.filter(t => !nm.has(rata(t.n)))].slice(0, 70); v.r = 1; simpan(kode, v); }).catch(() => {}).finally(() => { antreR--; });
  }
  /* satu desa hanya diunduh sekali walau diminta bersamaan: petak pusat, petak lain, dan peta seluruh desa saling menunggu */
  const kerja = (k, buat) => { if (!jalan.has(k)) { antre++; const p = buat().finally(() => { antre--; jalan.delete(k); }); p.catch(() => {}); jalan.set(k, p); } return jalan.get(k); };
  const boleh = (k, req) => jalan.has(k) || (antre < 6 && Date.now() - (gagal.get(k) || 0) > 6e5 && !batas(req)), pusat = async (k, d, req) => { const v = baca(k); if (v?.v === 6) return v; if (!boleh(k, req)) throw new Error('belum siap'); return kerja(k, () => ambil(k, d)); };
  /* warna tanah petak ini dari satelit, 46 x 46 titik; diminta game sesudah desanya tampil */
  const cJalan = new Map(), cGagal = new Map(); function warnaDesa(kode, c, req) { const k = 's-' + kode, a = baca(k); if (a?.c?.join() === c.join()) return a.w; if (cJalan.has(k)) return cJalan.get(k); if (cJalan.size > 7 || Date.now() - (cGagal.get(k) || 0) < 6e5 || batas(req)) return null; const p = warnaPetak(c, 46, 10).then(w => simpan(k, { v: 1, t: Date.now(), c, w }).w).catch(e => { cGagal.set(k, Date.now()); if (cGagal.size > 500) cGagal.delete(cGagal.keys().next().value); console.error('warna desa', kode, e.message); return null; }).finally(() => cJalan.delete(k)); cJalan.set(k, p); return p; }
  return async (req, res) => {
    const kode = String(req.query.kode || ''), bg = BAGIAN.exec(kode), d = desa(bg ? bg[1] : kode, data), ij = bg && [+bg[2], +bg[3]]; if (!d || (ij && (!(ij[0] || ij[1]) || Math.abs(ij[0]) > BATAS[0] || Math.abs(ij[1]) > BATAS[1]))) return res.status(400).json({ error: 'Desa tidak dikenal.' });
    if (req.query.warna) { const c = baca(kode)?.c, w = c ? await warnaDesa(kode, c, req) : null; res.setHeader('Cache-Control', w ? 'public, max-age=86400' : 'no-store'); return res.json({ w: w || '' }); }
    let induk = ij && baca(bg[1]); if (ij && induk?.v !== 6) { try { induk = await pusat(bg[1], d, req); } catch { return res.status(503).json({ error: 'Peta desa belum siap.' }); } }
    if (req.query.wilayah) { let w = null; try { await pusat(kode, d, req); if (!batas(req)) w = await wilayah(kode, d); } catch { } res.setHeader('Cache-Control', w ? 'private, max-age=900' : 'no-store'); return res.json(w ? { n: w.n, batas: w.batas, k: w.k, b: w.b } : { n: 0, k: [] }); }
    // tempat yang didaftarkan pengelola: nama wilayahnya cocok dan letaknya memang dekat
    const milik = ij ? [] : daftar().filter(t => km(d, t) < 14 && (t.w || []).some(w => rata(w) === rata(d.nama))).slice(0, 8);
    let v = baca(kode), baru = false; if (v && ![3, 4, 5, 6].includes(v.v)) v = null; if (!v || v.v !== 6 || Date.now() - v.t > UMUR) {
      if (boleh(kode, req)) kerja(kode, () => ij ? ambilBagian(kode, d, geserPetak(induk.c, ij)) : ambil(kode, d));
      if (jalan.has(kode)) { try { v = await jalan.get(kode); } catch { baru = !v; } } else baru = !v;
    }
    if (v?.v === 6 && !v.r && !ij) rinci(kode, d); if (ij && v?.c && induk.c && Math.hypot(...meter(geserPetak(induk.c, ij), titik(v.c))) > 3) { try { v = await ambilBagian(kode, d, geserPetak(induk.c, ij)); } catch { } }
    if (v?.v === 6 && v.c && v.m?.v !== 1) { const m = await Promise.race([beriAlam(kode, v.c), new Promise(q => setTimeout(q, 12000, null))]); if (m) { v = { ...(baca(kode) || v), m }; try { simpan(kode, v); } catch { } } }
    const punya = milik.map(t => { const q = v?.c && Number.isFinite(t.lat) ? meter(v.c, t).map(Math.round) : null; return { n: t.n, j: jenisTempat(t.n, t.jt || t.j), m: 1, ...(t.wa || t.ket ? { u: [t.wa || '', t.ket || ''] } : {}), ...(q && { x: q[0], z: q[1] }) }; }), nm = new Set(punya.map(t => rata(t.n))); res.setHeader('Cache-Control', baru ? 'no-store' : 'private, max-age=900'); res.json({ pusat: v?.c || null, alam: v?.m || null, rt: v?.c ? batasRt(v.c) : [], peta: v?.p?.j?.length || v?.p?.g?.length > (v?.p?.s ? 0 : 2) ? v.p : null, tempat: [...punya, ...(v?.a || []).filter(t => !nm.has(rata(t.n)))], lengkap: !baru });
  };
}
