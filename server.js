// Aanjutawan Ai - server
// Menyajikan landing page, halaman akun, studio (khusus pengguna yang sudah bayar),
// dan memproses pembayaran Midtrans. Naskah ditulis oleh penulis otomatis di browser.
import express from 'express';
import compression from 'compression';
import nodemailer from 'nodemailer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { cariTempat, bacaDaftar, barisTempat } from './kampung-tempat.js';
import { cuacaDesa } from './kampung-cuaca.js';
import { tempatDesa } from './kampung-desa.js';
import { sidikGame } from './rakit-game.mjs';
import { gunungGame } from './kampung-gunung.js';
import { wisataGame } from './kampung-wisata.js';
import { simpananGame, semuaSimpanan, pulihkanSimpanan } from './kampung-simpanan.js';
import { kampungBersama } from './kampung-online.js';
import { halamanUtama, halamanTentang, kepalaBiasa, llms, resmi, pratinjau } from './kampung-seo.js';
import { bukaHarian, namaGame, ringkasAkun, rekapFitur } from './kampung-admin.js';
import { ALASAN, bukaLaporan, semuaWarga, pulihkanWarga } from './kampung-warga.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// ---------- konfigurasi dari .env ----------
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv(path.join(ROOT, '.env'));
// nilai kosong, "0" atau "-" dianggap tidak diisi (cPanel tidak bisa menyimpan variabel kosong)
const env = (k, d = '') => { const v = String(process.env[k] ?? '').trim(); return v === '' || v === '0' || v === '-' ? d : v; };
const SITUS_GAME = /^\/kampung\/?$/i.test(env('HALAMAN_UTAMA')); // domain ini khusus game Kampung Indonesia
const CFG = {
  port: Number(env('PORT', '3000')),
  baseUrl: /^https?:\/\/[^/\s]+/i.test(env('BASE_URL')) ? env('BASE_URL').replace(/\/+$/, '') : '',
  appName: SITUS_GAME ? 'Kampung Indonesia' : env('APP_NAME', 'Aanjutawan Ai'),
  adminEmail: env('ADMIN_EMAIL').toLowerCase(),
  midServerKey: env('MIDTRANS_SERVER_KEY'),
  midProduction: env('MIDTRANS_PRODUCTION', 'false') === 'true',
};
// harga dan kontak: diatur dari panel admin; nilai .env hanya dipakai sebagai awal
const DEFAULTS = { price: Number(env('PRICE_IDR', '100000')), priceStrike: Number(env('PRICE_STRIKE_IDR', '400000')), contactWa: env('CONTACT_WHATSAPP'), contactEmail: env('CONTACT_EMAIL') };
// ---------- penyimpanan sederhana (file JSON) ----------
// Data pelanggan disimpan DI LUAR folder aplikasi (bawaan: ~/aanjutawan-ai-data),
// supaya update atau deploy ulang dari GitHub tidak bisa menghapusnya. Bisa diganti lewat DATA_DIR.
const OLD_DATA = path.resolve(ROOT, 'data');
function pickDataDir() {
  const want = env('DATA_DIR'), home = os.homedir();
  const cands = [want ? path.resolve(ROOT, want.replace(/^~(?=\/|$)/, home)) : (home && home !== '/' ? path.join(home, 'aanjutawan-ai-data') : ''), OLD_DATA].filter(Boolean);
  for (const d of cands) { try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); return path.resolve(d); } catch { /* coba berikutnya */ } }
  throw new Error('Folder data tidak bisa dibuat. Isi DATA_DIR dengan folder yang bisa ditulis.');
}
const DATA_DIR = pickDataDir(), DB_FILE = path.join(DATA_DIR, 'db.json'), BACKUP_DIR = path.join(DATA_DIR, 'backups');
// pindahkan data dari versi lama (dulu disimpan di folder-aplikasi/data)
if (DATA_DIR !== OLD_DATA) for (const f of ['db.json', 'secret.key']) {
  const from = path.join(OLD_DATA, f), to = path.join(DATA_DIR, f);
  try { if (fs.existsSync(from) && !fs.existsSync(to)) { fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL); console.log(`Data lama dipindahkan: ${from} -> ${to}`); } } catch (e) { console.error('Gagal memindahkan data lama:', e.message); }
}
console.log('Folder data:', DATA_DIR);
let db = { users: [], orders: [], settings: {}, smtp: null, resets: [], payment: null, google: null, instagram: null, tempat: [] };
const EMPTY_DB = JSON.stringify(db);
let loadedMtime = 0;
// hosting (mis. cPanel/Passenger) bisa menjalankan beberapa proses sekaligus:
// sebelum tiap permintaan, muat ulang data bila file sudah diubah oleh proses lain
function syncDb() {
  let st; try { st = fs.statSync(DB_FILE); } catch { return; }
  if (st.mtimeMs === loadedMtime) return;
  try { db = Object.assign(JSON.parse(EMPTY_DB), JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); loadedMtime = st.mtimeMs; } catch (e) { console.error('Gagal membaca data:', e.message); }
}
syncDb();
const settings = () => Object.assign({}, DEFAULTS, db.settings || {});
// ---------- pembayaran manual (transfer bank, e-wallet, QRIS); diubah dari panel admin ----------
const DEFAULT_PAYMENT = {
  qris: '00020101021126740025ID.CO.BANKNEOCOMMERCE.WWW011893600490594020286502120005700208970303UMI51550025ID.CO.BANKNEOCOMMERCE.WWW0215ID10232635252640303UMI5204541153033605502015802ID5916Aanjutawan Store6015PESISIR SELATAN6105256526233052230021176333788787056640703T0163046FED',
  uniqueCode: true,
  methods: [
    { type: 'bank', name: 'Bank BCA', number: '0322399471', holder: 'Alrahmanto' },
    { type: 'bank', name: 'Bank Jago', number: '100990716618', holder: 'Alrahmanto' },
    { type: 'bank', name: 'SeaBank', number: '901185682746', holder: 'Alrahmanto' },
    { type: 'bank', name: 'BNI', number: '2096622981', holder: 'Alrahmanto' },
    { type: 'ewallet', name: 'GoPay', number: '082384898167', holder: 'Alrahmanto' },
    { type: 'ewallet', name: 'GoPay', number: '085159809665', holder: 'Turiyah' },
    { type: 'ewallet', name: 'DANA', number: '085805421635', holder: 'ALRAHMANTO' },
    { type: 'ewallet', name: 'OVO', number: '082384898167', holder: 'Alrahmanto' },
  ],
};
const payment = () => db.payment || DEFAULT_PAYMENT;
let saving = Promise.resolve();
function persist() {
  saving = saving.then(async () => {
    const tmp = `${DB_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.promises.rename(tmp, DB_FILE);
    loadedMtime = (await fs.promises.stat(DB_FILE)).mtimeMs;
  }).catch(e => console.error('Gagal menyimpan data:', e));
  return saving;
}
// backup otomatis sehari sekali, disimpan 14 hari terakhir
function dailyBackup() {
  try {
    if (!fs.existsSync(DB_FILE)) return;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const f = path.join(BACKUP_DIR, `db-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(f)) fs.copyFileSync(DB_FILE, f);
    const all = fs.readdirSync(BACKUP_DIR).filter(x => /^db-\d{4}-\d\d-\d\d\.json$/.test(x)).sort();
    for (const old of all.slice(0, -14)) fs.unlinkSync(path.join(BACKUP_DIR, old));
  } catch (e) { console.error('Backup otomatis gagal:', e.message); }
}
const backupList = () => { try { return fs.readdirSync(BACKUP_DIR).filter(x => x.endsWith('.json')).map(x => [x, fs.statSync(path.join(BACKUP_DIR, x)).mtimeMs]).sort((a, b) => b[1] - a[1]).map(x => x[0]); } catch { return []; } };
// kunci sesi: dari .env bila ada, kalau tidak dibuat otomatis sekali lalu disimpan di data/secret.key
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');
let SESSION_SECRET = env('SESSION_SECRET');
if (SESSION_SECRET.length < 24) {
  try { SESSION_SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim(); } catch { SESSION_SECRET = ''; }
  if (SESSION_SECRET.length < 24) {
    // dibuat sekali secara eksklusif, supaya beberapa proses yang menyala bersamaan memakai kunci yang sama
    const fresh = crypto.randomBytes(32).toString('hex');
    try { fs.writeFileSync(SECRET_FILE, fresh, { mode: 0o600, flag: 'wx' }); SESSION_SECRET = fresh; }
    catch {
      for (let i = 0; i < 100 && SESSION_SECRET.length < 24; i++) {
        try { SESSION_SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim(); } catch { /* sedang ditulis */ }
        if (SESSION_SECRET.length < 24) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
      }
      if (SESSION_SECRET.length < 24) throw new Error('data/secret.key rusak. Hapus file itu lalu restart.');
    }
  }
}
const findUser = id => db.users.find(u => u.id === id);
const publicUser = u => u && ({ id: u.id, name: u.name, email: u.instagram ? '@' + u.igNama + ' (Instagram)' : u.email, paid: !!u.paid, admin: !!u.admin, createdAt: u.createdAt });

// ---------- kata sandi & sesi ----------
const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
function checkPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex'), b = crypto.scryptSync(pw, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sign = data => crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
function makeSession(uid) {
  const body = Buffer.from(JSON.stringify({ uid, v: findUser(uid)?.sessVer || 0, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  return `${body}.${sign(body)}`;
}
function readSession(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith('sid='));
  if (!raw) return null;
  const [body, sig] = raw.slice(4).split('.');
  if (!body || !sig) return null;
  const good = sign(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString()), u = s.exp > Date.now() ? findUser(s.uid) : null;
    // sesi lama tidak berlaku lagi setelah kata sandi diganti
    return u && (s.v || 0) === (u.sessVer || 0) ? u : null;
  } catch { return null; }
}
const cookieFlags = req => `Path=/; HttpOnly; SameSite=Lax${req.secure ? '; Secure' : ''}`;
const setSession = (req, res, uid) => res.setHeader('Set-Cookie', `sid=${makeSession(uid)}; ${cookieFlags(req)}; Max-Age=${30 * 86400}`);
const clearSession = (req, res) => res.setHeader('Set-Cookie', `sid=; ${cookieFlags(req)}; Max-Age=0`);
// alamat website: dari BASE_URL bila diisi, kalau tidak dari domain yang dibuka pengunjung
const baseUrl = req => CFG.baseUrl || `${req.protocol}://${req.get('host')}`;

// ---------- pembatas percobaan (per IP) ----------
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < windowMs);
  list.push(now); hits.set(key, list);
  return list.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.every(t => now - t > 36e5)) hits.delete(k); }, 6e5).unref();

// ---------- email (SMTP dari panel admin) & reset kata sandi ----------
const smtpReady = () => !!(db.smtp && db.smtp.host && db.smtp.user && db.smtp.pass);
function mailer() {
  const c = db.smtp, port = Number(c.port) || 465;
  return nodemailer.createTransport({ host: c.host, port, secure: port === 465, auth: { user: c.user, pass: c.pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
}
const mailFrom = () => ({ name: db.smtp.fromName || CFG.appName, address: db.smtp.fromEmail || db.smtp.user });
const sha256 = t => crypto.createHash('sha256').update(t).digest('hex');
async function makeResetLink(req, user) {
  const now = Date.now(), token = crypto.randomBytes(32).toString('base64url');
  db.resets = (db.resets || []).filter(r => r.exp > now && r.userId !== user.id);
  db.resets.push({ hash: sha256(token), userId: user.id, exp: now + 36e5 });
  await persist();
  return `${baseUrl(req)}/reset?token=${token}`;
}
const escHtml = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function resetMail(user, link) {
  const app = CFG.appName;
  return {
    from: mailFrom(), to: user.email, subject: `Atur ulang kata sandi ${app}`,
    text: `Halo ${user.name},\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun ${app} kamu. Buka link ini untuk membuat kata sandi baru (berlaku 1 jam, hanya bisa dipakai sekali):\n\n${link}\n\nKalau kamu tidak meminta ini, abaikan saja email ini. Kata sandimu tidak berubah.\n\n${app}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#121016;line-height:1.6"><h2 style="margin:0 0 12px">Atur ulang kata sandi</h2><p>Halo ${escHtml(user.name)},</p><p>Kami menerima permintaan untuk mengatur ulang kata sandi akun ${escHtml(app)} kamu. Klik tombol di bawah untuk membuat kata sandi baru.</p><p style="margin:26px 0"><a href="${escHtml(link)}" style="background:#e6235a;color:#fff;text-decoration:none;padding:13px 22px;border-radius:12px;font-weight:bold;display:inline-block">Buat kata sandi baru</a></p><p style="font-size:13px;color:#6b6475">Link berlaku 1 jam dan hanya bisa dipakai sekali. Kalau tombol tidak bisa diklik, salin alamat ini ke browser:<br><span style="word-break:break-all">${escHtml(link)}</span></p><p style="font-size:13px;color:#6b6475">Kalau kamu tidak meminta ini, abaikan saja email ini. Kata sandimu tidak berubah.</p></div>`,
  };
}

// ---------- aplikasi ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
// kompresi gzip/brotli untuk HTML, CSS, JS dan JSON (gambar & video dilewati otomatis)
app.use(compression());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com https://generativelanguage.googleapis.com; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'");
  next();
});
// game hanya punya satu alamat: www diarahkan ke domain utama supaya login dan uang pemain tidak terpisah dua
if (SITUS_GAME) app.use((req, res, next) => {
  const h = req.get('host') || ''; if (!/^www\./i.test(h)) { if (/^[a-z0-9-]+\.[a-z]+(:\d+)?$/i.test(h)) res.setHeader('Content-Security-Policy', res.getHeader('Content-Security-Policy') + `; frame-src 'self' ${req.protocol}://www.${h}`); return next(); }
  const inti = `${req.protocol}://${h.slice(4)}`; if (req.path === '/pindah-simpanan') { res.removeHeader('X-Frame-Options'); res.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'unsafe-inline'; frame-ancestors ${inti}`); return res.set('Cache-Control', 'no-store').type('html').send(`<!DOCTYPE html><script>var s=null;try{s=JSON.parse(localStorage.getItem('kampung-indonesia-v1'))}catch(e){}parent.postMessage({simpananWww:s},${JSON.stringify(inti)})</script>`); }
  if (req.method === 'GET' || req.method === 'HEAD') { if (!req.path.startsWith('/api/') || /^\/api\/(google|instagram|auth)/.test(req.path)) return res.redirect(301, inti + (req.originalUrl.startsWith('/') && !req.originalUrl.startsWith('//') ? req.originalUrl : '/')); } next();
});
const jsonSmall = express.json({ limit: '200kb' }), jsonBig = express.json({ limit: '50mb' });
const jsonMid = express.json({ limit: '5mb' });
app.use((req, res, next) => (req.path === '/api/admin/restore' ? jsonBig : req.path === '/api/manual/confirm' ? jsonMid : jsonSmall)(req, res, next));
// semua POST ke /api harus JSON (perlindungan dasar terhadap form lintas situs)
app.use('/api', (req, res, next) => (req.method === 'POST' && !req.is('application/json') && req.path !== '/midtrans/notify') ? res.status(415).json({ error: 'Format tidak didukung.' }) : next());
// halaman & data pribadi tidak boleh disimpan cache hosting/CDN (supaya halaman admin tidak tampil ke orang lain)
const PRIVATE = /^\/(api\/|akun|admin|studio|carousel|masuk|lupa|reset|auth\/)/;
app.use((req, res, next) => { if (PRIVATE.test(req.path)) { res.setHeader('Cache-Control', 'private, no-store, max-age=0'); res.setHeader('Vary', 'Cookie'); } next(); });
app.get('/api/kampung/cuaca', cuacaDesa(req => limited('cuaca:' + req.ip, 60, 6e4)));
app.get('/api/kampung/tempat', cariTempat({ daftar: () => { syncDb(); return db.tempat || []; }, batas: (req, j) => limited('tempat' + j + ':' + req.ip, j === 'l' ? 120 : 20, 6e4) }));
// usaha sungguhan yang dipromosikan pengelola: hanya yang punya nomor WhatsApp atau keterangan
app.get('/api/kampung/usaha', (req, res) => { syncDb(); res.set('Cache-Control', 'public, max-age=300').json({ usaha: (db.tempat || []).filter(t => t.wa || t.ket).slice(0, 60).map(t => ({ n: t.n, lat: t.lat, lon: t.lon, j: t.j, w: t.w, wa: t.wa || '', ket: t.ket || '' })), kontak: settings().contactWa ? waNumber(settings().contactWa) : '' }); });
app.get('/api/kampung/tempat-desa', tempatDesa({ folder: DATA_DIR, data: path.join(ROOT, 'public', 'kampung', 'data'), daftar: () => { syncDb(); return db.tempat || []; }, batas: req => limited('desa:' + req.ip, 90, 6e4) }));
app.get('/api/kampung/wisata', wisataGame({ folder: DATA_DIR, akar: ROOT, batas: req => limited('wisata:' + req.ip, 20, 6e4) }));
app.get('/api/kampung/gunung', gunungGame({ folder: DATA_DIR, data: path.join(ROOT, 'public', 'kampung', 'data'), batas: req => limited('gunung:' + req.ip, 12, 6e4) }));
app.use('/api/kampung/simpanan', simpananGame({ folder: DATA_DIR, pengguna: req => { syncDb(); return readSession(req); }, batas: req => limited('simpan:' + req.user.id, 40, 6e4) }));
const harian = bukaHarian(DATA_DIR), NAMA_GAME = namaGame(path.join(ROOT, 'public', 'kampung', 'js'));
app.post('/api/kampung/sinkron', (req, res, next) => { const i = req.body?.id; if (typeof i === 'string' && /^[0-9a-f]{32}$/.test(i)) res.on('finish', () => { if (res.statusCode === 200) harian.catat(crypto.createHash('sha256').update('hari' + i).digest('hex').slice(0, 12)); }); next(); });
app.use('/api/kampung', kampungBersama(DATA_DIR)); // pemain game yang sedang daring, tanpa database
app.use((req, res, next) => { syncDb(); req.user = readSession(req); next(); });
const needLogin = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Silakan masuk dulu.' });
const needPaid = (req, res, next) => req.user && (req.user.paid || req.user.admin) ? next() : res.status(402).json({ error: 'Akses studio belum aktif.' });
const needAdmin = (req, res, next) => req.user && req.user.admin ? next() : res.status(403).json({ error: 'Khusus admin.' });

app.get('/api/config', (req, res) => { const st = settings(), pm = payment(); res.json({ manualPay: pm.methods.length > 0 || !!pm.qris, appName: CFG.appName, price: st.price, priceStrike: st.priceStrike, contactWa: st.contactWa, contactEmail: st.contactEmail, payment: CFG.midServerKey ? 'midtrans' : 'manual', google: !!google(), instagram: !!instagram() }); });

// ----- akun -----
// siapa yang otomatis menjadi admin saat mendaftar. Bila ADMIN_SETUP diisi, tidak ada: admin pertama dibuat lewat tautan sekali pakai
const calonAdmin = email => CFG.adminEmail ? email === CFG.adminEmail : !env('ADMIN_SETUP') && !db.users.some(x => x.admin);
// ADMIN_SETUP = <sha256 kode>.<batas waktu, detik unix>. Kode aslinya hanya ada di tautan, dan mati begitu sudah ada admin
const kodeAdminSah = kode => { const m = env('ADMIN_SETUP').match(/^([0-9a-f]{64})\.(\d{10})$/); return !!m && !db.users.some(x => x.admin) && Date.now() < m[2] * 1000 && crypto.timingSafeEqual(crypto.createHash('sha256').update(String(kode || '')).digest(), Buffer.from(m[1], 'hex')); };
app.post('/api/admin-baru', async (req, res) => {
  if (limited('admbaru:' + req.ip, 20, 36e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  if (!kodeAdminSah(req.body.kode)) return res.status(403).json({ error: 'Tautan ini sudah dipakai atau kedaluwarsa.', mati: true });
  if (req.body.cek) return res.json({ ok: true });
  const name = String(req.body.name || '').trim().slice(0, 60), email = String(req.body.email || '').trim().toLowerCase().slice(0, 120), pw = String(req.body.password || '');
  if (!name) return res.status(400).json({ error: 'Nama wajib diisi.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('@' + IG_EMAIL)) return res.status(400).json({ error: 'Email tidak valid.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
  let u = db.users.find(x => x.email === email);
  if (u && !checkPassword(pw, u.pass)) return res.status(409).json({ error: 'Email ini sudah terdaftar. Isi kata sandi akun itu, atau pakai email lain.' });
  if (u) u.admin = true; else { u = { id: crypto.randomUUID(), name, email, pass: hashPassword(pw), paid: false, admin: true, createdAt: new Date().toISOString() }; db.users.push(u); }
  await persist(); setSession(req, res, u.id); res.json({ ok: true });
});
app.post('/api/register', async (req, res) => {
  if (limited('reg:' + req.ip, 8, 36e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  const name = String(req.body.name || '').trim().slice(0, 60), email = String(req.body.email || '').trim().toLowerCase().slice(0, 120), pw = String(req.body.password || '');
  if (!name) return res.status(400).json({ error: 'Nama wajib diisi.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email tidak valid.' });
  if (email.endsWith('@' + IG_EMAIL)) return res.status(400).json({ error: 'Email tidak valid.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
  if (db.users.some(u => u.email === email)) return res.status(409).json({ error: 'Email ini sudah terdaftar. Silakan masuk.' });
  const user = { id: crypto.randomUUID(), name, email, pass: hashPassword(pw), paid: false, admin: calonAdmin(email), createdAt: new Date().toISOString() };
  db.users.push(user); await persist(); setSession(req, res, user.id); res.json({ user: publicUser(user) });
});
app.post('/api/login', async (req, res) => {
  if (limited('login:' + req.ip, 12, 9e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Tunggu 15 menit.' });
  const email = String(req.body.email || '').trim().toLowerCase(), user = db.users.find(u => u.email === email);
  if (user?.google && user.noPass) return res.status(401).json({ error: 'Akun ini masuk lewat Google. Tekan Lanjut dengan Google, atau Lupa kata sandi untuk membuat kata sandi.' });
  if (!user || !checkPassword(String(req.body.password || ''), user.pass)) return res.status(401).json({ error: 'Email atau kata sandi salah.' });
  if (CFG.adminEmail && user.email === CFG.adminEmail && !user.admin) { user.admin = true; await persist(); }
  setSession(req, res, user.id); res.json({ user: publicUser(user) });
});
// ----- masuk dengan akun Google (OAuth 2.0 + PKCE; Client ID dan secret diisi di panel admin atau .env) -----
const google = () => { const id = env('GOOGLE_CLIENT_ID') || db.google?.id, secret = env('GOOGLE_CLIENT_SECRET') || db.google?.secret; return id && secret ? { id, secret } : null; };
const googleBalik = req => `${siteUrl(req)}/auth/google/callback`, lanjutKe = v => /^\/[a-z]*$/.test(v || '') ? v : '/akun';
const kueG = (req, v, umur) => `gauth=${v}; Path=/auth/google; HttpOnly; SameSite=Lax; Max-Age=${umur}${req.secure ? '; Secure' : ''}`;
app.get('/auth/google', (req, res) => {
  const c = google(); if (!c) return res.redirect('/masuk?google=belum'); if (limited('goo:' + req.ip, 30, 9e5)) return res.redirect('/masuk?google=gagal');
  const acak = () => crypto.randomBytes(24).toString('base64url'), state = acak(), nonce = acak(), kunci = acak() + acak(), isi = Buffer.from(JSON.stringify({ state, nonce, kunci, next: lanjutKe(req.query.next), exp: Date.now() + 6e5 })).toString('base64url');
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Set-Cookie', kueG(req, `${isi}.${sign('google' + isi)}`, 600));
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: c.id, redirect_uri: googleBalik(req), response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: crypto.createHash('sha256').update(kunci).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account' }));
});
app.get('/auth/google/callback', async (req, res) => {
  const c = google(), gagal = k => { res.append('Set-Cookie', kueG(req, '', 0)); res.redirect('/masuk?google=' + k); }; res.setHeader('Cache-Control', 'no-store'); if (!c) return gagal('belum');
  const [isi, ttd] = ((req.headers.cookie || '').split(/;\s*/).find(k => k.startsWith('gauth=')) || '').slice(6).split('.'); let s = null;
  if (isi && ttd) { const baik = sign('google' + isi); if (ttd.length === baik.length && crypto.timingSafeEqual(Buffer.from(ttd), Buffer.from(baik))) try { s = JSON.parse(Buffer.from(isi, 'base64url').toString()); } catch { /* kue rusak */ } }
  if (!s || s.exp < Date.now() || s.state !== req.query.state) return gagal('gagal'); if (typeof req.query.code !== 'string') return gagal('batal');
  let p; try {
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: req.query.code, client_id: c.id, client_secret: c.secret, redirect_uri: googleBalik(req), grant_type: 'authorization_code', code_verifier: s.kunci }), signal: AbortSignal.timeout(12000) });
    const j = await r.json(); if (!r.ok) { console.error('Login Google ditolak:', j.error); return gagal(['invalid_client', 'redirect_uri_mismatch', 'unauthorized_client'].includes(j.error) ? 'salah' : 'gagal'); }
    p = JSON.parse(Buffer.from(String(j.id_token).split('.')[1], 'base64url').toString()); // datang langsung dari Google lewat TLS
  } catch (e) { console.error('Login Google gagal:', e.message); return gagal('gagal'); }
  const email = String(p.email || '').trim().toLowerCase().slice(0, 120); if (p.aud !== c.id || !['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) || !(p.exp * 1000 > Date.now()) || p.nonce !== s.nonce || !p.sub || !email || p.email_verified !== true) return gagal('gagal');
  let u = db.users.find(x => x.google === p.sub) || db.users.find(x => x.email === email);
  if (!u) { u = { id: crypto.randomUUID(), name: String(p.name || email.split('@')[0]).trim().slice(0, 60), email, pass: hashPassword(acakSandi()), noPass: true, google: p.sub, paid: false, admin: calonAdmin(email), createdAt: new Date().toISOString() }; db.users.push(u); await persist(); }
  else if (u.google && u.google !== p.sub) return gagal('gagal');
  else if (!u.google) { // pemilik email terbukti lewat Google; kata sandi lama dibuat tanpa bukti kepemilikan email, jadi tidak dipakai lagi
    Object.assign(u, { google: p.sub, pass: hashPassword(acakSandi()), noPass: true, sessVer: (u.sessVer || 0) + 1 }); if (CFG.adminEmail && email === CFG.adminEmail) u.admin = true; await persist(); }
  setSession(req, res, u.id); res.append('Set-Cookie', kueG(req, '', 0)); res.redirect(s.next);
});
// ----- masuk dengan Instagram (Instagram API with Instagram Login). Meta hanya mengizinkan akun profesional dan tidak memberi alamat email -----
const instagram = () => { const id = env('INSTAGRAM_APP_ID') || db.instagram?.id, secret = env('INSTAGRAM_APP_SECRET') || db.instagram?.secret; return id && secret ? { id, secret } : null; };
const igBalik = req => `${siteUrl(req)}/auth/instagram/callback`, kueI = (req, v, umur) => `iauth=${v}; Path=/auth/instagram; HttpOnly; SameSite=Lax; Max-Age=${umur}${req.secure ? '; Secure' : ''}`;
app.get('/auth/instagram', (req, res) => {
  const c = instagram(); if (!c) return res.redirect('/masuk?instagram=belum'); if (limited('ig:' + req.ip, 30, 9e5)) return res.redirect('/masuk?instagram=gagal');
  const state = crypto.randomBytes(24).toString('base64url'), isi = Buffer.from(JSON.stringify({ state, next: lanjutKe(req.query.next), exp: Date.now() + 6e5 })).toString('base64url');
  res.setHeader('Set-Cookie', kueI(req, `${isi}.${sign('instagram' + isi)}`, 600));
  res.redirect('https://www.instagram.com/oauth/authorize?' + new URLSearchParams({ client_id: c.id, redirect_uri: igBalik(req), response_type: 'code', scope: 'instagram_business_basic', state }));
});
app.get('/auth/instagram/callback', async (req, res) => {
  const c = instagram(), gagal = k => { res.append('Set-Cookie', kueI(req, '', 0)); res.redirect('/masuk?instagram=' + k); }; if (!c) return gagal('belum');
  const [isi, ttd] = ((req.headers.cookie || '').split(/;\s*/).find(k => k.startsWith('iauth=')) || '').slice(6).split('.'); let s = null;
  if (isi && ttd) { const baik = sign('instagram' + isi); if (ttd.length === baik.length && crypto.timingSafeEqual(Buffer.from(ttd), Buffer.from(baik))) try { s = JSON.parse(Buffer.from(isi, 'base64url').toString()); } catch { /* kue rusak */ } }
  if (!s || s.exp < Date.now() || s.state !== req.query.state) return gagal('gagal'); if (typeof req.query.code !== 'string') return gagal('batal');
  let p; try {
    const r = await fetch('https://api.instagram.com/oauth/access_token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, grant_type: 'authorization_code', redirect_uri: igBalik(req), code: req.query.code.replace(/#_$/, '') }), signal: AbortSignal.timeout(12000) }), j = await r.json(), t = j.data?.[0] || j;
    if (!r.ok || !t.access_token) { console.error('Login Instagram ditolak:', j.error_type || j.error?.type || r.status); return gagal('salah'); }
    const q = await fetch('https://graph.instagram.com/me?' + new URLSearchParams({ fields: 'user_id,username,name', access_token: t.access_token }), { signal: AbortSignal.timeout(12000) }), m = await q.json(); p = q.ok ? m.data?.[0] || m : null; // token tidak disimpan
  } catch (e) { console.error('Login Instagram gagal:', e.name); return gagal('gagal'); }
  const id = String(p?.user_id || ''), nama = String(p?.username || '').slice(0, 40); if (!/^\d{3,30}$/.test(id) || !nama) return gagal('gagal');
  let u = db.users.find(x => x.instagram === id);
  if (!u) { u = { id: crypto.randomUUID(), name: String(p.name || nama).trim().slice(0, 60), email: `ig-${id}@${IG_EMAIL}`, instagram: id, pass: hashPassword(acakSandi()), noPass: true, paid: false, admin: false, createdAt: new Date().toISOString() }; db.users.push(u); }
  u.igNama = nama; await persist(); setSession(req, res, u.id); res.append('Set-Cookie', kueI(req, '', 0)); res.redirect(s.next);
});
const IG_EMAIL = 'instagram.invalid'; // penanda: akun ini tidak punya email
const acakSandi = () => crypto.randomBytes(24).toString('hex');
// lupa kata sandi: jawaban selalu sama, supaya orang lain tidak bisa mengecek email mana yang terdaftar
app.post('/api/forgot', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 120);
  if (limited('forgot:' + req.ip, 6, 9e5) || limited('forgot:' + email, 3, 9e5)) return res.status(429).json({ error: 'Terlalu banyak permintaan. Tunggu 15 menit.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email tidak valid.' });
  if (!smtpReady()) return res.json({ manual: true, contactWa: settings().contactWa, contactEmail: settings().contactEmail });
  const user = db.users.find(u => u.email === email);
  if (user) {
    const link = await makeResetLink(req, user);
    mailer().sendMail(resetMail(user, link)).catch(e => console.error('Gagal mengirim email reset:', e.message));
  }
  res.json({ ok: true });
});
app.get('/api/reset-check', (req, res) => {
  const r = (db.resets || []).find(x => x.hash === sha256(String(req.query.token || '')) && x.exp > Date.now());
  res.json({ valid: !!r, email: r ? findUser(r.userId)?.email || '' : '' });
});
app.post('/api/reset', async (req, res) => {
  if (limited('reset:' + req.ip, 10, 9e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Tunggu 15 menit.' });
  const pw = String(req.body.password || ''), h = sha256(String(req.body.token || ''));
  const r = (db.resets || []).find(x => x.hash === h && x.exp > Date.now()), user = r && findUser(r.userId);
  if (!user) return res.status(400).json({ error: 'Link sudah tidak berlaku. Silakan minta link baru.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
  user.pass = hashPassword(pw); delete user.noPass; user.sessVer = (user.sessVer || 0) + 1;
  db.resets = db.resets.filter(x => x.userId !== user.id && x.exp > Date.now());
  await persist(); setSession(req, res, user.id); res.json({ user: publicUser(user) });
});
// ganti kata sandi dari halaman akun
app.post('/api/password', needLogin, async (req, res) => {
  if (limited('pw:' + req.user.id, 8, 9e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Tunggu 15 menit.' });
  const u = req.user, pw = String(req.body.password || '');
  if (u.noPass) return res.status(400).json({ error: 'Akun ini masuk lewat Google dan belum punya kata sandi. Buat lewat tautan Lupa kata sandi.' });
  if (!checkPassword(String(req.body.current || ''), u.pass)) return res.status(400).json({ error: 'Kata sandi lama salah.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Kata sandi baru minimal 8 karakter.' });
  u.pass = hashPassword(pw); u.sessVer = (u.sessVer || 0) + 1;
  await persist(); setSession(req, res, u.id); res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { clearSession(req, res); res.json({ ok: true }); });
app.get('/api/me', (req, res) => res.json({ user: publicUser(req.user) }));

// ----- pembayaran (Midtrans Snap) -----
const MID = () => CFG.midProduction ? { snap: 'https://app.midtrans.com/snap/v1/transactions', api: 'https://api.midtrans.com' } : { snap: 'https://app.sandbox.midtrans.com/snap/v1/transactions', api: 'https://api.sandbox.midtrans.com' };
app.post('/api/checkout', needLogin, async (req, res) => {
  const u = req.user;
  if (u.paid) return res.json({ already: true });
  const st = settings();
  if (!CFG.midServerKey) return res.json({ manual: true, contactWa: st.contactWa });
  const orderId = `AJA-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const body = { transaction_details: { order_id: orderId, gross_amount: st.price }, item_details: [{ id: 'akses-studio', price: st.price, quantity: 1, name: `Akses ${CFG.appName} selamanya`.slice(0, 50) }], customer_details: { first_name: u.name, ...(u.instagram ? {} : { email: u.email }) }, callbacks: { finish: `${baseUrl(req)}/akun?order=${orderId}` } };
  try {
    const r = await fetch(MID().snap, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(CFG.midServerKey + ':').toString('base64') }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok || !j.redirect_url) { console.error('Midtrans:', r.status, j); return res.status(502).json({ error: 'Gagal membuat pembayaran. Coba lagi sebentar.' }); }
    db.orders.push({ id: orderId, userId: u.id, amount: st.price, status: 'pending', createdAt: new Date().toISOString() }); await persist();
    res.json({ redirect: j.redirect_url });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Gagal menghubungi Midtrans.' }); }
});
async function markOrder(orderId, status, raw) {
  const o = db.orders.find(x => x.id === orderId); if (!o) return false;
  o.status = status; o.updatedAt = new Date().toISOString(); o.paymentType = raw?.payment_type || o.paymentType;
  if (status === 'paid') { const u = findUser(o.userId); if (u && !u.paid) { u.paid = true; u.paidAt = o.updatedAt; } }
  await persist(); return true;
}
const midStatus = n => (n.transaction_status === 'settlement' || (n.transaction_status === 'capture' && n.fraud_status === 'accept')) ? 'paid' : ['deny', 'cancel', 'expire', 'failure'].includes(n.transaction_status) ? 'failed' : 'pending';
// webhook dari Midtrans (Payment Notification URL)
app.post('/api/midtrans/notify', express.json({ type: '*/*' }), async (req, res) => {
  const n = req.body || {};
  const expect = crypto.createHash('sha512').update(String(n.order_id) + String(n.status_code) + String(n.gross_amount) + CFG.midServerKey).digest('hex');
  if (!CFG.midServerKey || n.signature_key !== expect) return res.status(403).json({ error: 'signature' });
  const o = db.orders.find(x => x.id === n.order_id);
  if (o && Number(n.gross_amount) !== Number(o.amount)) return res.status(400).json({ error: 'amount' });
  await markOrder(n.order_id, midStatus(n), n); res.json({ ok: true });
});
// cek ulang status saat pengguna kembali dari halaman pembayaran
app.post('/api/order-status', needLogin, async (req, res) => {
  const o = db.orders.find(x => x.id === String(req.body.order || '') && x.userId === req.user.id);
  if (!o) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  if (o.status === 'pending' && CFG.midServerKey && !o.manual) {
    try { const r = await fetch(`${MID().api}/v2/${o.id}/status`, { headers: { Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(CFG.midServerKey + ':').toString('base64') } }); const n = await r.json(); if (n.order_id === o.id && Number(n.gross_amount) === Number(o.amount)) await markOrder(o.id, midStatus(n), n); } catch (e) { console.error(e); }
  }
  res.json({ status: o.status, user: publicUser(findUser(o.userId)) });
});

// ----- pembayaran manual -----
const PROOF_DIR = path.join(DATA_DIR, 'proofs');
const newOrderId = () => `AJA-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
const pubOrder = o => o && ({ id: o.id, amount: o.amount, code: o.code || 0, status: o.status, method: o.method || '', manual: !!o.manual, createdAt: o.createdAt, confirmedAt: o.confirmedAt || null, note: o.note || '' });
const openManual = uid => db.orders.filter(o => o.userId === uid && o.manual && (o.status === 'pending' || o.status === 'review')).at(-1);
// info cara bayar + pesanan manual yang sedang berjalan
app.get('/api/pay-info', needLogin, (req, res) => {
  const pm = payment(), st = settings();
  res.json({ price: st.price, qris: pm.qris || '', methods: pm.methods, uniqueCode: pm.uniqueCode !== false, contactWa: st.contactWa, order: pubOrder(openManual(req.user.id)), lastRejected: pubOrder(db.orders.filter(o => o.userId === req.user.id && o.manual && o.status === 'failed').at(-1)), paid: !!req.user.paid });
});
// mulai bayar manual: buat pesanan dengan kode unik supaya admin mudah mencocokkan mutasi
app.post('/api/manual/start', needLogin, async (req, res) => {
  if (req.user.paid) return res.json({ already: true });
  if (limited('mstart:' + req.user.id, 20, 36e5)) return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  let o = openManual(req.user.id);
  const price = settings().price;
  if (!o || o.price !== price) {
    if (o) o.status = 'failed', o.note = 'Diganti pesanan baru';
    const useCode = payment().uniqueCode !== false, taken = new Set(db.orders.filter(x => x.manual && (x.status === 'pending' || x.status === 'review')).map(x => x.amount));
    let code = 0; if (useCode) for (let i = 0; i < 200; i++) { code = 1 + crypto.randomInt(499); if (!taken.has(price + code)) break; }
    o = { id: newOrderId(), userId: req.user.id, price, code, amount: price + code, status: 'pending', manual: true, createdAt: new Date().toISOString() };
    db.orders.push(o); await persist();
  }
  res.json({ order: pubOrder(o) });
});
// pembeli menandai sudah bayar (opsional: metode, nama pengirim, foto bukti)
app.post('/api/manual/confirm', needLogin, async (req, res) => {
  if (limited('mconf:' + req.user.id, 10, 36e5)) return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  const o = openManual(req.user.id); if (!o) return res.status(404).json({ error: 'Pesanan tidak ditemukan. Muat ulang halaman.' });
  o.method = String(req.body.method || '').slice(0, 60); o.sender = String(req.body.sender || '').trim().slice(0, 80);
  const proof = String(req.body.proof || ''), m = proof.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (proof && !m) return res.status(400).json({ error: 'Bukti harus berupa gambar.' });
  if (m) { const buf = Buffer.from(m[2], 'base64'); if (buf.length > 3 * 1048576) return res.status(400).json({ error: 'Foto bukti terlalu besar (maksimal 3 MB).' }); fs.mkdirSync(PROOF_DIR, { recursive: true }); const f = `${o.id}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`; fs.writeFileSync(path.join(PROOF_DIR, f), buf); o.proof = f; }
  o.status = 'review'; o.confirmedAt = new Date().toISOString(); await persist();
  // kabari admin lewat email bila email sudah diatur
  if (smtpReady()) { const admins = db.users.filter(u => u.admin).map(u => u.email); if (admins.length) mailer().sendMail({ from: mailFrom(), to: admins, subject: `Pembayaran baru menunggu dicek: ${AJ_rp(o.amount)}`, text: `${req.user.name} (${req.user.email}) menandai sudah membayar ${AJ_rp(o.amount)} lewat ${o.method || '-'}${o.sender ? ' atas nama ' + o.sender : ''}.\nPesanan: ${o.id}\n\nCek mutasi, lalu klik "Sudah masuk" di ${baseUrl(req)}/admin` }).catch(e => console.error('Email admin gagal:', e.message)); }
  res.json({ order: pubOrder(o) });
});
// CRC16-CCITT (dipakai QRIS untuk memeriksa keutuhan kode)
function crc16(str) { let c = 0xFFFF; for (const b of Buffer.from(str)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
const AJ_rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

// ----- admin -----
app.get('/api/admin/summary', needAdmin, (req, res) => {
  const paid = db.users.filter(u => u.paid);
  res.json({
    users: db.users.map(u => ({ ...publicUser(u), paidAt: u.paidAt || null })).reverse(),
    orders: db.orders.slice(-300).reverse().map(o => ({ ...o, email: findUser(o.userId)?.email || '', name: findUser(o.userId)?.name || '' })),
    payment: payment(),
    stats: { users: db.users.length, paid: paid.length, revenue: db.orders.filter(o => o.status === 'paid').reduce((s, o) => s + o.amount, 0), pending: db.orders.filter(o => o.status === 'pending').length, review: db.orders.filter(o => o.status === 'review').length },
    me: req.user.id,
    data: { dir: DATA_DIR, inApp: DATA_DIR === OLD_DATA, backups: backupList().slice(0, 5) },
    settings: settings(),
    smtp: db.smtp ? { host: db.smtp.host, port: db.smtp.port, user: db.smtp.user, hasPass: !!db.smtp.pass, fromName: db.smtp.fromName, fromEmail: db.smtp.fromEmail } : null,
    google: { id: env('GOOGLE_CLIENT_ID') || db.google?.id || '', hasSecret: !!(env('GOOGLE_CLIENT_SECRET') || db.google?.secret), env: !!env('GOOGLE_CLIENT_ID'), redirect: googleBalik(req) },
    instagram: { id: env('INSTAGRAM_APP_ID') || db.instagram?.id || '', hasSecret: !!(env('INSTAGRAM_APP_SECRET') || db.instagram?.secret), env: !!env('INSTAGRAM_APP_ID'), redirect: igBalik(req) },
    tempat: (db.tempat || []).map(barisTempat).join('\n'),
  });
});
app.post('/api/admin/access', needAdmin, async (req, res) => {
  const u = findUser(String(req.body.userId || '')); if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  u.paid = !!req.body.paid; if (u.paid && !u.paidAt) u.paidAt = new Date().toISOString(); u.manual = true; await persist(); res.json({ user: publicUser(u) });
});

// jadikan / cabut admin (tidak bisa untuk diri sendiri, dan minimal harus ada satu admin)
app.post('/api/admin/role', needAdmin, async (req, res) => {
  const u = findUser(String(req.body.userId || '')); if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  if (u.id === req.user.id) return res.status(400).json({ error: 'Tidak bisa mengubah status admin akun sendiri.' });
  if (CFG.adminEmail && u.email === CFG.adminEmail && !req.body.admin) return res.status(400).json({ error: 'Akun ini adalah ADMIN_EMAIL di pengaturan hosting.' });
  u.admin = !!req.body.admin; await persist(); res.json({ user: publicUser(u) });
});
app.post('/api/admin/settings', needAdmin, async (req, res) => {
  const b = req.body || {}, price = Math.round(Number(b.price)), strike = Math.round(Number(b.priceStrike || 0));
  if (!(price >= 1000 && price <= 100000000)) return res.status(400).json({ error: 'Harga tidak valid (minimal Rp1.000).' });
  if (!(strike >= 0)) return res.status(400).json({ error: 'Harga coret tidak valid.' });
  db.settings = { price, priceStrike: strike, contactWa: String(b.contactWa || '').replace(/[^0-9+ ]/g, '').slice(0, 20), contactEmail: String(b.contactEmail || '').trim().slice(0, 120) };
  await persist(); res.json({ settings: settings() });
});
app.post('/api/admin/smtp', needAdmin, async (req, res) => {
  const b = req.body || {}, user = String(b.user || '').trim().slice(0, 120);
  // toleran terhadap salah ketik umum: "https://smtp.hostinger.com/", "smtp.hostinger.com:465", spasi
  const rawHost = String(b.host || '').replace(/\s+/g, '').replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '').replace(/\.+$/, '').toLowerCase();
  const hm = rawHost.match(/^(.*?)(?::(\d+))?$/), host = hm[1].slice(0, 120);
  const port = Math.round(Number(hm[2] || b.port || 465)), mailDomain = (user.split('@')[1] || '').toLowerCase();
  if (!host && !user) { db.smtp = null; await persist(); return res.json({ smtp: null }); }
  if (!host) return res.status(400).json({ error: 'Server SMTP wajib diisi. Email Hostinger: smtp.hostinger.com' });
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return res.status(400).json({ error: `Server SMTP tidak valid. Email Hostinger: smtp.hostinger.com${mailDomain ? `, email lain biasanya mail.${mailDomain}` : ''}` });
  if (!(port > 0 && port < 65536)) return res.status(400).json({ error: 'Port tidak valid (biasanya 465).' });
  if (!user) return res.status(400).json({ error: 'Username (alamat email) wajib diisi.' });
  const pass = String(b.pass || '') || (db.smtp?.user === user ? db.smtp.pass : '');
  if (!pass) return res.status(400).json({ error: 'Kata sandi email wajib diisi.' });
  db.smtp = { host, port, user, pass, fromName: String(b.fromName || '').trim().slice(0, 60), fromEmail: String(b.fromEmail || '').trim().slice(0, 120) };
  await persist(); res.json({ ok: true });
});
app.post('/api/admin/google', needAdmin, async (req, res) => {
  const id = String(req.body.id || '').trim().slice(0, 200), secret = String(req.body.secret || '').trim().slice(0, 200) || (db.google?.id === id ? db.google.secret : '');
  if (!id) { db.google = null; await persist(); return res.json({ ok: true, aktif: !!google() }); }
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) return res.status(400).json({ error: 'Client ID tidak valid. Bentuknya: angka-huruf.apps.googleusercontent.com' });
  if (!secret) return res.status(400).json({ error: 'Client secret wajib diisi.' });
  db.google = { id, secret }; await persist(); res.json({ ok: true, aktif: true });
});
app.post('/api/admin/instagram', needAdmin, async (req, res) => {
  const id = String(req.body.id || '').trim().slice(0, 40), secret = String(req.body.secret || '').trim().slice(0, 200) || (db.instagram?.id === id ? db.instagram.secret : '');
  if (!id) { db.instagram = null; await persist(); return res.json({ ok: true, aktif: !!instagram() }); }
  if (!/^\d{8,24}$/.test(id)) return res.status(400).json({ error: 'Instagram App ID tidak valid. Isinya hanya angka.' });
  if (!secret) return res.status(400).json({ error: 'Instagram App Secret wajib diisi.' });
  db.instagram = { id, secret }; await persist(); res.json({ ok: true, aktif: true });
});
// laporan antarpemain di game; larangan berlaku untuk bermain bersama, bukan untuk akun
const laporanGame = bukaLaporan(DATA_DIR), isiLaporan = () => { const o = laporanGame.semua(); return { l: o.l.map(({ dari, ...q }) => ({ ...q, alasan: ALASAN[q.alasan] || q.alasan })), larang: o.larang }; };
app.get('/api/admin/laporan', needAdmin, (req, res) => res.json(isiLaporan()));
app.get('/api/admin/game', needAdmin, (req, res) => { // kemajuan tiap akun dan pemakaian fitur
  const ada = new Set(db.users.map(u => u.id)), akun = {}; for (const [u, d] of Object.entries(semuaSimpanan(DATA_DIR))) if (ada.has(u)) try { const r = ringkasAkun(d, NAMA_GAME); if (r) akun[u] = r; } catch { /* simpanan rusak dilewati */ }
  res.json({ akun, fitur: rekapFitur(akun), harian: harian.isi() });
});
app.post('/api/admin/laporan', needAdmin, (req, res) => laporanGame.putuskan(String(req.body.i || ''), String(req.body.aksi || ''), Number(req.body.hari)) ? res.json(isiLaporan()) : res.status(400).json({ error: 'Perintah tidak valid.' }));
app.post('/api/admin/tempat', needAdmin, async (req, res) => {
  const r = await bacaDaftar(String(req.body.teks || '').slice(0, 60000), db.tempat || []); if (r.salah.length) return res.status(400).json({ error: r.salah.slice(0, 4).join('. ') });
  db.tempat = r.hasil; await persist(); res.json({ jumlah: r.hasil.length });
});
app.post('/api/admin/smtp-test', needAdmin, async (req, res) => {
  if (!smtpReady()) return res.status(400).json({ error: 'Simpan pengaturan email dulu.' });
  try {
    await mailer().sendMail({ from: mailFrom(), to: req.user.email, subject: `Tes email ${CFG.appName}`, text: `Pengaturan email ${CFG.appName} sudah benar. Email lupa kata sandi akan terkirim dari alamat ini.` });
    res.json({ ok: true, to: req.user.email });
  } catch (e) { res.status(502).json({ error: 'Gagal mengirim: ' + String(e.message || e).slice(0, 200) }); }
});
// konfirmasi pembayaran manual: "Sudah masuk" membuka akses, "Tolak" menandai gagal
app.post('/api/admin/order', needAdmin, async (req, res) => {
  const o = db.orders.find(x => x.id === String(req.body.id || '')); if (!o) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  const act = String(req.body.action || '');
  if (act === 'paid') { o.checkedBy = req.user.email; await markOrder(o.id, 'paid', { payment_type: o.method || 'manual' }); }
  else if (act === 'reject') { o.status = 'failed'; o.note = String(req.body.note || 'Pembayaran belum ditemukan').slice(0, 200); o.updatedAt = new Date().toISOString(); o.checkedBy = req.user.email; await persist(); }
  else return res.status(400).json({ error: 'Aksi tidak dikenal.' });
  res.json({ order: o });
});
app.get('/api/admin/proof/:id', needAdmin, (req, res) => {
  const o = db.orders.find(x => x.id === req.params.id); if (!o || !o.proof) return res.status(404).end();
  res.sendFile(path.join(PROOF_DIR, path.basename(o.proof)));
});
app.post('/api/admin/payment', needAdmin, async (req, res) => {
  const b = req.body || {}, qris = String(b.qris || '').trim();
  if (qris && !(/^000201[\x20-\x7E]+6304[0-9A-F]{4}$/i.test(qris) && crc16(qris.slice(0, -4)) === qris.slice(-4).toUpperCase())) return res.status(400).json({ error: 'Kode QRIS tidak valid.' });
  const methods = (Array.isArray(b.methods) ? b.methods : []).slice(0, 20).map(m => ({ type: m.type === 'ewallet' ? 'ewallet' : 'bank', name: String(m.name || '').trim().slice(0, 40), number: String(m.number || '').replace(/[^0-9 -]/g, '').trim().slice(0, 30), holder: String(m.holder || '').trim().slice(0, 60) })).filter(m => m.name && m.number);
  db.payment = { qris, methods, uniqueCode: b.uniqueCode !== false }; await persist(); res.json({ payment: db.payment });
});
// unduh seluruh data (akun, pesanan, pengaturan) sebagai satu file JSON
app.get('/api/admin/backup', needAdmin, (req, res) => {
  res.setHeader('Content-Disposition', `attachment; filename="aanjutawan-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.type('application/json').send(JSON.stringify({ ...db, simpananGame: semuaSimpanan(DATA_DIR), wargaGame: semuaWarga(DATA_DIR) }, null, 1));
});
// pulihkan dari file backup; data saat ini disimpan dulu ke folder backups
app.post('/api/admin/restore', needAdmin, async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.users) || !Array.isArray(b.orders) || !b.users.every(u => u && u.id && u.email && u.pass)) return res.status(400).json({ error: 'File ini bukan backup Aanjutawan Ai yang valid.' });
  if (!b.users.some(u => u.admin)) return res.status(400).json({ error: 'Backup tidak berisi akun admin, jadi tidak dipulihkan.' });
  try { fs.mkdirSync(BACKUP_DIR, { recursive: true }); fs.writeFileSync(path.join(BACKUP_DIR, `sebelum-pulih-${Date.now()}.json`), JSON.stringify(db)); } catch (e) { return res.status(500).json({ error: 'Gagal menyimpan data saat ini sebelum memulihkan.' }); }
  const { simpananGame: sg, wargaGame: wg, ...isi } = b; db = Object.assign(JSON.parse(EMPTY_DB), isi); await persist(); try { pulihkanSimpanan(DATA_DIR, sg); pulihkanWarga(DATA_DIR, wg); } catch (e) { return res.status(500).json({ error: 'Akun dan pesanan sudah pulih, tetapi kemajuan game gagal dipulihkan.' }); }
  res.json({ ok: true, users: db.users.length, orders: db.orders.length });
});
// link reset manual untuk dikirim admin lewat WhatsApp
app.post('/api/admin/reset-link', needAdmin, async (req, res) => {
  const u = findUser(String(req.body.userId || '')); if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  res.json({ link: await makeResetLink(req, u), email: u.email, name: u.name });
});

// ---------- halaman ----------
// Satu aplikasi melayani dua situs yang berbeda: Aanjutawan Ai (video) dan Kampung Indonesia (game).
// Bagian HTML bertanda data-situs hanya tampil di situsnya; di domain game, nama, lambang, dan warnanya ikut berganti.
const LAMBANG = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#d8202a"/><path d="M4 17L16 6l12 11h-4v9H8v-9z" fill="#fff6d8"/></svg>';
const situs = html => SITUS_GAME ? html
  .replace(/(<a class="brand"[^>]*>)<svg[\s\S]*?<\/svg><span>[\s\S]*?<\/span>/, `$1${LAMBANG}<span>Kampung Indonesia</span>`)
  .replace(/(<title>[^<]*?)Aanjutawan( Ai)?<\/title>/, '$1Kampung Indonesia</title>').replace(/(<span id="year"><\/span>) Aanjutawan Ai/, '$1 Kampung Indonesia, karya Aanjutawan')
  .replace('href="/assets/favicon.svg" type="image/svg+xml"', `href="data:image/svg+xml,${encodeURIComponent(LAMBANG.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}" type="image/svg+xml"`)
  .replace('</head>', '<style>[data-situs=video]{display:none!important}:root{--accent:#d8202a;--night:#0b3440}.btn-primary{box-shadow:none}.nav{background:#0b3440}</style></head>').replace('<html ', '<html data-game ')
  : html.replace('</head>', '<style>[data-situs=game]{display:none!important}</style></head>');
const kirimHtml = (res, f) => res.set('Cache-Control', res.getHeader('Cache-Control') || 'no-cache').type('html').send(situs(readPublic(f)));
const page = f => (req, res) => kirimHtml(res, f);
app.get('/masuk', page('masuk.html'));
app.get('/akun', page('akun.html'));
app.get('/lupa', page('lupa.html'));
app.get('/reset', page('reset.html'));
app.get('/admin-baru', page('admin-baru.html'));

// ---------- halaman publik + data untuk mesin pencari & alat AI ----------
// alamat kanonik selalu https (kecuali saat dicoba di komputer sendiri)
const siteUrl = req => CFG.baseUrl || `${/^(localhost|127\.|\[::1\])/.test(req.get('host') || '') ? req.protocol : 'https'}://${req.get('host')}`;
const PUBLIC_PAGES = [['/', 'index.html'], ['/panduan', 'panduan.html'], ['/syarat', 'syarat.html'], ['/privasi', 'privasi.html']];
// domain yang khusus untuk game: HALAMAN_UTAMA=/kampung/ membuat alamat utama langsung membuka game
const utama = env('HALAMAN_UTAMA'); if (!SITUS_GAME && /^\/[a-z0-9-]+\/?$/i.test(utama)) app.get('/', (req, res) => res.redirect(302, utama));
if (SITUS_GAME) {
  // alamat pratinjau hosting tidak boleh menyaingi domain resmi di hasil pencarian
  app.use((req, res, next) => { if (pratinjau(req.get('host'))) res.setHeader('X-Robots-Tag', 'noindex'); next(); });
  const kirim = (res, html) => res.set('Cache-Control', 'no-cache').type('html').send(html);
  app.get('/', (req, res) => kirim(res, halamanUtama(halamanGame(), siteUrl(req))));
  app.get('/tentang', (req, res) => kirim(res, halamanTentang(readPublic('kampung/tentang.html'), siteUrl(req))));
  app.get('/kampung/tentang.html', (req, res) => res.redirect(301, '/tentang'));
  app.get('/kampung', (req, res) => { const i = req.originalUrl.indexOf('?'); res.redirect(301, '/' + (i < 0 ? '' : req.originalUrl.slice(i))); }); // tautan lama dan undangan tetap berlaku
  app.get('/llms.txt', (req, res) => res.type('text/markdown; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(llms(siteUrl(req))));
  app.get('/favicon.ico', (req, res) => res.sendFile(path.join(GAME, 'ikon', '192.png')));
  app.get(['/studio', '/carousel', '/panduan'], (req, res) => res.redirect(302, '/')); // milik Aanjutawan Ai, bukan game
}
const SITEMAP_PAGES = SITUS_GAME ? [['/', 'kampung/index.html'], ['/tentang', 'kampung/tentang.html'], ...PUBLIC_PAGES.slice(2)] : [...PUBLIC_PAGES, ['/kampung/', 'kampung/index.html']];
const waNumber = n => String(n || '').replace(/\D/g, '').replace(/^0/, '62');
// profil media sosial resmi, dipakai di data terstruktur (sameAs) dan footer
const SOCIAL = [['Instagram', 'https://www.instagram.com/aanjutawan05']];
const fileCache = new Map();
const readPublic = f => { const p = path.join(ROOT, 'public', f), m = fs.statSync(p).mtimeMs, c = fileCache.get(p); if (c && c.m === m) return c.t; const t = fs.readFileSync(p, 'utf8'); fileCache.set(p, { m, t }); return t; };
const DESC = 'Pembuat video Reels otomatis di browser untuk kreator, UMKM dan pebisnis online di Indonesia. Satu ide jadi naskah, adegan, musik, teks, caption Instagram dan video MP4 1080×1920 siap upload. 112 gaya animasi, durasi 1 sampai 30 menit, bayar sekali.';
function jsonLd(req) {
  const st = settings(), base = siteUrl(req), org = { '@type': 'Organization', '@id': `${base}/#org`, name: CFG.appName, url: `${base}/`, logo: `${base}/assets/favicon.svg`, description: DESC, areaServed: 'ID', sameAs: SOCIAL.map(([, u]) => u) };
  const cp = { '@type': 'ContactPoint', contactType: 'customer support', availableLanguage: ['id'] };
  if (st.contactWa) { cp.telephone = '+' + waNumber(st.contactWa); cp.url = `https://wa.me/${waNumber(st.contactWa)}`; }
  if (st.contactEmail) { cp.email = st.contactEmail; org.email = st.contactEmail; }
  if (st.contactWa || st.contactEmail) org.contactPoint = cp;
  return { '@context': 'https://schema.org', '@graph': [org,
    { '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name: CFG.appName, inLanguage: 'id-ID', publisher: { '@id': `${base}/#org` } },
    { '@type': 'SoftwareApplication', name: CFG.appName, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web browser (Chrome, Edge, Safari)', url: `${base}/`, image: `${base}/assets/og.jpg`, description: DESC, inLanguage: 'id-ID', publisher: { '@id': `${base}/#org` },
      offers: { '@type': 'Offer', price: String(st.price), priceCurrency: 'IDR', availability: 'https://schema.org/InStock', url: `${base}/#harga`, description: 'Sekali bayar, akses studio selamanya' } }] };
}
function renderPublic(req, file, pathname) {
  const base = siteUrl(req), url = base + pathname;
  let html = readPublic(file).replace(/(<meta property="og:image" content=")\//g, `$1${base}/`);
  let head = `<link rel="canonical" href="${escHtml(url)}">\n<meta property="og:url" content="${escHtml(url)}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="${escHtml(CFG.appName)}">\n<link rel="alternate" type="text/markdown" href="/llms.txt">\n`;
  if (pathname === '/') {
    head += `<script type="application/ld+json">${JSON.stringify(jsonLd(req)).replace(/</g, '\\u003c')}</script>\n`;
    // kontak langsung di HTML (bukan hanya lewat JavaScript) supaya terbaca mesin
    const st = settings(), items = [];
    if (st.contactEmail) items.push(`<li><a href="mailto:${escHtml(st.contactEmail)}">${escHtml(st.contactEmail)}</a></li>`);
    if (st.contactWa) items.push(`<li><a href="https://wa.me/${waNumber(st.contactWa)}" rel="noopener">WhatsApp ${escHtml(st.contactWa)}</a></li>`, `<li><a href="tel:+${waNumber(st.contactWa)}">Telepon +${waNumber(st.contactWa)}</a></li>`);
    for (const [n, u] of SOCIAL) items.push(`<li><a href="${escHtml(u)}" rel="me noopener" target="_blank">${escHtml(n)}</a></li>`);
    html = html.replace('<ul id="contactList">', `<ul id="contactList" data-ssr="1">${items.join('')}`).replace('<div class="amount" id="price">Rp100.000</div>', `<div class="amount" id="price">Rp${Number(st.price).toLocaleString('id-ID')}</div>`)
      .replace('<div class="strike" id="strike" hidden></div>', st.priceStrike > st.price ? `<div class="strike" id="strike">Rp${Number(st.priceStrike).toLocaleString('id-ID')}</div>` : '<div class="strike" id="strike" hidden></div>');
  }
  return html.replace('</head>', head + '</head>');
}
function llmsTxt(req) {
  const st = settings(), base = siteUrl(req), rp = n => 'Rp' + Number(n).toLocaleString('id-ID');
  const contact = [st.contactWa && `- WhatsApp: ${st.contactWa} (https://wa.me/${waNumber(st.contactWa)})`, st.contactEmail && `- Email: ${st.contactEmail}`, ...SOCIAL.map(([n, u]) => `- ${n}: ${u}`)].filter(Boolean);
  return `# ${CFG.appName}

> ${DESC}

${CFG.appName} adalah aplikasi web berbahasa Indonesia. Pengguna menulis satu ide atau menempel naskah sendiri, memilih gaya animasi dan durasi, lalu studio di browser menulis naskah, menyusun adegan, menambahkan musik, teks dan caption Instagram, dan merender video MP4 tanpa watermark. Tidak perlu memasang aplikasi.

## Fitur
- Naskah otomatis (penulis bawaan, AI di perangkat lewat WebGPU, atau Gemini dengan API key milik pengguna), 10 gaya bahasa
- 112 gaya animasi dalam 16 kategori (stickman, cat air, ukiyo-e, papan kapur, wayang, manga, RPG piksel, voxel, dll.)
- Durasi 1, 2, 3, 5, 10, 15, 20 dan 30 menit
- Narasi satu narator atau dialog dua tokoh
- Suara narasi otomatis (Gemini TTS, narasi atau dialog) atau sinkron dengan file suara (ElevenLabs, Google AI Studio, rekaman sendiri)
- Prompt video AI per adegan untuk Kling/Veo (3D ala Pixar, drama, Minecraft, anime, clay)
- Video MP4 1080×1920 untuk Instagram Reels, TikTok dan YouTube Shorts, plus caption dan hashtag
- Bonus pembuat carousel Instagram: topik jadi 5-10 slide (tips, edukasi, kesalahan umum, promosi), 6 gaya desain, ukuran 4:5 atau 1:1, unduh PNG (ZIP) atau PDF, plus caption dan hashtag
- Video dan naskah yang dibuat adalah milik pengguna

## Harga
- Akses penuh: ${rp(st.price)} sekali bayar, akses studio selamanya, termasuk semua pembaruan${st.priceStrike > st.price ? ` (harga normal ${rp(st.priceStrike)})` : ''}
- Pembayaran: QRIS, GoPay, ShopeePay, virtual account bank dan kartu (diproses Midtrans)

## Halaman
- [Beranda](${base}/): fitur, contoh gaya, harga dan FAQ
- [Panduan pemakaian](${base}/panduan): video tutorial dan langkah bergambar
- [Daftar / beli akses](${base}/masuk?mode=daftar&next=/akun)
- [Syarat layanan](${base}/syarat)
- [Kebijakan privasi](${base}/privasi)
${contact.length ? `\n## Kontak\n${contact.join('\n')}\n` : ''}`;
}
const LINK_HDR = '</llms.txt>; rel="alternate"; type="text/markdown", </sitemap.xml>; rel="sitemap"';
for (const [p, f] of PUBLIC_PAGES) app.get(p, (req, res) => {
  if (SITUS_GAME) { // tanpa data mesin pencari milik situs video; kontak diisi langsung
    const k = settings(), wa = waNumber(k.contactWa), isi = [k.contactEmail && `email <a href="mailto:${escHtml(k.contactEmail)}">${escHtml(k.contactEmail)}</a>`, wa && `WhatsApp <a href="https://wa.me/${wa}" rel="noopener">${escHtml(k.contactWa)}</a>`].filter(Boolean).join(' atau ');
    return res.set('Cache-Control', 'no-cache').type('html').send(kepalaBiasa(situs(readPublic(f)), siteUrl(req), p).replace(/(<p id="ct">)[^<]*/, (_, m) => m + (isi ? `Pertanyaan tentang game ini dapat dikirim lewat ${isi}.` : 'Kontak pengelola belum diisi.')));
  }
  res.setHeader('Link', LINK_HDR); res.setHeader('Vary', 'Accept');
  // alat AI bisa meminta versi Markdown yang lebih ringkas
  if (/text\/markdown/i.test(req.get('accept') || '') && !/text\/html/i.test(req.get('accept') || '')) return res.type('text/markdown; charset=utf-8').send(llmsTxt(req));
  res.type('html').send(situs(renderPublic(req, f, p)));
});
app.get('/llms.txt', (req, res) => res.type('text/markdown; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(llmsTxt(req)));
app.get('/robots.txt', (req, res) => res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(
`# ${CFG.appName}
# Content-Signal: search = boleh tampil di hasil pencarian, ai-input = boleh dipakai alat AI untuk menjawab, ai-train = tidak untuk melatih model
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /api/
Disallow: /akun
Disallow: /admin
Disallow: /studio
Disallow: /carousel
Disallow: /reset
Disallow: /lupa

Sitemap: ${resmi(siteUrl(req))}/sitemap.xml
`));
app.get('/sitemap.xml', (req, res) => {
  const base = SITUS_GAME ? resmi(siteUrl(req)) : siteUrl(req), urls = SITEMAP_PAGES.map(([p, f]) => `  <url><loc>${base}${p}</loc><lastmod>${new Date(fs.statSync(path.join(ROOT, 'public', f)).mtime).toISOString().slice(0, 10)}</lastmod></url>`);
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
});
app.get('/admin', (req, res) => req.user?.admin ? kirimHtml(res, '../app/admin.html') : res.redirect('/masuk?next=/admin'));
app.get('/studio', (req, res) => !req.user ? res.redirect('/masuk?next=/studio') : !(req.user.paid || req.user.admin) ? res.redirect('/akun') : res.sendFile(path.join(ROOT, 'app', 'studio.html')));
app.get('/carousel', (req, res) => !req.user ? res.redirect('/masuk?next=/carousel') : !(req.user.paid || req.user.admin) ? res.redirect('/akun') : res.sendFile(path.join(ROOT, 'app', 'carousel.html')));
// ---------- game Kampung Indonesia ----------
// Hosting menyimpan .js dan .css selama 7 hari dan mengabaikan header kita, jadi alamat berkas memuat sidik versi
// (/kampung/v/<sidik>/js/...). Tanpa itu, halaman baru bisa bertemu kode lama di HP pemain dan macet.
const GAME = path.join(ROOT, 'public', 'kampung');
const GAME_V = sidikGame(GAME);
/* satu berkas kode, bukan 60: pelindung hosting menolak sebagian berkas bila diminta serentak */
const RAKIT = (() => { try { const f = fs.openSync(path.join(GAME, 'rakit', 'game.js')), b = Buffer.alloc(40); fs.readSync(f, b, 0, 40, 0); fs.closeSync(f); return b.toString().includes(`sidik:${GAME_V}`); } catch { return false; } })();
const halamanGame = () => readPublic('kampung/index.html').replace('href="gaya.css"', `href="v/${GAME_V}/gaya.css"`).replace('src="js/game.js"', `src="v/${GAME_V}/${RAKIT ? 'rakit' : 'js'}/game.js"`);
app.get('/kampung', (req, res) => req.path.endsWith('/') ? res.set('Cache-Control', 'no-cache').type('html').send(halamanGame()) : res.redirect(301, '/kampung/'));
app.use('/kampung/v/:sidik', (req, res, next) => { req.sidikBaru = req.params.sidik === GAME_V; next(); }, express.static(GAME, { index: false, redirect: false, setHeaders: r => r.setHeader('Cache-Control', r.req.sidikBaru ? 'public, max-age=31536000, immutable' : 'no-store') }));
app.use('/kampung', express.static(GAME, { index: false, redirect: false, setHeaders: r => r.setHeader('Cache-Control', 'no-cache') }));

app.get(/^\/(masuk|akun|lupa|reset|admin-baru|syarat|privasi|panduan|404)\.html$/, (req, res) => res.redirect(302, req.path.slice(0, -5)));
app.use(express.static(path.join(ROOT, 'public'), { index: false, maxAge: '7d' }));
app.use((req, res) => kirimHtml(res.status(404), '404.html'));

dailyBackup(); setInterval(dailyBackup, 36e5).unref();
app.listen(CFG.port, () => console.log(`${CFG.appName} berjalan di port ${CFG.port}`));
