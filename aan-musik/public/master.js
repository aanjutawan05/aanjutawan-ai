// Mastering: warna suara, kepadatan, lebar stereo, lalu kerasnya disamakan ke target dan puncaknya dijaga.
import { suruh } from './tukang.js';

// target dalam LUFS: -14 sesuai YouTube dan Spotify, makin mendekati 0 makin keras
export const MASTERING = {
  mati: { nama: 'Tanpa mastering', ket: 'Campuran apa adanya' },
  seimbang: { nama: 'Seimbang', ket: 'Aman untuk semua genre', low: 1, high: 1.5, comp: .3, target: -13 }, alami: { nama: 'Alami', ket: 'Hampir tidak mengubah warna', comp: .12, target: -14 },
  hangat: { nama: 'Hangat', ket: 'Bas tebal, treble lembut', low: 3, high: -1.5, comp: .35, jenuh: .25, target: -13 }, terang: { nama: 'Terang', ket: 'Vokal dan gitar lebih jelas', low: -1, mid: .5, high: 4, comp: .3, target: -13 },
  vokal: { nama: 'Vokal di depan', ket: 'Suara penyanyi menonjol', low: -1.5, mid: 2.5, high: 2, comp: .35, target: -13 }, bas: { nama: 'Bas besar', ket: 'EDM, hip-hop, DJ', low: 5, mid: -1, high: 1.5, comp: .45, target: -11 },
  luas: { nama: 'Luas', ket: 'Stereo lebar di headphone', low: 1, high: 2.5, comp: .25, lebar: .5, target: -13 }, film: { nama: 'Sinematik', ket: 'Megah, dinamika terjaga', low: 2.5, mid: -1, high: 2, comp: .15, lebar: .35, target: -15 },
  acuan: { nama: 'Seperti lagu acuan', ket: 'Meniru warna dan keras lagu pilihanmu', comp: .35, target: -13 },
  punch: { nama: 'Menghentak', ket: 'Pukulan drum lebih terasa', low: 2.5, mid: -.5, high: 2, comp: .55, serang: .03, target: -11 }, lantang: { nama: 'Lantang', ket: 'Keras dan padat', low: 2, high: 2, comp: .7, jenuh: .2, target: -9 },
};
export const EQ0 = { low: 0, mid: 0, high: 0 };
export function aturan(o) { // o: { master, mkuat, meq }
  const x = MASTERING[o?.master]; if (!x?.target) return null; const k = o.mkuat ?? 1, e = { ...EQ0, ...o.meq };
  return { low: (x.low || 0) * k + e.low, mid: (x.mid || 0) * k + e.mid, high: (x.high || 0) * k + e.high, comp: x.comp * k, jenuh: (x.jenuh || 0) * k, lebar: (x.lebar || 0) * k, serang: x.serang || .008, target: -16 + ((o.master === 'acuan' && o.mtarget || x.target) + 16) * k };
}

const kurvaJenuh = v => { const n = 1025, c = new Float32Array(n), a = 1 + v * 2; for (let i = 0; i < n; i++) c[i] = Math.tanh((i / 512 - 1) * a) / Math.tanh(a); return c; };
// Rantai yang sama dipakai saat memutar langsung dan saat ekspor
export function rantai(ctx) {
  const f = (type, hz, Q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (Q) b.Q.value = Q; return b; };
  const masuk = f('lowshelf', 140), mid = f('peaking', 2200, .7), high = f('highshelf', 6500), ws = ctx.createWaveShaper(), c = ctx.createDynamicsCompressor(), bagi = ctx.createChannelSplitter(2), gab = ctx.createChannelMerger(2), keluar = ctx.createGain();
  masuk.channelCount = 2; masuk.channelCountMode = 'explicit'; masuk.connect(mid).connect(high).connect(ws).connect(c).connect(bagi);
  const g = [0, 1, 2, 3].map(i => { const n = ctx.createGain(); bagi.connect(n, i >> 1); n.connect(gab, 0, i & 1); return n; }); gab.connect(keluar);
  let jenuh = 0;
  return { masuk, keluar, atur(x) {
    masuk.gain.value = x?.low || 0; mid.gain.value = x?.mid || 0; high.gain.value = x?.high || 0; if (jenuh !== (x?.jenuh || 0)) { jenuh = x?.jenuh || 0; ws.curve = jenuh ? kurvaJenuh(jenuh) : null; }
    c.threshold.value = x?.comp ? -10 - x.comp * 14 : 0; c.ratio.value = x?.comp ? 1.5 + x.comp * 2.5 : 1; c.knee.value = 12; c.attack.value = x?.serang || .008; c.release.value = .18;
    const l = 1 + (x?.lebar || 0); g[0].gain.value = g[3].gain.value = (1 + l) / 2; g[1].gain.value = g[2].gain.value = (1 - l) / 2;
  } };
}

// ---------- ukuran keras (ITU-R BS.1770) ----------
export function lufs(kanal, sr) {
  const saring = (x, b, a) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return i => { const v = x(i), y = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }; };
  const A = 10 ** (3.999843853973347 / 40), K = f => Math.tan(Math.PI * f / sr), k = K(1681.974450955533), q = .7071752369554196, Vh = A * A, Vb = Vh ** .4996667741545416, a0 = 1 + k / q + k * k;
  const b1 = [(Vh + Vb * k / q + k * k) / a0, 2 * (k * k - Vh) / a0, (Vh - Vb * k / q + k * k) / a0], a1 = [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
  const h = K(38.13547087602444), qh = .5003270373238773, c0 = 1 + h / qh + h * h, a2 = [1, 2 * (h * h - 1) / c0, (1 - h / qh + h * h) / c0];
  const n = kanal[0].length, B = Math.round(sr / 10), blok = new Float64Array(Math.floor(n / B));
  for (const d of kanal) { const y = saring(saring(i => d[i], b1, a1), [1, -2, 1], a2); for (let j = 0; j < blok.length; j++) { let s = 0; for (let i = j * B, z = i + B; i < z; i++) { const v = y(i); s += v * v; } blok[j] += s / B; } }
  const J = []; for (let j = 0; j + 4 <= blok.length; j++) J.push((blok[j] + blok[j + 1] + blok[j + 2] + blok[j + 3]) / 4);
  const db = e => -.691 + 10 * Math.log10(e || 1e-12), rata = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), hidup = J.filter(e => db(e) > -70); if (!hidup.length) return -70;
  const batas = db(rata(hidup)) - 10; return db(rata(hidup.filter(e => db(e) > batas)));
}
// Penjaga puncak dengan antisipasi 5 ms: gain turun sebelum puncaknya datang, jadi tidak pecah
export function batasi(kanal, sr, gain, atap = .89) {
  const n = kanal[0].length, W = Math.round(sr * .005), lepas = 1 - Math.exp(-1 / (sr * .08)), g = new Float32Array(n + W), ant = new Int32Array(W + 2), perlu = i => { let p = 0; if (i < n) for (const d of kanal) p = Math.max(p, Math.abs(d[i])); p *= gain; return p > atap ? atap / p : 1; };
  const nilai = new Float32Array(n + W + 1); for (let i = 0; i < nilai.length; i++) nilai[i] = perlu(i);
  let a = 0, z = 0, r = 1; const U = ant.length; // antrean menurun: nilai terkecil di jendela [i, i+W]
  for (let i = 0; i < n + W; i++) { while (z > a && nilai[ant[(z - 1) % U]] >= nilai[i]) z--; ant[z++ % U] = i; const k = i - W; if (k < 0) continue; while (ant[a % U] < k) a++; const m = nilai[ant[a % U]]; r = Math.min(m, r + (1 - r) * lepas); g[k] = r; }
  let s = W + 1; // rata-rata W+1 nilai ke belakang; sebelum awal dianggap 1
  for (let i = 0; i < n; i++) { s += g[i] - (i > W ? g[i - W - 1] : 1); nilai[i] = Math.min(1, s / (W + 1)); }
  for (const d of kanal) for (let i = 0; i < n; i++) d[i] = Math.max(-atap, Math.min(atap, d[i] * gain * nilai[i]));
}
export function selesaikan(L, R, sr, target) {
  const asal = lufs([L, R], sr); let hasil = asal;
  if (asal > -69) { const g = Math.min(24, target - asal); batasi([L, R], sr, 10 ** (g / 20)); hasil = lufs([L, R], sr); }
  let p = 0; for (const d of [L, R]) for (const v of d) p = Math.max(p, Math.abs(v)); return { L, R, lufs: hasil, puncak: 20 * Math.log10(p || 1e-6) };
}
// Hasil mastering satu lagu utuh. Mengembalikan { buf, lufs, puncak }
export async function masterkan(buf, o) {
  const x = aturan(o), n = buf.length, sr = buf.sampleRate, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new O(2, n, sr);
  if (!x) return { buf, lufs: null, puncak: null };
  const s = ctx.createBufferSource(), r = rantai(ctx); s.buffer = buf; r.atur(x); s.connect(r.masuk); r.keluar.connect(ctx.destination); s.start();
  const h = await ctx.startRendering(), d = await suruh('master', h.getChannelData(0), h.getChannelData(1), sr, x.target); h.copyToChannel(d.L, 0); h.copyToChannel(d.R, 1); return { buf: h, lufs: d.lufs, puncak: d.puncak };
}
