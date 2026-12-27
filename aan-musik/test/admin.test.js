import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.NODE_ENV = 'test';
const data = process.env.DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'aan-admin-')), KODE = path.join(data, 'kode-admin.txt');
const { server } = await import('../server.js');
let u;
before(async () => { await new Promise(r => server.listen(0, r)); u = `http://localhost:${server.address().port}`; });
after(() => { server.close(); server.closeAllConnections(); setTimeout(() => rmSync(data, { recursive: true, force: true }), 400); });
const orang = () => { const kue = {}; return async (m, j, b) => { const r = await fetch(`${u}/api/${j}`, { method: m, headers: { 'X-Aan': '1', cookie: Object.entries(kue).map(k => k.join('=')).join('; ') }, body: b && !(b instanceof Uint8Array) ? JSON.stringify(b) : b }); const s = r.headers.get('set-cookie'); if (s) { const [k, v] = s.split(';')[0].split('='); kue[k] = v; if (k === 'aan_admin') assert.match(s, /Path=\/api\/admin; HttpOnly; SameSite=Strict/); } return { s: r.status, d: await r.json() }; }; };
const MP3 = Uint8Array.from({ length: 1000 }, (_, i) => i ? (i === 1 ? 0xfb : i % 250) : 0xff);

test('panel admin terpisah dari akun musik', async () => {
  const bos = orang(), sari = orang(), budi = orang(), tamu = orang();
  await sari('POST', 'daftar', { nama: 'sari', sandi: 'rahasia123' }); await budi('POST', 'daftar', { nama: 'budi', sandi: 'rahasia123' });
  // Akun musik pertama bukan admin, dan tidak bisa menyentuh panel
  for (const [m, j] of [['GET', 'ringkas'], ['GET', 'pengguna'], ['GET', 'lagu'], ['GET', 'komentar'], ['GET', 'catatan'], ['GET', 'setelan'], ['PATCH', 'setelan'], ['DELETE', 'pengguna/x'], ['POST', 'pengguna/x/sandi'], ['POST', 'sandi']]) for (const o of [sari, tamu]) assert.equal((await o(m, 'admin/' + j, m === 'GET' ? undefined : {})).s, 401, j);
  assert.deepEqual((await tamu('GET', 'admin/status')).d, { siap: false, nama: null });
  const kode = readFileSync(KODE, 'utf8').trim(), isi = { nama: 'pengelola', sandi: 'sandi-admin-kuat' };
  assert.equal((await tamu('POST', 'admin/siap', { ...isi, kode: 'salah' })).s, 403); assert.equal((await bos('POST', 'admin/siap', { ...isi, kode, sandi: 'pendek' })).s, 400);
  assert.equal((await bos('POST', 'admin/siap', { ...isi, kode })).s, 200); assert.equal(existsSync(KODE), false); assert.equal((await tamu('POST', 'admin/siap', { ...isi, kode })).s, 409);
  assert.equal((await tamu('POST', 'masuk', isi)).s, 401, 'akun admin tidak berlaku di aplikasi musik'); assert.equal((await tamu('POST', 'admin/masuk', { nama: 'sari', sandi: 'rahasia123' })).s, 401);

  const audio = (await sari('POST', 'unggah', MP3)).d.id, p = (await sari('POST', 'post', { judul: 'Lagu Sari', audio })).d;
  await budi('POST', `post/${p.id}/komentar`, { isi: 'kasar' }); await budi('POST', `post/${p.id}/suka`); await sari('POST', 'post/bawaan-koplo/komentar', { isi: 'bagus' });
  assert.equal((await sari('DELETE', 'post/bawaan-koplo')).s, 403);
  const r = (await bos('GET', 'admin/ringkas?geser=-420')).d; assert.equal(r.pengguna.total, 2); assert.equal(r.pengguna.deret.at(-1), 2); assert.equal(r.lagu.total, 1); assert.equal(r.ruang, 1000);
  const d = (await bos('GET', 'admin/pengguna?urut=nama&arah=naik')).d; assert.deepEqual(d.baris.map(x => x.nama), ['budi', 'sari']); assert.doesNotMatch(JSON.stringify(d), /sandi/); const [ub, us] = d.baris;
  const k = (await bos('GET', 'admin/komentar?q=kasar')).d; assert.equal(k.total, 1); assert.equal((await bos('DELETE', 'admin/komentar/' + k.baris[0].id)).s, 200);

  assert.equal((await bos('POST', `admin/pengguna/${ub.id}/blokir`, { blokir: true })).d.blokir, true); assert.equal((await budi('GET', 'aku')).d.aku, null); assert.equal((await budi('POST', 'masuk', { nama: 'budi', sandi: 'rahasia123' })).s, 403);
  await bos('POST', `admin/pengguna/${ub.id}/blokir`, { blokir: false }); const baru = (await bos('POST', `admin/pengguna/${ub.id}/sandi`, {})).d.sandi;
  assert.equal((await budi('POST', 'masuk', { nama: 'budi', sandi: 'rahasia123' })).s, 401); assert.equal((await budi('POST', 'masuk', { nama: 'budi', sandi: baru })).s, 200);
  assert.equal((await bos('DELETE', 'admin/pengguna/resmi')).s, 400);

  assert.equal((await bos('DELETE', 'admin/pengguna/' + us.id)).s, 200); assert.equal((await fetch(`${u}/berkas/${audio}`)).status, 404); assert.equal((await sari('GET', 'aku')).d.aku, null); assert.equal((await tamu('GET', 'post/' + p.id)).s, 404); assert.equal((await tamu('GET', 'post/bawaan-koplo')).d.komentar.length, 0);
  await new Promise(r => setTimeout(r, 50)); assert.equal(readdirSync(path.join(data, 'berkas')).length, 0);
  assert.equal((await bos('PATCH', 'admin/setelan', { daftar: false })).d.daftar, false); assert.equal((await tamu('POST', 'daftar', { nama: 'baru', sandi: 'rahasia123' })).s, 403);

  const lain = orang(); await lain('POST', 'admin/masuk', isi); assert.equal((await bos('POST', 'admin/sandi', { lama: 'salah', baru: 'sandi-admin-dua' })).s, 400); assert.equal((await bos('POST', 'admin/sandi', { lama: isi.sandi, baru: 'sandi-admin-dua' })).s, 200);
  assert.equal((await lain('GET', 'admin/ringkas')).s, 401, 'perangkat lain keluar'); assert.equal((await bos('GET', 'admin/ringkas')).s, 200);
  assert.ok((await bos('GET', 'admin/catatan')).d.baris.some(c => c.aksi === 'Menghapus pengguna' && c.sasaran === '@sari')); await bos('POST', 'admin/keluar'); assert.equal((await bos('GET', 'admin/ringkas')).s, 401);
  const h = await fetch(u + '/admin'); assert.ok(h.url.endsWith('/admin/')); assert.match(h.headers.get('x-robots-tag'), /noindex/); assert.match(await h.text(), /Admin Aan Musik/);
});
