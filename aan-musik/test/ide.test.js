import test from 'node:test';
import assert from 'node:assert/strict';
import { GENRE_IDE, SUASANA, buatIde, kelasTangga } from '../public/ide.js';
import { rapikan } from '../public/pola.js';
import { catatan, crc, periksa, zip } from '../public/rilis.js';
import { bagian, bukaKemas, kemas } from '../public/kolab.js';
import { sama } from '../public/gabung.js';
test('ide lagu: sah di semua genre dan suasana, nadanya di tangga nada, bisa diulang dengan benih sama', () => {
  for (const g in GENRE_IDE) for (const s in SUASANA) for (let b = 1; b < 6; b++) {
    const p = buatIde(g, s, b * 977), T = kelasTangga(p), ket = `${g} ${s} ${b}`; assert.equal(p.tracks.length, 5, ket); assert.ok(p.bpm >= GENRE_IDE[g].bpm[0] && p.bpm <= GENRE_IDE[g].bpm[1], ket);
    for (const t of p.tracks) { assert.ok(t.clips.length, ket); let akhir = 0; for (const c of [...t.clips].sort((a, b) => a.start - b.start)) { assert.ok(c.start >= akhir - 1e-9, ket + ' klip bertumpuk'); akhir = c.start + c.len; assert.ok(akhir <= 96); for (const n of c.notes || []) { assert.ok(T.includes(n.n % 12), `${ket} nada ${n.n} di ${t.name}`); assert.ok(n.n > 24 && n.n < 97 && n.t < c.pl && n.d > 0, ket); } for (const h of Object.values(c.hits || {})) assert.ok(h.every(x => x < c.pl * 4), ket); } }
    const q = buatIde(g, s, b * 977); assert.deepEqual(q.tracks.map(t => t.clips.map(c => c.notes || c.hits)), p.tracks.map(t => t.clips.map(c => c.notes || c.hits)));
  }
  assert.notDeepEqual(buatIde('pop', 'ceria', 1).tracks[4].clips[0].notes, buatIde('pop', 'ceria', 2).tracks[4].clips[0].notes);
});
test('bagian yang dibagi stabil, id tetap, id kembar diganti', () => { const p = buatIde('koplo', 'semangat', 3), a = bagian(p); p.tracks[0].solo = true; assert.ok(sama(a, bagian(p))); assert.ok(sama(a, bagian(a))); assert.deepEqual(a.tracks.map(t => t.id), p.tracks.map(t => t.id)); const k = rapikan({ tracks: [{ id: 'abcd' }, { id: 'abcd' }, { id: '<b>' }] }, true).tracks.map(t => t.id); assert.equal(k[0], 'abcd'); assert.equal(new Set(k).size, 3); assert.notEqual(k[2], '<b>'); });
test('rekaman kolaborasi bolak-balik tanpa berubah, file rusak ditolak', async () => { const x = [0, 1].map(c => Int16Array.from({ length: 5000 }, (_, i) => i % 7 ? Math.sin(i * .05 + c) * 32767 : i % 2 ? 32767 : -32768)), b = await (await kemas(44100, x)).arrayBuffer(), y = await bukaKemas(b); assert.equal(y.sr, 44100); assert.deepEqual(y.kanal, x); await assert.rejects(bukaKemas(b.slice(0, 200))); await assert.rejects(bukaKemas(new ArrayBuffer(40))); });
test('ZIP sah dan catatan rilis lengkap', async () => { const t = new TextEncoder().encode('123456789'); assert.equal(crc(t), 0xcbf43926); const z = new DataView(await zip([['é.txt', t], ['b', t]]).arrayBuffer()), n = z.byteLength; assert.equal(z.getUint32(0, true), 0x04034b50); assert.equal(z.getUint32(n - 22, true), 0x06054b50); assert.equal(z.getUint32(z.getUint32(n - 6, true), true), 0x02014b50);
  assert.match(catatan({ judul: 'X', artis: 'Y', penulis: 'Z', genre: 'Pop', bahasa: 'Jawa' }, { bpm: 90, kunci: 'C', dur: 125 }), /Durasi {9}: 2:05/); assert.ok(periksa({ dur: 40, sampul: 1, d: { judul: 'a', artis: 'b', penulis: 'c', hak: true } }).every(x => x[0])); assert.equal(periksa({ dur: 20, d: {} }).filter(x => x[0]).length, 0); });
