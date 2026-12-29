// Cuaca sungguhan per desa dari data terbuka BMKG (prakiraan tiap 3 jam, wajib mencantumkan sumber BMKG).
const URL_BMKG = 'https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=', KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/, simpan = new Map(), jalan = new Map(); let menit = 0, n = 0;
/* pilih prakiraan yang paling dekat dengan waktu sekarang */
export function pilihCuaca(j, kini = Date.now()) {
  const a = (j?.data?.[0]?.cuaca || []).flat().filter(c => c?.utc_datetime && Number.isFinite(+c.t)).map(c => ({ c, d: Math.abs(Date.parse(c.utc_datetime.replace(' ', 'T') + 'Z') - kini) })).filter(x => Number.isFinite(x.d)).sort((x, y) => x.d - y.d)[0];
  return a && a.d < 6 * 36e5 ? { suhu: +a.c.t, cuaca: +a.c.weather || 0, teks: String(a.c.weather_desc || '').slice(0, 40), awan: +a.c.tcc || 0, angin: +a.c.ws || 0 } : null;
}
async function muat(kode) {
  const c = simpan.get(kode); if (c && Date.now() - c.t < c.umur) return c.v; if (jalan.has(kode)) return jalan.get(kode);
  const p = (async () => {
    let v = null, umur = 3e5; const [a, b, k, d] = kode.split('.');
    // kode desa hasil pemekaran belum tentu ada di BMKG: pakai desa pertama di kecamatan yang sama
    for (const q of new Set([kode, `${a}.${b}.${k}.${d[0]}001`])) { const kini = Date.now(); if (kini - menit > 6e4) { menit = kini; n = 0; } if (++n > 50) break; try { const r = await fetch(URL_BMKG + q, { headers: { 'User-Agent': 'KampungGame/1.0' }, signal: AbortSignal.timeout(8000) }); if (r.ok && (v = pilihCuaca(await r.json().catch(() => null)))) { umur = 18e5; break; } if (!r.ok && r.status !== 404) break; } catch { break; } }
    if (simpan.size > 2000) simpan.delete(simpan.keys().next().value); simpan.set(kode, { t: Date.now(), umur, v }); return v;
  })().finally(() => jalan.delete(kode)); jalan.set(kode, p); return p;
}
export const cuacaDesa = batas => async (req, res) => { res.setHeader('Cache-Control', 'no-store'); const k = String(req.query.kode || '').replace(/~.*$/, ''); if (!KODE.test(k)) return res.status(400).json({ error: 'Kode desa tidak valid.' }); if (batas(req)) return res.status(429).json({ error: 'Terlalu sering.' }); const v = await muat(k); v ? res.json(v) : res.status(503).json({ error: 'Cuaca belum tersedia.' }); };
