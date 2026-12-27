// Pemisah vokal: jalan di worker, jadi layar tidak macet dan lagunya tidak dikirim ke mana pun.
// 2 dan 4 bagian memakai Spleeter (Deezer), ringan. 6 bagian memakai HT-Demucs (Meta), lebih teliti tapi berat.
import * as ort from './vendor/ort.js';

const N = 4096, H = 1024, F = 1024, T = 512, TEPI = 40, LANGKAH = T - 2 * TEPI;
const jendela = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
const kosin = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinus = Float32Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
const balik = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 12; b++) r |= (i >> b & 1) << (11 - b); return r; });
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = balik[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= N; l *= 2) {
    const s = l / 2, d = N / l;
    for (let a = 0; a < N; a += l) for (let k = 0, w = 0; k < s; k++, w += d) { const p = a + k, q = p + s, c = kosin[w], n = sinus[w], x = re[q] * c - im[q] * n, y = re[q] * n + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; }
  }
}

let sesi = [];
async function ambil(url, lapor) {
  const c = await caches.open('aan-model-1').catch(() => null), ada = await c?.match(url); if (ada) return ada.arrayBuffer();
  const r = await fetch(url); if (!r.ok || r.headers.get('content-type')?.includes('text')) throw Object.assign(new Error('model'), { kode: 'model' });
  const isi = [], baca = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await baca.read(); if (done) break; isi.push(value); n += value.length; lapor(n); }
  const b = new Blob(isi); await c?.put(url, new Response(b)).catch(() => {}); return b.arrayBuffer();
}
// Urutan bagian mengikuti urutan keluaran model
const RESEP = {
  2: { bagian: ['vokal', 'musik'], model: ['vokal.onnx', 'musik.onnx'], besar: 39.4e6 },
  4: { bagian: ['vokal', 'drum', 'bas', 'lain'], model: ['4-vokal.onnx', '4-drum.onnx', '4-bas.onnx', '4-lain.onnx'], besar: 78.9e6 },
  6: { bagian: ['drum', 'bas', 'lain', 'vokal', 'gitar', 'piano'], model: ['6-semua.onnx'], besar: 114.6e6 },
};
async function siapkan(resep, lapor) {
  const nama = ['./vendor/ort.wasm.gz', ...resep.model.map(m => './model/' + m)], maju = nama.map(() => 0), ke = i => n => { maju[i] = n; lapor(Math.min(1, maju.reduce((a, b) => a + b) / (resep.besar + 3.8e6))); };
  const [wasm, ...model] = await Promise.all(nama.map((u, i) => ambil(new URL(u, import.meta.url).href, ke(i))));
  ort.env.wasm.wasmBinary = await new Response(new Blob([wasm]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); ort.env.wasm.wasmPaths = { mjs: new URL('./vendor/ort-wasm-simd-threaded.js', import.meta.url).href };
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  sesi = []; while (model.length) sesi.push(await ort.InferenceSession.create(model.shift(), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }));
}
// Tiap bagian dibuat dari topeng energi antar model; bagian terakhir = sisa lagu, jadi jumlah semuanya persis lagu aslinya
async function pisah(L, R, lapor) {
  const n = L.length, bingkai = Math.ceil((n + N - H) / H), geser = N - H, Z = sesi.length - 1, hasil = Array.from({ length: Z }, () => [new Float32Array(n), new Float32Array(n)]), sr = new Float32Array(N), si = new Float32Array(N), h = new Float32Array(N / 2 + 1), h2 = new Float32Array(N / 2 + 1), re = new Float32Array(N), im = new Float32Array(N);
  const muat = f => { const a = f * H - geser; for (let i = 0; i < N; i++) { const k = a + i, w = k >= 0 && k < n ? jendela[i] : 0; re[i] = w && L[k] * w; im[i] = w && R[k] * w; } fft(re, im); };
  for (let m = 0; m < bingkai; m += LANGKAH) {
    const x = new Float32Array(2 * T * F);
    for (let t = 0; t < T; t++) {
      const f = m - TEPI + t; if (f < 0 || f >= bingkai) continue; muat(f); // kiri di bagian riil, kanan di imajiner: satu FFT untuk dua kanal
      for (let k = 0; k < F; k++) { const j = (N - k) % N, a = re[k], b = im[k], c = re[j], d = im[j]; x[t * F + k] = Math.hypot(a + c, b - d) / 2; x[(T + t) * F + k] = Math.hypot(b + d, c - a) / 2; }
    }
    const E = []; for (const o of sesi) E.push(Object.values(await o.run({ [o.inputNames[0]]: new ort.Tensor('float32', x, [2, 1, T, F]) }))[0].data);
    for (let t = TEPI; t < T - TEPI; t++) {
      const f = m - TEPI + t; if (f >= bingkai) break; muat(f); sr.set(re); si.set(im);
      for (let z = 0; z < Z; z++) {
        const topeng = (c, h) => { const o = (c * T + t) * F; let s = 0; for (let k = 0; k < F; k++) { let e = 1e-10; for (const d of E) e += d[o + k] ** 2; h[k] = E[z][o + k] ** 2 / e; if (k >= F - 128) s += h[k]; } h.fill(s / 128, F); }; topeng(0, h); topeng(1, h2);
        for (let k = 0; k <= N / 2; k++) {
          const j = (N - k) % N, a = sr[k], b = si[k], c = sr[j], d = si[j], lr = (a + c) / 2 * h[k], li = (b - d) / 2 * h[k], rr = (b + d) / 2 * h2[k], ri = (c - a) / 2 * h2[k];
          // susun lagi L + iR, sekalian konjugat supaya FFT maju dipakai sebagai balikan
          re[k] = lr - ri; im[k] = -(li + rr); re[j] = lr + ri; im[j] = -(rr - li);
        }
        fft(re, im); const a = f * H - geser, s = 1 / (N * 1.5), [vL, vR] = hasil[z]; for (let i = Math.max(0, -a), q = Math.min(N, n - a); i < q; i++) { const w = jendela[i] * s; vL[a + i] += re[i] * w; vR[a + i] -= im[i] * w; }
      }
    }
    lapor(Math.min(1, (m + LANGKAH) / bingkai));
  }
  return hasil;
}
async function pisah6(L, R, lapor) {
  const B = 2048, TT = 336, re = new Float32Array(N), im = new Float32Array(N), S = 343980, TUMPUK = S >> 2, LK = S - TUMPUK, n = L.length, jumlah = Math.max(1, Math.ceil((n - TUMPUK) / LK)), hasil = Array.from({ length: 6 }, () => [new Float32Array(n), new Float32Array(n)]);
  let kuat = 1e-4; for (const d of [L, R]) for (const v of d) kuat = Math.max(kuat, Math.abs(v)); // samakan kerasnya dulu, model tidak suka lagu yang sangat pelan
  for (let m = 0; m < jumlah; m++) {
    const a = m * LK, x = new Float32Array(2 * S), p = Math.min(S, n - a); for (let i = 0; i < p; i++) { x[i] = L[a + i] / kuat; x[S + i] = R[a + i] / kuat; }
    // Model menerima gelombang dan spektrumnya, lalu mengembalikan keduanya; hasil akhirnya jumlah dari dua cabang itu
    const spek = new Float32Array(4 * B * TT), dari = i => { if (i < 0) i = -i; return i < S ? i : 2 * S - 2 - i; };
    for (let t = 0; t < TT; t++) {
      for (let i = 0; i < N; i++) { const k = dari(t * H - 1536 + i), w = jendela[i]; re[i] = x[k] * w; im[i] = x[S + k] * w; } fft(re, im);
      for (let k = 0; k < B; k++) { const j = (N - k) % N, a = re[k], b = im[k], c = re[j], d = im[j], q = k * TT + t, u = .5 / 64; spek[q] = (a + c) * u; spek[B * TT + q] = (b - d) * u; spek[2 * B * TT + q] = (b + d) * u; spek[3 * B * TT + q] = (c - a) * u; }
    }
    const [iw, is] = sesi[0].inputNames, [os, ow] = sesi[0].outputNames, y = await sesi[0].run({ [iw]: new ort.Tensor('float32', x, [1, 2, S]), [is]: new ort.Tensor('float32', spek, [1, 4, B, TT]) }), Y = y[os].data, W = y[ow].data;
    for (let z = 0; z < 6; z++) {
      const g = W.subarray(z * 2 * S, (z * 2 + 2) * S), o = z * 4 * B * TT;
      for (let t = 0; t < TT; t++) {
        re.fill(0); im.fill(0);
        for (let k = 0; k < B; k++) { const q = o + k * TT + t, lr = Y[q], li = Y[q + B * TT], rr = Y[q + 2 * B * TT], ri = Y[q + 3 * B * TT]; if (!k) { re[0] = lr; im[0] = -rr; continue; } re[k] = lr - ri; im[k] = -(li + rr); re[N - k] = lr + ri; im[N - k] = -(rr - li); }
        fft(re, im); const a = t * H - 1536; for (let i = Math.max(0, -a), q = Math.min(N, S - a); i < q; i++) { const w = jendela[i] / 96; g[a + i] += re[i] * w; g[S + a + i] -= im[i] * w; } // 96 = akar N × 1,5
      }
      for (let c = 0; c < 2; c++) { const d = hasil[z][c]; for (let i = 0; i < p; i++) { const w = m && i < TUMPUK ? i / TUMPUK : m < jumlah - 1 && i >= LK ? (S - i) / TUMPUK : 1; d[a + i] += g[c * S + i] * w * kuat; } }
    }
    lapor((m + 1) / jumlah);
  }
  return hasil;
}
onmessage = async ({ data: { L, R, jumlah = 2 } }) => {
  try {
    const resep = RESEP[jumlah]; await siapkan(resep, p => postMessage({ unduh: p })); postMessage({ maju: 0 }); const lapor = p => postMessage({ maju: p });
    const h = jumlah === 6 ? await pisah6(L, R, lapor) : await pisah(L, R, lapor);
    if (jumlah === 6) { const s = h[2]; for (const [c, asal] of [[0, L], [1, R]]) for (let i = 0; i < asal.length; i++) { let j = 0; for (let z = 0; z < 6; z++) if (z !== 2) j += h[z][c][i]; s[c][i] = asal[i] - j; } }
    else { for (const [c, asal] of [[0, L], [1, R]]) for (let i = 0; i < asal.length; i++) for (const b of h) asal[i] -= b[c][i]; h.push([L, R]); }
    postMessage({ bagian: resep.bagian.map((k, i) => [k, h[i]]) }, h.flatMap(b => b.map(d => d.buffer)));
  } catch (e) { postMessage({ gagal: e.kode || 'proses', ket: String(e?.message || e) }); }
};
