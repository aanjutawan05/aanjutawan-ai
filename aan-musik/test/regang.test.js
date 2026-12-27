import test from 'node:test';
import assert from 'node:assert/strict';
import { tebakTempo, ubahTempo } from '../public/regang.js';
import { deteksi } from '../public/nada.js';
import { nilaiOto } from '../public/mesin.js';
import { rapikan } from '../public/pola.js';
import { padMidi } from '../public/midi.js';
const SR = 44100, nada = (f, d) => Float32Array.from({ length: SR * d }, (_, i) => [1, 2, 3].reduce((s, h) => s + Math.sin(2 * Math.PI * f * h * i / SR) / h * .3, 0)), tinggi = x => { const f = deteksi(x, SR).f0.filter(Boolean).sort((a, b) => a - b); return f[f.length >> 1]; }, keras = x => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
const klik = (bpm, d) => { const x = new Float32Array(SR * d); for (let t = 0; t < d; t += 60 / bpm) for (let i = 0; i < 2000 && t * SR + i < x.length; i++) x[Math.round(t * SR) + i] += Math.sin(i * .05) * Math.exp(-i / 300); return x; };

test('tempo berubah, nada tetap; nada berubah, panjang tetap', () => {
  const x = nada(220, 2);
  for (const laju of [.5, .8, 1.25, 2]) { const [y, z] = ubahTempo([x, x], SR, { laju }); assert.equal(y.length, z.length); assert.ok(Math.abs(y.length - x.length / laju) < 3); assert.ok(Math.abs(tinggi(y) - 220) < 1.5, `${laju}: ${tinggi(y)}`); assert.ok(Math.abs(keras(y) / keras(x) - 1) < .08, 'keras ' + keras(y) / keras(x)); }
  const [n] = ubahTempo([x], SR, { semi: 7 }); assert.ok(Math.abs(n.length - x.length) < 5); assert.ok(Math.abs(tinggi(n) - 220 * 2 ** (7 / 12)) < 3, tinggi(n));
  assert.deepEqual(ubahTempo([x], SR, {})[0], x);
});
test('ketukan tetap di tempatnya setelah tempo diubah, dan temponya tertebak', () => {
  for (const b of [84, 120, 142]) assert.ok(Math.abs(tebakTempo(klik(b, 12), SR) - b) <= 1, `${b}: ${tebakTempo(klik(b, 12), SR)}`);
  const y = ubahTempo([klik(120, 12)], SR, { laju: 100 / 120 })[0]; assert.ok(Math.abs(tebakTempo(y, SR) - 100) <= 1); assert.equal(tebakTempo(new Float32Array(1000), SR), null);
  for (let k = 1; k < 18; k++) { const p = Math.round(k * .6 * SR); let m = 0, d = 0; for (let i = p - 2600; i < p + 2600; i++) if (Math.abs(y[i]) > m) { m = Math.abs(y[i]); d = i - p; } assert.ok(Math.abs(d) < 1100, `ketukan ${k} meleset ${d}`); }
});
test('garis otomatis, klip berubah tempo, dan pad MIDI', () => {
  const T = [[4, 0], [8, 1], [8, .5]]; assert.deepEqual([0, 4, 6, 8, 99].map(b => nilaiOto(T, b)), [0, 0, .5, .5, .5]);
  const p = rapikan({ tracks: [{ type: 'audio', auto: { vol: [[8, 5], [0, -1], 'x'], jahat: [[0, 1]], pan: [] }, clips: [{ buf: 'abc12345', awal: 'abc99999', laju: 99, semi: 3.4 }] }] }).tracks[0];
  assert.deepEqual(p.auto, { vol: [[0, 0], [8, 1]] }); assert.equal(p.clips[0].laju, 4); assert.equal(p.clips[0].semi, 3); assert.equal(padMidi(36, []), 'kick'); assert.equal(padMidi(60, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']), 'a');
});
