// Bentuk data lagu, loop siap pakai, dan template.
import { DRUM_BARU, LAGU_BARU, PAKET_BARU, nadaBaru } from './aset.js';
import { KIT, ALAT, BARIS } from './suara.js';
import { TANGGA, TANGGA_NADA, GAYA } from './nada.js';
import { FX0, MASTERING, OTO } from './mesin.js';
export { PRESET } from './efek.js';

export const KUNCI = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const WARNA = ['#ff7a5c', '#ffc53d', '#5fd3b4', '#7db7ff', '#f78fc0', '#b8d957', '#c9a4ff', '#ffa64a'];
export const id = () => Math.random().toString(36).slice(2, 10);
const rnd = x => Math.round(x * 1000) / 1000;

export const buatTrack = (type, inst, o = {}) => ({
  id: id(), type, inst: inst || { drum: 'pop', synth: 'piano', audio: '' }[type],
  name: o.name || (type === 'audio' ? 'Vokal' : type === 'drum' ? KIT[inst || 'pop'].nama : ALAT[inst || 'piano'].nama),
  color: o.color || WARNA[0], vol: .8, pan: 0, mute: false, solo: false, fx: { ...FX0, ...o.fx }, clips: o.clips || [],
});
export const buatProyek = (name, o = {}) => ({ id: id(), name, bpm: 100, key: 0, scale: 'mayor', dibuat: Date.now(), ubah: Date.now(), tracks: [], ...o });
export const klipDrum = (start, bar = 1, hits = {}) => ({ id: id(), start, len: bar * 4, off: 0, pl: bar * 4, hits });
export const klipNada = (start, bar = 1, notes = []) => ({ id: id(), start, len: bar * 4, off: 0, pl: bar * 4, notes });

// Bersihkan data dari file yang diimpor: hanya nilai yang dikenal yang lolos
export function rapikan(p, jaga) { // jaga: pertahankan id track dan klip (kolaborasi)
  const pakai = new Set(), idSah = v => { if (!jaga || typeof v !== 'string' || !/^[a-z0-9]{3,12}$/.test(v) || pakai.has(v)) v = id(); pakai.add(v); return v; };
  const num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d, teks = (v, d) => String(v ?? d).slice(0, 60);
  const autoBersih = a => { const h = {}; for (const k in OTO) if (Array.isArray(a?.[k]) && a[k].length) h[k] = a[k].slice(0, 300).filter(Array.isArray).map(([b, v]) => [num(b, 0, 1e4, 0), num(v, OTO[k][1], OTO[k][2], 0)]).sort((x, y) => x[0] - y[0]); return Object.keys(h).length ? h : undefined; };
  const apBersih = a => ({ gaya: a.gaya, geser: Math.round(num(a.geser, -12, 12, 0)), ...(a.kuat != null && { kuat: num(a.kuat, 0, 1, 1) }), ...(a.cepat != null && { cepat: num(a.cepat, 0, 1, 1) }), ...(a.kunci != null && { kunci: Math.round(num(a.kunci, 0, 11, 0)) }), ...(Object.hasOwn(TANGGA_NADA, a.tangga) && { tangga: a.tangga }) });
  const kode = v => typeof v === 'string' && /^a[a-z0-9]{5,30}$/.test(v) ? v : undefined;
  return {
    master: Object.hasOwn(MASTERING, p.master) ? p.master : 'mati', mkuat: num(p.mkuat, 0, 1, 1), ...(p.mtarget && { mtarget: num(p.mtarget, -20, -6, -13) }), meq: Object.fromEntries(['low', 'mid', 'high'].map(k => [k, num(p.meq?.[k], -12, 12, 0)])), lirik: String(p.lirik ?? '').slice(0, 5000),
    id: id(), name: teks(p.name, 'Lagu impor'), bpm: num(p.bpm, 40, 240, 100), key: Math.round(num(p.key, 0, 11, 0)), scale: TANGGA[p.scale] ? p.scale : 'mayor', dibuat: Date.now(), ubah: Date.now(),
    tracks: (p.tracks || []).slice(0, 32).map((t, i) => {
      const type = ['audio', 'drum', 'synth'].includes(t.type) ? t.type : 'audio', kamus = type === 'drum' ? KIT : ALAT;
      return {
        id: idSah(t.id), type, inst: type === 'audio' ? '' : Object.hasOwn(kamus, t.inst) ? t.inst : Object.keys(kamus)[0], name: teks(t.name, 'Track'), color: WARNA.includes(t.color) ? t.color : WARNA[i % 8],
        ap: Object.hasOwn(GAYA, t.ap?.gaya) ? apBersih(t.ap) : undefined,
        pads: t.inst === 'sampler' ? Object.fromEntries(BARIS.filter(b => kode(t.pads?.[b]?.buf)).map(b => [b, { buf: t.pads[b].buf, name: teks(t.pads[b].name, 'Pad') }])) : undefined,
        auto: autoBersih(t.auto),
        vol: num(t.vol, 0, 1, .8), pan: num(t.pan, -1, 1, 0), mute: !!t.mute, solo: !!t.solo,
        fx: Object.fromEntries(Object.keys(FX0).map(k => [k, num(t.fx?.[k], ['low', 'mid', 'high'].includes(k) ? -15 : 0, ['low', 'mid', 'high'].includes(k) ? 15 : 1, 0)])),
        clips: (t.clips || []).map(c => {
          const d = { id: idSah(c.id), start: num(c.start, 0, 1e4, 0) };
          if (type === 'audio') return kode(c.buf) && { ...d, buf: c.buf, asli: kode(c.asli), ...(kode(c.awal) && { awal: c.awal, laju: num(c.laju, .25, 4, 1), semi: Math.round(num(c.semi, -12, 12, 0)) }), name: teks(c.name, 'Audio'), off: num(c.off, 0, 1e4, 0), dur: num(c.dur, .01, 1e4, 1), gain: num(c.gain, 0, 4, 1), ...(c.fi > 0 && { fi: num(c.fi, 0, 60, 0) }), ...(c.fo > 0 && { fo: num(c.fo, 0, 60, 0) }), ...(c.balik && { balik: true }) };
          Object.assign(d, { len: num(c.len, .25, 1e4, 4), off: num(c.off, 0, 1e4, 0), pl: num(c.pl, 1, 64, 4) });
          if (type === 'drum') d.hits = Object.fromEntries(BARIS.map(b => [b, (Array.isArray(c.hits?.[b]) ? c.hits[b] : []).filter(x => Number.isInteger(x) && x >= 0 && x < 256)]));
          else d.notes = (Array.isArray(c.notes) ? c.notes : []).slice(0, 4000).map(n => ({ t: num(n.t, 0, 256, 0), d: num(n.d, .05, 256, .5), n: Math.round(num(n.n, 12, 120, 60)), v: num(n.v, 0, 1, .8) }));
          return d;
        }).filter(Boolean),
      };
    }),
  };
}

// ---------- loop drum: x = pukul, 16 langkah per bar ----------
const ur = o => Object.fromEntries(Object.entries(o).map(([k, s]) => [k, [...s.replace(/ /g, '')].flatMap((c, i) => c === 'x' ? [i] : [])]));
const DRUM = [
  ['Pop lurus', 'pop', { kick: 'x... ..x. x... .... x... ..x. x.x. ....', snare: '.... x... .... x... .... x... .... x..x', hat: 'x.x. x.x. x.x. x.x. x.x. x.x. x.x. x...', open: '.... .... .... .... .... .... .... ..x.' }],
  ['Balada pelan', 'pop', { kick: 'x... .... ..x. ....', perc: '.... x... .... x...', hat: 'x.x. x.x. x.x. x.x.' }],
  ['Rock', 'pop', { kick: 'x.x. .... x.x. .... x.x. ...x x.x. ....', snare: '.... x... .... x... .... x... .... x.xx', open: 'x... x... x... x... x... x... x... ....', crash: 'x... .... .... .... .... .... .... ....' }],
  ['Reggae', 'pop', { kick: '.... .... x... ....', perc: '.... .... x... ..x.', hat: 'x.x. x.xx x.x. x.xx' }],
  ['House', 'pop', { kick: 'x... x... x... x...', clap: '.... x... .... x...', open: '..x. ..x. ..x. ..x.', hat: 'x..x x..x x..x x.xx' }],
  ['Trap', 'trap', { kick: 'x... ...x ..x. .... x... .... ..x. .x..', clap: '.... .... x... .... .... .... x... ....', hat: 'x.x. x.x. x.xx x.x. x.x. xxxx x.x. x.xx', open: '.... .... .... ..x. .... .... .... ....' }],
  ['Drill', 'trap', { kick: 'x... .... ..x. ..x. ...x .... x... ..x.', snare: '.... .... x... .... .... .... .... x...', hat: 'x..x ..x. x..x ..x. x..x ..x. x..x .xxx', perc: '.... ..x. .... .... .... ..x. .... .x..' }],
  ['Boom bap', 'lofi', { kick: 'x.x. .... ..x. .... x..x .... ..x. ....', snare: '.... x... .... x... .... x... .... x..x', hat: 'x.x. x.x. x.x. x.x. x.x. x.x. x.x. x.x.' }],
  ['Lo-fi santai', 'lofi', { kick: 'x... ...x ..x. ....', snare: '.... x... .... x...', hat: 'x.x. x.xx x.x. x.x.', perc: '.... .... .... ...x' }],
  ['Koplo', 'kendang', { kick: 'x..x ..x. x... x.x. x..x ..x. x.x. x.xx', snare: '..x. x..x ..x. .x.x ..x. x..x .x.x .x..', tom: '.... .... .xx. .... .... .... .... ....', hat: 'x.x. x.x. x.x. x.x. x.x. x.x. x.x. x.x.', perc: '.x.. .x.. .... .... .x.. .x.. .... ....' }],
  ['Dangdut klasik', 'kendang', { snare: 'x... .... x... ....', tom: '.... x... .... ..x.', kick: '.... ..x. x... x.x.', hat: 'x.x. x.x. x.x. x.x.' }],
  ['Jaipong', 'kendang', { kick: 'x... ..xx .... x... x..x .... x.x. ....', tom: '..x. x... .x.. ..x. ..x. .x.. .... ..xx', snare: '.... .x.. x..x .... .... x..x .x.. x...', crash: 'x... .... .... .... .... .... .... ....' }],
];
// Progresi akor: derajat tangga nada, satu per bar
export const AKOR = { 'I V vi IV': [0, 4, 5, 3], 'vi IV I V': [5, 3, 0, 4], 'i VI III VII': [0, 5, 2, 6], 'ii V I': [1, 4, 0, 0], 'I IV V IV': [0, 3, 4, 3], 'I vi IV V': [0, 5, 3, 4], 'I iii IV V': [0, 2, 3, 4], 'i iv VI v': [0, 3, 5, 4], 'i VII VI v': [0, 6, 5, 4], 'i VII VI VII': [0, 6, 5, 6], 'i iv VII III': [0, 3, 6, 2] };
export { TANGGA };
export const derajat = (p, d, dasar) => dasar + p.key + TANGGA[p.scale][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const akor = (p, d, dasar = 60) => { // balikan akor supaya tetap di sekitar oktaf tengah
  return [0, 2, 4].map(i => { let n = derajat(p, d + i, 60); while (n > dasar + 9) n -= 12; return n; }).sort((a, b) => a - b);
};
const NADA = [
  ['Akor piano', 'piano', 'I V vi IV', (p, d, b) => [0, 1.5, 2.5].flatMap((t, i) => akor(p, d).map(n => ({ t: b + t, d: [1.5, 1, 1.5][i], n, v: .75 - i * .08 })))],
  ['Akor sedih', 'epiano', 'vi IV I V', (p, d, b) => akor(p, d).map((n, i) => ({ t: b + i * .04, d: 3.8, n, v: .7 }))],
  ['Genjrengan gitar', 'gitar', 'I V vi IV', (p, d, b) => [0, 1, 1.5, 2.5, 3, 3.5].flatMap((t, i) => akor(p, d, 55).map((n, j) => ({ t: b + t + j * .02, d: .9, n, v: i % 2 ? .5 : .75 })))],
  ['Petikan gitar', 'gitar', 'vi IV I V', (p, d, b) => [0, 1, 2, 3, 2, 1, 2, 3].map((k, i) => ({ t: b + i * .5, d: 1.4, n: k === 0 ? derajat(p, d, 48) - (d > 4 ? 12 : 0) : akor(p, d, 60)[k - 1], v: .7 }))],
  ['Pad lembut', 'pad', 'i VI III VII', (p, d, b) => akor(p, d).map(n => ({ t: b, d: 4, n, v: .7 }))],
  ['String megah', 'string', 'I V vi IV', (p, d, b) => [...akor(p, d), derajat(p, d, 72)].map(n => ({ t: b, d: 3.9, n, v: .7 }))],
  ['Arpeggio', 'lead', 'i VI III VII', (p, d, b) => Array.from({ length: 16 }, (_, i) => ({ t: b + i * .25, d: .2, n: akor(p, d, 60)[[0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 12 : 0), v: i % 4 ? .5 : .7 }))],
  ['Organ dangdut', 'organ', 'i VI III VII', (p, d, b) => [.5, 1.5, 2.5, 3, 3.5].flatMap(t => akor(p, d).map(n => ({ t: b + t, d: .3, n, v: .75 })))],
  ['Bas nada dasar', 'bass', 'I V vi IV', (p, d, b) => [0, 1.5, 2, 3.5].map(t => ({ t: b + t, d: t % 1 ? .45 : 1, n: dalam(derajat(p, d, 36)), v: .85 }))],
  ['Bas berjalan', 'bass', 'vi IV I V', (p, d, b) => [0, 2, 4, 2].map((x, i) => ({ t: b + i, d: .9, n: dalam(derajat(p, d, 36)) + derajat(p, d + x, 0) - derajat(p, d, 0), v: .85 }))],
  ['Bas 808', 'bass808', 'i VI III VII', (p, d, b) => [0, 1.75, 2.5].map(t => ({ t: b + t, d: 1.2, n: dalam(derajat(p, d, 36)), v: .9 }))],
  ['Melodi suling', 'suling', 'I V vi IV', (p, d, b, i) => [[[0, 1, 4], [1, .5, 5], [1.5, 1.5, 4], [3, 1, 2]], [[0, 1.5, 4], [1.5, .5, 3], [2, 2, 1]], [[0, 1, 2], [1, .5, 4], [1.5, 1, 5], [2.5, 1.5, 4]], [[0, .5, 3], [.5, .5, 2], [1, 1, 1], [2, 2, 0]]][i].map(([t, l, x]) => ({ t: b + t, d: l, n: derajat(p, x, 72), v: .7 }))],
  ['Bonang gamelan', 'gamelan', 'I V vi IV', (p, d, b, i) => [0, 4, 2, 4, 1, 4, 2, 5].map((x, j) => ({ t: b + j * .5, d: .8, n: derajat(p, x + (i % 2 && j > 5 ? 2 : 0), 60), v: j % 4 ? .5 : .75 }))],
];
const dalam = n => n > 43 ? n - 12 : n;

export const LOOP = [
  ...[...DRUM, ...DRUM_BARU].map(([nama, inst, pola]) => ({ nama, inst, type: 'drum', bar: Math.ceil(Object.values(pola)[0].replace(/ /g, '').length / 16), buat(p, s) { return klipDrum(s, this.bar, ur(pola)); } })),
  ...[...NADA, ...nadaBaru(akor, derajat, dalam)].map(([nama, inst, prog, f]) => ({
    nama, inst, type: 'synth', bar: 4,
    buat(p, s, pr = prog) { return klipNada(s, 4, AKOR[pr].flatMap((d, i) => f(p, d, i * 4, i)).map(n => ({ ...n, t: rnd(n.t) }))); },
  })),
];
export const loop = (p, nama, start, bar, prog) => { const l = LOOP.find(x => x.nama === nama), c = l.buat(p, start * 4, prog); if (bar) c.len = bar * 4; return c; };
const isi = (p, inst, daftar, o = {}) => {
  const l = LOOP.find(x => x.nama === daftar[0][0]);
  p.tracks.push(buatTrack(l.type, inst || l.inst, { color: WARNA[p.tracks.length % 8], ...o, clips: daftar.map(d => loop(p, ...d)) }));
};

export function laguContoh() {
  const p = buatProyek('Senja di pantura (contoh)', { bpm: 92, key: 7 });
  isi(p, null, [['Lo-fi santai', 4, 4], ['Pop lurus', 8, 8]]);
  isi(p, 'bass', [['Bas nada dasar', 4, 12]]);
  isi(p, null, [['Akor piano', 0, 16]], { fx: { reverb: .25 } });
  isi(p, null, [['Genjrengan gitar', 8, 8]], { fx: { high: 3, reverb: .15 } });
  isi(p, null, [['Melodi suling', 4, 4], ['Melodi suling', 12, 4]], { fx: { reverb: .45, delay: .3 } });
  p.tracks[2].vol = .65; p.tracks[3].vol = .6; p.tracks[3].pan = .3; p.tracks[4].vol = .6; p.tracks[4].pan = -.2;
  return p;
}
const susun = (name, o, isian) => { const p = buatProyek(name, o); isian.forEach(x => isi(p, ...x)); return p; };
export const BAWAAN = {
  contoh: laguContoh,
  koplo: () => susun('Goyang koplo', { bpm: 132, key: 9, scale: 'minor' }, [[null, [['Koplo', 0, 16]]], ['bass', [['Bas 808', 4, 12]]], [null, [['Organ dangdut', 0, 16]]], [null, [['Bonang gamelan', 8, 8, 'i VI III VII']], { fx: { reverb: .3 } }]]),
  trap: () => susun('Malam di tol', { bpm: 140, key: 5, scale: 'minor' }, [[null, [['Trap', 4, 16]]], [null, [['Bas 808', 4, 16]]], [null, [['Pad lembut', 0, 20]], { fx: { reverb: .4 } }], ['epiano', [['Arpeggio', 8, 12]], { fx: { delay: .3, reverb: .3 } }]]),
  house: () => susun('Lampu kota', { bpm: 122, key: 0, scale: 'minor' }, [[null, [['House', 0, 16]]], ['bass', [['Bas nada dasar', 4, 12, 'i VI III VII']]], ['epiano', [['Akor piano', 0, 16, 'i VI III VII']]], [null, [['Arpeggio', 8, 8]], { fx: { delay: .35 } }]]),
  gamelan: () => susun('Pagi di pendopo', { bpm: 84, key: 2 }, [[null, [['Jaipong', 4, 12]]], [null, [['Bonang gamelan', 0, 16]], { fx: { reverb: .45 } }], [null, [['Melodi suling', 4, 4], ['Melodi suling', 12, 4]], { fx: { reverb: .5 } }]]),
};
for (const [k, judul, , , o, isian] of LAGU_BARU) BAWAAN[k] = () => susun(judul, o, isian);
// Looper: satu progresi untuk semua loop dalam satu paket supaya selalu cocok
export const PAKET = [
  { nama: 'Lo-fi malam', bpm: 82, key: 9, scale: 'minor', prog: 'i VI III VII', isi: ['Lo-fi santai', 'Boom bap', 'Bas nada dasar', 'Akor sedih', 'Pad lembut', 'Petikan gitar', 'Melodi suling', 'Arpeggio'] },
  { nama: 'Koplo pesta', bpm: 132, key: 9, scale: 'minor', prog: 'i VI III VII', isi: ['Koplo', 'Dangdut klasik', 'Bas 808', 'Bas nada dasar', 'Organ dangdut', 'Genjrengan gitar', 'Melodi suling', 'Bonang gamelan'] },
  { nama: 'Trap gelap', bpm: 140, key: 5, scale: 'minor', prog: 'i VI III VII', isi: ['Trap', 'Drill', 'Bas 808', 'Pad lembut', 'Akor sedih', 'Arpeggio', 'String megah', 'Bonang gamelan'] },
  { nama: 'Pop ceria', bpm: 108, key: 7, scale: 'mayor', prog: 'I V vi IV', isi: ['Pop lurus', 'House', 'Bas nada dasar', 'Bas berjalan', 'Akor piano', 'Genjrengan gitar', 'String megah', 'Melodi suling'] },
];
PAKET.push(...PAKET_BARU);
export const TEMPLATE = [
  { nama: 'Rekam vokal', ket: 'Satu track mikrofon, langsung rekam', warna: WARNA[0], ikon: 'mik', buat() { const p = buatProyek('Vokal baru'); p.tracks.push(buatTrack('audio', '', { fx: { comp: .4, reverb: .2, low: -3, high: 2 } })); return p; } },
  { nama: 'Dangdut koplo', ket: 'Kendang, bas, organ, dan vokal', warna: WARNA[1], ikon: 'drum', buat() { const p = buatProyek('Koplo baru', { bpm: 132, key: 9, scale: 'minor' }); isi(p, null, [['Koplo', 0, 8]]); isi(p, 'bass', [['Bas 808', 0, 8]]); isi(p, null, [['Organ dangdut', 0, 8]]); p.tracks.push(buatTrack('audio', '', { color: WARNA[3], fx: { comp: .5, delay: .25, reverb: .3 } })); return p; } },
  { nama: 'Beat trap', ket: 'Drum 808, bas, dan pad', warna: WARNA[6], ikon: 'pad', buat() { const p = buatProyek('Trap baru', { bpm: 140, key: 5, scale: 'minor' }); isi(p, null, [['Trap', 0, 8]]); isi(p, null, [['Bas 808', 0, 8]]); isi(p, null, [['Pad lembut', 0, 8]], { fx: { reverb: .4 } }); return p; } },
  { nama: 'Lagu kosong', ket: 'Mulai dari nol', warna: WARNA[2], ikon: 'tambah', buat: () => buatProyek('Lagu baru') },
];
