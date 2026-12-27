// Penyimpanan SQLite (bawaan Node.js 22+). Semua uang disimpan sebagai rupiah bulat.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Data disimpan DI LUAR folder aplikasi (bawaan: ~/kasir-nd-pulsa-data) supaya deploy ulang tidak menghapusnya.
function pilihFolder() {
  const home = os.homedir(), mau = String(process.env.DATA_DIR || '').trim();
  const d = mau ? path.resolve(mau.replace(/^~(?=\/|$)/, home)) : path.join(home, 'kasir-nd-pulsa-data');
  fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.accessSync(d, fs.constants.W_OK);
  return d;
}
export const DATA_DIR = pilihFolder();
export const BACKUP_DIR = path.join(DATA_DIR, 'backup');
export const db = new DatabaseSync(path.join(DATA_DIR, 'kasir.db'));

db.exec(`
PRAGMA busy_timeout = 8000;
PRAGMA journal_mode = DELETE;
PRAGMA synchronous = FULL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS setelan (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pengguna (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  sandi TEXT NOT NULL, peran TEXT NOT NULL CHECK (peran IN ('pemilik','kasir')), aktif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS sesi (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES pengguna(id), habis INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS akun (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, jenis TEXT NOT NULL CHECK (jenis IN ('kas','bank','ewallet','server')),
  saldo INTEGER NOT NULL DEFAULT 0, aktif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS produk (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, kategori TEXT NOT NULL, operator TEXT NOT NULL DEFAULT '',
  tipe TEXT NOT NULL CHECK (tipe IN ('digital','fisik','jasa','tarik')),
  modal INTEGER NOT NULL DEFAULT 0, harga INTEGER NOT NULL DEFAULT 0,
  stok INTEGER NOT NULL DEFAULT 0, stok_min INTEGER NOT NULL DEFAULT 0, barcode TEXT NOT NULL DEFAULT '',
  akun_id INTEGER REFERENCES akun(id), aktif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS pelanggan (
  id INTEGER PRIMARY KEY, nama TEXT NOT NULL, hp TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '', aktif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS trx (
  id INTEGER PRIMARY KEY, no TEXT NOT NULL UNIQUE, kunci TEXT NOT NULL UNIQUE, waktu INTEGER NOT NULL, tgl TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES pengguna(id), pelanggan_id INTEGER REFERENCES pelanggan(id),
  subtotal INTEGER NOT NULL, diskon INTEGER NOT NULL, total INTEGER NOT NULL, modal INTEGER NOT NULL, laba INTEGER NOT NULL,
  metode TEXT NOT NULL, akun_id INTEGER REFERENCES akun(id), bayar INTEGER NOT NULL, kembali INTEGER NOT NULL, utang INTEGER NOT NULL,
  catatan TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'selesai', batal_alasan TEXT, batal_waktu INTEGER, batal_oleh INTEGER);
CREATE INDEX IF NOT EXISTS i_trx_tgl ON trx(tgl);
CREATE INDEX IF NOT EXISTS i_trx_plg ON trx(pelanggan_id);
CREATE TABLE IF NOT EXISTS item (
  id INTEGER PRIMARY KEY, trx_id INTEGER NOT NULL REFERENCES trx(id), produk_id INTEGER NOT NULL REFERENCES produk(id),
  nama TEXT NOT NULL, kategori TEXT NOT NULL, tipe TEXT NOT NULL, tujuan TEXT NOT NULL DEFAULT '', sn TEXT NOT NULL DEFAULT '',
  qty INTEGER NOT NULL, modal INTEGER NOT NULL, harga INTEGER NOT NULL, nominal INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS i_item_trx ON item(trx_id);
CREATE TABLE IF NOT EXISTS mutasi (
  id INTEGER PRIMARY KEY, akun_id INTEGER NOT NULL REFERENCES akun(id), waktu INTEGER NOT NULL, tgl TEXT NOT NULL,
  jumlah INTEGER NOT NULL, saldo INTEGER NOT NULL, jenis TEXT NOT NULL, ket TEXT NOT NULL DEFAULT '',
  trx_id INTEGER REFERENCES trx(id), user_id INTEGER);
CREATE INDEX IF NOT EXISTS i_mut_akun ON mutasi(akun_id, id);
CREATE INDEX IF NOT EXISTS i_mut_trx ON mutasi(trx_id);
CREATE TABLE IF NOT EXISTS stok_log (
  id INTEGER PRIMARY KEY, produk_id INTEGER NOT NULL REFERENCES produk(id), waktu INTEGER NOT NULL,
  qty INTEGER NOT NULL, stok INTEGER NOT NULL, jenis TEXT NOT NULL, ket TEXT NOT NULL DEFAULT '', user_id INTEGER);
CREATE INDEX IF NOT EXISTS i_stok ON stok_log(produk_id, id);
CREATE TABLE IF NOT EXISTS utang_bayar (
  id INTEGER PRIMARY KEY, pelanggan_id INTEGER NOT NULL REFERENCES pelanggan(id), waktu INTEGER NOT NULL,
  jumlah INTEGER NOT NULL, akun_id INTEGER NOT NULL REFERENCES akun(id), user_id INTEGER);
CREATE INDEX IF NOT EXISTS i_ub ON utang_bayar(pelanggan_id);
CREATE TABLE IF NOT EXISTS pengeluaran (
  id INTEGER PRIMARY KEY, waktu INTEGER NOT NULL, tgl TEXT NOT NULL, kategori TEXT NOT NULL, ket TEXT NOT NULL DEFAULT '',
  jumlah INTEGER NOT NULL, akun_id INTEGER NOT NULL REFERENCES akun(id), user_id INTEGER, batal INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS i_keluar ON pengeluaran(tgl);
CREATE TABLE IF NOT EXISTS tutup (
  id INTEGER PRIMARY KEY, waktu INTEGER NOT NULL, sejak INTEGER NOT NULL, user_id INTEGER NOT NULL,
  sistem INTEGER NOT NULL, fisik INTEGER NOT NULL, selisih INTEGER NOT NULL, ringkas TEXT NOT NULL, catatan TEXT NOT NULL DEFAULT '');
`);

// kolom tambahan untuk database yang dibuat sebelum versi ini. tarif: [[batas nominal, admin], ...], batas null = seterusnya
try { db.exec("ALTER TABLE produk ADD COLUMN tarif TEXT NOT NULL DEFAULT '[]'"); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
for (const [t, k] of [['pengguna', 'hp'], ['pengguna', 'dihapus'], ['item', 'bank'], ['item', 'penerima'], ['item', 'hp'], ['pelanggan', 'jenis'], ['pelanggan', 'nomor']]) {
  try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${k} TEXT NOT NULL DEFAULT ''`); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
}
// admin tarik tunai yang langsung dipotong dari uang pelanggan (0 = dibayar terpisah)
try { db.exec('ALTER TABLE item ADD COLUMN potong INTEGER NOT NULL DEFAULT 0'); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }

// nota yang membuat data pelanggan ini secara otomatis (0 = ditambah atau sudah diubah manual)
try { db.exec('ALTER TABLE pelanggan ADD COLUMN dari_trx INTEGER NOT NULL DEFAULT 0'); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }

// nomor tambahan: satu pelanggan boleh punya banyak nomor. Nomor pertamanya tetap di tabel pelanggan
db.exec(`CREATE TABLE IF NOT EXISTS nomor_lain (
  id INTEGER PRIMARY KEY, pelanggan_id INTEGER NOT NULL REFERENCES pelanggan(id), jenis TEXT NOT NULL, nomor TEXT NOT NULL,
  catatan TEXT NOT NULL DEFAULT '', dari_trx INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS i_nl_plg ON nomor_lain(pelanggan_id);
CREATE INDEX IF NOT EXISTS i_nl_no ON nomor_lain(nomor);
CREATE TABLE IF NOT EXISTS janji (
  pelanggan_id INTEGER NOT NULL REFERENCES pelanggan(id), usaha TEXT NOT NULL, tgl TEXT NOT NULL, PRIMARY KEY (pelanggan_id, usaha));`); // janji: tanggal janji bayar utang

// tutup kasir per shift: uang yang diserahkan ke owner dan nama shiftnya
for (const k of ["setor INTEGER NOT NULL DEFAULT 0", "shift TEXT NOT NULL DEFAULT ''"]) {
  try { db.exec(`ALTER TABLE tutup ADD COLUMN ${k}`); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
}

// dua usaha dalam satu aplikasi: 'konter' dan 'dagang'. Produk, kas, transaksi, dan tutup kasirnya terpisah;
// mutasi, pengeluaran, dan cicilan utang mengikuti usaha akun saldonya.
for (const t of ['akun', 'produk', 'trx', 'tutup']) {
  try { db.exec(`ALTER TABLE ${t} ADD COLUMN usaha TEXT NOT NULL DEFAULT 'konter'`); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
}
// Top Up QRIS punya kategori sendiri, dulunya bagian dari e-wallet
db.exec("UPDATE item SET kategori='qris' WHERE kategori='ewallet' AND produk_id IN (SELECT id FROM produk WHERE operator='QRIS'); UPDATE produk SET kategori='qris' WHERE kategori='ewallet' AND operator='QRIS'");
// foto produk: alamat file bawaan (/assets/foto/...) atau unggahan (/foto/<id>)
try { db.exec("ALTER TABLE produk ADD COLUMN foto TEXT NOT NULL DEFAULT ''"); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
db.exec('CREATE TABLE IF NOT EXISTS foto (id INTEGER PRIMARY KEY, tipe TEXT NOT NULL, isi BLOB NOT NULL)');

const siap = new Map();
const st = sql => { let s = siap.get(sql); if (!s) siap.set(sql, s = db.prepare(sql)); return s; };
export const semua = (sql, ...a) => st(sql).all(...a).map(r => ({ ...r }));
export const satu = (sql, ...a) => { const r = st(sql).get(...a); return r ? { ...r } : null; };
export const jalan = (sql, ...a) => st(sql).run(...a);
export const sisip = (tabel, o) => {
  const k = Object.keys(o);
  return Number(jalan(`INSERT INTO ${tabel} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`, ...Object.values(o)).lastInsertRowid);
};
// semua atau tidak sama sekali
export function atomik(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

const BAWAAN = { nama: 'Konter ND PULSA', nama_dagang: 'ND Makanan & Minuman', alamat: '', hp: '', kaki: 'Terima kasih sudah berbelanja', kertas: '58', zona: '7', qris: '', rekening: '', info: '',
  // modal_laci: uang yang ditinggal di laci untuk tiap shift (0 = tidak dipakai)
  modal_laci: '1000000', shift: '[{"nama":"Shift 1","mulai":"07:00","selesai":"16:00"},{"nama":"Shift 2","mulai":"16:00","selesai":"23:00"}]', modal_laci_dagang: '0', shift_dagang: '[]' };
export const setelan = () => Object.assign({}, BAWAAN, Object.fromEntries(semua('SELECT k,v FROM setelan').map(r => [r.k, r.v])));
export const tanggal = (ms = Date.now()) => new Date(ms + Number(setelan().zona) * 3600e3).toISOString().slice(0, 10);

// akun saldo usaha dagang dibuat sekali, setelah aplikasi dipasang
export function siapkanDagang() {
  if (!satu('SELECT 1 x FROM pengguna LIMIT 1') || satu("SELECT 1 x FROM akun WHERE usaha='dagang' LIMIT 1")) return;
  for (const [nama, jenis] of [['Kas Makanan & Minuman', 'kas'], ['QRIS Makanan & Minuman', 'ewallet'], ['Rekening Makanan & Minuman', 'bank']]) sisip('akun', { nama, jenis, usaha: 'dagang' });
}

export function backupHarian() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const f = path.join(BACKUP_DIR, `kasir-${tanggal()}.db`);
    if (!fs.existsSync(f)) db.prepare('VACUUM INTO ?').run(f);
    const ada = fs.readdirSync(BACKUP_DIR).filter(x => /^kasir-\d{4}-\d\d-\d\d\.db$/.test(x)).sort();
    for (const x of ada.slice(0, -14)) fs.unlinkSync(path.join(BACKUP_DIR, x));
  } catch (e) { console.error('Backup otomatis gagal:', e.message); }
}
