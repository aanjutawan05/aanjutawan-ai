// Bunyi drum dan alat musik. Semuanya disintesis, jadi tidak ada sampel berhak cipta.
import { ALAT_BARU, KIT_BARU } from './aset.js';
const SR = 44100;

function acak(benih) {
  let s = benih >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2147483648) - 1;
}

// f→f2: nada turun; p: lama turun; d: gema nada; n/nd: desis dan gemanya; hp: potong nada rendah desis (0..1)
function pukul({ f = 0, f2 = f, p = .03, d = .1, g = 1, n = 0, nd = .1, hp = 0, lp = 1, sat = 1, burst = 0, logam = 0, len }) {
  const total = Math.ceil((len || Math.max(d, nd) * 6) * SR), out = new Float32Array(total), r = acak(7 + f * 3 + nd * 999);
  let fase = 0, low = 0, prev = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    fase += 2 * Math.PI * (f2 + (f - f2) * Math.exp(-t / p)) / SR;
    let x = f ? Math.sin(fase) * Math.exp(-t / d) * g : 0;
    if (n) {
      let w = r();
      if (logam) w = w * .5 + .25 * (Math.sign(Math.sin(t * 33300)) + Math.sign(Math.sin(t * 51900)));
      low += (w - low) * lp;
      const h = low - prev * hp; prev = low;
      let e = Math.exp(-t / nd);
      if (burst && t < burst * 3) e = Math.exp(-(t % burst) / .004);
      x += h * n * e;
    }
    out[i] = Math.tanh(x * sat) * Math.min(1, (total - i) / 400);
  }
  return out;
}

export const BARIS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom', 'perc', 'crash'];
const NAMA_UMUM = ['Kick', 'Snare', 'Clap', 'Hi-hat', 'Hat buka', 'Tom', 'Rim', 'Crash'];

export const KIT = {
  pop: { nama: 'Drum pop', baris: NAMA_UMUM, isi: {
    kick: { f: 150, f2: 52, p: .025, d: .16, n: .25, nd: .006, sat: 1.6 }, snare: { f: 210, f2: 180, d: .07, g: .6, n: .8, nd: .09, hp: .6 },
    clap: { n: 1, nd: .09, hp: .8, lp: .5, burst: .011 }, hat: { n: .5, nd: .025, hp: .97, logam: 1 }, open: { n: .5, nd: .16, hp: .97, logam: 1 },
    tom: { f: 190, f2: 105, p: .05, d: .2, n: .1, nd: .01 }, perc: { f: 1700, d: .012, n: .4, nd: .008, hp: .8 }, crash: { n: .55, nd: .6, hp: .95, logam: 1, len: 2.4 } } },
  trap: { nama: 'Trap 808', baris: ['808', ...NAMA_UMUM.slice(1)], isi: {
    kick: { f: 160, f2: 44, p: .035, d: .45, sat: 2, len: 1.6 }, snare: { f: 240, f2: 190, d: .05, g: .5, n: .9, nd: .12, hp: .75 },
    clap: { n: 1.1, nd: .13, hp: .85, lp: .6, burst: .012 }, hat: { n: .5, nd: .014, hp: .98, logam: 1 }, open: { n: .5, nd: .11, hp: .98, logam: 1 },
    tom: { f: 140, f2: 62, p: .06, d: .3, sat: 1.5 }, perc: { f: 840, d: .03, g: .7, n: .1, nd: .01 }, crash: { n: .5, nd: .8, hp: .96, logam: 1, len: 3 } } },
  lofi: { nama: 'Lo-fi', baris: NAMA_UMUM, isi: {
    kick: { f: 110, f2: 50, p: .03, d: .13, sat: 2.4 }, snare: { f: 180, f2: 160, d: .06, g: .5, n: .8, nd: .07, hp: .3, lp: .3, sat: 1.8 },
    clap: { n: 1.3, nd: .07, hp: .6, lp: .25, burst: .013 }, hat: { n: .9, nd: .022, hp: .9, lp: .35 }, open: { n: .8, nd: .1, hp: .9, lp: .35 },
    tom: { f: 150, f2: 90, p: .04, d: .15 }, perc: { f: 1200, d: .012, g: .7 }, crash: { n: .8, nd: .4, hp: .9, lp: .3, len: 1.6 } } },
  kendang: { nama: 'Kendang dangdut', baris: ['Dung', 'Tak', 'Tepuk', 'Kecrek', 'Kecrek panjang', 'Tung', 'Ket', 'Simbal'], isi: {
    kick: { f: 92, f2: 128, p: .09, d: .2, n: .15, nd: .008, sat: 1.5 }, snare: { f: 620, f2: 540, d: .03, g: .7, n: .7, nd: .018, hp: .5 },
    clap: { n: 1, nd: .06, hp: .8, lp: .5, burst: .009 }, hat: { n: .6, nd: .035, hp: .97, logam: 1 }, open: { n: .6, nd: .13, hp: .97, logam: 1 },
    tom: { f: 330, f2: 262, p: .03, d: .17, n: .15, nd: .006 }, perc: { f: 900, d: .012, g: .6, n: .5, nd: .01, hp: .4 }, crash: { n: .5, nd: .6, hp: .95, logam: 1, len: 2.2 } } },
};

// Sampler: bunyinya dari rekaman pengguna, disimpan di track.pads
Object.assign(KIT, KIT_BARU);
KIT.sampler = { nama: 'Sampler', baris: ['Pad 1', 'Pad 2', 'Pad 3', 'Pad 4', 'Pad 5', 'Pad 6', 'Pad 7', 'Pad 8'], isi: {} };
export function bunyiSampel(ctx, keluar, buf, t, vel = 1) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vel; s.connect(g).connect(keluar); s.start(t);
  return { g, sumber: [s], habis: t + buf.duration, lepas() {} };
}

const simpanan = new Map();
const lama = (k, buat) => { if (!simpanan.has(k)) simpanan.set(k, buat()); return simpanan.get(k); };
function jadiBuffer(ctx, data) { const b = ctx.createBuffer(1, data.length, SR); b.copyToChannel(data, 0); return b; }

export function bunyiDrum(ctx, keluar, kit, baris, t, vel = 1) {
  if (!KIT[kit]?.isi[baris]) kit = 'pop';
  const buf = lama(`d:${kit}:${baris}`, () => jadiBuffer(ctx, pukul((KIT[kit] || KIT.pop).isi[baris])));
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf; g.gain.value = vel * .8; s.connect(g).connect(keluar); s.start(t);
  return { g, sumber: [s], habis: t + buf.duration, lepas() {} };
}

// o: osilator [bentuk, rasio, keras, detune]; a/d/s/r: amplop; lp: filter (kelipatan frekuensi nada); fe: bukaan filter di awal
export const ALAT = {
  piano: { nama: 'Piano', o: [['triangle', 1, .6], ['sine', 2, .22], ['sine', 3, .1], ['sine', 4.01, .06]], a: .003, d: .55, s: 0, r: .18, lp: 6, fe: 8, g: .85 },
  epiano: { nama: 'Piano elektrik', o: [['sine', 1, .7], ['sine', 2, .12]], fm: [14, .5, .12], a: .003, d: .7, s: .06, r: .25, g: .8 },
  gitar: { nama: 'Gitar petik', petik: true, r: .15, g: .8 },
  organ: { nama: 'Organ', o: [['sine', 1, .4], ['sine', 2, .3], ['sine', 3, .16], ['sine', 4, .1]], a: .01, d: .1, s: 1, r: .06, g: .5 },
  string: { nama: 'String', o: [['sawtooth', 1, .3, -8], ['sawtooth', 1, .3, 8], ['sawtooth', 2, .1, 3]], a: .25, d: .3, s: .8, r: .5, lp: 5, g: .42 },
  pad: { nama: 'Pad lembut', o: [['sawtooth', 1, .3, -12], ['sawtooth', 1, .3, 12], ['sine', .5, .3]], a: .5, d: .5, s: .85, r: .9, lp: 2.5, g: .5 },
  lead: { nama: 'Synth lead', o: [['square', 1, .3, -5], ['sawtooth', 1, .35, 5]], a: .01, d: .2, s: .65, r: .12, lp: 5, fe: 6, vib: 6, g: .45 },
  suling: { nama: 'Suling', o: [['sine', 1, .75], ['triangle', 2, .12]], a: .06, d: .1, s: .85, r: .12, vib: 14, g: .7 },
  gamelan: { nama: 'Gamelan', o: [['sine', 1, .6], ['sine', 2.76, .25], ['sine', 5.4, .1], ['sine', 1.005, .3]], a: .002, d: .9, s: 0, r: .5, g: .75 },
  bass: { nama: 'Bas', o: [['sawtooth', 1, .4], ['sine', 1, .6]], a: .004, d: .4, s: .5, r: .07, lp: 3, fe: 7, g: .85 },
  bass808: { nama: 'Bas 808', o: [['sine', 1, 1]], turun: 2, a: .003, d: 1.1, s: 0, r: .1, dist: 1, g: .95 },
};
Object.assign(ALAT, ALAT_BARU);
export const hz = n => 440 * 2 ** ((n - 69) / 12);

function petik(n, { terang = .55, susut: tambah = 0, sat = 0, ganda = 0 } = {}) {
  if (ganda) { const a = petik(n, { terang, susut: tambah }), b = petik(n + ganda / 100, { terang, susut: tambah }), g = Math.round(SR * .011); return a.map((v, i) => (v + (i > g ? b[i - g] : 0)) * .7); }
  // Karplus-Strong: senar dipetik
  const N = SR / hz(n), L = Math.floor(N - .5), fr = N - .5 - L, len = Math.floor(SR * 2.6), y = new Float32Array(len), r = acak(n * 31), susut = Math.min(.9995, .9955 + (72 - n) * .00006 + tambah);
  let h = 0;
  for (let i = 0; i <= L + 1; i++) { h += (r() - h) * terang; y[i] = h * .9; }
  for (let i = L + 2; i < len; i++) {
    const a = y[i - L] * (1 - fr) + y[i - L - 1] * fr, b = y[i - L - 1] * (1 - fr) + y[i - L - 2] * fr;
    y[i] = (a + b) * .5 * susut;
  }
  if (sat) { let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0, l = 0; i < len; i++) { l += (Math.tanh(y[i] / m * sat) - l) * .45; y[i] = l * .8; } }
  for (let i = 0; i < 2000; i++) y[len - 1 - i] *= i / 2000;
  return y;
}
let kurva808;

// dur null = ditahan sampai lepas(t) dipanggil
export function bunyiNada(ctx, keluar, alat, n, t, dur, vel = .8) {
  const A = ALAT[alat] || ALAT.piano, f = hz(n), g = ctx.createGain(), sumber = [];
  const puncak = vel * A.g * .5;
  if (A.petik) {
    const s = ctx.createBufferSource(); s.buffer = lama(`p:${A.petik === true ? '' : alat}${n}`, () => jadiBuffer(ctx, petik(n, A.petik === true ? {} : A.petik)));
    s.connect(g); g.gain.setValueAtTime(puncak * 1.6, t); s.start(t); sumber.push(s);
  } else {
    let masuk = g;
    if (A.dist) {
      const ws = ctx.createWaveShaper();
      ws.curve = kurva808 ||= Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 2.2));
      ws.connect(g); masuk = ws;
    }
    if (A.lp) {
      const lp = ctx.createBiquadFilter(), dasar = Math.min(16000, f * A.lp + 200);
      lp.type = 'lowpass'; lp.Q.value = A.q || .8;
      lp.frequency.setValueAtTime(Math.min(18000, dasar + (A.fe ? f * A.fe * vel : 0)), t);
      lp.frequency.setTargetAtTime(dasar, t, .12);
      if (A.goyang) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = A.goyang; lg.gain.value = 2200; l.connect(lg).connect(lp.detune); l.start(t); sumber.push(l); }
      lp.connect(masuk); masuk = lp;
    }
    if (A.getar) { const l = ctx.createOscillator(), lg = ctx.createGain(), v = ctx.createGain(); l.frequency.value = A.getar[0]; lg.gain.value = A.getar[1] / 2; v.gain.value = 1 - A.getar[1] / 2; l.connect(lg).connect(v.gain); v.connect(masuk); masuk = v; l.start(t); sumber.push(l); }
    if (A.napas) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), ng = ctx.createGain(); s.buffer = lama('desis', () => { const r = acak(99); return jadiBuffer(ctx, Float32Array.from({ length: SR }, r)); }); s.loop = true; b.type = 'bandpass'; b.frequency.value = Math.min(9000, f * 3); b.Q.value = 1; ng.gain.value = A.napas * 2; s.connect(b).connect(ng).connect(masuk); s.start(t); sumber.push(s); }
    let vib;
    if (A.vib) {
      const l = ctx.createOscillator(); vib = ctx.createGain();
      l.frequency.value = 5.3; vib.gain.setValueAtTime(0, t); vib.gain.setTargetAtTime(A.vib, t + .25, .15);
      l.connect(vib); l.start(t); sumber.push(l);
    }
    let mod;
    if (A.fm) {
      const m = ctx.createOscillator(); mod = ctx.createGain();
      m.frequency.value = f * A.fm[0]; mod.gain.setValueAtTime(f * A.fm[1] * vel * 3, t); mod.gain.setTargetAtTime(0, t, A.fm[2]);
      m.connect(mod); m.start(t); sumber.push(m);
    }
    for (const [bentuk, rasio, keras, det = 0] of A.o) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = bentuk; o.frequency.setValueAtTime(f * rasio * (A.turun || 1), t);
      if (A.turun) o.frequency.setTargetAtTime(f * rasio, t, .018);
      o.detune.value = det; og.gain.value = keras;
      vib?.connect(o.detune); mod?.connect(o.frequency);
      o.connect(og).connect(masuk); o.start(t); sumber.push(o);
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(puncak, t + A.a);
    g.gain.setTargetAtTime(puncak * A.s, t + A.a, A.d);
  }
  g.connect(keluar);
  const v = {
    g, sumber, habis: Infinity,
    lepas(tt) {
      if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(tt);
      g.gain.setTargetAtTime(0, tt, A.r / 3);
      v.habis = tt + A.r * 2 + .05;
      for (const s of sumber) s.stop(v.habis);
    },
  };
  if (dur != null) v.lepas(t + Math.max(dur, A.a || 0));
  return v;
}
