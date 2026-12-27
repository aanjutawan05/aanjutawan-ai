import { PRESET_BARU } from './aset.js';
// Efek tambahan per track. Hanya dipasang kalau dipakai, supaya HP tidak terbebani.
const kurva = f => { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = f(i / 1024 - 1); return c; };
const simpul = (ctx, jenis, o = {}) => { const n = ctx['create' + jenis](); for (const k in o) n[k] instanceof AudioParam ? n[k].value = o[k] : n[k] = o[k]; return n; };
const G = (ctx, gain) => simpul(ctx, 'Gain', { gain }), F = (ctx, type, frequency, Q = .7) => simpul(ctx, 'BiquadFilter', { type, frequency, Q });
const lfo = (ctx, frequency, dalam, ...tujuan) => { const o = simpul(ctx, 'Oscillator', { frequency }), g = G(ctx, dalam); o.connect(g); for (const t of tujuan) g.connect(t); o.start(); return { o, g }; };
// Pengikut keras-pelannya suara: |x| yang dihaluskan
const keras = (ctx, dari, hz) => { const w = simpul(ctx, 'WaveShaper', { curve: kurva(Math.abs) }), l = F(ctx, 'lowpass', hz); dari.connect(w).connect(l); return l; };
const jepit01 = v => Math.min(1, Math.max(0, v));

// Tiap efek mengembalikan { masuk, keluar, atur(nilai 0–1, set), henti: [osilator] }
export const TAMBAHAN = {
  gate(ctx) { // gerbang noise: pintu tertutup saat suara lebih pelan dari ambang
    const masuk = G(ctx, 1), pintu = G(ctx, 0), jeda = simpul(ctx, 'Delay', { delayTime: .006 }), w = simpul(ctx, 'WaveShaper');
    masuk.connect(jeda).connect(pintu); keras(ctx, masuk, 14).connect(w).connect(pintu.gain);
    let kini; return { masuk, keluar: pintu, atur(v) { if (v === kini) return; kini = v; const a = .002 + v * v * .06; w.curve = kurva(x => jepit01((x - a * .5) / (a * .5))); } };
  },
  deess(ctx) { // meredam desis S hanya ketika desisnya muncul
    const masuk = G(ctx, 1), s = F(ctx, 'highshelf', 5500), hp = F(ctx, 'highpass', 5500), w = simpul(ctx, 'WaveShaper');
    masuk.connect(s); masuk.connect(hp); keras(ctx, hp, 60).connect(w).connect(s.gain);
    let kini; return { masuk, keluar: s, atur(v) { if (v === kini) return; kini = v; w.curve = kurva(x => -22 * v * jepit01((x - .01) / .08)); } };
  },
  lofi(ctx) { // bit rendah dan pita sempit
    const masuk = G(ctx, 1), w = simpul(ctx, 'WaveShaper'), l = F(ctx, 'lowpass', 20000); masuk.connect(w).connect(l);
    let kini; return { masuk, keluar: l, atur(v, set) { set(l.frequency, 14000 - v * 11000); if (v === kini) return; kini = v; const n = 2 ** (7 - v * 4); w.curve = kurva(x => Math.round(x * n) / n); } };
  },
  chorus(ctx) {
    const masuk = G(ctx, 1), keluar = G(ctx, 1), basah = G(ctx, 0), gab = simpul(ctx, 'ChannelMerger', { }), a = simpul(ctx, 'Delay', { delayTime: .018 }), b = simpul(ctx, 'Delay', { delayTime: .025 });
    masuk.connect(keluar); for (const [d, i] of [[a, 0], [b, 1]]) { d.channelCount = 1; d.channelCountMode = 'explicit'; masuk.connect(d); d.connect(gab, 0, i); } gab.connect(basah).connect(keluar);
    const x = lfo(ctx, .8, .0035, a.delayTime), y = lfo(ctx, 1.1, .0035, b.delayTime); return { masuk, keluar, henti: [x.o, y.o], atur(v, set) { set(basah.gain, v * .9); set(keluar.gain, 1 - v * .3); } };
  },
  phaser(ctx) {
    const masuk = G(ctx, 1), keluar = G(ctx, 1), basah = G(ctx, 0), ap = [350, 700, 1300, 2400].map(f => F(ctx, 'allpass', f, .6));
    masuk.connect(keluar); ap.reduce((s, n) => s.connect(n), masuk).connect(basah).connect(keluar); const x = lfo(ctx, .45, 1900, ...ap.map(n => n.detune));
    return { masuk, keluar, henti: [x.o], atur(v, set) { set(basah.gain, v); set(keluar.gain, 1 - v * .3); } };
  },
  trem(ctx) {
    const g = G(ctx, 1), x = lfo(ctx, 5, 0, g.gain); return { masuk: g, keluar: g, henti: [x.o], tempo(bpm) { x.o.frequency.value = bpm / 30; }, atur(v, set) { set(g.gain, 1 - v * .5); set(x.g.gain, v * .5); } };
  },
  wah(ctx) { // filter mengikuti keras-pelannya permainan
    const masuk = G(ctx, 1), keluar = G(ctx, 1), basah = G(ctx, 0), b = F(ctx, 'bandpass', 380, 3.5), s = G(ctx, 9000);
    masuk.connect(keluar); masuk.connect(b).connect(basah).connect(keluar); keras(ctx, masuk, 9).connect(s).connect(b.detune); return { masuk, keluar, atur(v, set) { set(basah.gain, v * 2); set(keluar.gain, 1); } };
  },
  lebar(ctx) { // penggandaan kiri-kanan, vokal terasa lebih besar
    const masuk = G(ctx, 1), keluar = G(ctx, 1), basah = G(ctx, 0), gab = simpul(ctx, 'ChannelMerger'), x = [];
    masuk.connect(keluar); for (const [i, t, f] of [[0, .013, .23], [1, .021, .31]]) { const d = simpul(ctx, 'Delay', { delayTime: t }); d.channelCount = 1; d.channelCountMode = 'explicit'; x.push(lfo(ctx, f, .0012, d.delayTime).o); masuk.connect(d); d.connect(gab, 0, i); }
    gab.connect(basah).connect(keluar); return { masuk, keluar, henti: x, atur(v, set) { set(basah.gain, v * .8); set(keluar.gain, 1 - v * .25); } };
  },
};
export const FX_TAMBAHAN = Object.fromEntries(Object.keys(TAMBAHAN).map(k => [k, 0]));

// Daftar untuk layar: [kode, nama, min, maks]. min kosong berarti 0 sampai 100%.
export const KELOMPOK = [
  ['Equalizer', [['low', 'Bas', -15, 15], ['mid', 'Tengah', -15, 15], ['high', 'Treble', -15, 15]]],
  ['Rapikan', [['gate', 'Hilangkan noise'], ['deess', 'Redam desis S'], ['comp', 'Kompresor']]],
  ['Ruang', [['reverb', 'Gema ruang'], ['delay', 'Echo'], ['lebar', 'Lebar stereo']]],
  ['Gerak', [['chorus', 'Chorus'], ['phaser', 'Phaser'], ['trem', 'Tremolo'], ['wah', 'Auto wah']]],
  ['Warna', [['drive', 'Distorsi'], ['lofi', 'Lo-fi'], ['telp', 'Suara telepon']]],
];
export const PRESET = [
  ['Vokal', [
    ['Bersih', {}], ['Vokal pop', { low: -4, mid: 1, high: 4, deess: .3, comp: .5, delay: .12, reverb: .22 }], ['Vokal lebar', { low: -4, high: 4, deess: .4, comp: .5, lebar: .6, delay: .15, reverb: .25 }],
    ['Dangdut', { low: -3, mid: 2, high: 3, deess: .3, comp: .55, delay: .4, reverb: .35 }], ['Karaoke', { high: 2, comp: .4, delay: .45, reverb: .5 }], ['Rap', { low: -2, mid: 3, high: 3, gate: .3, deess: .3, comp: .75, drive: .06 }],
    ['Balada', { low: -3, high: 3, deess: .3, comp: .4, reverb: .5 }], ['Podcast', { low: 2, mid: 2, high: 2, gate: .45, deess: .45, comp: .65 }], ['Aula besar', { comp: .2, reverb: .8 }],
  ]],
  ['Gitar', [
    ['Akustik jernih', { low: -4, high: 5, comp: .35, reverb: .18 }], ['Clean chorus', { low: -2, high: 2, chorus: .6, comp: .3, reverb: .25 }], ['Crunch', { low: 1, mid: 3, drive: .35, reverb: .12 }],
    ['Distorsi', { low: 2, mid: 3, gate: .4, drive: .8 }], ['Phaser 70-an', { mid: 2, phaser: .7, drive: .15, reverb: .15 }], ['Funk wah', { wah: .8, comp: .5 }], ['Tremolo', { trem: .7, reverb: .35 }],
  ]],
  ['Bas & drum', [
    ['Bas bulat', { low: 4, high: -4, comp: .6 }], ['Bas tajam', { low: 2, mid: 4, drive: .25, comp: .6 }], ['Drum padat', { low: 3, high: 3, comp: .7, drive: .08 }], ['Drum ruangan', { high: 2, comp: .4, reverb: .4 }], ['Drum lo-fi', { low: 3, high: -5, lofi: .5, comp: .5 }],
  ]],
  ['Kreatif', [
    ['Radio tua', { telp: .8, drive: .15, comp: .4 }], ['Kaset', { low: 3, high: -5, lofi: .35, chorus: .25, drive: .1 }], ['Hangat', { low: 4, high: -3, drive: .1, comp: .3 }], ['Bawah air', { high: -15, mid: -8, chorus: .6, reverb: .5 }],
    ['Mimpi', { high: 3, chorus: .5, lebar: .7, delay: .5, reverb: .75 }], ['Angkasa', { low: -5, phaser: .8, delay: .7, reverb: .8 }], ['Megafon', { telp: 1, mid: 6, drive: .55 }],
  ]],
];
for (const [k, isi] of PRESET) isi.push(...PRESET_BARU[k]);
