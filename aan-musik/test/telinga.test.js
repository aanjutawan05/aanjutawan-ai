import test from 'node:test';
import assert from 'node:assert/strict';
import { bersihkan, cariAkor, fft, hitungVolume, jadiNot, peran, siapkanMix, tiru, warna } from '../public/telinga.js';
import { kerasKlip, ruasKlip } from '../public/klip.js';
const sr = 44100; let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2147483648) - 1, hz = n => 440 * 2 ** ((n - 69) / 12);
const nada = (y, t, d, n, g = .3) => { for (let i = 0; i < d * sr; i++) { const a = Math.min(1, i / 600, (d * sr - i) / 1500); for (let h = 1; h < 6; h++) y[Math.round(t * sr) + i] += g * a * Math.sin(2 * Math.PI * hz(n) * h * i / sr) / h / h; } };
const db = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] ** 2; return 10 * Math.log10(e / (b - a) + 1e-20); };
test('fft bolak-balik kembali ke asal', () => { const a = Float64Array.from({ length: 256 }, r), b = new Float64Array(256), c = a.slice(); fft(a, b); fft(a, b, true); for (let i = 0; i < 256; i++) assert.ok(Math.abs(a[i] - c[i]) < 1e-9); });
test('bersihkan: noise turun jauh, nyanyian tetap', () => {
  const v = new Float32Array(sr * 6), n = v.map(() => r() * .02); for (const t of [1, 2.5, 4]) nada(v, t, 1, 57 + t); const x = v.map((a, i) => a + n[i]), [y] = bersihkan([x], sr, .7);
  const hening = db(y, sr * .3, sr * .8) - db(x, sr * .3, sr * .8), e = y.map((a, i) => a - v[i]), snr0 = db(v, sr, sr * 2) - db(n, sr, sr * 2), snr1 = db(v, sr * 1.05, sr * 1.95) - db(e, sr * 1.05, sr * 1.95); console.log({ hening, snr0, snr1 }); assert.ok(hening < -15); assert.ok(snr1 > snr0 + 3);
  const [a, b] = bersihkan([x, x.map(q => q * .5)], sr, .5); for (let i = 0; i < a.length; i += 997) assert.ok(Math.abs(a[i] * .5 - b[i]) < 1e-4); assert.equal(bersihkan([new Float32Array(sr)], sr)[0].length, sr);
});
test('senandung jadi not: nada, waktu, nada berulang, dan suara yang fals merata', () => {
  const M = [[.5, .5, 60], [1, .5, 62], [1.5, .5, 64], [2, .4, 64], [2.5, .5, 67], [3.2, .8, 55]], x = new Float32Array(sr * 5); for (const [t, d, n] of M) nada(x, t, d, n + .3); for (let i = 0; i < x.length; i++) x[i] += r() * .002; const h = jadiNot(x, sr); console.log(h.map(q => [q.t.toFixed(2), q.d.toFixed(2), q.n]).join(' ')); assert.deepEqual(h.map(q => q.n), M.map(q => q[2])); h.forEach((q, i) => { assert.ok(Math.abs(q.t - M[i][0]) < .06); assert.ok(Math.abs(q.d - M[i][1]) < .15); }); assert.deepEqual(jadiNot(new Float32Array(sr), sr), []);
});
test('cari akor: C G Am F dan Am Dm E Am, dengan bas dan noise', () => {
  for (const [prog, k] of [[[[0], [7], [9, 1], [5]], [0, 'mayor']], [[[9, 1], [2, 1], [4], [9, 1]], [9, 'minor']], [[[2], [9], [11, 1], [7]], [2, 'mayor']]]) { const x = new Float32Array(sr * 17); prog.concat(prog).forEach(([a, m], i) => { for (const n of [48 + a, 60 + a, 60 + a + (m ? 3 : 4), 60 + a + 7]) nada(x, i * 2, 2, n, .12); nada(x, i * 2, 1.8, 36 + a, .3); }); for (let i = 0; i < x.length; i++) x[i] += r() * .01; const h = cariAkor(x.slice(0, sr * 16), sr, 1); assert.deepEqual(h.akor.map(q => q[0] + (q[1] ? 'm' : '')), prog.concat(prog).flatMap(([a, m]) => [a + (m ? 'm' : ''), a + (m ? 'm' : '')])); assert.deepEqual([h.kunci, h.tangga], k); }
});
test('tiru acuan: arah EQ benar', () => { const a = new Float32Array(sr * 3).map(() => r() * .1), b = new Float32Array(a.length); let l = 0; for (let i = 0; i < a.length; i++) { l += (a[i] - l) * .1; b[i] = l * 3; } const o = tiru(warna(a, a, sr), warna(b, b, sr)); assert.ok(o.meq.high < -3 && o.meq.low >= 0, JSON.stringify(o)); const z = tiru(warna(a, a, sr), warna(a, a, sr)); assert.deepEqual(z.meq, { low: 0, mid: 0, high: 0 }); });
test('mix otomatis: peran, volume, dan setelan pengguna tidak ditimpa', () => {
  const T = (id, name, type, inst, clips = [], fx = {}) => ({ id, name, type, inst, clips, fx, vol: .8, pan: 0 }), ak = [{ notes: [60, 64, 67].map(n => ({ t: 0, n })) }], me = [{ notes: [{ t: 0, n: 60 }, { t: 1, n: 62 }] }], a = [T('v', 'Vokal', 'audio', ''), T('d', 'Pop', 'drum', 'pop'), T('b', 'Bas', 'synth', 'bass'), T('k', 'Piano', 'synth', 'piano', ak, { low: 3 }), T('m', 'Suling', 'synth', 'suling', me)];
  assert.deepEqual(a.map(peran), ['vokal', 'drum', 'bas', 'akor', 'melodi']); siapkanMix(a); assert.equal(a[3].fx.low, 3); assert.equal(a[0].fx.low, -4); assert.ok(a[3].pan * a[4].pan < 0); const v = hitungVolume(a, { v: -30, d: -14, b: -14, k: -14, m: -80 }); assert.equal(v.v, .88); assert.ok(v.d < v.v && v.k < v.b && !('m' in v));
});
test('klip: fade dan balik', () => {
  const c = { off: 2, dur: 4, gain: .5, fi: 1, fo: 2 }; assert.equal(kerasKlip(c, 0), 0); assert.equal(kerasKlip(c, .5), .25); assert.equal(kerasKlip(c, 1.5), .5); assert.equal(kerasKlip(c, 3), .25); assert.equal(kerasKlip(c, 4), 0); assert.equal(kerasKlip({ dur: 1 }, .5), 1); assert.ok(kerasKlip({ dur: 1, fi: 3, fo: 3 }, .5) <= 1);
  const potong = (c, d) => { const a = { ...c }, b = { ...c }; ruasKlip(a, 0, d - c.dur, 10); ruasKlip(b, d, 0, 10); return [a, b]; }; let [p, q] = potong({ off: 2, dur: 4 }, 1); assert.deepEqual([p.off, p.dur, q.off, q.dur], [2, 1, 3, 3]); [p, q] = potong({ off: 2, dur: 4, balik: true }, 1); assert.deepEqual([p.off, p.dur, q.off, q.dur], [5, 1, 2, 3]);
  const e = { off: 1, dur: 2 }; ruasKlip(e, -5, 50, 10); assert.deepEqual([e.off, e.dur], [0, 10]);
});
