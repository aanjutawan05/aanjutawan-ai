// Kemajuan pemain per akun: satu berkas per pengguna di <data>/kampung, terpisah dari db.json.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
const KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}(~-?\d{1,2}_-?\d{1,2})?$/, UID = /^[0-9a-f-]{36}$/, MAKS = 180000;
const sah = s => !!s && typeof s === 'object' && !Array.isArray(s) && typeof s.nama === 'string' && s.nama.length <= 40 && KODE.test(s.lokasi) && /^[\d.]{13}$/.test(s.rumah) && KODE.test(s.rumah) && Number.isFinite(s.uang) && !s.contoh && JSON.stringify(s).length <= MAKS;
export function simpananGame({ folder, pengguna, batas }) {
  const F = path.join(folder, 'kampung'), berkas = u => path.join(F, u + '.json'), rt = express.Router();
  const baca = u => { try { return JSON.parse(fs.readFileSync(berkas(u), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { v: 0, s: null }; throw e; } };
  // baca, bandingkan, dan tulis berlangsung tanpa jeda, jadi dua permintaan tidak saling menimpa
  const tulis = (u, d) => { fs.mkdirSync(F, { recursive: true }); const t = `${berkas(u)}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(d)); fs.renameSync(t, berkas(u)); };
  rt.use((req, res, next) => { req.user = pengguna(req); res.set('Cache-Control', 'private, no-store'); next(); });
  rt.get('/', (req, res) => { if (!req.user) return res.json({ masuk: false }); try { const d = baca(req.user.id); res.json({ masuk: true, u: req.user.id, nama: req.user.name, v: d.v, t: d.t, alat: d.alat, n: d.n, s: d.s }); } catch { res.status(500).json({ error: 'Simpanan tidak bisa dibaca.' }); } });
  rt.post('/', (req, res) => {
    const b = req.body || {}; if (!req.user) return res.status(401).json({ error: 'Silakan masuk dulu.' }); if (b.u !== req.user.id || !UID.test(b.u)) return res.status(403).json({ error: 'Akun yang masuk sudah berganti.' });
    if (batas(req)) return res.status(429).json({ error: 'Terlalu sering menyimpan.' });
    const alat = /^[0-9a-f]{16}$/.test(b.alat) ? b.alat : '', n = Number(b.n); if (!alat || !Number.isSafeInteger(b.v) || !Number.isSafeInteger(n) || !(b.s === null || sah(b.s))) return res.status(400).json({ error: 'Simpanan tidak valid.' });
    try {
      const d = baca(req.user.id); if (d.alat === alat && n <= d.n && n > d.n - 6e5) return res.json({ v: d.v }); // kiriman lama yang datang terlambat
      if (d.v !== b.v && d.alat !== alat) return res.status(409).json({ error: 'Ada kemajuan lebih baru dari perangkat lain.', v: d.v, t: d.t, s: d.s });
      const baru = { v: d.v + 1, t: new Date().toISOString(), alat, n, s: b.s }; if (d.s && (!b.s || d.alat !== alat)) try { fs.writeFileSync(path.join(F, req.user.id + '.sebelum.json'), JSON.stringify(d)); } catch { /* cadangan boleh gagal */ } tulis(req.user.id, baru); res.json({ v: baru.v });
    } catch (e) { console.error('Simpanan game gagal:', e.message); res.status(500).json({ error: 'Gagal menyimpan.' }); }
  });
  return rt;
}
// ikut dalam unduhan backup dan pemulihan admin
export const semuaSimpanan = folder => { const F = path.join(folder, 'kampung'), o = {}; try { for (const f of fs.readdirSync(F)) if (UID.test(f.slice(0, -5)) && f.endsWith('.json')) try { o[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(F, f), 'utf8')); } catch { /* berkas rusak dilewati */ } } catch { /* belum ada */ } return o; };
export function pulihkanSimpanan(folder, o) { const F = path.join(folder, 'kampung'); let n = 0; for (const [u, d] of Object.entries(o || {})) if (UID.test(u) && d && Number.isSafeInteger(d.v) && (d.s === null || sah(d.s))) { fs.mkdirSync(F, { recursive: true }); let v = d.v; try { v = Math.max(v, JSON.parse(fs.readFileSync(path.join(F, u + '.json'), 'utf8')).v); } catch { /* belum ada */ } fs.writeFileSync(path.join(F, u + '.json'), JSON.stringify({ v: v + 1, t: d.t, alat: 'pulih', n: 0, s: d.s })); n++; } return n; }
