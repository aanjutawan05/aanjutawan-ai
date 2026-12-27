import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gabung, sama, tuang } from '../public/gabung.js';
process.env.NODE_ENV = 'test'; const data = process.env.DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'aan-tes-'));
const { server } = await import('../server.js'); let u;
before(async () => { await new Promise(r => server.listen(0, r)); u = `http://localhost:${server.address().port}`; });
after(() => { server.close(); server.closeAllConnections(); setTimeout(() => rmSync(data, { recursive: true, force: true }), 400); });
const orang = async nama => { let kue = ''; const f = async (m, j, b) => { const r = await fetch(`${u}/api/${j}`, { method: m, headers: { 'X-Aan': '1', cookie: kue }, body: b && !(b instanceof Uint8Array) ? JSON.stringify(b) : b }); kue = r.headers.get('set-cookie')?.split(';')[0] || kue; const t = r.headers.get('content-type'); return { s: r.status, d: t?.includes('json') ? await r.json() : new Uint8Array(await r.arrayBuffer()) }; }; if (nama) assert.equal((await f('POST', 'daftar', { nama, sandi: 'rahasia123' })).s, 200); return f; };
const suara = new Uint8Array(100).fill(7); suara.set(new TextEncoder().encode('AAN1'));

test('gabung tiga arah: perubahan dua orang sama-sama selamat', () => {
  const D = { bpm: 100, name: 'a', tracks: [{ id: 't1', vol: .8, clips: [{ id: 'k1', start: 0 }, { id: 'k2', start: 4 }] }, { id: 't2', vol: .5, clips: [] }] }, c = () => structuredClone(D), A = c(), B = c();
  A.bpm = 120; A.tracks[0].clips[0].start = 2; A.tracks[0].clips.push({ id: 'k3', start: 8 }); B.name = 'b'; B.tracks[0].vol = .3; B.tracks[0].clips = [B.tracks[0].clips[0]]; B.tracks.push({ id: 't3', clips: [] }); B.tracks.splice(1, 1);
  const h = { bpm: 120, name: 'b', tracks: [{ id: 't1', vol: .3, clips: [{ id: 'k1', start: 2 }, { id: 'k3', start: 8 }] }, { id: 't3', clips: [] }] }; assert.deepEqual(gabung(D, A, B), h); assert.deepEqual(gabung(D, B, A), h);
  const X = c(), Y = c(); X.tracks[1].vol = .9; Y.tracks.splice(1, 1); assert.equal(gabung(D, X, Y).tracks.length, 2, 'track yang sedang diubah tidak ikut terhapus'); X.bpm = 90; Y.bpm = 80; assert.equal(gabung(D, X, Y).bpm, 90);
  assert.ok(sama({ a: 1, b: undefined }, { a: 1 })); const kosong = { tracks: [] }; assert.deepEqual(gabung(kosong, { tracks: [{ id: 'a' }] }, { tracks: [{ id: 'b' }] }).tracks.map(x => x.id).sort(), ['a', 'b']);
  const P = c(), t = P.tracks[0]; t.solo = true; tuang(P, h, ['solo']); assert.equal(P.tracks[0], t); assert.equal(t.vol, .3); assert.equal(t.solo, true); assert.equal(P.tracks.length, 2);
});
test('pesan: hanya dua orang itu yang bisa membaca, jumlah belum dibaca, blokir', async () => {
  const a = await orang('ani'), b = await orang('beni'), c = await orang('cici'), tamu = await orang();
  assert.equal((await tamu('GET', 'pesan')).s, 401); assert.equal((await tamu('POST', 'pesan/ani', { isi: 'x' })).s, 401); assert.equal((await a('POST', 'pesan/ani', { isi: 'x' })).s, 400); assert.equal((await a('POST', 'pesan/aanmusik', { isi: 'x' })).s, 404); assert.equal((await a('POST', 'pesan/beni', { isi: '  ' })).s, 400);
  const p = await a('POST', 'pesan/beni', { isi: 'Halo <b>' }); assert.equal(p.s, 200); assert.equal((await b('GET', 'aku')).d.aku.pesan, 1); assert.equal((await a('GET', 'pesan/beni')).d.dibaca, 0);
  const l = (await b('GET', 'pesan')).d.obrolan; assert.equal(l.length, 1); assert.equal(l[0].orang.nama, 'ani'); assert.equal(l[0].baru, 1); assert.deepEqual((await b('GET', 'pesan/ani')).d.pesan.map(x => [x.isi, x.saya]), [['Halo <b>', false]]); assert.equal((await b('GET', 'aku')).d.aku.pesan, 0); assert.equal((await a('GET', 'pesan/beni')).d.dibaca, p.d.id);
  assert.deepEqual((await c('GET', 'pesan')).d.obrolan, []); assert.deepEqual((await c('GET', 'pesan/ani')).d.pesan, []); assert.equal((await b('GET', `pesan/ani?sejak=${p.d.id}`)).d.pesan.length, 0);
  await b('POST', 'tolak/ani', { tolak: true }); assert.equal((await a('POST', 'pesan/beni', { isi: 'lagi' })).s, 403); assert.equal((await b('GET', 'pesan/ani')).d.diblokir, true); await b('POST', 'tolak/ani', { tolak: false }); assert.equal((await a('POST', 'pesan/beni', { isi: 'lagi' })).s, 200);
});
test('kolaborasi: undangan, versi, bentrok, rekaman hanya untuk anggota, akhiri', async () => {
  const a = await orang('dodi'), b = await orang('eka'), c = await orang('fani'), isi = { name: 'Bareng', tracks: [] };
  assert.equal((await a('POST', 'kolab', { isi: { tracks: 1 } })).s, 400); const { id } = (await a('POST', 'kolab', { isi })).d, K = 'kolab/' + id;
  for (const [m, j, d] of [['GET', K], ['PUT', K, { versi: 1, isi }], ['DELETE', K], ['POST', K + '/undang', { nama: 'eka' }], ['POST', K + '/terima'], ['POST', K + '/suara/abc123', suara], ['GET', K + '/suara/abc123']]) assert.equal((await c(m, j, d)).s, 404, m + j);
  assert.equal((await a('POST', K + '/undang', { nama: '@Eka' })).s, 200); assert.equal((await a('POST', K + '/undang', { nama: 'eka' })).s, 409); assert.equal((await b('GET', K)).s, 404, 'belum menerima'); assert.equal((await b('GET', 'aku')).d.aku.pesan, 1); assert.equal((await b('GET', 'pesan')).d.undangan[0].nama, 'Bareng');
  assert.equal((await b('POST', K + '/terima')).s, 200); assert.equal((await b('GET', 'kolab')).d.kolab[0].orang, 2);
  assert.equal((await a('PUT', K, { versi: 1, isi: { ...isi, bpm: 120 } })).d.versi, 2); const x = (await b('PUT', K, { versi: 1, isi })).d; assert.equal(x.bentrok, true); assert.equal(x.isi.bpm, 120); assert.equal((await b('GET', K + '?versi=2&di=t1')).d.isi, undefined); assert.deepEqual((await a('GET', K + '?versi=1&di=')).d.anggota.map(o => [o.nama, o.aktif, o.di]), [['dodi', true, ''], ['eka', true, 't1']]);
  assert.equal((await a('POST', K + '/suara/abc123', new Uint8Array(100))).s, 415); assert.equal((await a('POST', K + '/suara/..', suara)).s, 400); assert.equal((await a('POST', K + '/suara/abc123', suara)).s, 200); assert.deepEqual((await b('GET', K + '/suara/abc123')).d, suara); assert.equal((await c('GET', K + '/suara/abc123')).s, 404); assert.equal((await b('GET', K + '/suara/abc999')).s, 404);
  assert.equal((await b('DELETE', K)).s, 403); assert.equal((await b('DELETE', K + '/anggota/dodi')).s, 403); assert.equal((await a('DELETE', K + '/anggota/dodi')).s, 400); assert.equal((await b('DELETE', K + '/anggota/eka')).s, 200); assert.equal((await b('GET', K + '/suara/abc123')).s, 404, 'sudah keluar');
  assert.equal(readdirSync(path.join(data, 'kolab')).length, 1); assert.equal((await a('DELETE', K)).s, 200); assert.equal((await a('GET', K)).s, 404); await new Promise(r => setTimeout(r, 100)); assert.equal(readdirSync(path.join(data, 'kolab')).length, 0);
});
