// Server Aan Musik: file statis, akun, dan API sosial. Tanpa dependensi.
// Data disimpan di luar folder aplikasi (~/aan-musik-data atau DATA_DIR) supaya tidak hilang saat update.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createReadStream, mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { buatAdmin, buatSandi } from './admin.js';
import { MAKS_ISI, buatBersama } from './bersama.js';
import { Gagal, dbBaru, kenali, lengkapi, proses, tambahUser } from './public/logika.js';

const scrypt = promisify(scryptCb);
const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const DATA = process.env.DATA_DIR || path.join(os.homedir(), 'aan-musik-data'), BERKAS = path.join(DATA, 'berkas'), FILE = path.join(DATA, 'aan-musik.db');
const MAKS_FILE = 60e6, KUOTA = 1e9, HARI = 864e5;
const TIPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };

mkdirSync(BERKAS, { recursive: true, mode: 0o700 });
// Hosting bisa menjalankan beberapa proses sekaligus. Tiap perubahan mengunci database, membaca isi terbaru,
// lalu menyimpan, supaya proses yang satu tidak menimpa perubahan proses lain.
const sql = new DatabaseSync(FILE);
sql.exec('PRAGMA busy_timeout = 8000; PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS isi (id INTEGER PRIMARY KEY, json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS batas (kunci TEXT PRIMARY KEY, n INTEGER NOT NULL, sampai INTEGER NOT NULL)');
const qVersi = sql.prepare('PRAGMA data_version'), qBaca = sql.prepare('SELECT json FROM isi WHERE id = 1'), qTulis = sql.prepare('INSERT INTO isi VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json');
let db, versi;
function muat() { const v = qVersi.get().data_version; if (db && v === versi) return; const b = qBaca.get(); db = b ? lengkapi({ ...dbBaru(), bawaan: undefined, ...JSON.parse(b.json) }) : dbBaru(); versi = v; }
// fn harus sinkron: selama fn berjalan database terkunci
function ubah(fn) {
  sql.exec('BEGIN IMMEDIATE');
  try { muat(); const h = fn(); qTulis.run(JSON.stringify(db)); sql.exec('COMMIT'); return h; }
  catch (e) { db = null; sql.exec('ROLLBACK'); muat(); throw e; }
}
ubah(() => {});

const sidik = t => createHash('sha256').update(t).digest('hex');
const kue = req => /(?:^|;\s*)aan_sesi=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
function siapa(req) { const k = kue(req), s = k && db.sesi[sidik(k)]; return s && s.habis > Date.now() ? db.users.find(u => u.id === s.u && !u.blokir) : undefined; }
function pasangKue(req, res, isi, umur) { const aman = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''; res.setHeader('Set-Cookie', `aan_sesi=${isi}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${umur}${aman}`); }
function mulaiSesi(req, res, u) {
  for (const k in db.sesi) if (db.sesi[k].habis < Date.now()) delete db.sesi[k];
  const k = randomBytes(32).toString('base64url'); db.sesi[sidik(k)] = { u: u.id, habis: Date.now() + 60 * HARI }; pasangKue(req, res, k, 60 * 86400);
}
// Pembatas percobaan per kunci
const qBatas = sql.prepare('INSERT INTO batas VALUES (?1, 1, ?2) ON CONFLICT(kunci) DO UPDATE SET n = CASE WHEN sampai < ?3 THEN 1 ELSE n + 1 END, sampai = CASE WHEN sampai < ?3 THEN ?2 ELSE sampai END RETURNING n');
function batasi(kunci, maks, ms) { const n = Date.now(); if (qBatas.get(kunci, n + ms, n).n > maks) throw new Gagal(429, 'Terlalu sering. Tunggu sebentar lalu coba lagi.'); }
// Alamat paling kanan ditambahkan oleh proxy kita sendiri, yang lain bisa dipalsukan pengirim
const ip = req => (req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || req.socket.remoteAddress;

const buang = daftar => { for (const id of daftar) unlink(path.join(BERKAS, id)).catch(() => {}); };
const bersama = buatBersama({ data: DATA, batasi, isi: () => db });
const admin = buatAdmin({ bersama, sql, data: DATA, ubah, isi: () => db, batasi, buang });

async function badan(req, maks) {
  const isi = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > maks) throw new Gagal(413, 'File terlalu besar.'); isi.push(c); }
  return Buffer.concat(isi);
}
const json = (res, status, d) => res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(d));
const umpan = randomBytes(16).toString('hex'); // supaya waktu jawab sama walau nama pengguna tidak ada

async function api(req, res, url) {
  muat();
  const jalur = url.pathname.slice(5), aku = siapa(req);
  // Header khusus tidak bisa dikirim situs lain tanpa izin, jadi menahan permintaan palsu lintas situs
  if (req.method !== 'GET' && req.headers['x-aan'] !== '1') throw new Gagal(403, 'Permintaan ditolak.');
  if (jalur === 'unggah' && req.method === 'POST') {
    if (!aku) throw new Gagal(401, 'Masuk dulu untuk mengunggah.');
    batasi('u:' + aku.id, 60, 36e5);
    const isi = await badan(req, MAKS_FILE), jenis = kenali(isi); if (!jenis) throw new Gagal(415, 'Jenis file ini tidak didukung.');
    muat(); const pakai = Object.values(db.berkas).reduce((n, f) => n + (f.u === aku.id ? f.n : 0), 0); if (pakai + isi.length > KUOTA) throw new Gagal(413, 'Ruang simpanmu penuh. Hapus lagu lama dulu.');
    const id = randomBytes(12).toString('hex'); await writeFile(path.join(BERKAS, id), isi, { mode: 0o600 });
    ubah(() => { db.berkas[id] = { u: aku.id, jenis, n: isi.length, t: Date.now() }; }); return json(res, 200, { id });
  }
  if (/^kolab\/[a-f0-9]+\/suara\//.test(jalur)) { const d = await bersama.suara(req, res, aku, jalur, badan); return d === true ? undefined : json(res, 200, d); }
  let b = {};
  if (req.method !== 'GET') { const t = await badan(req, aku && jalur.startsWith('kolab') ? MAKS_ISI : 1e5); if (t.length) try { b = JSON.parse(t); } catch { throw new Gagal(400, 'Data tidak terbaca.'); } if (!b || typeof b !== 'object') b = {}; }
  muat();
  if (jalur.startsWith('admin/')) return json(res, 200, await admin(req, res, jalur.slice(6), Object.fromEntries(url.searchParams), b));
  if (req.method === 'POST' && jalur === 'daftar') {
    if (db.tutupDaftar) throw new Gagal(403, 'Pendaftaran sedang ditutup.');
    batasi('d:' + ip(req), 60, 36e5); const s = String(b.sandi ?? ''); if (s.length < 8 || s.length > 200) throw new Gagal(400, 'Kata sandi minimal 8 karakter.');
    const sandi = await buatSandi(s);
    return json(res, 200, ubah(() => { const u = tambahUser(db, b.nama, { sandi }); mulaiSesi(req, res, u); return proses(db, u, 'GET', 'aku'); }));
  }
  if (req.method === 'POST' && jalur === 'masuk') {
    const nama = String(b.nama ?? '').trim().toLowerCase().slice(0, 20); batasi('m:' + ip(req), 200, 9e5); batasi('n:' + nama, 15, 9e5);
    const u = db.users.find(u => u.nama === nama && u.sandi), [g, h] = (u?.sandi || umpan + ':' + '0'.repeat(128)).split(':'), k = await scrypt(String(b.sandi ?? '').slice(0, 200), g, 64);
    if (!timingSafeEqual(k, Buffer.from(h, 'hex')) || !u) throw new Gagal(401, 'Nama pengguna atau kata sandi salah.');
    if (u.blokir) throw new Gagal(403, 'Akun ini diblokir oleh pengelola.');
    return json(res, 200, ubah(() => { const o = db.users.find(o => o.id === u.id && !o.blokir); if (!o) throw new Gagal(403, 'Akun ini tidak bisa dipakai.'); mulaiSesi(req, res, o); return proses(db, o, 'GET', 'aku'); }));
  }
  if (req.method === 'POST' && jalur === 'keluar') { const k = kue(req); if (k) ubah(() => { delete db.sesi[sidik(k)]; }); pasangKue(req, res, '', 0); return json(res, 200, {}); }
  const saya = siapa(req), dB = bersama.proses(saya, req.method, jalur, Object.fromEntries(url.searchParams), b); if (dB) return json(res, 200, dB);
  if (req.method === 'POST') batasi('p:' + (aku?.id || ip(req)), 300, 6e5);
  const kerja = () => { const d = proses(db, siapa(req), req.method, jalur, Object.fromEntries(url.searchParams), b); for (const id of d.hapus || []) delete db.berkas[id]; return d; };
  muat(); const d = req.method !== 'GET' || jalur === 'notif' ? ubah(kerja) : kerja();
  if (jalur === 'aku' && d.aku) Object.assign(d.aku, bersama.jumlah(saya));
  if (d.hapus) { buang(d.hapus); delete d.hapus; }
  json(res, 200, d);
}

async function berkas(req, res, id) {
  muat();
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

// ---------- model pemisah vokal: diunduh sekali ke folder data, lalu disajikan dari situs ini ----------
const HF = process.env.ASAL_MODEL || 'https://huggingface.co/', S2 = 'csukuangfj/sherpa-onnx-spleeter-2stems-fp16/resolve/main/', S4 = 'Best-Practice/spleeter-4stems-onnx/resolve/main/';
const MODEL = {
  'vokal.onnx': [S2 + 'vocals.fp16.onnx', 19681017, '24cef84aedcd1fe87c0b743ef3370ad34dc1fabf6c9014d6128a75a538c7b668'],
  'musik.onnx': [S2 + 'accompaniment.fp16.onnx', 19681024, 'd14cea55793cc531a5875f5f4da08207d1c5ab9292e8e0099a104eecb014fcc0'],
  '4-vokal.onnx': [S4 + 'vocals.fp16.onnx', 19714141, 'db47148ab1c52709ce694893f532c91abfe3edc4d46238939570e036a22878ca'],
  '4-drum.onnx': [S4 + 'drums.fp16.onnx', 19714140, '7ae4002e5633634674f74dc3356d5875b0da894d59ce0f60e844bb8f9cb8aa92'],
  '4-bas.onnx': [S4 + 'bass.fp16.onnx', 19714139, 'ba4c4949a27222492cca49859901a873b4b71461dc48c7c5a51f93d31eb11f55'],
  '4-lain.onnx': [S4 + 'other.fp16.onnx', 19714140, '3cc59116cb7195946ab9596d8ca25984d09c0f8a70db8cf85d063132f97bc61d'],
  '6-semua.onnx': ['Kani95/htdemucs-6s-ort/resolve/main/htdemucs_6s.onnx', 114562080, '35cb61d4d35173ff1d16df7393f41f05651ffdfe13d3c10e06abc26708bd6933'],
};
const unduhan = new Map();
async function siapkanModel(nama) {
  const [asal, besar, sidik] = MODEL[nama], ke = path.join(DATA, 'model', nama), ada = await stat(ke).catch(() => null); if (ada?.size === besar) return ke;
  if (!unduhan.has(nama)) unduhan.set(nama, (async () => {
    const r = await fetch(HF + asal, { signal: AbortSignal.timeout(18e4) }); if (!r.ok) throw new Error('model ' + r.status);
    const isi = Buffer.from(await r.arrayBuffer()); if (createHash('sha256').update(isi).digest('hex') !== sidik) throw new Error('model ' + nama + ' tidak cocok');
    await mkdir(path.dirname(ke), { recursive: true }); const smt = ke + '.' + process.pid; await writeFile(smt, isi); await rename(smt, ke); return ke; // tiap proses menulis filenya sendiri
  })().finally(() => unduhan.delete(nama)));
  return unduhan.get(nama);
}
async function model(req, res, nama) {
  if (!Object.hasOwn(MODEL, nama)) return res.writeHead(404).end();
  let file; try { file = await siapkanModel(nama); } catch (e) { console.error(e); return res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Model belum bisa diambil'); }
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': MODEL[nama][1], 'Cache-Control': 'public, max-age=31536000, immutable' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

export const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Permissions-Policy', 'microphone=(self), midi=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  // Halaman terisolasi supaya pemisah vokal boleh memakai beberapa inti prosesor sekaligus
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp'); res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (url.pathname.startsWith('/berkas/')) return await berkas(req, res, url.pathname.slice(8));
    if (url.pathname.startsWith('/model/')) return await model(req, res, url.pathname.slice(7));
    if (url.pathname === '/admin') return res.writeHead(301, { Location: '/admin/' }).end();
    if (url.pathname.startsWith('/admin/')) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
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
  sql.prepare('DELETE FROM batas WHERE sampai < ?').run(Date.now()); bersama.bersihkan(); muat(); const usang = [];
  const cari = () => { const pakai = new Set([...db.posts.flatMap(p => [p.audio, p.proyek, p.sampul]), ...db.users.map(u => u.foto)]); return Object.entries(db.berkas).filter(([id, f]) => !pakai.has(id) && Date.now() - f.t > HARI).map(([id]) => id); };
  if (cari().length) ubah(() => { for (const id of cari()) { delete db.berkas[id]; usang.push(id); } });
  buang(usang);
}, 36e5).unref();

if (process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 3100;
  server.listen(port, () => console.log('Aan Musik jalan di http://localhost:' + port));
}
