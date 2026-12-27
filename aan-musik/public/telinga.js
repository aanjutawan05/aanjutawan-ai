// "Telinga" aplikasi: bersihkan noise, ubah senandung jadi not, cari akor, dan ukur warna suara. Hitungan murni, dijalankan di worker.
import { deteksi, kunciDariHitungan } from './nada.js';
import { lufs } from './master.js';

const tabel = new Map();
export function fft(re, im, balik) {
  const n = re.length; let T = tabel.get(n);
  if (!T) { T = { c: new Float64Array(n / 2), s: new Float64Array(n / 2), r: new Uint32Array(n) }; for (let i = 0; i < n / 2; i++) { T.c[i] = Math.cos(2 * Math.PI * i / n); T.s[i] = Math.sin(2 * Math.PI * i / n); } for (let i = 1; i < n; i++) T.r[i] = (T.r[i >> 1] >> 1) | (i & 1 ? n >> 1 : 0); tabel.set(n, T); }
  for (let i = 0; i < n; i++) { const j = T.r[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let L = 2; L <= n; L *= 2) for (let h = L / 2, q = n / L, i = 0; i < n; i += L) for (let k = 0; k < h; k++) {
    const c = T.c[k * q], s = balik ? T.s[k * q] : -T.s[k * q], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
  }
  if (balik) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

// ---------- bersihkan noise ----------
// Noise yang ajek (kipas, AC, desis) dikenali dari bagian paling pelan di tiap frekuensi, lalu dikurangi
export function bersihkan(kanal, sr, kuat = .7) {
  const N = 2048, H = 512, B = N / 2 + 1, n = kanal[0].length, F = Math.ceil(n / H) + 4, A = kanal[0], C = kanal[1] || kanal[0], w = Float64Array.from({ length: N }, (_, i) => Math.sqrt(.5 - .5 * Math.cos(2 * Math.PI * i / N)));
  const re = new Float64Array(N), im = new Float64Array(N), P = new Float32Array(F * B), ambil = f => { const a = (f - 3) * H; for (let i = 0; i < N; i++) { const j = a + i; re[i] = j >= 0 && j < n ? A[j] * w[i] : 0; im[i] = j >= 0 && j < n ? C[j] * w[i] : 0; } fft(re, im); };
  let puncak = 0; for (let f = 0; f < F; f++) { ambil(f); let e = 0; for (let k = 0; k < B; k++) { const m = (N - k) % N; e += P[f * B + k] = (re[k] ** 2 + im[k] ** 2 + re[m] ** 2 + im[m] ** 2) / 2; } puncak = Math.max(puncak, e); }
  // Hening digital (nol mutlak) tidak ikut dihitung sebagai noise
  const sah = []; for (let f = 2; f < F - 2; f++) { let e = 0; for (let k = 0; k < B; k += 4) e += P[f * B + k]; if (e > puncak * 1e-12 && e > 1e-9) sah.push(f); } if (sah.length < 20) return kanal.map(x => x.slice());
  const noise = new Float32Array(B), kol = new Float32Array(sah.length); for (let k = 0; k < B; k++) { for (let i = 0; i < sah.length; i++) { const f = sah[i]; kol[i] = (P[(f - 2) * B + k] + P[(f - 1) * B + k] + P[f * B + k] + P[(f + 1) * B + k] + P[(f + 2) * B + k]) / 5; } noise[k] = kol.slice().sort()[Math.floor(sah.length * .1)] * 1.9; }
  const lantai = 10 ** (-(6 + 26 * kuat) / 20), lebih = 1.2 + 1.8 * kuat, out = kanal.map(() => new Float32Array(n)), g = new Float32Array(B), h = new Float32Array(B), dulu = new Float32Array(B);
  for (let f = 0; f < F; f++) {
    ambil(f); for (let k = 0; k < B; k++) { const s = P[f * B + k] / (noise[k] * lebih + 1e-20), a = .92 * dulu[k] + .08 * Math.max(0, s - 1), pr = Math.max(a, .35 * Math.max(0, s - 2)); g[k] = Math.max(lantai, pr / (1 + pr)); dulu[k] = g[k] ** 2 * s; }
    for (let k = 0; k < B; k++) h[k] = k && k < B - 1 ? g[k - 1] * .25 + g[k] * .5 + g[k + 1] * .25 : g[k];
    for (let k = 0; k < N; k++) { const v = h[k < B ? k : N - k]; re[k] *= v; im[k] *= v; } fft(re, im, true);
    const a = (f - 3) * H; for (let i = Math.max(0, -a); i < N && a + i < n; i++) { out[0][a + i] += re[i] * w[i] / 2; if (out[1]) out[1][a + i] += im[i] * w[i] / 2; }
  }
  return out;
}

// ---------- senandung jadi not ----------
// Hasil: [{ t, d (detik), n (nomor nada), v }]
export function jadiNot(x, sr) {
  const { f0, hop } = deteksi(x, sr), dt = hop / sr, m = f0.map(f => f ? 69 + 12 * Math.log2(f / 440) : null), E = f0.map((_, i) => { let s = 0; for (let j = i * hop, z = Math.min(x.length, j + hop * 2); j < z; j += 2) s += x[j] * x[j]; return Math.sqrt(s / hop); }), puncak = Math.max(...E.length ? E.reduce((a, v) => [Math.max(a[0], v)], [0]) : [0]);
  // Orang jarang bernyanyi pas 440 Hz, jadi melesetnya diukur dulu
  let c = 0, s = 0; for (const v of m) if (v != null) { c += Math.cos(2 * Math.PI * v); s += Math.sin(2 * Math.PI * v); } const geser = Math.atan2(s, c) / (2 * Math.PI), hasil = [];
  let kini = null, kosong = 0, top = 0, dasar = Infinity; const tutup = i => { if (kini && (i - kini.a) * dt >= .07) { const u = kini.m.slice().sort((a, b) => a - b), e = kini.e / kini.m.length; hasil.push({ t: kini.a * dt, d: (i - kini.a) * dt, n: Math.round(u[u.length >> 1] - geser), v: Math.min(1, .35 + .65 * Math.sqrt(e / (puncak || 1))) }); } kini = null; };
  for (let i = 0; i < m.length; i++) {
    const v = m[i] != null && E[i] > puncak * .04 ? m[i] : null; if (v == null) { if (kini && ++kosong >= 4) tutup(i - 3); continue; } kosong = 0;
    if (kini) {
      const r = kini.m.slice(-12).reduce((a, b) => a + b, 0) / Math.min(12, kini.m.length); kini.beda = Math.abs(v - r) > .6 ? (kini.beda || 0) + 1 : 0;
      if (E[i] < dasar) { dasar = E[i]; } const lagi = dasar < top * .5 && E[i] > dasar * 1.8 && E[i] > top * .6; top = Math.max(top, E[i]); // nada sama yang ditekan ulang
      if (kini.beda >= 3) { tutup(i - 2); } else if (lagi) tutup(i - 1);
    }
    if (!kini) { kini = { a: i, m: [], e: 0 }; top = E[i]; dasar = Infinity; } kini.m.push(v); kini.e += E[i]; if (E[i] >= top) dasar = Infinity;
  }
  tutup(m.length); return hasil;
}

// ---------- cari akor ----------
// langkah: panjang satu ruas dalam detik. Hasil: { akor: [[akar 0–11, minor?] | null, …], kunci, tangga }
export function cariAkor(x, sr, langkah) {
  const q = Math.max(1, Math.round(sr / 11025)), r = sr / q, n = Math.floor(x.length / q), y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < q; j++) s += x[i * q + j]; y[i] = s / q; }
  const N = 8192, w = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float64Array(N), im = new Float64Array(N), J = Math.max(1, Math.round(x.length / sr / langkah)), kroma = [], total = Array(12).fill(0), kera = []; const kls = [], bas = []; for (let k = 0; k < N / 2; k++) { const f = k * r / N, m = 69 + 12 * Math.log2(f / 440), b = Math.round(m); kls[k] = f > 55 && f < 2000 && Math.abs(m - b) < .35 ? ((b % 12) + 12) % 12 : -1; bas[k] = f > 38 && f < 180 && Math.abs(m - b) < .4 ? ((b % 12) + 12) % 12 : -1; }
  for (let j = 0; j < J; j++) {
    const h = Array(12).fill(0), hb = Array(12).fill(0); let e = 0;
    for (const p of [.3, .5, .7]) {
      const a = Math.round((j + p) * langkah * r - N / 2); for (let i = 0; i < N; i++) { const v = y[a + i] || 0; re[i] = v * w[i]; im[i] = 0; e += v * v; } fft(re, im);
      const M = new Float64Array(N / 2); for (let k = 1; k < N / 2; k++) M[k] = Math.hypot(re[k], im[k]); for (let k = 2; k < N / 2 - 1; k++) if (M[k] > M[k - 1] && M[k] >= M[k + 1]) { if (kls[k] >= 0) h[kls[k]] += Math.sqrt(M[k]) * (k * r / N < 1000 ? 1 : .5); if (bas[k] >= 0) hb[bas[k]] = Math.max(hb[bas[k]], Math.sqrt(M[k])); }
    }
    const mx = Math.max(...h) || 1, mb = Math.max(...hb) || 1; kera.push(e); kroma.push(h.map((v, i) => v / mx + .25 * hb[i] / mb)); h.forEach((v, i) => total[i] += v / mx);
  }
  const K = kunciDariHitungan(total), skala = K && (K.tangga === 'mayor' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10, 11]).map(v => (v + K.kunci) % 12), C = []; for (let a = 0; a < 12; a++) for (const minor of [false, true]) C.push([a, minor]);
  const nilai = h => { const m = h.reduce((a, v) => a + v, 0) / 12, z = Math.sqrt(h.reduce((a, v) => a + (v - m) ** 2, 0)) || 1; return C.map(([a, minor]) => { const N3 = [a, (a + (minor ? 3 : 4)) % 12, (a + 7) % 12]; let s = 0; N3.forEach((v, i) => s += (h[v] - m) * [1.1, .95, .95][i]); return s / z / 1.5 + (skala && N3.every(v => skala.includes(v)) ? .06 : 0); }); };
  // Viterbi: akor cenderung bertahan, jadi loncatan sesaat diabaikan
  const T = [], D = []; let S = nilai(kroma[0]); D.push(S); for (let j = 1; j < J; j++) { const v = nilai(kroma[j]); let b = 0; for (let i = 1; i < 24; i++) if (S[i] > S[b]) b = i; const asal = [], baru = v.map((u, i) => { const tetap = S[i] + .12, ganti = S[b]; asal.push(tetap >= ganti ? i : b); return u + Math.max(tetap, ganti); }); T.push(asal); S = baru; }
  let i = S.indexOf(Math.max(...S)); const jalan = [i]; for (let j = T.length - 1; j >= 0; j--) jalan.unshift(i = T[j][i]); const pk = Math.max(...kera), akor = jalan.map((v, j) => kera[j] < pk * 1e-4 ? null : C[v]);
  // Nada dasar ditebak lagi dari akornya; lagu biasanya dibuka dan ditutup di akor dasarnya
  const h = Array(12).fill(0), ada = akor.filter(Boolean); for (const [a, minor] of ada) { h[a] += 1.2; h[(a + (minor ? 3 : 4)) % 12] += .9; h[(a + 7) % 12] += 1; }
  const cocok = (c, k, t) => c && c[0] === k && c[1] === (t === 'minor') ? .12 : 0, Q = kunciDariHitungan(h, (k, t) => cocok(ada[0], k, t) + cocok(ada.at(-1), k, t));
  return { akor, kunci: Q?.kunci ?? 0, tangga: Q?.tangga ?? 'mayor' };
}

// ---------- ukuran untuk mix otomatis dan meniru lagu acuan ----------
export const ukur = (L, R, sr) => lufs([L, R], sr);
export const PITA = [[30, 160], [250, 700], [1300, 3800], [7000, 15000]];
export function warna(L, R, sr) { // keras rata-rata (dB) di empat pita + LUFS
  const N = 4096, w = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(4), H = Math.max(N, Math.floor(L.length / 1500));
  for (let a = 0; a + N < L.length; a += H) { for (let i = 0; i < N; i++) { re[i] = L[a + i] * w[i]; im[i] = R[a + i] * w[i]; } fft(re, im); PITA.forEach(([p, q], j) => { let s = 0; const k0 = Math.ceil(p * N / sr), k1 = Math.floor(q * N / sr); for (let k = k0; k <= k1; k++) s += re[k] ** 2 + im[k] ** 2 + re[N - k] ** 2 + im[N - k] ** 2; P[j] += s / (k1 - k0 + 1); }); }
  return { pita: [...P].map(v => 10 * Math.log10(v + 1e-12)), lufs: lufs([L, R], sr) };
}
// Setelan mastering supaya warna dan keras lagu mendekati acuan
export function tiru(aku, acuan) {
  const b = i => (acuan.pita[i] - acuan.pita[1]) - (aku.pita[i] - aku.pita[1]), j = v => Math.round(Math.min(6, Math.max(-6, v * .8)) * 2) / 2;
  return { meq: { low: j(b(0)), mid: j(b(2)), high: j(b(3)) }, mtarget: Math.round(Math.min(-8, Math.max(-18, acuan.lufs)) * 2) / 2 };
}

// ---------- mix otomatis ----------
const BANDING = { vokal: 0, drum: -1.5, bas: -4, melodi: -4.5, akor: -9, musik: -5 };
export const NAMA_PERAN = { vokal: 'Vokal', drum: 'Drum', bas: 'Bas', melodi: 'Melodi', akor: 'Pengiring', musik: 'Musik' };
export function peran(t) {
  const n = t.name.toLowerCase(); if (t.type === 'drum' || /drum|kendang|beat|perkusi/.test(n)) return 'drum'; if ((t.inst || '').startsWith('bass') || /\bbas(s)?\b/.test(n)) return 'bas';
  if (t.type === 'audio') return /gitar|piano|keyboard|synth|lain|musik|instrumen|suling/.test(n) ? 'musik' : 'vokal';
  let not = 0, saat = new Set(); t.clips.forEach((c, i) => c.notes?.forEach(x => { not++; saat.add(i + ':' + x.t.toFixed(2)); })); return not / (saat.size || 1) > 1.6 ? 'akor' : 'melodi';
}
// Efek yang masih kosong diisi sesuai peran; yang sudah kamu atur tidak disentuh
export function siapkanMix(tracks) {
  const isi = (t, o) => { for (const k in o) if (!t.fx[k]) t.fx[k] = o[k]; }; let sisi = 0;
  for (const t of tracks) { const p = peran(t); if (p === 'vokal') isi(t, { low: -4, high: 2, comp: .4, reverb: .14 }); else if (p === 'akor') isi(t, { low: -4, reverb: .12 }); else if (p === 'melodi') isi(t, { low: -3, reverb: .15 }); else if (p === 'bas') isi(t, { comp: .4 }); if (['akor', 'melodi', 'musik'].includes(p) && !t.pan && !t.auto?.pan) { t.pan = [-.25, .25, -.45, .45][sisi % 4]; sisi++; } }
  if (sisi === 1) { const t = tracks.find(t => Math.abs(t.pan) === .25); if (t) t.pan = 0; }
  return tracks;
}
// keras: { idTrack: LUFS hasil render dengan volume sekarang }. Mengembalikan { idTrack: volume baru }
export function hitungVolume(tracks, keras) {
  const g = {}; for (const t of tracks) if (keras[t.id] > -69) g[t.id] = BANDING[peran(t)] - keras[t.id] + 20 * Math.log10(t.vol ** 2 * 1.5 + 1e-9); const mx = Math.max(...Object.values(g)), h = {}, atas = 20 * Math.log10(.88 ** 2 * 1.5);
  for (const k in g) h[k] = Math.round(Math.max(.05, Math.sqrt(10 ** ((g[k] - mx + atas) / 20) / 1.5)) * 100) / 100; return h;
}
