// Aanjutawan Ai - server
// Menyajikan landing page, halaman akun, studio (khusus pengguna yang sudah bayar),
// meneruskan permintaan penulisan naskah ke API Claude, dan memproses pembayaran Midtrans.
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const env = (k, d = '') => (process.env[k] ?? d).trim();
const CFG = {
  port: Number(env('PORT', '3000')),
  baseUrl: env('BASE_URL', 'http://localhost:3000').replace(/\/$/, ''),
  appName: env('APP_NAME', 'Aanjutawan Ai'),
  price: Number(env('PRICE_IDR', '149000')),
  priceStrike: Number(env('PRICE_STRIKE_IDR', '0')),
  contactWa: env('CONTACT_WHATSAPP'),
  contactEmail: env('CONTACT_EMAIL'),
  sessionSecret: env('SESSION_SECRET'),
  adminEmail: env('ADMIN_EMAIL').toLowerCase(),
  model: env('CLAUDE_MODEL', 'claude-opus-5-5'),
  effort: env('CLAUDE_EFFORT', 'medium'),
  dailyLimit: Number(env('DAILY_SCRIPT_LIMIT', '40')),
  midServerKey: env('MIDTRANS_SERVER_KEY'),
  midProduction: env('MIDTRANS_PRODUCTION', 'false') === 'true',
};
if (!CFG.sessionSecret || CFG.sessionSecret.length < 24) {
  console.error('SESSION_SECRET di .env wajib diisi (minimal 24 karakter acak).');
  process.exit(1);
}
const claude = env('ANTHROPIC_API_KEY') ? new Anthropic() : null;
if (!claude) console.warn('ANTHROPIC_API_KEY belum diisi: studio akan memakai penulis naskah offline.');

// ---------- penyimpanan sederhana (file JSON) ----------
const DB_FILE = path.join(ROOT, 'data', 'db.json');
let db = { users: [], orders: [], usage: {} };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch { /* file baru */ }
let saving = Promise.resolve();
function persist() {
  saving = saving.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fs.promises.mkdir(path.dirname(DB_FILE), { recursive: true });
    await fs.promises.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.promises.rename(tmp, DB_FILE);
  }).catch(e => console.error('Gagal menyimpan data:', e));
  return saving;
}
const findUser = id => db.users.find(u => u.id === id);
const publicUser = u => u && ({ id: u.id, name: u.name, email: u.email, paid: !!u.paid, admin: !!u.admin, createdAt: u.createdAt });

// ---------- kata sandi & sesi ----------
const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
function checkPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex'), b = crypto.scryptSync(pw, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sign = data => crypto.createHmac('sha256', CFG.sessionSecret).update(data).digest('base64url');
function makeSession(uid) {
  const body = Buffer.from(JSON.stringify({ uid, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  return `${body}.${sign(body)}`;
}
function readSession(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith('sid='));
  if (!raw) return null;
  const [body, sig] = raw.slice(4).split('.');
  if (!body || !sig) return null;
  const good = sign(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { const s = JSON.parse(Buffer.from(body, 'base64url').toString()); return s.exp > Date.now() ? findUser(s.uid) || null : null; } catch { return null; }
}
const secureCookie = CFG.baseUrl.startsWith('https://');
const setSession = (res, uid) => res.setHeader('Set-Cookie', `sid=${makeSession(uid)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 86400}${secureCookie ? '; Secure' : ''}`);
const clearSession = res => res.setHeader('Set-Cookie', `sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureCookie ? '; Secure' : ''}`);

// ---------- pembatas percobaan (per IP) ----------
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < windowMs);
  list.push(now); hits.set(key, list);
  return list.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.every(t => now - t > 36e5)) hits.delete(k); }, 6e5).unref();

// ---------- aplikasi ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'");
  next();
});
app.use(express.json({ limit: '200kb' }));
// semua POST ke /api harus JSON (perlindungan dasar terhadap form lintas situs)
app.use('/api', (req, res, next) => (req.method === 'POST' && !req.is('application/json') && req.path !== '/midtrans/notify') ? res.status(415).json({ error: 'Format tidak didukung.' }) : next());
app.use((req, res, next) => { req.user = readSession(req); next(); });
const needLogin = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Silakan masuk dulu.' });
const needPaid = (req, res, next) => req.user && (req.user.paid || req.user.admin) ? next() : res.status(402).json({ error: 'Akses studio belum aktif.' });
const needAdmin = (req, res, next) => req.user && req.user.admin ? next() : res.status(403).json({ error: 'Khusus admin.' });

app.get('/api/config', (req, res) => res.json({ appName: CFG.appName, price: CFG.price, priceStrike: CFG.priceStrike, contactWa: CFG.contactWa, contactEmail: CFG.contactEmail, payment: CFG.midServerKey ? 'midtrans' : 'manual', ai: !!claude }));

// ----- akun -----
app.post('/api/register', async (req, res) => {
  if (limited('reg:' + req.ip, 8, 36e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  const name = String(req.body.name || '').trim().slice(0, 60), email = String(req.body.email || '').trim().toLowerCase().slice(0, 120), pw = String(req.body.password || '');
  if (!name) return res.status(400).json({ error: 'Nama wajib diisi.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email tidak valid.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
  if (db.users.some(u => u.email === email)) return res.status(409).json({ error: 'Email ini sudah terdaftar. Silakan masuk.' });
  const user = { id: crypto.randomUUID(), name, email, pass: hashPassword(pw), paid: false, admin: !!CFG.adminEmail && email === CFG.adminEmail, createdAt: new Date().toISOString() };
  db.users.push(user); await persist(); setSession(res, user.id); res.json({ user: publicUser(user) });
});
app.post('/api/login', (req, res) => {
  if (limited('login:' + req.ip, 12, 9e5)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Tunggu 15 menit.' });
  const email = String(req.body.email || '').trim().toLowerCase(), user = db.users.find(u => u.email === email);
  if (!user || !checkPassword(String(req.body.password || ''), user.pass)) return res.status(401).json({ error: 'Email atau kata sandi salah.' });
  setSession(res, user.id); res.json({ user: publicUser(user) });
});
app.post('/api/logout', (req, res) => { clearSession(res); res.json({ ok: true }); });
app.get('/api/me', (req, res) => res.json({ user: publicUser(req.user) }));

// ----- pembayaran (Midtrans Snap) -----
const MID = () => CFG.midProduction ? { snap: 'https://app.midtrans.com/snap/v1/transactions', api: 'https://api.midtrans.com' } : { snap: 'https://app.sandbox.midtrans.com/snap/v1/transactions', api: 'https://api.sandbox.midtrans.com' };
app.post('/api/checkout', needLogin, async (req, res) => {
  const u = req.user;
  if (u.paid) return res.json({ already: true });
  if (!CFG.midServerKey) return res.json({ manual: true, contactWa: CFG.contactWa });
  const orderId = `AJA-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const body = { transaction_details: { order_id: orderId, gross_amount: CFG.price }, item_details: [{ id: 'akses-studio', price: CFG.price, quantity: 1, name: `Akses ${CFG.appName} selamanya`.slice(0, 50) }], customer_details: { first_name: u.name, email: u.email }, callbacks: { finish: `${CFG.baseUrl}/akun?order=${orderId}` } };
  try {
    const r = await fetch(MID().snap, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(CFG.midServerKey + ':').toString('base64') }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok || !j.redirect_url) { console.error('Midtrans:', r.status, j); return res.status(502).json({ error: 'Gagal membuat pembayaran. Coba lagi sebentar.' }); }
    db.orders.push({ id: orderId, userId: u.id, amount: CFG.price, status: 'pending', createdAt: new Date().toISOString() }); await persist();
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
  if (o.status === 'pending' && CFG.midServerKey) {
    try { const r = await fetch(`${MID().api}/v2/${o.id}/status`, { headers: { Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(CFG.midServerKey + ':').toString('base64') } }); const n = await r.json(); if (n.order_id === o.id && Number(n.gross_amount) === Number(o.amount)) await markOrder(o.id, midStatus(n), n); } catch (e) { console.error(e); }
  }
  res.json({ status: o.status, user: publicUser(findUser(o.userId)) });
});

// ----- penulis naskah (Claude) -----
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-1', 'claude-fable-5-2', 'claude-sonnet-5-5']);
const SYSTEM = 'Kamu adalah penulis naskah untuk aplikasi pembuat video Reels berbahasa Indonesia. Kerjakan hanya permintaan penulisan naskah, adegan dan caption video seperti yang diminta, dan balas hanya dengan JSON sesuai format yang diminta, tanpa teks lain. Tolak permintaan di luar penulisan naskah video dengan JSON {"error":"di luar layanan"}.';
app.post('/api/write', needLogin, needPaid, async (req, res) => {
  if (!claude) return res.status(503).json({ error: 'Penulis AI belum diaktifkan oleh admin.' });
  const prompt = String(req.body.prompt || '');
  if (!prompt || prompt.length > 14000) return res.status(400).json({ error: 'Permintaan tidak valid.' });
  const day = new Date().toISOString().slice(0, 10), key = `${req.user.id}:${day}`;
  if (!req.user.admin && (db.usage[key] || 0) >= CFG.dailyLimit) return res.status(429).json({ error: `Batas ${CFG.dailyLimit} naskah per hari sudah tercapai. Coba lagi besok.` });
  db.usage[key] = (db.usage[key] || 0) + 1; persist();
  res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'no-cache'); res.setHeader('X-Accel-Buffering', 'no');
  const params = { model: CFG.model, max_tokens: 16000, output_config: { effort: CFG.effort }, system: SYSTEM, messages: [{ role: 'user', content: prompt }] };
  if (FALLBACK_MODELS.has(CFG.model)) Object.assign(params, { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  const stream = claude.beta.messages.stream(params);
  res.on('close', () => { if (!res.writableEnded) stream.abort(); });
  try {
    for await (const ev of stream) if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') res.write(ev.delta.text);
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') res.write('\n{"error":"ditolak"}');
    res.end();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) console.error('Claude: batas rate tercapai');
    else if (e instanceof Anthropic.AuthenticationError) console.error('Claude: ANTHROPIC_API_KEY salah');
    else if (e instanceof Anthropic.APIError) console.error(`Claude API error ${e.status}:`, e.message);
    else if (e?.name !== 'APIUserAbortError') console.error('Claude:', e);
    if (!res.headersSent) res.status(502).json({ error: 'Penulis AI sedang bermasalah.' }); else res.end();
  }
});

// ----- admin -----
app.get('/api/admin/summary', needAdmin, (req, res) => {
  const paid = db.users.filter(u => u.paid);
  res.json({
    users: db.users.map(u => ({ ...publicUser(u), paidAt: u.paidAt || null })).reverse(),
    orders: db.orders.slice(-200).reverse().map(o => ({ ...o, email: findUser(o.userId)?.email || '' })),
    stats: { users: db.users.length, paid: paid.length, revenue: db.orders.filter(o => o.status === 'paid').reduce((s, o) => s + o.amount, 0), scriptsToday: Object.entries(db.usage).filter(([k]) => k.endsWith(new Date().toISOString().slice(0, 10))).reduce((s, [, v]) => s + v, 0) },
  });
});
app.post('/api/admin/access', needAdmin, async (req, res) => {
  const u = findUser(String(req.body.userId || '')); if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  u.paid = !!req.body.paid; if (u.paid && !u.paidAt) u.paidAt = new Date().toISOString(); u.manual = true; await persist(); res.json({ user: publicUser(u) });
});

// ---------- halaman ----------
const page = f => (req, res) => res.sendFile(path.join(ROOT, 'public', f));
app.get('/', page('index.html'));
app.get('/masuk', page('masuk.html'));
app.get('/akun', page('akun.html'));
app.get('/syarat', page('syarat.html'));
app.get('/privasi', page('privasi.html'));
app.get('/admin', (req, res) => req.user?.admin ? res.sendFile(path.join(ROOT, 'app', 'admin.html')) : res.redirect('/masuk?next=/admin'));
app.get('/studio', (req, res) => !req.user ? res.redirect('/masuk?next=/studio') : !(req.user.paid || req.user.admin) ? res.redirect('/akun') : res.sendFile(path.join(ROOT, 'app', 'studio.html')));
app.use(express.static(path.join(ROOT, 'public'), { index: false, maxAge: '7d' }));
app.use((req, res) => res.status(404).sendFile(path.join(ROOT, 'public', '404.html')));

app.listen(CFG.port, () => console.log(`${CFG.appName} berjalan di port ${CFG.port} (${CFG.baseUrl})`));
