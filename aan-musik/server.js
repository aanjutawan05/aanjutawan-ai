// Server Aan Musik: file statis, akun, dan API sosial. Tanpa dependensi.
// Data disimpan di luar folder aplikasi (~/aan-musik-data atau DATA_DIR) supaya tidak hilang saat update.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Gagal, dbBaru, kenali, proses, tambahUser } from './public/logika.js';

const scrypt = promisify(scryptCb);
const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const DATA = process.env.DATA_DIR || path.join(os.homedir(), 'aan-musik-data'), BERKAS = path.join(DATA, 'berkas'), FILE = path.join(DATA, 'db.json');
const MAKS_FILE = 60e6, KUOTA = 1e9, HARI = 864e5;
const TIPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

mkdirSync(BERKAS, { recursive: true, mode: 0o700 });
const db = existsSync(FILE) ? { ...dbBaru(), ...JSON.parse(readFileSync(FILE, 'utf8')) } : dbBaru();
let kotor;
function tulis() { clearTimeout(kotor); kotor = null; writeFileSync(FILE + '.tmp', JSON.stringify(db), { mode: 0o600 }); renameSync(FILE + '.tmp', FILE); }
const simpan = () => { kotor ||= setTimeout(tulis, 300); };
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { if (kotor) tulis(); process.exit(0); });

const sidik = t => createHash('sha256').update(t).digest('hex');
const kue = req => /(?:^|;\s*)aan_sesi=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
function siapa(req) { const k = kue(req), s = k && db.sesi[sidik(k)]; return s && s.habis > Date.now() ? db.users.find(u => u.id === s.u) : undefined; }
function pasangKue(req, res, isi, umur) { const aman = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''; res.setHeader('Set-Cookie', `aan_sesi=${isi}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${umur}${aman}`); }
function mulaiSesi(req, res, u) {
  for (const k in db.sesi) if (db.sesi[k].habis < Date.now()) delete db.sesi[k];
  const k = randomBytes(32).toString('base64url'); db.sesi[sidik(k)] = { u: u.id, habis: Date.now() + 60 * HARI }; pasangKue(req, res, k, 60 * 86400); simpan();
}
// Pembatas percobaan per kunci
const hitung = new Map();
function batasi(kunci, maks, ms) { const n = Date.now(); if (hitung.size > 20000) hitung.clear(); let h = hitung.get(kunci); if (!h || h.sampai < n) hitung.set(kunci, h = { n: 0, sampai: n + ms }); if (++h.n > maks) throw new Gagal(429, 'Terlalu sering. Tunggu sebentar lalu coba lagi.'); }
// Alamat paling kanan ditambahkan oleh proxy kita sendiri, yang lain bisa dipalsukan pengirim
const ip = req => (req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || req.socket.remoteAddress;

async function badan(req, maks) {
  const isi = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > maks) throw new Gagal(413, 'File terlalu besar.'); isi.push(c); }
  return Buffer.concat(isi);
}
const json = (res, status, d) => res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(d));
const umpan = randomBytes(16).toString('hex'); // supaya waktu jawab sama walau nama pengguna tidak ada

async function api(req, res, url) {
  const jalur = url.pathname.slice(5), aku = siapa(req);
  // Header khusus tidak bisa dikirim situs lain tanpa izin, jadi menahan permintaan palsu lintas situs
  if (req.method !== 'GET' && req.headers['x-aan'] !== '1') throw new Gagal(403, 'Permintaan ditolak.');
  if (jalur === 'unggah' && req.method === 'POST') {
    if (!aku) throw new Gagal(401, 'Masuk dulu untuk mengunggah.');
    batasi('u:' + aku.id, 60, 36e5);
    const isi = await badan(req, MAKS_FILE), jenis = kenali(isi); if (!jenis) throw new Gagal(415, 'Jenis file ini tidak didukung.');
    const pakai = Object.values(db.berkas).reduce((n, f) => n + (f.u === aku.id ? f.n : 0), 0); if (pakai + isi.length > KUOTA) throw new Gagal(413, 'Ruang simpanmu penuh. Hapus lagu lama dulu.');
    const id = randomBytes(12).toString('hex'); await writeFile(path.join(BERKAS, id), isi, { mode: 0o600 });
    db.berkas[id] = { u: aku.id, jenis, n: isi.length, t: Date.now() }; simpan(); return json(res, 200, { id });
  }
  let b = {};
  if (req.method !== 'GET') { const t = await badan(req, 1e5); if (t.length) try { b = JSON.parse(t); } catch { throw new Gagal(400, 'Data tidak terbaca.'); } if (!b || typeof b !== 'object') b = {}; }
  if (req.method === 'POST' && jalur === 'daftar') {
    batasi('d:' + ip(req), 10, 36e5); const s = String(b.sandi ?? ''); if (s.length < 8 || s.length > 200) throw new Gagal(400, 'Kata sandi minimal 8 karakter.');
    const garam = randomBytes(16).toString('hex'), sandi = garam + ':' + (await scrypt(s, garam, 64)).toString('hex');
    const u = tambahUser(db, b.nama, { sandi }); mulaiSesi(req, res, u); return json(res, 200, proses(db, u, 'GET', 'aku'));
  }
  if (req.method === 'POST' && jalur === 'masuk') {
    const nama = String(b.nama ?? '').trim().toLowerCase().slice(0, 20); batasi('m:' + ip(req), 30, 9e5); batasi('n:' + nama, 15, 9e5);
    const u = db.users.find(u => u.nama === nama && u.sandi), [g, h] = (u?.sandi || umpan + ':' + '0'.repeat(128)).split(':'), k = await scrypt(String(b.sandi ?? '').slice(0, 200), g, 64);
    if (!timingSafeEqual(k, Buffer.from(h, 'hex')) || !u) throw new Gagal(401, 'Nama pengguna atau kata sandi salah.');
    mulaiSesi(req, res, u); return json(res, 200, proses(db, u, 'GET', 'aku'));
  }
  if (req.method === 'POST' && jalur === 'keluar') { const k = kue(req); if (k) delete db.sesi[sidik(k)]; pasangKue(req, res, '', 0); simpan(); return json(res, 200, {}); }
  if (req.method === 'POST') batasi('p:' + (aku?.id || ip(req)), 300, 6e5);
  const d = proses(db, aku, req.method, jalur, Object.fromEntries(url.searchParams), b);
  if (d.hapus) { for (const id of d.hapus) { delete db.berkas[id]; unlink(path.join(BERKAS, id)).catch(() => {}); } delete d.hapus; }
  if (req.method !== 'GET' || jalur === 'notif') simpan();
  json(res, 200, d);
}

async function berkas(req, res, id) {
  const f = /^[a-f0-9]{24}$/.test(id) && Object.hasOwn(db.berkas, id) && db.berkas[id]; if (!f) return res.writeHead(404).end();
  const file = path.join(BERKAS, id), { size } = await stat(file), h = { 'Content-Type': { audio: 'audio/mpeg', gambar: 'image/jpeg', proyek: 'application/json' }[f.jenis], 'Cache-Control': 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes' };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // Safari wajib bisa meminta sebagian audio
  if (r && (r[1] || r[2])) {
    const a = r[1] ? +r[1] : Math.max(0, size - r[2]), z = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    if (a > z) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${z}/${size}`, 'Content-Length': z - a + 1 }); return req.method === 'HEAD' ? res.end() : createReadStream(file, { start: a, end: z }).pipe(res);
  }
  res.writeHead(200, { ...h, 'Content-Length': size }); req.method === 'HEAD' ? res.end() : createReadStream(file).pipe(res);
}

export const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Permissions-Policy', 'microphone=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (url.pathname.startsWith('/berkas/')) return await berkas(req, res, url.pathname.slice(8));
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const file = path.join(AKAR, p); if (!file.startsWith(AKAR + path.sep) || p.includes('\0')) return res.writeHead(404).end();
    const isi = await readFile(file);
    res.writeHead(200, { 'Content-Type': TIPE[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : isi);
  } catch (e) {
    if (res.headersSent) return res.destroy();
    if (req.url.startsWith('/api/')) { if (!(e instanceof Gagal)) console.error(e); return json(res, e.status || 500, { pesan: e instanceof Gagal ? e.message : 'Ada gangguan di server. Coba lagi.' }); }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Tidak ditemukan');
  }
});

// Unggahan yang tidak jadi diterbitkan dibuang setelah sehari
setInterval(() => {
  const pakai = new Set([...db.posts.flatMap(p => [p.audio, p.proyek, p.sampul]), ...db.users.map(u => u.foto)]);
  for (const [id, f] of Object.entries(db.berkas)) if (!pakai.has(id) && Date.now() - f.t > HARI) { delete db.berkas[id]; unlink(path.join(BERKAS, id)).catch(() => {}); simpan(); }
}, 36e5).unref();

if (process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 3100;
  server.listen(port, () => console.log('Aan Musik jalan di http://localhost:' + port));
}
