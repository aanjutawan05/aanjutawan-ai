// Panel admin. Akun, sesi, dan alamatnya terpisah dari akun musik.
import { closeSync, openSync, readFileSync, unlinkSync, writeSync } from 'node:fs';
import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { promisify } from 'node:util';
import { GENRE, Gagal, NAMA_SAH } from './public/logika.js';

const scrypt = promisify(scryptCb), HARI = 864e5, PER_HAL = 25;
const sidik = t => createHash('sha256').update(t).digest('hex');
const acak = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
export async function buatSandi(s) { const g = randomBytes(16).toString('hex'); return g + ':' + (await scrypt(s, g, 64)).toString('hex'); }
const umpan = randomBytes(16).toString('hex') + ':' + '0'.repeat(128);
async function cocok(s, simpanan) { const [g, h] = (simpanan || umpan).split(':'); return timingSafeEqual(await scrypt(String(s ?? '').slice(0, 200), g, 64), Buffer.from(h, 'hex')) && !!simpanan; }
const sandiSah = s => { s = String(s ?? ''); if (s.length < 10 || s.length > 200) throw new Gagal(400, 'Kata sandi admin minimal 10 karakter.'); return s; };

export function buatAdmin({ bersama, sql, data, ubah, isi, batasi, buang }) {
  sql.exec(`CREATE TABLE IF NOT EXISTS admin (id INTEGER PRIMARY KEY, nama TEXT NOT NULL UNIQUE, sandi TEXT NOT NULL, dibuat INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_sesi (sidik TEXT PRIMARY KEY, admin INTEGER NOT NULL, habis INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS catatan (id INTEGER PRIMARY KEY AUTOINCREMENT, waktu INTEGER NOT NULL, admin TEXT NOT NULL, aksi TEXT NOT NULL, sasaran TEXT NOT NULL)`);
  const FILE_KODE = path.join(data, 'kode-admin.txt'), ada = () => !!sql.prepare('SELECT 1 a FROM admin LIMIT 1').get();
  // Selama belum ada admin, pemilik server membuktikan diri dengan kode di folder data, jadi pengunjung tidak bisa mendahului
  if (!ada()) try { const f = openSync(FILE_KODE, 'wx', 0o600); writeSync(f, `${acak(5)}-${acak(5)}-${acak(5)}\n`); closeSync(f); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  const catat = (admin, aksi, sasaran = '') => sql.prepare('INSERT INTO catatan (waktu, admin, aksi, sasaran) VALUES (?, ?, ?, ?)').run(Date.now(), admin, aksi, sasaran);

  const kue = req => /(?:^|;\s*)aan_admin=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const siapa = req => { const k = kue(req); return k && sql.prepare('SELECT a.* FROM admin_sesi s JOIN admin a ON a.id = s.admin WHERE s.sidik = ? AND s.habis > ?').get(sidik(k), Date.now()); };
  const pasang = (req, res, v, umur) => res.setHeader('Set-Cookie', `aan_admin=${v}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${umur}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
  function mulai(req, res, id) { sql.prepare('DELETE FROM admin_sesi WHERE habis < ?').run(Date.now()); const k = randomBytes(32).toString('base64url'); sql.prepare('INSERT INTO admin_sesi VALUES (?, ?, ?)').run(sidik(k), id, Date.now() + HARI / 2); pasang(req, res, k, 43200); }

  const halaman = (d, q) => { const total = d.length, akhir = Math.max(1, Math.ceil(total / PER_HAL)), hal = Math.min(akhir, Math.max(1, Math.floor(+q.hal) || 1)); return { total, hal, akhir, baris: d.slice((hal - 1) * PER_HAL, hal * PER_HAL) }; };
  const cari = q => String(q.q ?? '').trim().toLowerCase().slice(0, 60);
  const urut = (d, f, naik) => d.sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * (naik ? 1 : -1); });
  const hitungan = d => { const m = new Map(); for (const k of d) m.set(k, (m.get(k) || 0) + 1); return m; };
  const orang = (db, id) => { const u = db.users.find(u => u.id === id); return u ? { id: u.id, nama: u.nama, tampil: u.tampil, resmi: u.id === 'resmi' } : { nama: '', tampil: 'Akun terhapus' }; };

  function buangLagu(db, p, hapus) { db.posts = db.posts.filter(o => o !== p); db.komentar = db.komentar.filter(k => k.post !== p.id); delete db.suka[p.id]; db.notif = db.notif.filter(n => n.post !== p.id); hapus.push(...[p.audio, p.proyek, p.sampul].filter(Boolean)); }
  const keluarkan = (db, id) => { for (const k in db.sesi) if (db.sesi[k].u === id) delete db.sesi[k]; };
  const cariUser = (db, id) => { const u = db.users.find(u => u.id === id); if (!u) throw new Gagal(404, 'Pengguna ini sudah tidak ada.'); if (u.id === 'resmi') throw new Gagal(400, 'Akun bawaan aplikasi tidak bisa diubah.'); return u; };

  return async function admin(req, res, jalur, q, b) {
    const m = req.method, [a, x, y] = jalur.split('/'), rute = `${m} ${a}`;
    if (rute === 'GET status') return { siap: ada(), nama: siapa(req)?.nama || null };
    if (rute === 'POST siap') {
      batasi('ak', 30, 9e5); if (ada()) throw new Gagal(409, 'Admin sudah dibuat. Silakan masuk.');
      let kode; try { kode = readFileSync(FILE_KODE, 'utf8').trim(); } catch { throw new Gagal(500, 'Kode aktivasi tidak ditemukan di server.'); }
      if (!timingSafeEqual(Buffer.from(sidik(kode)), Buffer.from(sidik(String(b.kode ?? '').trim().toLowerCase())))) throw new Gagal(403, 'Kode aktivasi salah.');
      const nama = String(b.nama ?? '').trim().toLowerCase(); if (!NAMA_SAH.test(nama)) throw new Gagal(400, 'Nama admin 3 sampai 20 huruf kecil, angka, atau garis bawah.');
      const sandi = await buatSandi(sandiSah(b.sandi));
      ubah(() => { if (ada()) throw new Gagal(409, 'Admin sudah dibuat. Silakan masuk.'); const r = sql.prepare('INSERT INTO admin (nama, sandi, dibuat) VALUES (?, ?, ?)').run(nama, sandi, Date.now()); catat(nama, 'Mengaktifkan panel admin'); mulai(req, res, r.lastInsertRowid); });
      try { unlinkSync(FILE_KODE); } catch { /* sudah hilang */ } return { nama };
    }
    if (rute === 'POST masuk') {
      const nama = String(b.nama ?? '').trim().toLowerCase().slice(0, 20); batasi('am:' + nama, 10, 9e5);
      const o = sql.prepare('SELECT * FROM admin WHERE nama = ?').get(nama); if (!await cocok(b.sandi, o?.sandi)) throw new Gagal(401, 'Nama admin atau kata sandi salah.');
      mulai(req, res, o.id); catat(o.nama, 'Masuk'); return { nama: o.nama };
    }
    if (rute === 'POST keluar') { const k = kue(req); if (k) sql.prepare('DELETE FROM admin_sesi WHERE sidik = ?').run(sidik(k)); pasang(req, res, '', 0); return {}; }

    const aku = siapa(req); if (!aku) throw new Gagal(401, 'Sesi admin sudah habis. Silakan masuk lagi.');
    const db = isi();
    if (rute === 'GET ringkas') {
      const geser = Math.min(840, Math.max(-840, +q.geser || 0)) * 6e4, hari = t => Math.floor((t - geser) / HARI), kini = hari(Date.now()), nyata = db.users.filter(u => u.id !== 'resmi'), lagu = db.posts.filter(p => !p.bawaan);
      const deret = d => { const h = hitungan(d.map(o => hari(o.dibuat))); return Array.from({ length: 30 }, (_, i) => h.get(kini - 29 + i) || 0); };
      const minggu = d => d.filter(o => o.dibuat > Date.now() - 7 * HARI).length;
      return {
        pengguna: { total: nyata.length, minggu: minggu(nyata), blokir: nyata.filter(u => u.blokir).length, deret: deret(nyata) }, lagu: { total: lagu.length, minggu: minggu(lagu), deret: deret(lagu) },
        komentar: { total: db.komentar.length, minggu: minggu(db.komentar) }, putar: db.posts.reduce((n, p) => n + p.putar, 0), ruang: Object.values(db.berkas).reduce((n, f) => n + f.n, 0),
        baru: nyata.slice().sort((a, b) => b.dibuat - a.dibuat).slice(0, 5).map(u => ({ ...orang(db, u.id), dibuat: u.dibuat })), laris: db.posts.filter(p => p.putar).sort((a, b) => b.putar - a.putar).slice(0, 5).map(p => ({ id: p.id, judul: p.judul, putar: p.putar, oleh: orang(db, p.u) })),
      };
    }
    if (a === 'pengguna') {
      if (m === 'GET' && !x) {
        const c = cari(q), nl = hitungan(db.posts.map(p => p.u)), ni = hitungan(db.ikut.map(i => i[1])), ruang = new Map(); for (const f of Object.values(db.berkas)) ruang.set(f.u, (ruang.get(f.u) || 0) + f.n);
        const d = db.users.filter(u => u.id !== 'resmi' && (!c || `${u.nama} ${u.tampil}`.toLowerCase().includes(c)) && (q.status !== 'aktif' || !u.blokir) && (q.status !== 'blokir' || u.blokir)).map(u => ({ id: u.id, nama: u.nama, tampil: u.tampil, bio: u.bio, foto: u.foto, dibuat: u.dibuat, blokir: !!u.blokir, lagu: nl.get(u.id) || 0, pengikut: ni.get(u.id) || 0, ruang: ruang.get(u.id) || 0 }));
        return halaman(urut(d, { nama: o => o.nama, lagu: o => o.lagu, pengikut: o => o.pengikut, ruang: o => o.ruang }[q.urut] || (o => o.dibuat), q.arah === 'naik'), q);
      }
      if (m === 'POST' && y === 'blokir') return ubah(() => { const db = isi(), u = cariUser(db, x); u.blokir = !!b.blokir; if (u.blokir) keluarkan(db, u.id); catat(aku.nama, u.blokir ? 'Memblokir pengguna' : 'Membuka blokir pengguna', '@' + u.nama); return { blokir: u.blokir }; });
      if (m === 'POST' && y === 'sandi') { const baru = `${acak(4)}-${acak(4)}-${acak(4)}`, s = await buatSandi(baru); return ubah(() => { const db = isi(), u = cariUser(db, x); u.sandi = s; keluarkan(db, u.id); catat(aku.nama, 'Mengatur ulang kata sandi', '@' + u.nama); return { sandi: baru }; }); }
      if (m === 'DELETE') {
        const hapus = []; ubah(() => {
          const db = isi(), u = cariUser(db, x); for (const p of db.posts.filter(p => p.u === u.id)) buangLagu(db, p, hapus);
          keluarkan(db, u.id); db.users = db.users.filter(o => o !== u); db.komentar = db.komentar.filter(k => k.u !== u.id); db.ikut = db.ikut.filter(i => !i.includes(u.id)); db.notif = db.notif.filter(n => n.u !== u.id && n.dari !== u.id);
          for (const k in db.suka) db.suka[k] = db.suka[k].filter(i => i !== u.id);
          for (const [id, f] of Object.entries(db.berkas)) if (f.u === u.id) hapus.push(id); for (const id of hapus) delete db.berkas[id]; catat(aku.nama, 'Menghapus pengguna', '@' + u.nama);
        }); buang(new Set(hapus)); bersama.hapusUser(x); return {};
      }
    }
    if (a === 'lagu') {
      if (m === 'GET') {
        const c = cari(q), nk = hitungan(db.komentar.map(k => k.post)), d = db.posts.map(p => ({ id: p.id, judul: p.judul, ket: p.ket, genre: p.genre, dur: p.dur, audio: p.audio, bawaan: !!p.bawaan, dibuat: p.dibuat, putar: p.putar, suka: db.suka[p.id]?.length || 0, komentar: nk.get(p.id) || 0, ruang: [p.audio, p.proyek, p.sampul].reduce((n, i) => n + (db.berkas[i]?.n || 0), 0), oleh: orang(db, p.u) }))
          .filter(p => (!c || `${p.judul} ${p.oleh.nama} ${p.oleh.tampil}`.toLowerCase().includes(c)) && (!GENRE.includes(q.genre) || p.genre === q.genre));
        return halaman(urut(d, { judul: o => o.judul, putar: o => o.putar, suka: o => o.suka, komentar: o => o.komentar }[q.urut] || (o => o.dibuat), q.arah === 'naik'), q);
      }
      if (m === 'DELETE') { const hapus = []; ubah(() => { const db = isi(), p = db.posts.find(p => p.id === x); if (!p) throw new Gagal(404, 'Lagu ini sudah tidak ada.'); buangLagu(db, p, hapus); for (const id of hapus) delete db.berkas[id]; catat(aku.nama, 'Menghapus lagu', `${p.judul} (@${orang(db, p.u).nama})`); }); buang(hapus); return {}; }
    }
    if (a === 'komentar') {
      if (m === 'GET') { const c = cari(q), d = db.komentar.map(k => ({ id: k.id, isi: k.isi, dibuat: k.dibuat, oleh: orang(db, k.u), lagu: { id: k.post, judul: db.posts.find(p => p.id === k.post)?.judul } })).filter(k => !c || `${k.isi} ${k.oleh.nama} ${k.lagu.judul}`.toLowerCase().includes(c)); return halaman(urut(d, o => o.dibuat, q.arah === 'naik'), q); }
      if (m === 'DELETE') return ubah(() => { const db = isi(), k = db.komentar.find(k => k.id === x); if (!k) throw new Gagal(404, 'Komentar ini sudah tidak ada.'); db.komentar = db.komentar.filter(o => o !== k); catat(aku.nama, 'Menghapus komentar', `@${orang(db, k.u).nama}: ${k.isi.slice(0, 80)}`); return {}; });
    }
    if (rute === 'GET catatan') { const total = sql.prepare('SELECT count(*) n FROM catatan').get().n, akhir = Math.max(1, Math.ceil(total / PER_HAL)), hal = Math.min(akhir, Math.max(1, Math.floor(+q.hal) || 1)); return { total, hal, akhir, baris: sql.prepare('SELECT waktu, admin, aksi, sasaran FROM catatan ORDER BY id DESC LIMIT ? OFFSET ?').all(PER_HAL, (hal - 1) * PER_HAL) }; }
    if (rute === 'GET setelan') return { daftar: !db.tutupDaftar };
    if (rute === 'PATCH setelan') return ubah(() => { const db = isi(); db.tutupDaftar = !b.daftar; catat(aku.nama, b.daftar ? 'Membuka pendaftaran' : 'Menutup pendaftaran'); return { daftar: !db.tutupDaftar }; });
    if (rute === 'POST sandi') {
      batasi('as:' + aku.id, 10, 9e5); if (!await cocok(b.lama, aku.sandi)) throw new Gagal(400, 'Kata sandi lama salah.');
      const s = await buatSandi(sandiSah(b.baru)); ubah(() => { sql.prepare('UPDATE admin SET sandi = ? WHERE id = ?').run(s, aku.id); sql.prepare('DELETE FROM admin_sesi WHERE admin = ?').run(aku.id); mulai(req, res, aku.id); catat(aku.nama, 'Mengganti kata sandi admin'); }); return {};
    }
    throw new Gagal(404, 'Alamat tidak dikenal.');
  };
}
