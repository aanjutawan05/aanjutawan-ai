// Pesan pribadi dan kolaborasi. Disimpan terpisah dari data umum supaya hanya bisa dibaca lewat aturan di file ini.
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createReadStream, mkdirSync } from 'node:fs';
import { stat, unlink, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { Gagal } from './public/logika.js';

const MAKS_AUDIO = 60e6, KUOTA = 1e9, MAKS_ORANG = 20, HARI = 864e5;
export const MAKS_ISI = 3e6;
export function buatBersama({ data, batasi, isi }) {
  const FOLDER = path.join(data, 'kolab'); mkdirSync(FOLDER, { recursive: true, mode: 0o700 });
  const sql = new DatabaseSync(path.join(data, 'bersama.db'));
  sql.exec(`PRAGMA busy_timeout = 8000; PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS pesan (id INTEGER PRIMARY KEY AUTOINCREMENT, kamar TEXT NOT NULL, dari TEXT NOT NULL, ke TEXT NOT NULL, isi TEXT NOT NULL, t INTEGER NOT NULL, baca INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS pesan_kamar ON pesan (kamar, id); CREATE INDEX IF NOT EXISTS pesan_ke ON pesan (ke, baca); CREATE INDEX IF NOT EXISTS pesan_dari ON pesan (dari);
    CREATE TABLE IF NOT EXISTS tolak (u TEXT NOT NULL, siapa TEXT NOT NULL, PRIMARY KEY (u, siapa));
    CREATE TABLE IF NOT EXISTS kolab (id TEXT PRIMARY KEY, pemilik TEXT NOT NULL, versi INTEGER NOT NULL, isi TEXT NOT NULL, dibuat INTEGER NOT NULL, ubah INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS anggota (kolab TEXT NOT NULL, u TEXT NOT NULL, oleh TEXT NOT NULL, ikut INTEGER NOT NULL, hadir INTEGER NOT NULL DEFAULT 0, di TEXT NOT NULL DEFAULT '', PRIMARY KEY (kolab, u)); CREATE INDEX IF NOT EXISTS anggota_u ON anggota (u);
    CREATE TABLE IF NOT EXISTS suara (kolab TEXT NOT NULL, id TEXT NOT NULL, file TEXT NOT NULL, u TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (kolab, id))`);
  const siap = new Map(), S = q => { if (!siap.has(q)) siap.set(q, sql.prepare(q)); return siap.get(q); };
  const kunci = fn => { sql.exec('BEGIN IMMEDIATE'); try { const h = fn(); sql.exec('COMMIT'); return h; } catch (e) { sql.exec('ROLLBACK'); throw e; } };
  const kamar = (a, b) => [a, b].sort().join(':'), user = id => isi().users.find(u => u.id === id), kecil = u => u ? { nama: u.nama, tampil: u.tampil, foto: u.foto } : { nama: '', tampil: 'Akun terhapus' };
  const lawan = (nama, aku) => { const u = isi().users.find(u => u.nama === String(nama ?? '').trim().replace(/^@/, '').toLowerCase() && u.id !== 'resmi'); if (!u) throw new Gagal(404, 'Pengguna ini tidak ditemukan.'); if (u.id === aku.id) throw new Gagal(400, 'Ini akunmu sendiri.'); return u; };
  const ditolak = (a, b) => !!S('SELECT 1 FROM tolak WHERE (u = ?1 AND siapa = ?2) OR (u = ?2 AND siapa = ?1)').get(a, b);
  const buangFile = d => { for (const { file } of d) unlink(path.join(FOLDER, file)).catch(() => {}); };
  const anggota = k => S('SELECT u, ikut, hadir, di FROM anggota WHERE kolab = ? ORDER BY rowid').all(k), namaLagu = k => { try { return String(JSON.parse(k.isi).name || 'Lagu').slice(0, 60); } catch { return 'Lagu'; } };
  const periksa = b => { if (!b.isi || typeof b.isi !== 'object' || !Array.isArray(b.isi.tracks) || b.isi.tracks.length > 32) throw new Gagal(400, 'Proyeknya tidak terbaca.'); return JSON.stringify(b.isi); };
  function hapusKolab(id) { const f = S('SELECT file FROM suara WHERE kolab = ?').all(id); for (const t of ['suara', 'anggota']) S(`DELETE FROM ${t} WHERE kolab = ?`).run(id); S('DELETE FROM kolab WHERE id = ?').run(id); return f; }
  const wajibIkut = (id, aku, undangan) => { const k = S('SELECT * FROM kolab WHERE id = ?').get(String(id)), m = k && S('SELECT ikut FROM anggota WHERE kolab = ? AND u = ?').get(k.id, aku.id); if (!m || (!m.ikut && !undangan)) throw new Gagal(404, 'Kolaborasi ini sudah berakhir atau kamu bukan anggotanya.'); return k; };
  const rincian = (k, aku) => ({ id: k.id, versi: k.versi, nama: namaLagu(k), pemilik: k.pemilik === aku.id, anggota: anggota(k.id).map(m => ({ ...kecil(user(m.u)), ikut: !!m.ikut, pemilik: m.u === k.pemilik, saya: m.u === aku.id, aktif: Date.now() - m.hadir < 12e3, di: m.di })) });

  function pesan(aku, m, x, q, b) {
    if (!x) { // daftar percakapan
      const d = S('SELECT p.*, (SELECT COUNT(*) FROM pesan b WHERE b.kamar = p.kamar AND b.ke = ?1 AND b.baca = 0) AS baru FROM pesan p WHERE p.id IN (SELECT MAX(id) FROM pesan WHERE dari = ?1 OR ke = ?1 GROUP BY kamar) ORDER BY p.id DESC LIMIT 100').all(aku.id);
      const undangan = S('SELECT k.*, a.oleh FROM anggota a JOIN kolab k ON k.id = a.kolab WHERE a.u = ? AND a.ikut = 0').all(aku.id).map(k => ({ id: k.id, nama: namaLagu(k), oleh: kecil(user(k.oleh)) }));
      return { undangan, obrolan: d.map(p => ({ orang: kecil(user(p.dari === aku.id ? p.ke : p.dari)), isi: p.isi.slice(0, 120), t: p.t, baru: p.baru, saya: p.dari === aku.id })).filter(p => p.orang.nama) };
    }
    const u = lawan(x, aku), r = kamar(aku.id, u.id);
    if (m === 'GET') {
      S('UPDATE pesan SET baca = 1 WHERE kamar = ? AND ke = ? AND baca = 0').run(r, aku.id);
      const d = q.sebelum ? S('SELECT * FROM pesan WHERE kamar = ? AND id < ? ORDER BY id DESC LIMIT 60').all(r, +q.sebelum || 0).reverse() : S('SELECT * FROM pesan WHERE kamar = ? AND id > ? ORDER BY id DESC LIMIT 60').all(r, +q.sejak || 0).reverse();
      return { orang: kecil(u), diblokir: !!S('SELECT 1 FROM tolak WHERE u = ? AND siapa = ?').get(aku.id, u.id), dibaca: S('SELECT MAX(id) AS n FROM pesan WHERE kamar = ? AND dari = ? AND baca = 1').get(r, aku.id).n || 0, pesan: d.map(p => ({ id: p.id, isi: p.isi, t: p.t, saya: p.dari === aku.id })) };
    }
    if (m === 'POST') {
      batasi('ps:' + aku.id, 40, 6e4); const t = String(b.isi ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 2000); if (!t) throw new Gagal(400, 'Pesannya masih kosong.');
      if (ditolak(aku.id, u.id)) throw new Gagal(403, 'Pesan tidak bisa dikirim ke pengguna ini.');
      if (!S('SELECT 1 FROM pesan WHERE kamar = ? LIMIT 1').get(r)) batasi('pb:' + aku.id, 20, HARI); // percakapan baru per hari, menahan spam
      return { id: Number(S('INSERT INTO pesan (kamar, dari, ke, isi, t) VALUES (?, ?, ?, ?, ?)').run(r, aku.id, u.id, t, Date.now()).lastInsertRowid) };
    }
    throw new Gagal(404, 'Alamat tidak dikenal.');
  }
  function kolab(aku, m, x, y, z, q, b) {
    if (!x) {
      if (m === 'GET') return { kolab: S('SELECT k.* FROM anggota a JOIN kolab k ON k.id = a.kolab WHERE a.u = ? AND a.ikut = 1 ORDER BY k.ubah DESC').all(aku.id).map(k => ({ id: k.id, nama: namaLagu(k), ubah: k.ubah, orang: anggota(k.id).filter(a => a.ikut).length })) };
      if (m === 'POST') {
        const s = periksa(b), id = randomBytes(9).toString('hex'), t = Date.now(); batasi('kb:' + aku.id, 20, HARI);
        return kunci(() => { S('INSERT INTO kolab VALUES (?, ?, 1, ?, ?, ?)').run(id, aku.id, s, t, t); S('INSERT INTO anggota (kolab, u, oleh, ikut) VALUES (?, ?, ?, 1)').run(id, aku.id, aku.id); return { id, versi: 1 }; });
      }
    } else if (!y) {
      if (m === 'GET') { // dipanggil tiap dua detik selama studio terbuka
        const k = wajibIkut(x, aku); if ('di' in q) S('UPDATE anggota SET hadir = ?, di = ? WHERE kolab = ? AND u = ?').run(Date.now(), String(q.di).slice(0, 12), k.id, aku.id);
        return { ...rincian(k, aku), ...(k.versi !== +q.versi && { isi: JSON.parse(k.isi) }) };
      }
      if (m === 'PUT') {
        const s = periksa(b); batasi('ks:' + aku.id, 1200, 6e5);
        return kunci(() => { const k = wajibIkut(x, aku); if (k.versi !== b.versi) return { bentrok: true, versi: k.versi, isi: JSON.parse(k.isi) }; S('UPDATE kolab SET versi = versi + 1, isi = ?, ubah = ? WHERE id = ?').run(s, Date.now(), k.id); return { versi: k.versi + 1 }; });
      }
      if (m === 'DELETE') { let f; kunci(() => { const k = wajibIkut(x, aku); if (k.pemilik !== aku.id) throw new Gagal(403, 'Hanya pembuatnya yang bisa mengakhiri kolaborasi.'); f = hapusKolab(k.id); }); buangFile(f); return {}; }
    } else if (y === 'undang' && m === 'POST') {
      const u = lawan(b.nama, aku); batasi('ku:' + aku.id, 60, HARI);
      return kunci(() => { const k = wajibIkut(x, aku), a = anggota(k.id); if (ditolak(aku.id, u.id)) throw new Gagal(403, 'Pengguna ini tidak bisa diundang.'); if (a.some(o => o.u === u.id)) throw new Gagal(409, 'Pengguna ini sudah diundang.'); if (a.length >= MAKS_ORANG) throw new Gagal(400, `Maksimal ${MAKS_ORANG} orang.`); S('INSERT INTO anggota (kolab, u, oleh, ikut) VALUES (?, ?, ?, 0)').run(k.id, u.id, aku.id); return rincian(k, aku); });
    } else if (y === 'terima' && m === 'POST') { const k = wajibIkut(x, aku, true); S('UPDATE anggota SET ikut = 1 WHERE kolab = ? AND u = ?').run(k.id, aku.id); return rincian(k, aku); }
    else if (y === 'anggota' && m === 'DELETE') { // keluar, menolak undangan, atau pemilik mengeluarkan orang
      return kunci(() => { const k = wajibIkut(x, aku, true), u = z === aku.nama ? aku : lawan(z, aku); if (u.id !== aku.id && k.pemilik !== aku.id) throw new Gagal(403, 'Hanya pembuatnya yang bisa mengeluarkan anggota.'); if (u.id === k.pemilik) throw new Gagal(400, 'Pembuatnya tidak bisa keluar. Akhiri kolaborasinya.'); S('DELETE FROM anggota WHERE kolab = ? AND u = ?').run(k.id, u.id); return u.id === aku.id ? {} : rincian(k, aku); });
    }
    throw new Gagal(404, 'Alamat tidak dikenal.');
  }
  return {
    jumlah: u => ({ pesan: S('SELECT COUNT(*) AS n FROM pesan WHERE ke = ? AND baca = 0').get(u.id).n + S('SELECT COUNT(*) AS n FROM anggota WHERE u = ? AND ikut = 0').get(u.id).n }),
    // Kembalikan jawaban, atau undefined kalau alamatnya bukan urusan file ini
    proses(aku, m, jalur, q, b) {
      const [a, x, y, z] = jalur.split('/').filter(Boolean).map(decodeURIComponent); if (!['pesan', 'tolak', 'kolab'].includes(a)) return; if (!aku) throw new Gagal(401, 'Masuk dulu untuk melakukan ini.');
      if (a === 'pesan') return pesan(aku, m, x, q, b); if (a === 'kolab') return kolab(aku, m, x, y, z, q, b);
      if (m !== 'POST') throw new Gagal(404, 'Alamat tidak dikenal.'); const u = lawan(x, aku); batasi('tl:' + aku.id, 100, 6e5);
      if (b.tolak) kunci(() => { S('INSERT OR IGNORE INTO tolak VALUES (?, ?)').run(aku.id, u.id); S('DELETE FROM anggota WHERE ikut = 0 AND ((u = ?1 AND oleh = ?2) OR (u = ?2 AND oleh = ?1))').run(aku.id, u.id); }); else S('DELETE FROM tolak WHERE u = ? AND siapa = ?').run(aku.id, u.id); return { diblokir: !!b.tolak };
    },
    // Rekaman untuk kolaborasi: kolab/<id>/suara/<id rekaman>. Hanya anggota yang boleh mengambil
    async suara(req, res, aku, jalur, badan) {
      const [, id, , sid] = jalur.split('/'); if (!aku) throw new Gagal(401, 'Masuk dulu untuk melakukan ini.'); wajibIkut(id, aku); if (!/^a[a-z0-9]{5,30}$/.test(sid)) throw new Gagal(400, 'Nama rekaman tidak dikenal.');
      const ada = S('SELECT * FROM suara WHERE kolab = ? AND id = ?').get(id, sid);
      if (req.method === 'GET') { if (!ada) throw new Gagal(404, 'Rekaman ini belum terunggah.'); const f = path.join(FOLDER, ada.file); await stat(f); res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': ada.n, 'Cache-Control': 'private, no-store' }); createReadStream(f).on('error', () => res.destroy()).pipe(res); return true; }
      if (req.method !== 'POST') throw new Gagal(404, 'Alamat tidak dikenal.'); if (ada) return {};
      batasi('kr:' + aku.id, 200, 36e5); const d = await badan(req, MAKS_AUDIO); if (d.length < 20 || d.toString('latin1', 0, 4) !== 'AAN1') throw new Gagal(415, 'Rekaman ini tidak terbaca.');
      if (S('SELECT COALESCE(SUM(n), 0) AS n FROM suara WHERE u = ?').get(aku.id).n + d.length > KUOTA) throw new Gagal(413, 'Ruang kolaborasimu penuh. Akhiri kolaborasi lama dulu.');
      const file = randomBytes(12).toString('hex'); await writeFile(path.join(FOLDER, file), d, { mode: 0o600 });
      try { wajibIkut(id, aku); if (!S('INSERT OR IGNORE INTO suara VALUES (?, ?, ?, ?, ?, ?)').run(id, sid, file, aku.id, d.length, Date.now()).changes) buangFile([{ file }]); } catch (e) { buangFile([{ file }]); throw e; } return {};
    },
    hapusUser(id) { let f = []; kunci(() => { for (const k of S('SELECT id FROM kolab WHERE pemilik = ?').all(id)) f.push(...hapusKolab(k.id)); S('DELETE FROM anggota WHERE u = ? OR (oleh = ? AND ikut = 0)').run(id, id); S('DELETE FROM pesan WHERE dari = ? OR ke = ?').run(id, id); S('DELETE FROM tolak WHERE u = ? OR siapa = ?').run(id, id); }); buangFile(f); },
    // Rekaman yang sudah seminggu tidak dipakai di lagunya
    bersihkan() { const f = []; kunci(() => { for (const k of S('SELECT id, isi FROM kolab').all()) for (const s of S('SELECT * FROM suara WHERE kolab = ? AND t < ?').all(k.id, Date.now() - 7 * HARI)) if (!k.isi.includes(`"${s.id}"`)) { S('DELETE FROM suara WHERE kolab = ? AND id = ?').run(k.id, s.id); f.push(s); } }); buangFile(f); },
  };
}
