// Kasir Konter ND PULSA - server
import express from 'express';
import compression from 'compression';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, DATA_DIR, semua, satu, jalan, sisip, atomik, setelan, tanggal, backupHarian, siapkanDagang } from './db.js';
import { AKUN, PRODUK } from './contoh.js';
import { excel } from './excel.js';
import * as cadang from './cadang.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  });
  next();
});
app.use(express.json({ limit: '1mb' }));

// ---------- pemeriksaan masukan ----------
class Salah extends Error { constructor(pesan, kode = 400) { super(pesan); this.kode = kode; } }
const tolak = (p, k) => { throw new Salah(p, k); };
const teks = (v, nama, { wajib = false, maks = 120 } = {}) => {
  const s = String(v ?? '').trim().slice(0, maks);
  if (wajib && !s) tolak(`${nama} wajib diisi.`);
  return s;
};
const uang = (v, nama, { min = 0, maks = 1e10 } = {}) => {
  const n = v === '' || v == null ? 0 : Number(v);
  if (!Number.isInteger(n) || n < min || n > maks) tolak(`${nama} tidak valid.`);
  return n;
};
const pilih = (v, daftar, nama) => daftar.includes(v) ? v : tolak(`${nama} tidak valid.`);
const tglOk = v => /^\d{4}-\d\d-\d\d$/.test(v || '') && !Number.isNaN(Date.parse(v)) ? v : tolak('Tanggal tidak valid.');
const rp = n => 'Rp' + Math.abs(n).toLocaleString('id-ID');
const KATEGORI = ['pulsa', 'data', 'tembak', 'pln', 'ewallet', 'qris', 'game', 'perdana', 'aksesoris', 'jasa', 'bri', 'tagihan', 'lainnya'];
const KATEGORI_DAGANG = ['susu', 'kopi', 'minuman', 'makanan', 'lainnya'];

// ---------- akun pengguna dan sesi ----------
const UMUR = 30 * 86400e3;
const acak = s => crypto.createHash('sha256').update(s).digest('hex');
const buatSandi = p => { const g = crypto.randomBytes(16); return g.toString('hex') + ':' + crypto.scryptSync(p, g, 32).toString('hex'); };
const cekSandi = (p, h) => { const [g, k] = h.split(':'); return crypto.timingSafeEqual(crypto.scryptSync(p, Buffer.from(g, 'hex'), 32), Buffer.from(k, 'hex')); };
const PALSU = buatSandi('tidak-dipakai');
const sandiOk = v => { const s = String(v ?? ''); return s.length >= 6 && s.length <= 100 ? s : tolak('Kata sandi minimal 6 karakter.'); };
const usernameOk = v => { const s = String(v ?? '').trim().toLowerCase(); return /^[a-z0-9._-]{3,30}$/.test(s) ? s : tolak('Username 3-30 karakter: huruf, angka, titik, garis.'); };
const hpOk = v => { const s = String(v ?? '').replace(/[^\d]/g, '').replace(/^62/, '0'); return /^0\d{8,14}$/.test(s) ? s : tolak('Nomor HP tidak valid. Contoh: 081234567890'); };
// Halaman owner (/owner) dan kasir (/kasir) memakai sesi masing-masing. Pemilik yang membuka halaman kasir hanya mendapat hak kasir,
// jadi komputer konter tidak bisa dipakai membuka halaman owner tanpa kata sandi.
const KUE = { owner: 'nd_owner', kasir: 'nd_sesi' };
const halaman = req => (req.headers['x-halaman'] || req.query.h) === 'owner' ? 'owner' : 'kasir';
const ambilToken = req => new RegExp(`(?:^|;\\s*)${KUE[halaman(req)]}=([a-f0-9]{64})`).exec(req.headers.cookie || '')?.[1];
const kunciSesi = (hal, t) => acak((hal === 'owner' ? 'owner:' : '') + t);
function mulaiSesi(req, res, id, hal = halaman(req)) {
  const t = crypto.randomBytes(32).toString('hex');
  jalan('DELETE FROM sesi WHERE habis < ?', Date.now());
  sisip('sesi', { token: kunciSesi(hal, t), user_id: id, habis: Date.now() + UMUR });
  res.cookie(KUE[hal], t, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: UMUR, path: '/' });
}
const gagal = new Map(); // pembatas percobaan masuk
function batasi(kunci, maks) {
  const n = Date.now(), g = gagal.get(kunci);
  if (g && g.sampai > n && g.kali >= maks) tolak('Terlalu banyak percobaan. Coba lagi 10 menit lagi.', 429);
}
function catatGagal(kunci) {
  const n = Date.now(), g = gagal.get(kunci);
  if (gagal.size > 5000) gagal.clear();
  gagal.set(kunci, g && g.sampai > n ? { kali: g.kali + 1, sampai: g.sampai } : { kali: 1, sampai: n + 600e3 });
}

// usaha yang sedang dibuka: konter (bawaan) atau dagang
const usahaReq = req => (req.headers['x-usaha'] || req.query.usaha) === 'dagang' ? 'dagang' : 'konter';
const toko = us => {
  const { nama_dagang, modal_laci, shift, modal_laci_dagang, shift_dagang, akun_setor_konter, akun_setor_dagang, cadang_url, cadang_kode, cadang_status, ...s } = setelan(), d = us === 'dagang';
  return { ...s, nama: d ? nama_dagang : s.nama, modal_laci: Number(d ? modal_laci_dagang : modal_laci), shift: JSON.parse(d ? shift_dagang : shift) };
};
const simpanSetelan = (k, v) => jalan('INSERT INTO setelan (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, String(v));

const api = express.Router();
app.use('/api', api);
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  // penolak permintaan lintas situs
  if (req.method !== 'GET' && req.headers['x-kasir'] !== '1') return res.status(403).json({ pesan: 'Permintaan ditolak.' });
  req.us = usahaReq(req);
  const t = ambilToken(req);
  req.u = t ? satu('SELECT p.id,p.nama,p.username,p.peran FROM sesi s JOIN pengguna p ON p.id=s.user_id WHERE s.token=? AND s.habis>? AND p.aktif=1', kunciSesi(halaman(req), t), Date.now()) : null;
  cadang.bilaPerlu(); // server bisa ditidurkan hosting, jadi jadwalnya juga dipicu oleh pemakaian
  if (req.u) { req.u.pemilik = req.u.peran === 'pemilik'; if (halaman(req) === 'kasir') req.u.peran = 'kasir'; else if (!req.u.pemilik) req.u = null; }
  next();
});
const h = fn => (req, res, next) => {
  const jawab = r => { if (!res.headersSent) res.json(r ?? { ok: true }); };
  try { const r = fn(req, res); r instanceof Promise ? r.then(jawab, next) : jawab(r); } catch (e) { next(e); }
};
const masuk = (req, res, next) => req.u ? next() : res.status(401).json({ pesan: 'Silakan masuk dulu.' });
const pemilik = (req, res, next) => !req.u ? res.status(401).json({ pesan: 'Silakan masuk dulu.' }) : req.u.peran === 'pemilik' ? next() : res.status(403).json({ pesan: 'Hanya pemilik yang bisa membuka bagian ini.' });

const perluSetup = () => !satu('SELECT 1 x FROM pengguna LIMIT 1');
const KODE = String(process.env.KODE_SETUP || '').trim();
api.get('/awal', h(req => ({ perluSetup: perluSetup(), pakaiKode: !!KODE, user: req.u, toko: req.u ? toko(req.us) : { nama: setelan().nama } })));
api.post('/setup', h((req, res) => {
  batasi('setup:' + req.ip, 10);
  if (KODE && String(req.body.kode || '').trim() !== KODE) { catatGagal('setup:' + req.ip); tolak('Kode pemasangan salah.'); }
  const o = { nama: teks(req.body.nama, 'Nama', { wajib: true, maks: 60 }), username: usernameOk(req.body.username), sandi: buatSandi(sandiOk(req.body.sandi)), peran: 'pemilik' };
  const id = atomik(() => {
    if (!perluSetup()) tolak('Aplikasi sudah dipasang. Silakan masuk.', 409);
    const id = sisip('pengguna', o);
    const akun = AKUN.map(([nama, jenis]) => sisip('akun', { nama, jenis }));
    if (req.body.contoh) for (const { akun: i, ...p } of PRODUK) sisip('produk', { ...p, akun_id: i === undefined ? null : akun[i] });
    siapkanDagang();
    return id;
  });
  mulaiSesi(req, res, id, 'owner');
}));
api.post('/masuk', h((req, res) => {
  // owner: username + kata sandi. kasir: nama + nomor HP + kata sandi
  const owner = halaman(req) === 'owner', rapi = v => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const u = owner ? rapi(req.body.username).slice(0, 30) : hpOk(req.body.hp), kip = 'ip:' + req.ip, ku = 'u:' + u;
  batasi(kip, 20); batasi(ku, 8);
  let p = owner ? satu("SELECT id,sandi FROM pengguna WHERE username=? AND aktif=1 AND peran='pemilik'", u) : satu('SELECT id,sandi,nama FROM pengguna WHERE hp=? AND aktif=1', u);
  if (!owner && p && rapi(p.nama) !== rapi(req.body.nama)) p = null;
  const cocok = cekSandi(String(req.body.sandi || '').slice(0, 100), p?.sandi || PALSU);
  if (!p || !cocok) { catatGagal(kip); catatGagal(ku); tolak(owner ? 'Username atau kata sandi salah.' : 'Nama, nomor HP, atau kata sandi salah.', 401); }
  gagal.delete(ku);
  mulaiSesi(req, res, p.id);
}));
api.post('/keluar', h((req, res) => { const t = ambilToken(req); if (t) jalan('DELETE FROM sesi WHERE token=?', kunciSesi(halaman(req), t)); res.clearCookie(KUE[halaman(req)], { path: '/' }); }));
api.post('/buka-kasir', (req, res, next) => pemilik(req, res, next), h((req, res) => mulaiSesi(req, res, req.u.id, 'kasir')));
api.post('/sandi', masuk, h(req => {
  const p = satu('SELECT sandi FROM pengguna WHERE id=?', req.u.id);
  if (!cekSandi(String(req.body.lama || '').slice(0, 100), p.sandi)) tolak('Kata sandi lama salah.');
  jalan('UPDATE pengguna SET sandi=? WHERE id=?', buatSandi(sandiOk(req.body.baru)), req.u.id);
  jalan('DELETE FROM sesi WHERE user_id=? AND token<>?', req.u.id, kunciSesi(halaman(req), ambilToken(req)));
}));

// ---------- buku besar: setiap perubahan saldo lewat sini ----------
function mutasi(akunId, jumlah, jenis, ket, userId, trxId = null) {
  if (!jumlah) return;
  jalan('UPDATE akun SET saldo=saldo+? WHERE id=?', jumlah, akunId);
  const waktu = Date.now();
  sisip('mutasi', { akun_id: akunId, waktu, tgl: tanggal(waktu), jumlah, saldo: satu('SELECT saldo FROM akun WHERE id=?', akunId).saldo, jenis, ket, trx_id: trxId, user_id: userId });
}
const akunAda = (id, us) => satu('SELECT * FROM akun WHERE id=? AND usaha=? AND aktif=1', Number(id) || 0, us) || tolak('Akun saldo tidak ditemukan.');
// uang laci yang sudah diserahkan ke owner. Dibuat saat setoran pertama; jenisnya kas supaya tidak bisa dipilih sebagai tujuan pembayaran
const idSetor = us => Number(setelan()['akun_setor_' + us]) || 0;
function akunSetor(us) {
  const id = idSetor(us); if (id && satu('SELECT 1 x FROM akun WHERE id=?', id)) return id;
  const baru = sisip('akun', { nama: us === 'dagang' ? 'Setoran Makanan & Minuman' : 'Uang Setoran', jenis: 'kas', usaha: us }); simpanSetelan('akun_setor_' + us, baru); return baru;
}
const akunKas = us => satu("SELECT * FROM akun WHERE jenis='kas' AND usaha=? ORDER BY id LIMIT 1", us);
function geserStok(produkId, qty, jenis, ket, userId) {
  if (!qty) return;
  jalan('UPDATE produk SET stok=stok+? WHERE id=?', qty, produkId);
  sisip('stok_log', { produk_id: produkId, waktu: Date.now(), qty, stok: satu('SELECT stok FROM produk WHERE id=?', produkId).stok, jenis, ket, user_id: userId });
}

// ---------- produk ----------
// tarif bertingkat ditulis satu baris satu tingkat: "100.000 = 2.000", baris terakhir boleh "seterusnya = 7.000"
function bacaTarif(v) {
  const t = String(v ?? '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30).map(x => {
    const [a, b, lebih] = x.split('='), batas = /^seterusnya$/i.test((a || '').trim()) ? null : Number((a || '').replace(/[.\s]|rp/gi, '')), admin = Number((b || 'x').replace(/[.\s]|rp/gi, ''));
    if (lebih !== undefined || !(batas === null || (Number.isInteger(batas) && batas > 0)) || !String(b || '').trim() || !Number.isInteger(admin) || admin < 0) tolak(`Tarif "${x.slice(0, 40)}" tidak terbaca. Contoh: 100.000 = 2.000`);
    return [batas, admin];
  });
  t.forEach(([b], i) => { if (i && (t[i - 1][0] === null || (b !== null && b <= t[i - 1][0]))) tolak('Urutkan tarif dari nominal terkecil.'); });
  return t;
}
api.get('/produk', masuk, h(req => semua('SELECT * FROM produk WHERE aktif=1 AND usaha=? ORDER BY kategori, operator, harga, nama', req.us).map(p => { p.tarif = JSON.parse(p.tarif); if (req.u.peran !== 'pemilik') delete p.modal; return p; })));
// foto dari HP dikecilkan di browser lalu disimpan di database, jadi ikut tercadangkan
function simpanFoto(v) {
  if (!v) return '';
  const m = /^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/]+=*)$/.exec(String(v)); if (!m || m[2].length > 6e5) tolak('Foto tidak bisa dipakai. Coba foto lain.');
  return '/foto/' + sisip('foto', { id: crypto.randomInt(1, 2 ** 47), tipe: m[1], isi: Buffer.from(m[2], 'base64') });
}
const produkAda = (id, us) => satu('SELECT * FROM produk WHERE id=? AND usaha=? AND aktif=1', Number(id) || 0, us) || tolak('Produk tidak ditemukan.', 404);
function bacaProduk(b, us, id) {
  const o = {
    nama: teks(b.nama, 'Nama produk', { wajib: true, maks: 80 }), kategori: pilih(b.kategori, us === 'dagang' ? KATEGORI_DAGANG : KATEGORI, 'Kategori'), operator: teks(b.operator, 'Operator', { maks: 30 }),
    tipe: us === 'dagang' ? 'fisik' : pilih(b.tipe, ['digital', 'fisik', 'jasa', 'tarik'], 'Tipe'), modal: uang(b.modal, 'Modal'), harga: uang(b.harga, 'Harga jual'),
    stok_min: uang(b.stok_min, 'Batas stok', { maks: 1e6 }), barcode: teks(b.barcode, 'Barcode', { maks: 40 }), akun_id: null,
  };
  if (o.kategori === 'tembak') o.tipe = 'jasa'; // tembak paket selalu diisi manual: modal dan admin
  const t = o.kategori !== 'tembak' && ['jasa', 'tarik'].includes(o.tipe) ? bacaTarif(b.tarif) : [];
  o.tarif = JSON.stringify(t); if (t.length) o.harga = t[0][1];
  if (o.tipe !== 'fisik') o.akun_id = akunAda(b.akun_id, us).id;
  if (o.tipe === 'tarik' && satu('SELECT jenis FROM akun WHERE id=?', o.akun_id).jenis === 'kas') tolak('Tarik tunai butuh rekening penerima, bukan kas.');
  if (o.barcode && satu('SELECT 1 x FROM produk WHERE barcode=? AND usaha=? AND aktif=1 AND id<>?', o.barcode, us, id || 0)) tolak('Barcode sudah dipakai produk lain.');
  return o;
}
api.post('/produk', pemilik, h(req => {
  const o = { ...bacaProduk(req.body, req.us), usaha: req.us }, stok = o.tipe === 'fisik' ? uang(req.body.stok, 'Stok', { maks: 1e6 }) : 0;
  return atomik(() => { o.foto = simpanFoto(req.body.foto); const id = sisip('produk', o); geserStok(id, stok, 'awal', 'Stok awal', req.u.id); return { id }; });
}));
api.put('/produk/:id', pemilik, h(req => atomik(() => {
  const lama = produkAda(req.params.id, req.us);
  const o = bacaProduk(req.body, req.us, lama.id);
  if (lama.stok && o.tipe !== 'fisik') tolak('Stok harus 0 sebelum tipe barang diubah.');
  if (req.body.foto !== undefined) { o.foto = simpanFoto(req.body.foto); const f = /^\/foto\/(\d+)$/.exec(lama.foto); if (f) jalan('DELETE FROM foto WHERE id=?', Number(f[1])); }
  jalan(`UPDATE produk SET ${Object.keys(o).map(k => k + '=?').join(',')} WHERE id=?`, ...Object.values(o), lama.id);
})));
api.delete('/produk/:id', pemilik, h(req => { jalan('UPDATE produk SET aktif=0 WHERE id=?', produkAda(req.params.id, req.us).id); }));
api.get('/produk/:id/stok', masuk, h(req => semua('SELECT l.waktu,l.qty,l.stok,l.jenis,l.ket,u.nama oleh FROM stok_log l LEFT JOIN pengguna u ON u.id=l.user_id WHERE l.produk_id=? ORDER BY l.id DESC LIMIT 15', Number(req.params.id) || 0)));
// Karyawan boleh mengatur jumlah stok, tetapi modal dan saldo hanya berubah lewat halaman owner.
api.post('/produk/:id/stok', masuk, h(req => atomik(() => {
  const p = produkAda(req.params.id, req.us); if (p.tipe !== 'fisik') tolak('Barang tidak ditemukan.', 404);
  const b = req.body, ket = teks(b.ket, 'Keterangan');
  if (pilih(b.jenis, ['masuk', 'koreksi'], 'Jenis') === 'koreksi') return geserStok(p.id, uang(b.qty, 'Jumlah stok', { maks: 1e6 }) - p.stok, 'koreksi', ket || 'Hitung ulang', req.u.id);
  const owner = req.u.peran === 'pemilik', qty = uang(b.qty, 'Jumlah', { min: 1, maks: 1e6 }), beli = owner ? uang(b.modal, 'Harga beli') : p.modal, ada = Math.max(0, p.stok);
  if (owner) jalan('UPDATE produk SET modal=? WHERE id=?', Math.round((ada * p.modal + qty * beli) / (ada + qty)), p.id); // rata-rata tertimbang
  geserStok(p.id, qty, 'masuk', ket || 'Belanja stok', req.u.id);
  if (owner && b.akun_id) mutasi(akunAda(b.akun_id, req.us).id, -qty * beli, 'belanja', `${p.nama} x${qty}`, req.u.id);
})));

// ---------- pelanggan dan utang ----------
// daftar pelanggan dipakai bersama, tetapi utangnya dihitung per usaha. us hanya 'konter' atau 'dagang' (lihat usahaReq)
const SQL_UTANG = us => `(SELECT COALESCE(SUM(utang),0) FROM trx WHERE pelanggan_id=p.id AND status='selesai' AND usaha='${us}') - (SELECT COALESCE(SUM(b.jumlah),0) FROM utang_bayar b JOIN akun a ON a.id=b.akun_id WHERE b.pelanggan_id=p.id AND a.usaha='${us}')`;
const SQL_JANJI = us => `(SELECT tgl FROM janji WHERE pelanggan_id=p.id AND usaha='${us}')`;
const pelangganAda = (id, us) => satu(`SELECT p.*, ${SQL_UTANG(us)} utang, ${SQL_JANJI(us)} janji FROM pelanggan p WHERE id=? AND aktif=1`, Number(id) || 0) || tolak('Pelanggan tidak ditemukan.', 404);
// nomor: nomor selain HP milik pelanggan (token PLN, PDAM, rekening, ...), jenis: kategorinya
const JENIS_NOMOR = { pln: 'Token PLN', pdam: 'PDAM', bank: 'Rekening', ewallet: 'E-wallet', game: 'ID game', lainnya: 'Nomor lain' };
const bacaPelanggan = b => {
  let nomor = teks(b.nomor, 'Nomor lain', { maks: 40 }); if (/^[\d\s.-]+$/.test(nomor)) nomor = nomor.replace(/\D/g, '');
  const jenis = nomor ? String(b.jenis || 'lainnya') : ''; if (nomor && !Object.hasOwn(JENIS_NOMOR, jenis)) tolak('Kategori nomor tidak dikenal.');
  return { nama: teks(b.nama, 'Nama pelanggan', { wajib: true, maks: 60 }), hp: String(b.hp || '').replace(/[^\d+]/g, '').slice(0, 16), catatan: teks(b.catatan, 'Catatan', { maks: 200 }), jenis, nomor };
};
// nomor tambahan. undefined = tidak dikirim, jadi yang tersimpan dibiarkan
const JENIS_LAIN = { hp: 'Nomor HP lain', ...JENIS_NOMOR };
const bacaLain = l => !Array.isArray(l) ? undefined : l.slice(0, 30).map(x => {
  let nomor = teks(x?.nomor, 'Nomor lain', { maks: 40 }); if (!nomor) return null; if (/^[\d\s.+-]+$/.test(nomor)) nomor = nomor.replace(/\D/g, '');
  if (!Object.hasOwn(JENIS_LAIN, String(x.jenis))) tolak('Pilih kategori untuk setiap nomor.');
  return { jenis: x.jenis, nomor: x.jenis === 'hp' ? nomor.replace(/^62/, '0') : nomor, catatan: teks(x.catatan, 'Catatan nomor', { maks: 60 }) };
}).filter(Boolean);
const lainPlg = id => semua('SELECT jenis,nomor,catatan FROM nomor_lain WHERE pelanggan_id=? ORDER BY id', id);
const hpRapi = v => angkaNomor(v || '').replace(/^62/, '0');
// true bila tersimpan, false bila pelanggan itu sudah punya nomor yang sama
function tambahLain(p, o) {
  if (!o.nomor || (p.jenis === o.jenis && p.nomor === o.nomor) || (o.jenis === 'hp' && hpRapi(p.hp) === o.nomor) || satu('SELECT 1 x FROM nomor_lain WHERE pelanggan_id=? AND jenis=? AND nomor=?', p.id, o.jenis, o.nomor)) return false;
  sisip('nomor_lain', { pelanggan_id: p.id, jenis: o.jenis, nomor: o.nomor, catatan: o.catatan || '', dari_trx: o.dari_trx || 0 }); return true;
}
function gantiLain(p, l) { if (!l) return; jalan('DELETE FROM nomor_lain WHERE pelanggan_id=?', p.id); l.forEach(o => tambahLain(p, o)); }
const aturJanji = (id, us, tgl) => tgl ? jalan('INSERT INTO janji (pelanggan_id,usaha,tgl) VALUES (?,?,?) ON CONFLICT(pelanggan_id,usaha) DO UPDATE SET tgl=excluded.tgl', id, us, tgl) : jalan('DELETE FROM janji WHERE pelanggan_id=? AND usaha=?', id, us);
const hapusJanjiLunas = (id, us) => { if (id && !(satu(`SELECT ${SQL_UTANG(us)} n FROM pelanggan p WHERE id=?`, id)?.n > 0)) aturJanji(id, us, ''); };
// ---- nomor dari transaksi tersimpan sendiri ke data pelanggan ----
const TANPA_NAMA = 'Belum ada nama', HP = /^0\d{8,14}$/;
const angkaNomor = v => /^[\d\s.+-]+$/.test(v) ? v.replace(/\D/g, '') : v.trim();
// nomor pada satu barang nota: { hp, jenis, nomor, catatan }, null bila tidak ada yang perlu disimpan
function nomorItem(r) {
  const k = r.p.kategori, n = angkaNomor(r.tujuan), h = n.replace(/^62(?=8)/, '0'), merek = r.bank || r.p.operator || r.p.nama.replace(/^top up /i, '');
  if (n.length < 4 || k === 'qris' || /\bqris\b|kartu kredit|samsat|kendaraan|tiket/i.test(r.p.nama)) return r.hp ? { hp: r.hp, jenis: '', nomor: '', catatan: '' } : null; // nama toko, potongan nomor kartu, nomor polisi, dan kode booking bukan nomor pelanggan
  const hp = () => ({ hp: h, jenis: '', nomor: '', catatan: '' }), lain = (jenis, catatan = '') => ({ hp: r.hp, jenis, nomor: n.slice(0, 40), catatan });
  if (r.p.tipe === 'tarik') {
    if (r.bank && !/dana\b|gopay|ovo|shopee|linkaja|astrapay|saku|doku|flip/i.test(r.bank)) return lain('bank', r.bank);
    if (!r.bank) return HP.test(h) ? hp() : lain('lainnya', r.p.nama);
  } else if (['pulsa', 'data', 'tembak'].includes(k) || (k === 'tagihan' && /pulsa/i.test(r.p.nama))) return HP.test(h) ? hp() : null;
  else if (k === 'pln' || (k === 'tagihan' && /listrik/i.test(r.p.nama))) return lain('pln');
  else if (k === 'tagihan' && /pdam|\bair\b/i.test(r.p.nama)) return lain('pdam');
  else if (k === 'game') return lain('game', merek);
  else if (k !== 'ewallet') return r.bank ? lain('bank', r.bank) : lain('lainnya', r.p.nama);
  return HP.test(h) ? { hp: h, jenis: 'ewallet', nomor: h, catatan: merek } : lain('ewallet', merek);
}
// nota: pelanggan yang dipilih di pembayaran (boleh null). Data yang sudah terisi tidak pernah ditimpa. Hasil: true bila ada pelanggan baru
function simpanNomor(r, nota, trxId) {
  const k = nomorItem(r); if (!k) return false;
  const nama = r.penerima || nota?.nama || TANPA_NAMA, sama = p => !r.penerima || p.nama === TANPA_NAMA || p.nama.toLowerCase() === r.penerima.toLowerCase();
  const cariHp = h => h ? satu("SELECT * FROM pelanggan WHERE aktif=1 AND hp IN (?,?,?) ORDER BY jenis<>'', id LIMIT 1", h, h.replace(/^0/, '62'), h.replace(/^0/, '+62')) : null;
  const ubah = p => jalan('UPDATE pelanggan SET nama=?,hp=?,jenis=?,nomor=?,catatan=? WHERE id=?', p.nama === TANPA_NAMA ? nama : p.nama, p.hp || k.hp, p.jenis || k.jenis, p.nomor || k.nomor, p.catatan || k.catatan, p.id);
  const pakaiHp = !k.jenis || k.nomor === k.hp;
  let p = k.nomor ? satu('SELECT * FROM pelanggan WHERE aktif=1 AND nomor=? AND jenis=? ORDER BY id LIMIT 1', k.nomor, k.jenis) : null;
  if (!p && pakaiHp) p = cariHp(k.hp);
  if (p) { // nomor sudah dikenal: hanya lengkapi yang masih kosong
    if (p.nama === TANPA_NAMA || !p.hp || (k.jenis && !p.jenis)) ubah(p);
    return false;
  }
  const cariLain = (n, ...j) => satu(`SELECT p.* FROM nomor_lain l JOIN pelanggan p ON p.id=l.pelanggan_id WHERE p.aktif=1 AND l.nomor=? AND l.jenis IN (${j.map(() => '?').join(',')}) ORDER BY p.id LIMIT 1`, n, ...j);
  const lengkapi = p => jalan('UPDATE pelanggan SET nama=?,hp=? WHERE id=?', p.nama === TANPA_NAMA ? nama : p.nama, p.hp || (pakaiHp ? '' : k.hp), p.id);
  p = (k.nomor && cariLain(k.nomor, k.jenis)) || (pakaiHp && cariLain(k.hp, 'hp', 'ewallet'));
  if (p) { lengkapi(p); return false; }
  // orangnya diketahui (dipilih kasir, atau nomor HP-nya sama): nomor ini jadi miliknya, bukan pelanggan baru
  const calon = [r.plg, nota?.id].map(id => id && satu('SELECT * FROM pelanggan WHERE id=? AND aktif=1', id)); if (!pakaiHp) calon.push(cariHp(k.hp));
  const orang = calon.filter(x => x && sama(x)), hpSama = x => !k.hp || !x.hp || hpRapi(x.hp) === k.hp;
  p = orang.find(x => k.jenis ? !x.jenis && !x.catatan && hpSama(x) : !x.hp);
  if (p) { ubah(p); return false; }
  p = orang.find(x => pakaiHp || hpSama(x));
  if (p) { lengkapi(p); tambahLain(p, { jenis: k.jenis || 'hp', nomor: k.nomor || k.hp, catatan: k.catatan, dari_trx: trxId }); return false; }
  sisip('pelanggan', { nama, ...k, dari_trx: trxId }); return true;
}
function daftarPlg(us, urut) {
  const lain = new Map(); for (const { pelanggan_id: i, ...n } of semua('SELECT pelanggan_id,jenis,nomor,catatan FROM nomor_lain ORDER BY id')) lain.has(i) ? lain.get(i).push(n) : lain.set(i, [n]);
  return semua(`SELECT p.*, ${SQL_UTANG(us)} utang, ${SQL_JANJI(us)} janji FROM pelanggan p WHERE aktif=1 ORDER BY ${urut}`).map(p => ({ ...p, lain: lain.get(p.id) || [] }));
}
api.get('/pelanggan', masuk, h(req => daftarPlg(req.us, 'utang DESC, nama')));
api.get('/pelanggan.xlsx', pemilik, h((req, res) => {
  const d = daftarPlg(req.us, 'nama COLLATE NOCASE, id');
  res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="pelanggan-${tanggal()}.xlsx"`, 'Cache-Control': 'no-store' });
  res.send(excel('Pelanggan', [['No', 6], ['Nama', 34], ['Nomor HP', 18], ['Kategori nomor lain', 20], ['Nomor lain', 22], ['Catatan', 32], ['Utang (Rp)', 14], ['Janji bayar', 14], ['Nomor tambahan', 50]], d.map((p, i) => [i + 1, p.nama, p.hp, JENIS_NOMOR[p.jenis] || '', p.nomor, p.catatan, p.utang, p.utang > 0 && p.janji || '', p.lain.map(n => `${JENIS_LAIN[n.jenis]}${n.catatan ? ' ' + n.catatan : ''}: ${n.nomor}`).join('; ')])));
}));
api.post('/pelanggan', masuk, h(req => atomik(() => { const o = bacaPelanggan(req.body), id = sisip('pelanggan', o); gantiLain({ id, ...o }, bacaLain(req.body.lain)); return { id }; })));
// satukan data yang dobel: nomor, utang, dan riwayatnya pindah ke satu nama. Hanya owner karena tidak bisa dibatalkan
api.post('/pelanggan/gabung', pemilik, h(req => atomik(() => {
  const ke = pelangganAda(req.body.ke, req.us), dari = [...new Set((Array.isArray(req.body.dari) ? req.body.dari : []).map(Number))].filter(i => i !== ke.id).slice(0, 50).map(i => pelangganAda(i, req.us));
  if (!dari.length) tolak('Pilih minimal dua data yang mau digabung.');
  for (const d of dari) {
    if (!ke.hp) ke.hp = d.hp; else if (d.hp) tambahLain(ke, { jenis: 'hp', nomor: hpRapi(d.hp) });
    if (d.jenis && !ke.jenis && !ke.catatan) Object.assign(ke, { jenis: d.jenis, nomor: d.nomor, catatan: d.catatan });
    else if (d.jenis) tambahLain(ke, d); else if (d.catatan && !ke.catatan.includes(d.catatan)) ke.catatan = [ke.catatan, d.catatan].filter(Boolean).join(' · ').slice(0, 200);
    for (const n of lainPlg(d.id)) tambahLain(ke, n);
    jalan('DELETE FROM nomor_lain WHERE pelanggan_id=?', d.id);
    for (const t of ['trx', 'utang_bayar']) jalan(`UPDATE ${t} SET pelanggan_id=? WHERE pelanggan_id=?`, ke.id, d.id);
    for (const j of semua('SELECT usaha,tgl FROM janji WHERE pelanggan_id=?', d.id)) { const a = satu('SELECT tgl FROM janji WHERE pelanggan_id=? AND usaha=?', ke.id, j.usaha)?.tgl; if (!a || j.tgl < a) aturJanji(ke.id, j.usaha, j.tgl); }
    jalan('DELETE FROM janji WHERE pelanggan_id=?', d.id); jalan('UPDATE pelanggan SET aktif=0 WHERE id=?', d.id);
  }
  jalan('UPDATE pelanggan SET hp=?,jenis=?,nomor=?,catatan=?,dari_trx=0 WHERE id=?', ke.hp, ke.jenis, ke.nomor, ke.catatan, ke.id);
  return { id: ke.id };
})));
api.put('/pelanggan/:id/janji', masuk, h(req => { const p = pelangganAda(req.params.id, req.us), tgl = req.body.tgl ? tglOk(req.body.tgl) : ''; if (tgl && !(p.utang > 0)) tolak('Pelanggan ini tidak punya utang.'); aturJanji(p.id, req.us, tgl); }));
api.put('/pelanggan/:id', masuk, h(req => atomik(() => { const p = pelangganAda(req.params.id, req.us), o = bacaPelanggan(req.body), l = bacaLain(req.body.lain); jalan('UPDATE pelanggan SET nama=?,hp=?,catatan=?,jenis=?,nomor=?,dari_trx=0 WHERE id=?', o.nama, o.hp, o.catatan, o.jenis, o.nomor, p.id); gantiLain({ id: p.id, ...o }, l); })));
api.delete('/pelanggan/:id', pemilik, h(req => { const p = pelangganAda(req.params.id, 'konter'); if (p.utang || pelangganAda(p.id, 'dagang').utang) tolak('Utang pelanggan ini belum nol.'); jalan('UPDATE pelanggan SET aktif=0 WHERE id=?', p.id); }));
// barang nota yang ditujukan ke salah satu nomor pelanggan (dua parameter JSON dari nomorCari)
const SQL_NOMOR = "i.hp IN (SELECT value FROM json_each(?)) OR REPLACE(REPLACE(i.tujuan,' ',''),'-','') IN (SELECT value FROM json_each(?))";
const nomorCari = p => {
  const hp = [hpRapi(p.hp), ...p.lain.filter(n => n.jenis === 'hp').map(n => n.nomor)].filter(Boolean);
  return { hp: JSON.stringify(hp), nomor: JSON.stringify([...hp, p.nomor, ...p.lain.map(n => n.nomor)].map(n => n.replace(/[ -]/g, '')).filter(Boolean)) };
};
// pembelian terakhir pelanggan ini, untuk tombol Ulangi di kasir
api.get('/pelanggan/:id/ulang', masuk, h(req => {
  const p = pelangganAda(req.params.id, req.us); p.lain = lainPlg(p.id); const { hp, nomor } = nomorCari(p), ada = new Set();
  return semua(`SELECT i.produk_id,i.nama,i.tipe,i.kategori,i.tujuan,i.bank,i.penerima,i.hp,i.qty,i.harga,i.nominal,i.potong,t.waktu FROM item i JOIN trx t ON t.id=i.trx_id JOIN produk r ON r.id=i.produk_id
    WHERE t.usaha=? AND t.status='selesai' AND r.aktif=1 AND (t.pelanggan_id=? OR ${SQL_NOMOR}) ORDER BY i.id DESC LIMIT 80`, req.us, p.id, hp, nomor)
    .filter(i => { const k = [i.produk_id, i.nama, i.tujuan, i.nominal].join('|'); return !ada.has(k) && ada.add(k); }).slice(0, 5);
}));
api.get('/pelanggan/:id', masuk, h(req => {
  const p = pelangganAda(req.params.id, req.us);
  p.lain = lainPlg(p.id); const { hp, nomor } = nomorCari(p);
  // termasuk nota tanpa nama pelanggan yang ditujukan ke nomornya; utang orang lain tidak ikut
  p.trx = semua(`SELECT t.id,t.no,t.waktu,t.total,CASE WHEN t.pelanggan_id=? THEN t.utang ELSE 0 END utang,t.status,(SELECT group_concat(nama,', ') FROM item WHERE trx_id=t.id) isi FROM trx t WHERE t.usaha=? AND (t.pelanggan_id=? OR t.id IN (SELECT i.trx_id FROM item i WHERE ${SQL_NOMOR})) ORDER BY t.id DESC LIMIT 50`, p.id, req.us, p.id, hp, nomor);
  p.bayar = semua('SELECT b.id,b.waktu,b.jumlah,a.nama akun FROM utang_bayar b JOIN akun a ON a.id=b.akun_id WHERE pelanggan_id=? AND a.usaha=? ORDER BY b.id DESC LIMIT 50', p.id, req.us);
  return p;
}));
api.post('/pelanggan/:id/bayar', masuk, h(req => atomik(() => {
  const p = pelangganAda(req.params.id, req.us), jumlah = uang(req.body.jumlah, 'Jumlah bayar', { min: 1 }), a = akunAda(req.body.akun_id, req.us);
  if (jumlah > p.utang) tolak(`Utang hanya ${rp(p.utang)}.`);
  sisip('utang_bayar', { pelanggan_id: p.id, waktu: Date.now(), jumlah, akun_id: a.id, user_id: req.u.id });
  mutasi(a.id, jumlah, 'bayar utang', p.nama, req.u.id); hapusJanjiLunas(p.id, req.us);
  return { sisa: p.utang - jumlah };
})));

// ---------- transaksi ----------
const NOMOR = /^[0-9+ .()-]{4,30}$/;
api.post('/trx', masuk, h(req => atomik(() => {
  const b = req.body, kunci = teks(b.kunci, 'Kunci', { wajib: true, maks: 60 });
  const dobel = satu('SELECT id FROM trx WHERE kunci=?', kunci); // koneksi putus lalu dikirim ulang: jangan dicatat dua kali
  if (dobel) return detail(dobel.id, req.u);
  if (!Array.isArray(b.item) || !b.item.length || b.item.length > 100) tolak('Keranjang masih kosong.');
  const metode = pilih(b.metode, ['tunai', 'qris', 'transfer', 'utang'], 'Metode bayar'), kas = akunKas(req.us);
  const butuh = new Map();
  const item = b.item.map(x => {
    const p = satu('SELECT * FROM produk WHERE id=? AND usaha=? AND aktif=1', Number(x.id) || 0, req.us) || tolak('Ada produk yang sudah dihapus. Muat ulang halaman.');
    const r = { p, plg: Number(x.plg) || 0, nama: p.nama, tujuan: teks(x.tujuan, 'Tujuan', { maks: 60 }), bank: teks(x.bank, 'Bank', { maks: 40 }), penerima: teks(x.penerima, 'Nama', { maks: 60 }), hp: x.hp ? hpOk(x.hp) : '', sn: teks(x.sn, 'SN', { maks: 80 }), qty: 1, modal: p.modal, harga: p.harga, nominal: 0, potong: 0 };
    if (p.tipe === 'fisik') {
      r.qty = uang(x.qty, 'Jumlah', { min: 1, maks: 10000 }); r.tujuan = r.bank = r.penerima = r.hp = '';
      butuh.set(p.id, (butuh.get(p.id) || 0) + r.qty);
      if (butuh.get(p.id) > p.stok) tolak(`Stok ${p.nama} tinggal ${p.stok}.`);
    } else if (p.tipe === 'digital') {
      if (!r.tujuan) tolak(`Nomor tujuan ${p.nama} belum diisi.`);
      if (['pulsa', 'data'].includes(p.kategori) && !NOMOR.test(r.tujuan)) tolak(`Nomor tujuan ${p.nama} tidak valid.`);
    } else {
      if (p.kategori === 'tembak') {
        if (!NOMOR.test(r.tujuan)) tolak(`Nomor HP ${p.nama} tidak valid.`);
        r.nama = `${p.nama} ${teks(x.paket, 'Jenis paket', { wajib: true, maks: 60 })}`;
      }
      r.nominal = uang(x.nominal, `${p.kategori === 'tembak' ? 'Modal' : 'Nominal'} ${p.nama}`, { min: 1 });
      const admin = uang(x.admin, 'Biaya admin');
      r.harga = p.tipe === 'jasa' ? r.nominal + admin : admin;
      r.modal = p.tipe === 'jasa' ? r.nominal + p.modal : p.modal;
      if (p.tipe === 'tarik' && x.potong) { if (admin >= r.nominal) tolak('Biaya admin melebihi uang yang ditarik.'); r.potong = admin; }
    }
    return r;
  });
  const subtotal = item.reduce((n, r) => n + r.harga * r.qty, 0), modal = item.reduce((n, r) => n + r.modal * r.qty, 0);
  // potong: admin yang sudah diambil dari uang tarik tunai, jadi tidak ditagih lagi. tagih = yang masih dibayar pelanggan
  const potong = item.reduce((n, r) => n + r.potong, 0);
  const diskon = uang(b.diskon, 'Diskon'); if (diskon > subtotal - potong) tolak('Diskon melebihi total belanja.');
  const total = subtotal - diskon, tagih = total - potong;
  // transaksi yang dicatat saat internet mati: harga yang dibayar pelanggan harus sama dengan harga sekarang
  if (b.total_luring !== undefined && Number(b.total_luring) !== total) tolak(`Harga sudah berubah. Tadi dicatat ${rp(Number(b.total_luring) || 0)}, sekarang ${rp(total)}.`, 409);
  let plg = null;
  if (b.pelanggan_id) plg = pelangganAda(b.pelanggan_id, req.us).id;
  else if (b.pelanggan?.nama) {
    const o = bacaPelanggan(b.pelanggan);
    plg = satu('SELECT id FROM pelanggan WHERE nama=? COLLATE NOCASE AND aktif=1 AND (hp=? OR ?=\'\')', o.nama, o.hp, o.hp)?.id || sisip('pelanggan', o);
  }
  let bayar, kembali = 0, utang = 0, akun = kas;
  if (metode === 'tunai') { bayar = uang(b.bayar, 'Uang diterima'); if (bayar < tagih) tolak('Uang diterima kurang.'); kembali = bayar - tagih; bayar += potong; }
  else if (metode === 'utang') { if (!plg) tolak('Isi nama pelanggan untuk mencatat utang.'); bayar = uang(b.bayar, 'Uang muka'); if (bayar >= tagih) tolak('Uang muka sudah menutup total. Pilih metode Tunai.'); utang = tagih - bayar; bayar += potong; }
  else { bayar = total; akun = akunAda(b.akun_id, req.us); if (akun.jenis === 'kas') tolak('Pilih rekening atau e-wallet penerima.'); }
  // usia: sudah berapa lama transaksi ini tercatat di HP kasir. Yang lebih tua dari tutup kasir terakhir masuk ke masa sekarang
  const usia = Number(b.usia), dulu = Date.now() - usia, pakai = usia > 0 && usia < 7 * 86400e3 && dulu > (satu('SELECT MAX(waktu) n FROM tutup WHERE usaha=?', req.us).n || 0);
  const waktu = pakai ? Math.round(dulu) : Date.now(), tgl = tanggal(waktu), awalan = `${req.us === 'dagang' ? 'UD' : 'ND'}-${tgl.slice(2).replaceAll('-', '')}-`;
  const urut = (satu('SELECT MAX(CAST(substr(no,11) AS INTEGER)) n FROM trx WHERE no >= ? AND no < ?', awalan, awalan + ':').n || 0) + 1;
  const no = awalan + String(urut).padStart(4, '0');
  const id = sisip('trx', { usaha: req.us, no, kunci, waktu, tgl, user_id: req.u.id, pelanggan_id: plg, subtotal, diskon, total, modal, laba: total - modal, metode, akun_id: akun.id, bayar, kembali, utang, catatan: teks(b.catatan, 'Catatan', { maks: 200 }) });
  if (utang && b.janji) aturJanji(plg, req.us, tglOk(b.janji));
  mutasi(akun.id, bayar - kembali - potong, 'penjualan', no, req.u.id, id);
  mutasi(kas.id, potong, 'penjualan', `${no} admin dipotong`, req.u.id, id);
  for (const r of item) {
    sisip('item', { trx_id: id, produk_id: r.p.id, nama: r.nama, kategori: r.p.kategori, tipe: r.p.tipe, tujuan: r.tujuan, bank: r.bank, penerima: r.penerima, hp: r.hp, sn: r.sn, qty: r.qty, modal: r.modal, harga: r.harga, nominal: r.nominal, potong: r.potong });
    if (r.p.tipe === 'fisik') geserStok(r.p.id, -r.qty, 'terjual', no, req.u.id);
    else if (r.p.tipe === 'tarik') { // uang pelanggan masuk rekening, uang tunai keluar dari laci
      mutasi(r.p.akun_id, r.nominal - r.modal, 'tarik tunai', no, req.u.id, id);
      mutasi(kas.id, -r.nominal, 'tarik tunai', no, req.u.id, id);
    } else mutasi(r.p.akun_id, -r.modal, 'modal ' + r.p.kategori, `${r.nama} ${r.tujuan}`.trim(), req.u.id, id);
  }
  const nota = plg ? satu('SELECT id,nama FROM pelanggan WHERE id=?', plg) : null;
  const baru = item.filter(r => r.p.tipe !== 'fisik').map(r => simpanNomor(r, nota, id)).filter(Boolean).length;
  return { ...detail(id, req.u), pelanggan_baru: baru };
})));
function detail(id, u) {
  const t = satu('SELECT t.*, k.nama kasir, p.nama pelanggan, p.hp pelanggan_hp, a.nama akun FROM trx t JOIN pengguna k ON k.id=t.user_id LEFT JOIN pelanggan p ON p.id=t.pelanggan_id LEFT JOIN akun a ON a.id=t.akun_id WHERE t.id=?', Number(id)) || tolak('Transaksi tidak ditemukan.', 404);
  t.item = semua('SELECT id,produk_id,nama,kategori,tipe,tujuan,bank,penerima,hp,sn,qty,modal,harga,nominal,potong FROM item WHERE trx_id=? ORDER BY id', t.id);
  t.potong = t.item.reduce((n, i) => n + i.potong, 0);
  delete t.kunci;
  if (u.peran !== 'pemilik') { delete t.modal; delete t.laba; t.item.forEach(i => delete i.modal); }
  return t;
}
api.get('/trx', masuk, h(req => {
  const dari = tglOk(req.query.dari), sampai = tglOk(req.query.sampai), q = '%' + teks(req.query.q, 'Cari').replace(/[\\%_]/g, '\\$&') + '%';
  const saring = `FROM trx t LEFT JOIN pelanggan p ON p.id=t.pelanggan_id WHERE t.usaha=? AND t.tgl BETWEEN ? AND ? AND (t.no LIKE ? ESCAPE '\\' OR p.nama LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM item i WHERE i.trx_id=t.id AND (i.nama LIKE ? ESCAPE '\\' OR i.tujuan LIKE ? ESCAPE '\\' OR i.penerima || ' ' || i.hp LIKE ? ESCAPE '\\' OR i.sn LIKE ? ESCAPE '\\')))`;
  const a = [req.us, dari, sampai, q, q, q, q, q, q];
  return {
    ...satu(`SELECT COUNT(*) jumlah, COALESCE(SUM(CASE WHEN t.status='selesai' THEN t.total END),0) total ${saring}`, ...a),
    data: semua(`SELECT t.id,t.no,t.waktu,t.total,t.metode,t.status,p.nama pelanggan, (SELECT nama FROM pengguna WHERE id=t.user_id) kasir, (SELECT group_concat(nama || CASE WHEN bank<>'' THEN ' · '||bank ELSE '' END || CASE WHEN tujuan<>'' THEN ' · '||tujuan ELSE '' END || CASE WHEN penerima<>'' THEN ' · '||penerima ELSE '' END, ', ') FROM item WHERE trx_id=t.id) isi ${saring} ORDER BY t.id DESC LIMIT 300`, ...a),
  };
}));
api.get('/trx/:id', masuk, h(req => detail(req.params.id, req.u)));
api.put('/item/:id/sn', masuk, h(req => { jalan('UPDATE item SET sn=? WHERE id=?', teks(req.body.sn, 'SN', { maks: 80 }), Number(req.params.id)); }));
api.post('/trx/:id/batal', pemilik, h(req => atomik(() => {
  const t = satu('SELECT * FROM trx WHERE id=?', Number(req.params.id)) || tolak('Transaksi tidak ditemukan.', 404);
  if (t.status !== 'selesai') tolak('Transaksi ini sudah dibatalkan.');
  if (t.utang && pelangganAda(t.pelanggan_id, t.usaha).utang < t.utang) tolak('Utang transaksi ini sudah dicicil, jadi tidak bisa dibatalkan.');
  const alasan = teks(req.body.alasan, 'Alasan', { wajib: true });
  for (const m of semua('SELECT akun_id, SUM(jumlah) n FROM mutasi WHERE trx_id=? GROUP BY akun_id', t.id)) mutasi(m.akun_id, -m.n, 'pembatalan', t.no, req.u.id, t.id);
  for (const i of semua("SELECT produk_id,qty FROM item WHERE trx_id=? AND tipe='fisik'", t.id)) geserStok(i.produk_id, i.qty, 'batal', t.no, req.u.id);
  // salah nomor: pelanggan yang dibuat otomatis oleh nota ini ikut dihapus, kecuali sudah diubah manual atau dipakai nota lain
  jalan(`DELETE FROM nomor_lain WHERE dari_trx=? AND NOT EXISTS (SELECT 1 FROM item i JOIN trx x ON x.id=i.trx_id WHERE x.id<>? AND x.status='selesai' AND (i.hp=nomor_lain.nomor OR REPLACE(REPLACE(i.tujuan,' ',''),'-','')=nomor_lain.nomor))`, t.id, t.id);
  jalan(`UPDATE pelanggan SET aktif=0 WHERE dari_trx=? AND NOT EXISTS (SELECT 1 FROM trx WHERE pelanggan_id=pelanggan.id) AND NOT EXISTS (SELECT 1 FROM nomor_lain WHERE pelanggan_id=pelanggan.id)
    AND NOT EXISTS (SELECT 1 FROM item i JOIN trx x ON x.id=i.trx_id WHERE x.id<>? AND x.status='selesai' AND ((pelanggan.hp<>'' AND (i.hp=pelanggan.hp OR REPLACE(REPLACE(i.tujuan,' ',''),'-','')=pelanggan.hp)) OR (pelanggan.nomor<>'' AND REPLACE(REPLACE(i.tujuan,' ',''),'-','')=pelanggan.nomor)))`, t.id, t.id);
  jalan("UPDATE trx SET status='batal',batal_alasan=?,batal_waktu=?,batal_oleh=? WHERE id=?", alasan, Date.now(), req.u.id, t.id);
  hapusJanjiLunas(t.pelanggan_id, t.usaha);
  return detail(t.id, req.u);
})));

// ---------- akun saldo ----------
api.get('/akun', masuk, h(req => semua('SELECT id,nama,jenis,saldo FROM akun WHERE aktif=1 AND usaha=? ORDER BY id', req.us).filter(a => req.u.peran === 'pemilik' || a.id !== idSetor(req.us)).map(a => { if (req.u.peran !== 'pemilik' && a.jenis === 'bank') delete a.saldo; return a; })));
const bacaAkun = b => ({ nama: teks(b.nama, 'Nama akun', { wajib: true, maks: 40 }), jenis: pilih(b.jenis, ['bank', 'ewallet', 'server'], 'Jenis') });
api.post('/akun', pemilik, h(req => { const o = { ...bacaAkun(req.body), usaha: req.us }, s = uang(req.body.saldo, 'Saldo'); return atomik(() => { const id = sisip('akun', o); mutasi(id, s, 'saldo awal', '', req.u.id); return { id }; }); }));
api.put('/akun/:id', pemilik, h(req => { const a = akunAda(req.params.id, req.us); jalan('UPDATE akun SET nama=? WHERE id=?', teks(req.body.nama, 'Nama akun', { wajib: true, maks: 40 }), a.id); }));
api.delete('/akun/:id', pemilik, h(req => atomik(() => {
  const a = akunAda(req.params.id, req.us);
  if (a.jenis === 'kas') tolak('Kas laci tidak bisa dihapus.');
  if (a.saldo) tolak('Saldo harus 0 sebelum akun dihapus.');
  if (satu('SELECT 1 x FROM produk WHERE akun_id=? AND aktif=1', a.id)) tolak('Masih ada produk yang memakai akun ini.');
  jalan('UPDATE akun SET aktif=0 WHERE id=?', a.id);
})));
api.post('/akun/pindah', pemilik, h(req => atomik(() => {
  const a = akunAda(req.body.dari, req.us), b = akunAda(req.body.ke, req.us), n = uang(req.body.jumlah, 'Jumlah', { min: 1 }), biaya = uang(req.body.biaya, 'Biaya admin');
  if (a.id === b.id) tolak('Pilih dua akun yang berbeda.');
  mutasi(a.id, -n, 'pindah saldo', 'ke ' + b.nama, req.u.id); mutasi(b.id, n, 'pindah saldo', 'dari ' + a.nama, req.u.id);
  if (biaya) { const waktu = Date.now(); sisip('pengeluaran', { waktu, tgl: tanggal(waktu), kategori: 'Biaya admin', ket: `${a.nama} ke ${b.nama}`, jumlah: biaya, akun_id: a.id, user_id: req.u.id }); mutasi(a.id, -biaya, 'pengeluaran', 'Biaya admin', req.u.id); }
})));
api.post('/akun/:id/sesuaikan', pemilik, h(req => atomik(() => { const a = akunAda(req.params.id, req.us); mutasi(a.id, uang(req.body.saldo, 'Saldo') - a.saldo, 'penyesuaian', teks(req.body.ket, 'Keterangan') || 'Disesuaikan', req.u.id); })));
api.get('/akun/:id/mutasi', pemilik, h(req => semua('SELECT m.*, p.nama oleh FROM mutasi m LEFT JOIN pengguna p ON p.id=m.user_id WHERE akun_id=? ORDER BY m.id DESC LIMIT 200', akunAda(req.params.id, req.us).id)));

// ---------- pengeluaran ----------
api.get('/pengeluaran', masuk, h(req => semua(`SELECT k.*, a.nama akun, p.nama oleh FROM pengeluaran k JOIN akun a ON a.id=k.akun_id LEFT JOIN pengguna p ON p.id=k.user_id WHERE a.usaha='${req.us}' AND k.batal=0 AND k.tgl BETWEEN ? AND ? ${req.u.peran === 'pemilik' ? '' : 'AND k.user_id=' + Number(req.u.id)} ORDER BY k.id DESC LIMIT 500`, tglOk(req.query.dari), tglOk(req.query.sampai))));
api.post('/pengeluaran', masuk, h(req => atomik(() => {
  const a = req.u.peran === 'pemilik' ? akunAda(req.body.akun_id, req.us) : akunKas(req.us), jumlah = uang(req.body.jumlah, 'Jumlah', { min: 1 }), waktu = Date.now();
  const kategori = teks(req.body.kategori, 'Kategori', { wajib: true, maks: 40 }), ket = teks(req.body.ket, 'Keterangan');
  sisip('pengeluaran', { waktu, tgl: tanggal(waktu), kategori, ket, jumlah, akun_id: a.id, user_id: req.u.id });
  mutasi(a.id, -jumlah, 'pengeluaran', [kategori, ket].filter(Boolean).join(': '), req.u.id);
})));
api.delete('/pengeluaran/:id', pemilik, h(req => atomik(() => {
  const k = satu('SELECT k.* FROM pengeluaran k JOIN akun a ON a.id=k.akun_id WHERE k.id=? AND a.usaha=? AND k.batal=0', Number(req.params.id), req.us) || tolak('Pengeluaran tidak ditemukan.', 404);
  jalan('UPDATE pengeluaran SET batal=1 WHERE id=?', k.id); mutasi(k.akun_id, k.jumlah, 'pembatalan', 'Pengeluaran ' + k.kategori, req.u.id);
})));

// ---------- tutup kasir ----------
function ringkasTutup(us) {
  const kas = akunKas(us), akhir = satu('SELECT * FROM tutup WHERE usaha=? ORDER BY id DESC LIMIT 1', us), sejak = akhir?.waktu || 0;
  return {
    sejak, awal: akhir ? akhir.fisik - akhir.setor : 0, sistem: kas.saldo,
    metode: semua("SELECT metode, COUNT(*) jumlah, SUM(total) total FROM trx WHERE usaha=? AND waktu>? AND status='selesai' GROUP BY metode", us, sejak),
    // tanpa modal dan laba: ringkasan ini juga dilihat karyawan
    produk: semua("SELECT i.nama, SUM(i.qty) qty, SUM(i.harga*i.qty) total FROM item i JOIN trx t ON t.id=i.trx_id WHERE t.usaha=? AND t.waktu>? AND t.status='selesai' GROUP BY i.produk_id, CASE WHEN i.kategori='tembak' THEN i.nama END ORDER BY qty DESC, total DESC", us, sejak),
    diskon: satu("SELECT COALESCE(SUM(diskon),0) n FROM trx WHERE usaha=? AND waktu>? AND status='selesai'", us, sejak).n,
    kas: semua('SELECT jenis, SUM(jumlah) total FROM mutasi WHERE akun_id=? AND waktu>? GROUP BY jenis ORDER BY MIN(id)', kas.id, sejak),
  };
}
api.get('/tutup', masuk, h(req => ({ kini: ringkasTutup(req.us), riwayat: semua(`SELECT t.*, p.nama oleh FROM tutup t JOIN pengguna p ON p.id=t.user_id WHERE t.usaha='${req.us}' ${req.u.peran === 'pemilik' ? '' : 'AND t.user_id=' + Number(req.u.id)} ORDER BY t.id DESC LIMIT 60`).map(t => ({ ...t, ringkas: JSON.parse(t.ringkas) })) })));
api.post('/tutup', masuk, h(req => atomik(() => {
  const fisik = uang(req.body.fisik, 'Uang di laci'), setor = uang(req.body.setor, 'Uang disetor'), r = ringkasTutup(req.us), kas = akunKas(req.us), shift = String(req.body.shift || '');
  if (setor > fisik) tolak('Uang yang disetor melebihi uang di laci.');
  if (shift && !toko(req.us).shift.some(s => s.nama === shift)) tolak('Shift tidak dikenal. Muat ulang halaman.');
  if (Number(req.body.sistem) !== r.sistem) tolak('Ada transaksi baru masuk. Periksa lagi angkanya lalu simpan.', 409);
  mutasi(kas.id, fisik - r.sistem, 'selisih kasir', 'Tutup kasir', req.u.id);
  if (setor) { const ket = [shift, req.u.nama].filter(Boolean).join(' · '); mutasi(kas.id, -setor, 'setoran', ket, req.u.id); mutasi(akunSetor(req.us), setor, 'setoran', ket, req.u.id); }
  // +1 md supaya mutasi selisih di atas tidak ikut ke periode berikutnya
  const t = { usaha: req.us, waktu: Date.now() + 1, sejak: r.sejak, user_id: req.u.id, sistem: r.sistem, fisik, setor, shift, selisih: fisik - r.sistem, ringkas: JSON.stringify(r), catatan: teks(req.body.catatan, 'Catatan', { maks: 200 }) };
  const id = sisip('tutup', t);
  return { id, ...t, ringkas: r, oleh: req.u.nama };
})));

// pembukuan satu masa tutup kasir, khusus owner. Dihitung dari transaksinya, jadi nota yang dibatalkan belakangan ikut dikeluarkan.
// modal + admin + untung barang - diskon = total penjualan
api.get('/tutup/:id/buku', pemilik, h(req => {
  const t = satu('SELECT * FROM tutup WHERE id=? AND usaha=?', Number(req.params.id) || 0, req.us) || tolak('Catatan tutup kasir tidak ditemukan.', 404), masa = [req.us, t.sejak, t.waktu];
  const produk = semua(`SELECT i.nama, i.tipe IN ('jasa','tarik') jasa, SUM(i.qty) qty, SUM(i.modal*i.qty) modal, SUM((i.harga-i.modal)*i.qty) untung, SUM(i.harga*i.qty) total, MAX(i.tipe IN ('fisik','digital') AND i.modal=0) kosong
    FROM item i JOIN trx t ON t.id=i.trx_id WHERE t.usaha=? AND t.waktu>? AND t.waktu<=? AND t.status='selesai' GROUP BY i.produk_id, CASE WHEN i.kategori='tembak' THEN i.nama END ORDER BY qty DESC, total DESC`, ...masa);
  const jml = (k, f = () => true) => produk.filter(f).reduce((n, p) => n + p[k], 0);
  const b = { produk, modal: jml('modal'), admin: jml('untung', p => p.jasa), barang: jml('untung', p => !p.jasa), selisih: t.selisih,
    diskon: satu("SELECT COALESCE(SUM(diskon),0) n FROM trx WHERE usaha=? AND waktu>? AND waktu<=? AND status='selesai'", ...masa).n,
    pengeluaran: satu('SELECT COALESCE(SUM(k.jumlah),0) n FROM pengeluaran k JOIN akun a ON a.id=k.akun_id WHERE a.usaha=? AND k.waktu>? AND k.waktu<=? AND k.batal=0', ...masa).n };
  b.rinci = semua(`SELECT t.no, t.waktu, t.metode, CASE WHEN i.id=(SELECT MIN(id) FROM item WHERE trx_id=t.id) THEN t.diskon ELSE 0 END diskon, u.nama kasir, p.nama pelanggan, i.nama, i.tipe, i.tujuan, i.bank, i.penerima, i.hp, i.sn, i.qty, i.nominal, i.modal*i.qty modal, (i.harga-i.modal)*i.qty untung, i.harga*i.qty total
    FROM item i JOIN trx t ON t.id=i.trx_id JOIN pengguna u ON u.id=t.user_id LEFT JOIN pelanggan p ON p.id=t.pelanggan_id WHERE t.usaha=? AND t.waktu>? AND t.waktu<=? AND t.status='selesai' ORDER BY t.id, i.id`, ...masa);
  b.total = jml('total') - b.diskon; b.laba = b.total - b.modal; b.bersih = b.laba - b.pengeluaran + b.selisih;
  return b;
}));

// ---------- laporan ----------
function laporan(us, dari, sampai) {
  const w = `t.usaha='${us}' AND t.status='selesai' AND t.tgl BETWEEN ? AND ?`;
  const s = satu(`SELECT COUNT(*) jumlah, COALESCE(SUM(total),0) omzet, COALESCE(SUM(laba),0) laba, COALESCE(SUM(diskon),0) diskon, COALESCE(SUM(utang),0) utang FROM trx t WHERE ${w}`, dari, sampai);
  s.pengeluaran = satu('SELECT COALESCE(SUM(k.jumlah),0) n FROM pengeluaran k JOIN akun a ON a.id=k.akun_id WHERE a.usaha=? AND k.batal=0 AND k.tgl BETWEEN ? AND ?', us, dari, sampai).n;
  // selisih hitung laci ikut memengaruhi laba bersih
  s.selisih = satu("SELECT COALESCE(SUM(m.jumlah),0) n FROM mutasi m JOIN akun a ON a.id=m.akun_id WHERE a.usaha=? AND m.jenis='selisih kasir' AND m.tgl BETWEEN ? AND ?", us, dari, sampai).n;
  s.bersih = s.laba - s.pengeluaran + s.selisih;
  return {
    ringkas: s,
    harian: semua(`SELECT tgl, COUNT(*) jumlah, SUM(total) omzet, SUM(laba) laba FROM trx t WHERE ${w} GROUP BY tgl ORDER BY tgl`, dari, sampai),
    kategori: semua(`SELECT i.kategori, SUM(i.qty) qty, SUM(i.harga*i.qty) omzet, SUM((i.harga-i.modal)*i.qty) laba FROM item i JOIN trx t ON t.id=i.trx_id WHERE ${w} GROUP BY i.kategori ORDER BY laba DESC`, dari, sampai),
    produk: semua(`SELECT i.nama, SUM(i.qty) qty, SUM(i.harga*i.qty) omzet, SUM((i.harga-i.modal)*i.qty) laba FROM item i JOIN trx t ON t.id=i.trx_id WHERE ${w} GROUP BY i.produk_id, CASE WHEN i.kategori='tembak' THEN i.nama END ORDER BY qty DESC, laba DESC LIMIT 10`, dari, sampai),
    kasir: semua(`SELECT p.nama, COUNT(*) jumlah, SUM(t.total) omzet, SUM(t.laba) laba FROM trx t JOIN pengguna p ON p.id=t.user_id WHERE ${w} GROUP BY p.id ORDER BY omzet DESC`, dari, sampai),
    metode: semua(`SELECT metode, COUNT(*) jumlah, SUM(total) omzet FROM trx t WHERE ${w} GROUP BY metode ORDER BY omzet DESC`, dari, sampai),
  };
}
api.get('/laporan', pemilik, h(req => laporan(req.us, tglOk(req.query.dari), tglOk(req.query.sampai))));
api.get('/laporan.csv', pemilik, h((req, res) => {
  const dari = tglOk(req.query.dari), sampai = tglOk(req.query.sampai), zona = Number(setelan().zona) * 3600e3;
  // awalan ' mencegah isi sel dijalankan sebagai rumus oleh Excel
  const sel = v => typeof v === 'number' ? v : '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""') + '"';
  const baris = semua("SELECT t.no,t.waktu,k.nama kasir,p.nama plg,i.nama,i.kategori,i.bank,i.tujuan,i.penerima,i.hp,i.sn,i.qty,i.modal*i.qty modal,i.harga*i.qty harga,(i.harga-i.modal)*i.qty laba,t.diskon,t.metode,t.status FROM item i JOIN trx t ON t.id=i.trx_id JOIN pengguna k ON k.id=t.user_id LEFT JOIN pelanggan p ON p.id=t.pelanggan_id WHERE t.usaha=? AND t.tgl BETWEEN ? AND ? ORDER BY i.id", req.us, dari, sampai)
    .map(r => { r.waktu = new Date(r.waktu + zona).toISOString().slice(0, 19).replace('T', ' '); return Object.values(r).map(sel).join(';'); });
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="penjualan-${req.us}-${dari}-${sampai}.csv"` });
  res.send('\ufeff' + ['No;Waktu;Kasir;Pelanggan;Produk;Kategori;Bank;Tujuan;Atas nama;HP pelanggan;SN;Qty;Modal;Harga;Laba sebelum diskon;Diskon nota;Metode;Status', ...baris].join('\r\n'));
}));
api.get('/beranda', pemilik, h(req => {
  const kini = tanggal(), awal = new Date(Date.parse(kini) - 13 * 86400e3).toISOString().slice(0, 10), kemarin = new Date(Date.parse(kini) - 86400e3).toISOString().slice(0, 10);
  return {
    tgl: kini, hariIni: laporan(req.us, kini, kini).ringkas, kemarin: laporan(req.us, kemarin, kemarin).ringkas, harian: laporan(req.us, awal, kini).harian, awal,
    akun: semua('SELECT id,nama,jenis,saldo FROM akun WHERE aktif=1 AND usaha=? ORDER BY id', req.us),
    stok: semua("SELECT id,nama,stok,stok_min FROM produk WHERE usaha=? AND aktif=1 AND tipe='fisik' AND stok<=stok_min ORDER BY stok, nama LIMIT 20", req.us),
    // yang sudah lewat janji bayar tampil paling atas
    piutang: semua(`SELECT * FROM (SELECT p.id,p.nama,p.hp, ${SQL_UTANG(req.us)} utang, ${SQL_JANJI(req.us)} janji FROM pelanggan p WHERE aktif=1) WHERE utang>0 ORDER BY CASE WHEN janji<=? THEN janji ELSE '9999' END, utang DESC`, kini),
    cadang: cadang.keadaan(),
  };
}));

// ---------- pengaturan ----------
api.put('/setelan', pemilik, h(req => atomik(() => {
  const b = req.body, o = {
    [req.us === 'dagang' ? 'nama_dagang' : 'nama']: teks(b.nama, 'Nama toko', { wajib: true, maks: 40 }), alamat: teks(b.alamat, 'Alamat', { maks: 160 }), hp: teks(b.hp, 'Nomor HP', { maks: 30 }), kaki: teks(b.kaki, 'Catatan struk', { maks: 160 }),
    kertas: pilih(String(b.kertas), ['58', '80'], 'Kertas'), zona: pilih(String(b.zona), ['7', '8', '9'], 'Zona waktu'),
  };
  for (const k of ['rekening', 'info']) if (b[k] !== undefined) o[k] = teks(b[k], 'Info toko', { maks: 3000 }).replace(/\r/g, '');
  if (b.qris !== undefined) { if (b.qris && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.qris)) tolak('Gambar QRIS harus PNG, JPG atau WebP.'); o.qris = b.qris || ''; }
  for (const [k, v] of Object.entries(o)) simpanSetelan(k, v);
  return toko(req.us);
})));
api.put('/shift', pemilik, h(req => atomik(() => {
  const akhir = req.us === 'dagang' ? '_dagang' : '', jam = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : tolak('Isi jam mulai dan jam selesai shift.');
  const shift = (Array.isArray(req.body.shift) ? req.body.shift : []).slice(0, 6).filter(s => String(s?.nama || '').trim()).map(s => ({ nama: teks(s.nama, 'Nama shift', { wajib: true, maks: 30 }), mulai: jam(s.mulai), selesai: jam(s.selesai) }));
  if (new Set(shift.map(s => s.nama.toLowerCase())).size < shift.length) tolak('Nama shift tidak boleh sama.');
  simpanSetelan('modal_laci' + akhir, uang(req.body.modal, 'Modal laci')); simpanSetelan('shift' + akhir, JSON.stringify(shift));
  return toko(req.us);
})));
const hpBebas = (hp, id = 0) => { if (hp && satu('SELECT 1 x FROM pengguna WHERE hp=? AND id<>?', hp, id)) tolak('Nomor HP sudah dipakai akun lain.'); return hp; };
const penggunaAda = id => satu("SELECT * FROM pengguna WHERE id=? AND dihapus=''", Number(id)) || tolak('Pengguna tidak ditemukan.', 404);
api.get('/pengguna', pemilik, h(() => semua("SELECT id,nama,username,hp,peran,aktif FROM pengguna WHERE dihapus='' ORDER BY id")));
api.post('/pengguna', pemilik, h(req => {
  const peran = pilih(req.body.peran, ['pemilik', 'kasir'], 'Peran'), kasir = peran === 'kasir', hp = hpBebas(kasir || req.body.hp ? hpOk(req.body.hp) : '');
  const o = { nama: teks(req.body.nama, 'Nama', { wajib: true, maks: 60 }), username: kasir ? 'kasir-' + crypto.randomBytes(6).toString('hex') : usernameOk(req.body.username), hp, sandi: buatSandi(sandiOk(req.body.sandi)), peran };
  if (satu('SELECT 1 x FROM pengguna WHERE username=?', o.username)) tolak('Username sudah dipakai.');
  return { id: sisip('pengguna', o) };
}));
api.put('/pengguna/:id', pemilik, h(req => atomik(() => {
  const p = penggunaAda(req.params.id);
  const aktif = req.body.aktif ? 1 : 0, peran = p.peran, hp = hpBebas(peran === 'kasir' || req.body.hp ? hpOk(req.body.hp) : '', p.id);
  if (p.id === req.u.id && !aktif) tolak('Kamu tidak bisa menonaktifkan akunmu sendiri.');
  jalan('UPDATE pengguna SET nama=?,hp=?,aktif=? WHERE id=?', teks(req.body.nama, 'Nama', { wajib: true, maks: 60 }), hp, aktif, p.id);
  if (req.body.sandi) jalan('UPDATE pengguna SET sandi=? WHERE id=?', buatSandi(sandiOk(req.body.sandi)), p.id);
  if ((req.body.sandi && p.id !== req.u.id) || !aktif) jalan('DELETE FROM sesi WHERE user_id=?', p.id);
})));
// namanya tetap ada di transaksi lama; username dan nomor HP dilepas supaya bisa dipakai lagi
api.delete('/pengguna/:id', pemilik, h(req => atomik(() => {
  const p = penggunaAda(req.params.id);
  if (p.id === req.u.id) tolak('Kamu tidak bisa menghapus akunmu sendiri.');
  jalan("UPDATE pengguna SET aktif=0,hp='',username=?,sandi=?,dihapus=? WHERE id=?", 'hapus-' + crypto.randomBytes(6).toString('hex'), buatSandi(crypto.randomBytes(24).toString('hex')), new Date().toISOString(), p.id);
  jalan('DELETE FROM sesi WHERE user_id=?', p.id);
})));
// data kasir per karyawan, khusus owner. Karyawan yang sudah dihapus tetap muncul bila punya transaksi di rentang ini
api.get('/karyawan', pemilik, h(req => semua(`SELECT p.id,p.nama,p.username,p.hp,p.peran,p.aktif,p.dihapus<>'' dihapus, COUNT(t.id) jumlah, COALESCE(SUM(t.total),0) omzet, COALESCE(SUM(t.laba),0) laba, MAX(t.waktu) akhir
  FROM pengguna p LEFT JOIN trx t ON t.user_id=p.id AND t.usaha=? AND t.status='selesai' AND t.tgl BETWEEN ? AND ? GROUP BY p.id HAVING p.dihapus='' OR COUNT(t.id)>0 ORDER BY p.dihapus<>'', p.peran, p.id`, req.us, tglOk(req.query.dari), tglOk(req.query.sampai))));
api.get('/karyawan/:id', pemilik, h(req => {
  const p = satu('SELECT id,nama,peran FROM pengguna WHERE id=?', Number(req.params.id) || 0) || tolak('Karyawan tidak ditemukan.', 404), dari = tglOk(req.query.dari), sampai = tglOk(req.query.sampai), a = [p.id, req.us, dari, sampai];
  const s = satu("SELECT COUNT(*) jumlah, COALESCE(SUM(total),0) omzet, COALESCE(SUM(laba),0) laba FROM trx WHERE user_id=? AND usaha=? AND tgl BETWEEN ? AND ? AND status='selesai'", ...a);
  return { ...p, ...s,
    batal: satu("SELECT COUNT(*) n FROM trx WHERE user_id=? AND usaha=? AND tgl BETWEEN ? AND ? AND status='batal'", ...a).n,
    trx: semua("SELECT t.id,t.no,t.waktu,t.total,t.metode,t.status, (SELECT group_concat(nama || CASE WHEN tujuan<>'' THEN ' · '||tujuan ELSE '' END, ', ') FROM item WHERE trx_id=t.id) isi FROM trx t WHERE t.user_id=? AND t.usaha=? AND t.tgl BETWEEN ? AND ? ORDER BY t.id DESC LIMIT 300", ...a),
    tutup: semua('SELECT * FROM tutup WHERE user_id=? AND usaha=? ORDER BY id DESC LIMIT 200', p.id, req.us).filter(t => { const x = tanggal(t.waktu); return x >= dari && x <= sampai; }).map(t => ({ ...t, oleh: p.nama, ringkas: JSON.parse(t.ringkas) })),
    pengeluaran: semua('SELECT k.waktu,k.kategori,k.ket,k.jumlah FROM pengeluaran k JOIN akun a ON a.id=k.akun_id WHERE k.user_id=? AND a.usaha=? AND k.tgl BETWEEN ? AND ? AND k.batal=0 ORDER BY k.id DESC LIMIT 200', ...a) };
}));
// ---------- salinan ke Google Drive milik owner, lihat cadang.js ----------
api.get('/cadang', pemilik, h(() => ({ ...cadang.keadaan(), skrip: cadang.skrip() })));
api.put('/cadang', pemilik, h(async req => {
  const url = teks(req.body.url, 'Alamat', { maks: 300 }); if (url && !cadang.ALAMAT.test(url)) tolak('Alamatnya harus diawali https://script.google.com/macros/ dan diakhiri /exec.');
  simpanSetelan('cadang_url', url); simpanSetelan('cadang_status', '{}'); if (url) await cadang.kirim(); return cadang.keadaan();
}));
api.post('/cadang', pemilik, h(async () => { if (!setelan().cadang_url) tolak('Alamat Google belum diisi.'); await cadang.kirim(); return cadang.keadaan(); }));
api.get('/backup', pemilik, (req, res, next) => {
  const f = path.join(DATA_DIR, `unduh-${crypto.randomUUID()}.db`);
  try { db.prepare('VACUUM INTO ?').run(f); } catch (e) { return next(e); }
  res.download(f, `kasir-nd-pulsa-${tanggal()}.db`, e => { fs.rm(f, () => {}); if (e && !res.headersSent) next(e); });
});
api.use((req, res) => res.status(404).json({ pesan: 'Alamat tidak ditemukan.' }));

// Hosting menyajikan app.js dan app.css sendiri dengan cache 7 hari. Sidik isi file ditempel di alamatnya,
// supaya browser langsung mengambil versi baru setiap kali aplikasi diperbarui.
const PUBLIK = path.join(ROOT, 'public');
const HALAMAN = fs.readFileSync(path.join(PUBLIK, 'index.html'), 'utf8').replace(/\/(app\.(?:js|css))"/g, (_, f) => `/${f}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(PUBLIK, f))).digest('hex').slice(0, 12)}"`);
const OWNER = HALAMAN.replace('<title>Kasir ND PULSA', '<title>Owner ND PULSA').replace('/manifest.webmanifest', '/owner.webmanifest');
const kirim = isi => (req, res) => res.set('Cache-Control', 'no-cache').type('html').send(isi);
app.get(['/', '/index.html', '/kasir'], kirim(HALAMAN)); app.get('/owner', kirim(OWNER));
// pekerja luring disajikan dari sini, bukan folder public, supaya tidak ikut cache 7 hari milik hosting
const PEKERJA = fs.readFileSync(path.join(ROOT, 'luring.js'), 'utf8').replace("'__ISI__'", () => {
  const aset = d => fs.readdirSync(path.join(PUBLIK, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? aset(`${d}/${f.name}`) : /\.(webp|svg|png|woff2|jpg)$/.test(f.name) ? [`/${d}/${f.name}`] : []);
  return JSON.stringify({ versi: crypto.createHash('sha256').update(HALAMAN).digest('hex').slice(0, 12), inti: ['/kasir', ...HALAMAN.match(/\/app\.(?:js|css)\?v=\w+/g)], aset: aset('assets') });
});
app.get('/luring.js', (req, res) => res.set('Cache-Control', 'no-cache').type('js').send(PEKERJA));
app.get('/foto/:id', (req, res) => {
  const f = satu('SELECT tipe,isi FROM foto WHERE id=?', Number(req.params.id) || 0); if (!f) return res.status(404).end();
  res.set('Cache-Control', 'public, max-age=2592000, immutable').type(f.tipe).send(Buffer.from(f.isi));
});
app.use('/assets', express.static(path.join(ROOT, 'public/assets'), { maxAge: '30d' }));
app.use(express.static(path.join(ROOT, 'public'), { setHeaders: r => r.setHeader('Cache-Control', 'no-cache') }));
app.use((req, res) => res.redirect('/'));
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e);
  const kode = e.kode || e.status || 500;
  if (kode >= 500) console.error(e);
  res.status(kode).json({ pesan: e instanceof Salah ? e.message : kode < 500 ? 'Permintaan tidak valid.' : 'Terjadi kesalahan di server. Coba lagi.' });
});

backupHarian(); siapkanDagang(); setInterval(() => { backupHarian(); cadang.bilaPerlu(); }, 3600e3).unref();
const port = process.env.PORT || 3000;
export const server = app.listen(port, () => console.log(`Kasir ND PULSA berjalan di port ${port}, data di ${DATA_DIR}`));
