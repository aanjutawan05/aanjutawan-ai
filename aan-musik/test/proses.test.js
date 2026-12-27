// Hosting menjalankan beberapa proses sekaligus: tidak boleh ada data yang hilang
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('tiga proses menulis bersamaan tanpa kehilangan data', async () => {
  const data = mkdtempSync(path.join(os.tmpdir(), 'aan-proses-')), anak = [];
  try {
    const alamat = await Promise.all([0, 1, 2].map(i => new Promise((ok, no) => {
      const port = 34100 + process.pid % 1000 * 3 + i, p = spawn(process.execPath, ['server.js'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, NODE_ENV: 'production', DATA_DIR: data, PORT: port }, stdio: ['ignore', 'pipe', 'pipe'] });
      anak.push(p); p.stdout.on('data', () => ok(`http://localhost:${port}/api/`)); p.on('exit', c => no(new Error('berhenti ' + c)));
    })));
    const minta = async (i, m, j, b, cookie = '') => { const r = await fetch(alamat[i % 3] + j, { method: m, headers: { 'X-Aan': '1', cookie }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json(), kue: r.headers.get('set-cookie')?.split(';')[0] }; };
    const lagu = (await minta(0, 'GET', 'feed')).d.posts[0].id;
    const orang = await Promise.all(Array.from({ length: 24 }, (_, i) => minta(i, 'POST', 'daftar', { nama: 'orang' + i, sandi: 'rahasia123' })));
    assert.deepEqual(orang.map(o => o.s), Array(24).fill(200)); 
    const kode = readFileSync(path.join(data, 'kode-admin.txt'), 'utf8').trim(), siap = await Promise.all([0, 1, 2].map(i => minta(i, 'POST', 'admin/siap', { kode, nama: 'bos' + i, sandi: 'sandi-panjang' })));
    assert.equal(siap.filter(x => x.s === 200).length, 1, 'admin hanya satu');
    // Sesi yang dibuat di satu proses berlaku di proses lain
    const h = await Promise.all(orang.flatMap((o, i) => [minta(i + 1, 'POST', `post/${lagu}/suka`, {}, o.kue), minta(i + 2, 'POST', `post/${lagu}/komentar`, { isi: 'hai ' + i }, o.kue)]));
    assert.ok(h.every(x => x.s === 200));
    for (const i of [0, 1, 2]) { const p = (await minta(i, 'GET', 'post/' + lagu)).d; assert.equal(p.post.suka, 24); assert.equal(p.komentar.length, 24); }
    const salah = await Promise.all(Array.from({ length: 20 }, (_, i) => minta(i, 'POST', 'masuk', { nama: 'orang1', sandi: 'x' }))); assert.equal(salah.filter(x => x.s === 429).length, 20 - 15, 'batas percobaan dihitung bersama');
  } finally { for (const p of anak) { p.removeAllListeners('exit'); p.kill(); } await new Promise(r => setTimeout(r, 300)); rmSync(data, { recursive: true, force: true }); }
});
