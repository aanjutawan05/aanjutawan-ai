import test from 'node:test';
import assert from 'node:assert/strict';
import { deteksi, luruskan, terdekat, TANGGA } from '../public/nada.js';
import { LOOP, TEMPLATE, laguContoh, rapikan } from '../public/pola.js';
import { akhirLagu, panjangKlip, jadwal } from '../public/mesin.js';

const SR = 44100, midi = f => 69 + 12 * Math.log2(f / 440);
const vokal = (f, d) => { let fase = 0; return Float32Array.from({ length: SR * d }, (_, i) => { fase += (typeof f === 'function' ? f(i / SR) : f) / SR; let s = 0; for (let h = 1; h < 9; h++) s += Math.sin(2 * Math.PI * h * fase) / h; return s * .25; }); };
const tengah = a => a.filter(Boolean).sort((x, y) => x - y)[a.filter(Boolean).length >> 1];

test('deteksi nada akurat di rentang vokal', () => {
  for (const f of [98, 165, 262, 440, 700]) assert.ok(Math.abs(midi(tengah(deteksi(vokal(f, .6), SR).f0)) - midi(f)) < .1, `${f} Hz`);
});
test('nada fals ditarik ke nada terdekat dan panjang tetap', () => {
  for (const f of [155, 227, 340]) {
    const x = vokal(f, 1), y = luruskan(x, SR, { kunci: 0 }), m = midi(tengah(deteksi(y, SR).f0));
    assert.equal(y.length, x.length); assert.ok(Math.abs(m - terdekat(midi(f), 0, TANGGA.mayor)) < .15, `${f} → ${m}`);
  }
});
test('geser nada satu oktaf dan suara senyap tetap aman', () => {
  const y = luruskan(vokal(220, 1), SR, { kuat: 0, geser: 12 }); assert.ok(Math.abs(midi(tengah(deteksi(y, SR).f0)) - midi(440)) < .15);
  assert.ok(luruskan(new Float32Array(SR), SR).every(v => v === 0));
});

// konteks audio tiruan yang hanya mencatat waktu mulai
const tiruan = () => { const mulai = [], par = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  const simpul = () => { const n = { connect: x => x, start: t => mulai.push(Math.round(t * 1e4) / 1e4), stop() {} }; for (const k of ['gain', 'frequency', 'detune', 'Q']) n[k] = par(); return n; };
  return { mulai, createGain: simpul, createBufferSource: simpul, createOscillator: simpul, createBiquadFilter: simpul, createWaveShaper: simpul, createBuffer: (c, n) => ({ duration: n / SR, copyToChannel() {} }) }; };
const drum = c => ({ bpm: 60, tracks: [{ id: 't', type: 'drum', inst: 'pop', clips: [c] }] });
const main = (p, potongan) => { const c = tiruan(); for (const [a, b, l] of potongan) jadwal(c, () => ({}), p, a, b, a, l, Infinity); return c.mulai.sort((a, b) => a - b); };

test('pola berulang sampai ujung klip, tanpa pukulan ganda di batas jendela', () => {
  const p = drum({ start: 4, len: 6, off: 0, pl: 4, hits: { kick: [0, 8] } }), harap = [4, 6, 8];
  assert.deepEqual(main(p, [[0, 16, true]]), harap);
  const kecil = []; for (let b = 0; b < 160; b++) kecil.push([b / 10, (b + 1) / 10, b === 0]);
  assert.deepEqual(main(p, kecil), harap);
});
test('klip hasil belahan bunyi sama dengan aslinya', () => {
  const h = { kick: [0, 5, 10] }, a = drum({ start: 0, len: 8, off: 0, pl: 4, hits: h }), b = drum({ start: 0, len: 3, off: 0, pl: 4, hits: h });
  b.tracks[0].clips.push({ start: 3, len: 5, off: 3, pl: 4, hits: h });
  assert.deepEqual(main(b, [[0, 8, true]]), main(a, [[0, 8, true]]));
});
test('semua loop dan template menghasilkan data yang sah', () => {
  for (const p of [laguContoh(), ...TEMPLATE.map(t => t.buat())]) {
    assert.deepEqual(rapikan(p).tracks.length, p.tracks.length); assert.ok(Number.isFinite(akhirLagu(p)));
    for (const l of LOOP) { const c = l.buat(p, 0); assert.equal(panjangKlip(p, c), l.bar * 4); assert.ok(c.hits ? Object.values(c.hits).flat().every(s => s < l.bar * 16) : c.notes.every(n => n.n > 20 && n.n < 100 && n.t < 16), l.nama); }
  }
});
test('file impor yang aneh dibersihkan', () => {
  const p = rapikan({ name: 5, bpm: 'x', tracks: [{ type: 'drum', inst: 'constructor', color: '"><script>', clips: [{ start: -3, hits: { kick: ['a', 2] } }] }, { type: 'audio', clips: [{ buf: '"]x' }] }] });
  assert.equal(p.bpm, 100); assert.equal(p.tracks[0].inst, 'pop'); assert.match(p.tracks[0].color, /^#/); assert.deepEqual(p.tracks[0].clips[0].hits.kick, [2]); assert.equal(p.tracks[1].clips.length, 0);
});
