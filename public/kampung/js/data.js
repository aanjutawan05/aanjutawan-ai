import { GUNUNG, BUDAYA } from './budaya.js';
const cache = new Map();
/* tempat nyata di desa; menunggu sebentar saja, sisanya menyusul lewat 'nanti' */
const nyataC = new Map(), samaN = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
/* daftar objek wisata terkenal: { kode provinsi: [[nama, bentuk, kode desa]] } */
let wisataP; export const muatWisata = () => wisataP ||= Promise.all([ambil('wisata'), ambil('wisata-alam').catch(() => ({}))]).then(([a, b]) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = [...(a[k] || []), ...(b[k] || [])]; return o; }).catch(e => { wisataP = null; throw e; });
async function tambahWisata(a, kode) { const k = kode.replace(/\./g, ''), w = ((await muatWisata().catch(() => ({})))[k.slice(0, 2)] || []).filter(x => x[2] === k).slice(0, 6); for (const [n] of w) { const s = samaN(n), i = a.findIndex(t => { const q = samaN(t.n); return q === s || (q.length > 7 && s.includes(q)) || (s.length > 7 && q.includes(s)); }), lama = i >= 0 ? a.splice(i, 1)[0] : {}; a.unshift({ x: lama.x, z: lama.z, n, j: 'wisata', m: 1 }); } return a; }
export async function tempatDesa(kode, tunggu = 1800) {
  const c = nyataC.get(kode); if (c) return { a: c }; let a0 = []; const p = fetch('/api/kampung/tempat-desa?kode=' + kode, { signal: AbortSignal.timeout(60000) }).then(r => r.ok ? r.json() : null).then(j => { const a = a0 = Array.isArray(j?.tempat) ? j.tempat.filter(t => t && typeof t.n === 'string') : []; a.peta = j?.peta || null; a.alam = j?.alam || null; a.rt = Array.isArray(j?.rt) ? j.rt : []; a.pusat = Array.isArray(j?.pusat) ? j.pusat : null; return tambahWisata(a, kode).then(() => j); }).then(j => { const a = a0; if (j?.lengkap) nyataC.set(kode, a); return a; }).catch(() => tambahWisata([], kode));
  const a = await Promise.race([p, new Promise(q => setTimeout(q, tunggu, null))]); return a ? { a } : { a: await tambahWisata([], kode), nanti: p };
}
export const ambil = n => { if (!cache.has(n)) cache.set(n, fetch(`data/${n}.json`).then(r => { if (!r.ok) throw Error('Data ' + n + ' gagal dimuat'); return r.json(); }).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
export let PETA = [];
export async function muatPeta() { PETA = await ambil('peta'); return PETA; }
export const prov = k => PETA.find(p => p[0] === k);
export const acak = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const jarak = (a, b) => { const R = Math.PI / 180, x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const pisah = s => s ? s.split(';').map(d => [d.slice(0, 4), d.slice(4)]) : [];
export const daftarDesa = kec => pisah(kec[5]);
// objek lokasi lengkap dari potongan data
export function lokasi(kp, kab, kec, d) {
  const l = { kode: `${kp}.${kab[0]}.${kec[0]}.${d[0]}`, desa: d[1], kel: d[0][0] === '1', kec: kec[1], kab: kab[1], prov: prov(kp)[1], kp, lon: kec[2], lat: kec[3], pesisir: !!kec[4], budaya: BUDAYA[kp], urut: daftarDesa(kec).findIndex(x => x[0] === d[0]) };
  l.induk = l.kode; l.kota = l.kel && (/^Kota /.test(l.kab) || kp === '31');
  let g = null; for (const [n, la, lo, t] of GUNUNG) { const km = jarak(l, { lat: la, lon: lo }); if (km < 45 && (!g || km / t < g.km / g.t)) g = { n, km, t, arah: Math.atan2(lo - l.lon, la - l.lat) }; }
  l.gunung = g;
  l.alam = l.pesisir ? 'pesisir' : l.kota ? 'kota' : (g && g.km < 15) || kp === '95' ? 'pegunungan' : kp === '53' ? 'sabana' : ['61', '62', '64', '65', '93', '14'].includes(kp) ? 'sungai' : 'persawahan';
  l.sebut = kp === '13' && !l.kel ? 'Nagari' : kp[0] === '9' && !l.kel ? 'Kampung' : kp === '11' && !l.kel ? 'Gampong' : l.kel ? 'Kelurahan' : 'Desa';
  return l;
}
export async function dariKode(kode) { if (kode.includes('~')) { const l = await dariKode(kode.slice(0, 13)); return l && bagian(l, ...kode.slice(14).split('_').map(Number)); } const [p, k, c, d] = kode.split('.'), a = await ambil(p), kab = a.find(x => x[0] === k), kec = kab?.[5].find(x => x[0] === c), ds = kec && daftarDesa(kec).find(x => x[0] === d); return ds ? lokasi(p, kab, kec, ds) : null; }
/* petak lain di desa yang sama: kolom ke timur, baris ke selatan */
export const arahBagian = (i, j) => i || j ? 'bagian ' + ((Math.abs(j) * 293 > Math.abs(i) * 150 ? j < 0 ? 'utara' : 'selatan' : '') + (Math.abs(i) * 394 > Math.abs(j) * 110 ? i < 0 ? ' barat' : ' timur' : '')).trim() : 'pusat desa';
export function bagian(l, i, j) { const b = { ...l, kode: l.induk }; delete b.nyata; delete b.medan; delete b.bg; b.pesisir = l.pesisirInduk ?? l.pesisir; if (i || j) Object.assign(b, { kode: `${l.induk}~${i}_${j}`, bg: [i, j], pesisirInduk: b.pesisir, pesisir: false, bagian: arahBagian(i, j) }); else delete b.bagian; return b; }
/* seluruh wilayah desa: petak berisi bangunan dan titik tiap bangunannya */
const wilC = new Map(); export function wilayahDesa(kode) { if (!wilC.has(kode)) { const p = fetch(`/api/kampung/tempat-desa?kode=${kode}&wilayah=1`, { signal: AbortSignal.timeout(40000) }).then(r => r.ok ? r.json() : null).then(w => { if (!w?.b) { wilC.delete(kode); return null; } w.ada = new Set(w.k.map(q => q[0] + '_' + q[1])); return w; }).catch(() => { wilC.delete(kode); return null; }); wilC.set(kode, p); } return wilC.get(kode); }
export async function acakDesa(kp, r = Math.random) { const p = kp || PETA[Math.floor(r() * PETA.length)][0], a = await ambil(p), kab = a[Math.floor(r() * a.length)], kec = kab[5][Math.floor(r() * kab[5].length)], ds = daftarDesa(kec); return ds.length ? lokasi(p, kab, kec, ds[Math.floor(r() * ds.length)]) : acakDesa(kp, r); }
export async function cari(q, kemajuan) {
  q = q.trim().toLowerCase(); if (q.length < 3) return [];
  let n = 0; const semua = await Promise.all(PETA.map(async p => { const a = await ambil(p[0]); kemajuan?.(++n, PETA.length); return [p[0], a]; }));
  const kata = q.split(/[\s,]+/), hasil = [];
  for (const [kp, a] of semua) for (const kab of a) for (const kec of kab[5]) {
    const atas = `${kec[1]} ${kab[1]} ${prov(kp)[1]}`.toLowerCase();
    if (!kec[5].toLowerCase().includes(kata[0]) && !atas.includes(kata[0])) continue;
    for (const d of daftarDesa(kec)) { const n = d[1].toLowerCase(), t = n + ' ' + atas; if (kata.every(k => t.includes(k))) hasil.push([n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : n.startsWith(kata[0]) ? 3 : kec[1].toLowerCase().startsWith(kata[0]) ? 4 : 5, kp, kab, kec, d]); }
  }
  return hasil.sort((x, y) => x[0] - y[0] || x[4][1].localeCompare(y[4][1])).slice(0, 40).map(h => lokasi(...h.slice(1)));
}
export async function dariUrut(k6, i) { const p = k6.slice(0, 2), a = await ambil(p), kab = a.find(x => x[0] === k6.slice(2, 4)), kec = kab[5].find(x => x[0] === k6.slice(4)), d = daftarDesa(kec); return lokasi(p, kab, kec, d[Math.min(i, d.length - 1)]); }
// ---------- alamat dan tempat ----------
/* koordinat dari teks "-7.98, 112.63" atau tautan Google Maps; tautan pendek dibuka oleh server */
export function koordinat(q) { q = q.trim(); if (/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//.test(q)) return { pendek: q }; const m = q.match(/^\(?(-?\d{1,2}(?:\.\d+)?)[,\s]+(\d{2,3}(?:\.\d+)?)\)?$/) || (/^https?:\/\/\S*google\.\S*\/maps/.test(q) && (q.match(/!3d(-?\d+\.\d+)!4d(\d+\.\d+)/) || q.match(/@(-?\d+\.\d+),(\d+\.\d+)/) || q.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)(\d+\.\d+)/i))); if (!m) return null; const lat = +m[1], lon = +m[2], n = q.match(/\/place\/([^/@]+)/); let nama = ''; try { nama = n ? decodeURIComponent(n[1].replace(/\+/g, ' ')).slice(0, 60) : ''; } catch { } return lat > -11.5 && lat < 6.5 && lon > 94 && lon < 142 ? { lat, lon, nama } : null; }
export async function cariTempat(q, lokal = false, dekat = null) { const k = koordinat(q), u = k?.pendek ? 'tautan=' + encodeURIComponent(k.pendek) : k ? `lat=${k.lat}&lon=${k.lon}&n=${encodeURIComponent(k.nama)}` : 'q=' + encodeURIComponent(q.trim()) + (lokal ? '&lokal=1' : dekat ? `&dekat=${dekat.lat.toFixed(1)},${dekat.lon.toFixed(1)}` : ''); let r; try { r = await fetch('/api/kampung/tempat?' + u); if (!r.headers.get('content-type')?.includes('json')) throw 0; } catch { throw Error('Pencarian alamat sedang tidak tersedia. Nama desa tetap bisa dicari.'); } const j = await r.json(); if (!r.ok) throw Error(j.error || 'Pencarian gagal. Coba lagi.'); return j.hasil; }
const bersih = s => String(s).toLowerCase().replace(/^(desa|kelurahan|kampung|gampong|nagari|kecamatan|kota|kabupaten)\s+/, '').replace(/[^a-z0-9]/g, '');
/* desa tempat sebuah koordinat berada: nama wilayah dari peta terbuka dicocokkan dengan desa di kecamatan terdekat */
export async function desaDari(t) { const semua = await Promise.all(PETA.map(async p => [p[0], await ambil(p[0])])), a = []; for (const [kp, kabs] of semua) for (const kab of kabs) for (const kec of kab[5]) if (kec[5]) a.push([jarak(t, { lat: kec[3], lon: kec[2] }), kp, kab, kec]); a.sort((x, y) => x[0] - y[0]); const dekat = a.slice(0, 14), nm = (t.w || []).map(bersih).filter(Boolean); for (const n of nm) for (const [, kp, kab, kec] of dekat) { const d = daftarDesa(kec).find(d => bersih(d[1]) === n); if (d) return lokasi(kp, kab, kec, d); } const p = dekat.find(x => nm.includes(bersih(x[3][1]))) || dekat[0], ds = daftarDesa(p[3]); return lokasi(p[1], p[2], p[3], ds[acak(t.lat.toFixed(3) + t.lon.toFixed(3))() * ds.length | 0]); }
