import test from 'node:test';
import assert from 'node:assert/strict';
import { barisLirik, pasangWaktu, tanpaWaktu, tulisWaktu } from '../public/lirik.js';
import { akorKeKlip, alami, bentuk, geserNot, notKeKlip, rapiNot } from '../public/olah.js';
import { buatProyek, rapikan } from '../public/pola.js';
test('lirik: tanda waktu, bagi rata, dan pembersihan', () => {
  assert.equal(tulisWaktu(72.46), '[1:12.5]'); assert.equal(tulisWaktu(59.99), '[1:00.0]'); assert.equal(tulisWaktu(3), '[0:03.0]'); assert.equal(tanpaWaktu('[0:03.0] halo\n[Reff]\nhai'), 'halo\n[Reff]\nhai');
  assert.deepEqual(barisLirik('[0:05.5] dua\n\n[Reff]\n[0:01] satu', 60), [{ t: 1, isi: 'satu' }, { t: 5.5, isi: 'dua' }]); const r = barisLirik('a\nb', 10); assert.ok(r[0].t < r[1].t && r[1].t < 10); assert.deepEqual(barisLirik('', 5), []); assert.equal(pasangWaktu('[0:09.0] a\n\n[Reff]\nb\nc', [1, 2]), '[0:01.0] a\n\n[Reff]\n[0:02.0] b\nc');
});
test('not: rapikan, geser di tangga nada, bentuk pola, alami', () => {
  const c = () => ({ pl: 4, len: 4, off: 0, notes: [{ t: .1, d: .5, n: 60, v: .8 }, { t: 3.95, d: .3, n: 64, v: .8 }] }); let k = c(); rapiNot(k, .25, 1); assert.deepEqual(k.notes.map(n => n.t), [0, 0]); k = c(); rapiNot(k, .25, .5); assert.ok(Math.abs(k.notes[0].t - .05) < 1e-9);
  geserNot(k = c(), 1, { key: 0, scale: 'mayor' }); assert.deepEqual(k.notes.map(n => n.n), [62, 65]); geserNot(k, -1, { key: 0, scale: 'mayor' }); assert.deepEqual(k.notes.map(n => n.n), [60, 64]); bentuk(k = c(), 'lambat'); assert.deepEqual([k.pl, k.len, k.notes[0].t], [8, 8, .2]);
  const d = { pl: 4, len: 8, hits: { kick: [0, 4], hat: [15] } }; bentuk(d, 'balik'); assert.deepEqual(d.hits, { kick: [11, 15], hat: [0] }); bentuk(d, 'cepat'); assert.deepEqual([d.pl, d.len, d.hits.kick], [2, 8, [5, 7]]); alami(k = c()); assert.ok(k.notes.every(n => n.t >= 0 && n.t < 4 && n.v <= 1));
});
test('senandung dan akor menjadi klip di posisi yang benar', () => {
  const k = notKeKlip([{ t: 0, d: .5, n: 60, v: .8 }, { t: 1, d: .5, n: 62, v: .7 }, { t: 20, d: 1, n: 64, v: .7 }], .5, 6); assert.equal(k.length, 2); assert.equal(k[0].start, 4); assert.deepEqual(k[0].notes.map(n => [n.t, n.d]), [[2, 1], [4, 1]]); assert.equal(k[1].start + k[1].notes[0].t, 46);
  const a = akorKeKlip([[0, false], [0, false], [9, true], null, [5, false], [5, false], [5, false], [5, false], [7, false]], 2, 8); assert.deepEqual(a.map(x => x.start), [8, 24]); assert.deepEqual(a[0].notes.map(n => [n.t, n.n % 12]), [[0, 0], [0, 4], [0, 7], [4, 9], [4, 0], [4, 4], [8, 5], [8, 9], [8, 0]]);
});
test('fade, balik, dan acuan selamat saat disimpan', () => { const p = buatProyek('x'); p.mtarget = -9; p.master = 'acuan'; p.tracks = [{ type: 'audio', clips: [{ buf: 'aabcdef12', start: 0, off: 1, dur: 2, fi: .5, fo: 1, balik: true }, { buf: 'aabcdef12', start: 0, off: 0, dur: 2 }] }]; const r = rapikan(structuredClone(p)), [c, d] = r.tracks[0].clips; assert.deepEqual([c.fi, c.fo, c.balik, r.mtarget, r.master], [.5, 1, true, -9, 'acuan']); assert.ok(!('balik' in d)); });
