import test from 'node:test';
import assert from 'node:assert/strict';
import { MASTERING, aturan, batasi, lufs, selesaikan } from '../public/master.js';
import { GAYA, TANGGA, TANGGA_NADA, gayakan, luruskan, deteksi, tebakKunci } from '../public/nada.js';
import { KELOMPOK, PRESET } from '../public/efek.js';
import { FX0 } from '../public/mesin.js';
import { rapikan } from '../public/pola.js';

const SR = 44100, sinus = (f, d, a = 1) => Float32Array.from({ length: SR * d }, (_, i) => a * Math.sin(2 * Math.PI * f * i / SR));
const suara = (nada, d = .5) => { const x = new Float32Array(Math.round(nada.length * d * SR)); let f = 0; for (let i = 0; i < x.length; i++) { const m = nada[Math.floor(i / SR / d)]; f += 440 * 2 ** ((m - 69) / 12) / SR; for (let h = 1; h < 8; h++) x[i] += Math.sin(2 * Math.PI * f * h) / h * .2; } return x; };
const midi = f => 69 + 12 * Math.log2(f / 440);

test('ukuran keras sesuai rujukan BS.1770', () => {
  assert.ok(Math.abs(lufs([sinus(997, 3)], SR) + 3.01) < .1); assert.ok(Math.abs(lufs([sinus(997, 3, .1), sinus(997, 3, .1)], SR) + 20) < .1);
  const x = sinus(997, 6, .1); x.fill(0, SR * 3); assert.ok(Math.abs(lufs([x], SR) + 23.01) < .4, 'bagian hening tidak dihitung'); assert.equal(lufs([new Float32Array(SR)], SR), -70);
});
test('penjaga puncak tidak pernah tembus dan tidak mengubah suara pelan', () => {
  const x = sinus(200, 2, .2); for (let i = 0; i < 40; i++) x[2000 + i * 2100] = i % 2 ? .95 : -.95; const y = x.slice(); batasi([y], SR, 3);
  assert.ok(y.every(v => Math.abs(v) <= .89 + 1e-6)); const z = sinus(200, 1, .1), k = z.slice(); batasi([k], SR, 2); assert.ok(k.every((v, i) => Math.abs(v - z[i] * 2) < 1e-4));
});
test('mastering mencapai target keras', () => {
  for (const [k, m] of Object.entries(MASTERING)) if (m.target) { const h = selesaikan(sinus(300, 3, .05), sinus(400, 3, .05), SR, aturan({ master: k }).target); assert.ok(Math.abs(h.lufs - m.target) < 1.2 || m.target > -10, `${k}: ${h.lufs}`); assert.ok(h.puncak <= -1); }
  assert.equal(aturan({ master: 'mati' }), null); assert.equal(aturan({}), null); assert.ok(Math.abs(aturan({ master: 'hangat', mkuat: 0, meq: { low: 2 } }).low - 2) < 1e-9);
});
test('kecepatan dan tangga nada autotune', () => {
  const x = suara([60.4]), akhir = o => { const f = deteksi(luruskan(x, SR, { tangga: TANGGA.mayor, ...o }), SR).f0.filter(Boolean); return { awal: midi(f[4]), ujung: midi(f.at(-8)) }; };
  const c = akhir({ cepat: 1 }), l = akhir({ cepat: .3 }); assert.ok(Math.abs(c.awal - 60) < .12, 'seketika'); assert.ok(l.awal > 60.2, 'pelan-pelan: ' + l.awal); assert.ok(Math.abs(l.ujung - 60) < .15, 'tetap sampai: ' + l.ujung);
  const f = deteksi(luruskan(suara([64]), SR, { tangga: TANGGA.mayor, langkah: 2 }), SR).f0.filter(Boolean); assert.ok(Math.abs(midi(f[f.length >> 1]) - 67) < .15, 'harmoni dua langkah di atas E adalah G');
  for (const gaya in GAYA) { const y = gayakan(x, SR, { gaya, kunci: 0, tangga: TANGGA_NADA.pentaminor[1], geser: 0 }); assert.equal(y.length, x.length); assert.ok(y.every(Number.isFinite), gaya); }
});
test('nada dasar ditebak dari nyanyian', () => {
  const g = tebakKunci(suara([67, 69, 71, 72, 74, 76, 78, 79, 74, 71, 67, 67], .3), SR); assert.deepEqual([g.kunci, g.tangga], [7, 'mayor']);
  const a = tebakKunci(suara([57, 59, 60, 62, 64, 65, 64, 60, 57, 64, 57, 57], .3), SR); assert.deepEqual([a.kunci, a.tangga], [9, 'minor']); assert.equal(tebakKunci(new Float32Array(SR), SR), null);
});
test('setelan baru ikut tersimpan dan nilai ngawur dibersihkan', () => {
  const t = { type: 'audio', fx: { chorus: .4, gate: 9, low: -99 }, ap: { gaya: 'trap', geser: 2, kuat: .7, cepat: 5, kunci: 3, tangga: 'blues' }, clips: [] }, p = rapikan({ name: 'x', master: 'film', mkuat: .5, meq: { low: 99 }, tracks: [t, { ...t, ap: { gaya: 'alami', tangga: 'constructor' } }] });
  assert.equal(p.master, 'film'); assert.equal(p.mkuat, .5); assert.equal(p.meq.low, 12); assert.equal(p.tracks[0].fx.chorus, .4); assert.equal(p.tracks[0].fx.gate, 1); assert.equal(p.tracks[0].fx.low, -15);
  assert.deepEqual(p.tracks[0].ap, { gaya: 'trap', geser: 2, kuat: .7, cepat: 1, kunci: 3, tangga: 'blues' }); assert.deepEqual(p.tracks[1].ap, { gaya: 'alami', geser: 0 });
  const kode = new Set(KELOMPOK.flatMap(k => k[1].map(e => e[0]))); assert.deepEqual([...kode].sort(), Object.keys(FX0).sort()); for (const [, isi] of PRESET) for (const [n, f] of isi) for (const k in f) assert.ok(kode.has(k), `${n}: ${k}`);
});
