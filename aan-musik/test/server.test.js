import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.NODE_ENV = 'test';
const data = process.env.DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'aan-tes-'));
process.env.ASAL_MODEL = 'http://localhost:9/';
const { server } = await import('../server.js');
let u;
before(async () => { await new Promise(r => server.listen(0, r)); u = `http://localhost:${server.address().port}`; });
after(() => { server.close(); server.closeAllConnections(); setTimeout(() => rmSync(data, { recursive: true, force: true }), 400); });

const orang = () => { let kue = ''; return async (m, j, b, h = {}) => { const r = await fetch(`${u}/api/${j}`, { method: m, headers: { 'X-Aan': '1', cookie: kue, ...h }, body: b && !(b instanceof Uint8Array) ? JSON.stringify(b) : b }); const s = r.headers.get('set-cookie'); if (s) { assert.match(s, /HttpOnly; SameSite=Lax/); kue = s.split(';')[0]; } return { s: r.status, d: await r.json() }; }; };
const MP3 = Uint8Array.from({ length: 1000 }, (_, i) => i ? (i === 1 ? 0xfb : i % 250) : 0xff);

test('hanya isi folder public yang disajikan', async () => {
  assert.match(await (await fetch(u + '/')).text(), /Aan Musik/);
  for (const p of ['/..%2fserver.js', '/%2e%2e%2fpackage.json', '/tidak-ada', '/%', '/berkas/..%2fdb.json', '/berkas/constructor']) assert.equal((await fetch(u + p)).status, 404, p);
});
test('model pemisah vokal: hanya nama yang dikenal, gagal unduh tidak merusak', async () => {
  for (const p of ['x.onnx', '..%2faan-musik.db', 'constructor']) assert.equal((await fetch(u + '/model/' + p)).status, 404, p);
  assert.equal((await fetch(u + '/model/vokal.onnx')).status, 502); const h = (await fetch(u + '/')).headers; assert.match(h.get('content-security-policy'), /wasm-unsafe-eval/); assert.equal(h.get('cross-origin-embedder-policy'), 'require-corp');
});
test('alur lengkap: daftar, terbit, suka, komentar, ikut, fork, hapus', async () => {
  const a = orang(), b = orang(), tamu = orang();
  assert.equal((await a('POST', 'daftar', { nama: 'Budi', sandi: 'rahasia123' })).s, 200);
  const rb = await b('POST', 'daftar', { nama: 'sari', sandi: 'rahasia456' }); assert.equal(rb.s, 200);
  assert.doesNotMatch(JSON.stringify(rb.d), /sandi/);
  assert.equal((await tamu('POST', 'daftar', { nama: 'budi', sandi: 'rahasia123' })).s, 409); assert.equal((await tamu('POST', 'daftar', { nama: 'x', sandi: 'rahasia123' })).s, 400); assert.equal((await tamu('POST', 'daftar', { nama: 'cukup', sandi: 'pendek' })).s, 400);
  assert.equal((await tamu('POST', 'masuk', { nama: 'budi', sandi: 'salah' })).s, 401); assert.equal((await tamu('POST', 'masuk', { nama: 'aanmusik', sandi: '' })).s, 401);
  assert.equal((await tamu('POST', 'unggah', MP3)).s, 401); assert.equal((await b('POST', 'unggah', new TextEncoder().encode('<html>'))).s, 415);
  const audio = (await b('POST', 'unggah', MP3)).d.id, proyek = (await b('POST', 'unggah', new TextEncoder().encode('{"jenis":"aan-musik"}'))).d.id;
  assert.equal((await a('POST', 'post', { judul: 'Curian', audio })).s, 400, 'file milik orang lain');
  const p = (await b('POST', 'post', { judul: 'Lagu Sari', audio, proyek, fork: true, genre: 'Dangdut', dur: 12, puncak: [.5, 9] })).d; assert.deepEqual(p.puncak, [.5, 1]);
  assert.deepEqual((await a('POST', `post/${p.id}/suka`)).d, { suka: 1, disukai: true }); assert.equal((await tamu('POST', `post/${p.id}/suka`)).s, 401);
  await a('POST', `post/${p.id}/komentar`, { isi: 'Mantap <b>' }); await a('POST', 'profil/sari/ikut');
  const au = (await a('POST', 'unggah', MP3)).d.id, f = (await a('POST', 'post', { judul: 'Remix', audio: au, dari: p.id })).d; assert.equal(f.dari.oleh, 'sari');
  assert.deepEqual((await b('GET', 'notif')).d.notif.map(n => n.jenis), ['fork', 'ikut', 'komentar', 'suka']); assert.equal((await b('GET', 'aku')).d.aku.notif, 0);
  assert.deepEqual((await a('GET', 'feed?jenis=mengikuti')).d.posts.map(x => x.judul).sort(), ['Lagu Sari', 'Remix']);
  assert.equal((await tamu('GET', 'feed?q=sari')).d.orang[0].nama, 'sari');
  assert.equal((await b('DELETE', 'post/' + f.id)).s, 403);
  const r = await fetch(`${u}/berkas/${audio}`, { headers: { range: 'bytes=10-19' } }); assert.equal(r.status, 206); assert.equal((await r.arrayBuffer()).byteLength, 10); assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await b('DELETE', 'post/' + p.id)).s, 200); assert.equal((await fetch(`${u}/berkas/${audio}`)).status, 404); assert.equal((await tamu('GET', 'post/' + f.id)).d.post.dari.judul, 'lagu yang sudah dihapus');
  await b('POST', 'keluar'); assert.equal((await b('GET', 'aku')).d.aku, null);
});
test('permintaan dari situs lain dan percobaan sandi berulang ditahan', async () => {
  const r = await fetch(u + '/api/keluar', { method: 'POST' }); assert.equal(r.status, 403);
  const t = orang(); let s; for (let i = 0; i < 17; i++) s = (await t('POST', 'masuk', { nama: 'sari', sandi: 'x' + i })).s; assert.equal(s, 429);
});
