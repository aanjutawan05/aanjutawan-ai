// Pencarian alamat dan nama tempat untuk game: daftar pengelola lebih dulu, lalu OpenStreetMap (Nominatim).
import { jenisOsm } from './public/kampung/js/jenis.js';
const NOM = 'https://nominatim.openstreetmap.org', simpan = new Map(), MAKS = 500, UMUR = 864e5;
const angka = v => { const n = Number(v); return v !== '' && Number.isFinite(n) ? n : NaN; }, diIndonesia = (a, o) => a > -11.5 && a < 6.5 && o > 94 && o < 142;
const wilayah = a => ['village', 'suburb', 'quarter', 'neighbourhood', 'hamlet', 'city_block', 'town', 'municipality', 'city_district', 'district', 'county', 'subdistrict'].map(k => a?.[k]).filter(Boolean).slice(0, 8);
const bentuk = (h, n) => ({ n: (n || h.name || String(h.display_name || '').split(',')[0]).slice(0, 60), k: String(h.display_name || '').slice(0, 160), lat: +h.lat, lon: +h.lon, j: jenisOsm(h.class || h.category, h.type, '', n || h.name) || '', w: wilayah(h.address) });
// aturan Nominatim: paling banyak satu permintaan per detik, hasil disimpan
let giliran = Promise.resolve(), terakhir = 0, antre = 0;
function tanya(jalur) {
  const c = simpan.get(jalur); if (c && Date.now() - c.t < UMUR) return Promise.resolve(c.v); if (antre > 8) return Promise.reject(new Error('penuh')); antre++;
  const p = giliran.then(async () => { const jeda = terakhir + 1100 - Date.now(); if (jeda > 0) await new Promise(q => setTimeout(q, jeda)); terakhir = Date.now(); const r = await fetch(NOM + jalur, { headers: { 'User-Agent': 'KampungGame/1.0', 'Accept-Language': 'id' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('status ' + r.status); const v = await r.json(); if (simpan.size >= MAKS) simpan.delete(simpan.keys().next().value); simpan.set(jalur, { t: Date.now(), v }); return v; }).finally(() => antre--);
  giliran = p.catch(() => {}); return p;
}
/* koordinat dan nama dari teks atau tautan Google Maps */
export function bacaKoordinat(s) {
  s = String(s).trim(); const m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/i) || s.match(/\/search\/(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/i) || s.match(/^\(?(-?\d{1,2}(?:\.\d+)?)[,\s]+(\d{2,3}(?:\.\d+)?)\)?$/); if (!m) return null;
  const lat = +m[1], lon = +m[2]; let n = ''; try { n = decodeURIComponent((s.match(/\/place\/([^/@?]+)/) || [])[1]?.replace(/\+/g, ' ') || '').slice(0, 60); } catch { /* nama rusak diabaikan */ } return diIndonesia(lat, lon) ? { lat, lon, n } : null;
}
// tautan pendek hanya dari Google Maps, dan hanya alamat tujuannya yang dibaca
export async function bukaTautan(u) {
  for (let i = 0; i < 4; i++) {
    const k = bacaKoordinat(u); if (k) return k; if (!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.|maps\.)?google\.(com|co\.id))\//.test(u)) return null;
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(8000) }), l = r.headers.get('location'); r.body?.cancel().catch(() => {}); if (!l) { const n = u.match(/\/place\/([^/@?]+)/) || u.match(/[?&]q=([^&]+)/); return n ? { teks: decodeURIComponent(n[1].replace(/\+/g, ' ')).slice(0, 120) } : null; } u = new URL(l, u).href;
  } return null;
}
// ejaan nama tempat sering berbeda dengan peta: mesjid/masjid, Alhaqim/Al Hakim, Annur/An Nur, SMAN/SMA Negeri
export function ejaan(q) {
  const s = q.replace(/\s+/g, ' ').trim(), baku = s.replace(/\b(mesjid|mesjit|masjit|mosque)\b/gi, 'Masjid').replace(/\bmus(h|s)?oll?ah?\b/gi, 'Musholla').replace(/\b(SD|SMP|SMA|SMK)N\b/gi, '$1 Negeri');
  const suci = /\b(masjid|musholla|langgar|surau|pesantren|ponpes)\b/i.test(baku), pisah = suci ? baku.replace(/\b(al)[- ]?(?=[a-z]{3})/gi, 'Al ').replace(/\b(an(?=n)|at(?=t)|ar(?=r)|as(?=s)|ad(?=d)|az(?=z))(?=[a-z]{3})/gi, '$1 ') : baku;
  return [...new Map([s, baku, pisah, pisah.replace(/q/gi, 'k'), suci ? pisah.replace(/\b(al|an|at|ar|as|ad|az) (?=[a-z])/gi, '$1') : s].map(x => [x.toLowerCase(), x])).values()].slice(0, 5);
}
const km = (a, b) => 111.2 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
const rata = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const cocokDaftar = (daftar, q) => { const k = rata(q).split(' ').filter(Boolean), rapat = s => rata(ejaan(s).at(-1)).replace(/ /g, '').replace(/q/g, 'k'), p = rapat(q); return k.length ? daftar.filter(t => { const n = rata(t.n); return k.every(x => n.includes(x)) || (p.length > 4 && rapat(t.n).includes(p)); }).slice(0, 8) : []; };
export function cariTempat({ daftar, batas }) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store'); const s = (v, n = 120) => typeof v === 'string' ? v.trim().slice(0, n) : '', q = s(req.query.q), milik = daftar();
    if (batas(req, req.query.lokal ? 'l' : 'o')) return res.status(429).json({ error: 'Terlalu banyak pencarian. Tunggu sebentar.' });
    try {
      let t = null, teks = q; if (req.query.tautan) { t = await bukaTautan(s(req.query.tautan, 500)); if (t?.teks) { teks = t.teks; t = null; } else if (!t) return res.json({ hasil: [] }); } else if (req.query.lat !== undefined) { const lat = angka(s(req.query.lat)), lon = angka(s(req.query.lon)); if (!diIndonesia(lat, lon)) return res.status(400).json({ error: 'Lokasi itu di luar Indonesia.' }); t = { lat, lon, n: s(req.query.n, 60) }; }
      if (t) { const h = await tanya(`/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${t.lat.toFixed(5)}&lon=${t.lon.toFixed(5)}`).catch(() => ({})); return res.json({ hasil: [{ ...bentuk(h, t.n || (h.name ? '' : 'Lokasi pilihanmu')), lat: t.lat, lon: t.lon }] }); }
      const a = cocokDaftar(milik, teks).map(x => ({ n: x.n, k: x.k || '', lat: x.lat, lon: x.lon, j: x.j || '', w: x.w || [] })); if (req.query.lokal || teks.length < 3) return res.json({ hasil: a });
      // yang dekat dengan desa pemain didahulukan
      const [la, lo] = s(req.query.dekat, 30).split(',').map(angka), dk = diIndonesia(la, lo) ? { lat: +la.toFixed(1), lon: +lo.toFixed(1) } : null, area = dk ? `&viewbox=${(dk.lon - .5).toFixed(1)},${(dk.lat + .5).toFixed(1)},${(dk.lon + .5).toFixed(1)},${(dk.lat - .5).toFixed(1)}` : '';
      let b = []; try { for (const e of ejaan(teks)) { b = (await tanya(`/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=id${area}&q=${encodeURIComponent(e)}`)).map(h => bentuk(h)); if (b.length || a.length) break; } if (dk) b = b.map(x => [km(dk, x), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); } catch (e) { if (!a.length) throw e; }
      res.json({ hasil: [...a, ...b].slice(0, 12) });
    } catch { res.status(503).json({ error: 'Layanan peta sedang sibuk. Coba lagi sebentar.' }); }
  };
}
/* nomor WhatsApp dalam bentuk 62…; kosong bila tidak masuk akal */
export const nomorWa = v => { const s = String(v || '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^0/, '62').replace(/^8/, '628'); return /^62\d{8,13}$/.test(s) ? s : ''; };
/* satu baris daftar pengelola: "Nama | koordinat atau tautan Google Maps | jenis | WhatsApp | keterangan"; dua yang terakhir untuk promosi usaha */
export const barisTempat = t => [t.n, t.a, t.jt || '', t.wa || '', t.ket || ''].join(' | ').replace(/( \| )+$/, '');
export async function bacaDaftar(teks, lama = []) {
  let baru = 0; const hasil = [], salah = [], J = new Set(['', 'rumah', 'toko', 'warung', 'ibadah', 'sekolah', 'pasar', 'puskesmas', 'balai', 'terminal']);
  for (const [i, b] of String(teks).split(/\r?\n/).entries()) { if (!b.trim()) continue; if (hasil.length >= 200) { salah.push('Paling banyak 200 tempat.'); break; } const [n, k = '', j = '', w = '', kt = ''] = b.split('|').map(x => x.trim()), jn = j.toLowerCase(), wa = nomorWa(w), promo = { wa: wa || undefined, ket: kt.slice(0, 160) || undefined }; if (w && !wa) { salah.push(`Baris ${i + 1}: nomor WhatsApp tidak benar`); continue; } const ada = lama.find(x => x.n === n && x.a === k && x.jt === jn); if (ada) { hasil.push({ ...ada, ...promo }); continue; } let t = null; try { t = await bukaTautan(k); } catch { /* dianggap tidak terbaca */ } if (!n || !t || t.teks || !J.has(jn)) { salah.push(`Baris ${i + 1}: ${!n ? 'nama kosong' : !J.has(jn) ? `jenis "${j}" tidak dikenal` : 'lokasi tidak terbaca'}`); continue; }
    const h = ++baru > 20 ? {} : await tanya(`/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${t.lat.toFixed(5)}&lon=${t.lon.toFixed(5)}`).catch(() => ({})); hasil.push({ n: n.slice(0, 60), a: k.slice(0, 300), lat: t.lat, lon: t.lon, j: jn === 'rumah' ? '' : jn, jt: jn, k: String(h.display_name || '').slice(0, 160), w: wilayah(h.address), ...promo }); }
  return { hasil, salah };
}
