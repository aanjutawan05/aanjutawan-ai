// Pemisah vokal: jalan di worker, jadi layar tidak macet dan lagunya tidak dikirim ke mana pun.
// Model Spleeter 2 stems (Deezer) menebak bagian vokal tiap 12 detik; musik = lagu asli dikurangi vokal.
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

let sesi;
async function ambil(url, lapor) {
  const c = await caches.open('aan-model-1').catch(() => null), ada = await c?.match(url); if (ada) return ada.arrayBuffer();
  const r = await fetch(url); if (!r.ok || r.headers.get('content-type')?.includes('text')) throw Object.assign(new Error('model'), { kode: 'model' });
  const isi = [], baca = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await baca.read(); if (done) break; isi.push(value); n += value.length; lapor(n); }
  const b = new Blob(isi); await c?.put(url, new Response(b)).catch(() => {}); return b.arrayBuffer();
}
async function siapkan(lapor) {
  if (sesi) return; const total = 43.2e6, maju = [0, 0, 0], ke = i => n => { maju[i] = n; lapor(Math.min(1, (maju[0] + maju[1] + maju[2]) / total)); };
  const [wasm, v, m] = await Promise.all(['./vendor/ort.wasm.gz', './model/vokal.onnx', './model/musik.onnx'].map((u, i) => ambil(new URL(u, import.meta.url).href, ke(i))));
  ort.env.wasm.wasmBinary = await new Response(new Blob([wasm]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); ort.env.wasm.wasmPaths = { mjs: new URL('./vendor/ort-wasm-simd-threaded.js', import.meta.url).href };
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }; sesi = [await ort.InferenceSession.create(v, o), await ort.InferenceSession.create(m, o)];
}
async function pisah(L, R, lapor) {
  const n = L.length, bingkai = Math.ceil((n + N - H) / H), geser = N - H, vL = new Float32Array(n), vR = new Float32Array(n), re = new Float32Array(N), im = new Float32Array(N);
  const muat = f => { const a = f * H - geser; for (let i = 0; i < N; i++) { const k = a + i, w = k >= 0 && k < n ? jendela[i] : 0; re[i] = w && L[k] * w; im[i] = w && R[k] * w; } fft(re, im); };
  for (let m = 0; m < bingkai; m += LANGKAH) {
    const x = new Float32Array(2 * T * F);
    for (let t = 0; t < T; t++) {
      const f = m - TEPI + t; if (f < 0 || f >= bingkai) continue; muat(f); // kiri di bagian riil, kanan di imajiner: satu FFT untuk dua kanal
      for (let k = 0; k < F; k++) { const j = (N - k) % N, a = re[k], b = im[k], c = re[j], d = im[j]; x[t * F + k] = Math.hypot(a + c, b - d) / 2; x[(T + t) * F + k] = Math.hypot(b + d, c - a) / 2; }
    }
    const masuk = () => ({ [sesi[0].inputNames[0]]: new ort.Tensor('float32', x, [2, 1, T, F]) }), V = Object.values(await sesi[0].run(masuk()))[0].data, A = Object.values(await sesi[1].run(masuk()))[0].data;
    for (let t = TEPI; t < T - TEPI; t++) {
      const f = m - TEPI + t; if (f >= bingkai) break; muat(f);
      const g = c => { const o = (c * T + t) * F, h = new Float32Array(N / 2 + 1); let s = 0; for (let k = 0; k < F; k++) { const v = V[o + k] ** 2, a = A[o + k] ** 2; h[k] = v / (v + a + 1e-10); if (k >= F - 128) s += h[k]; } h.fill(s / 128, F); return h; }, gL = g(0), gR = g(1);
      for (let k = 0; k <= N / 2; k++) {
        const j = (N - k) % N, a = re[k], b = im[k], c = re[j], d = im[j], lr = (a + c) / 2 * gL[k], li = (b - d) / 2 * gL[k], rr = (b + d) / 2 * gR[k], ri = (c - a) / 2 * gR[k];
        // susun lagi L + iR, sekalian konjugat supaya FFT maju dipakai sebagai balikan
        re[k] = lr - ri; im[k] = -(li + rr); re[j] = lr + ri; im[j] = -(rr - li);
      }
      fft(re, im); const a = f * H - geser, s = 1 / (N * 1.5); for (let i = Math.max(0, -a), z = Math.min(N, n - a); i < z; i++) { const w = jendela[i] * s; vL[a + i] += re[i] * w; vR[a + i] -= im[i] * w; }
    }
    lapor(Math.min(1, (m + LANGKAH) / bingkai));
  }
  return [vL, vR];
}
onmessage = async ({ data: { L, R } }) => {
  try {
    await siapkan(p => postMessage({ unduh: p })); postMessage({ maju: 0 });
    const [vL, vR] = await pisah(L, R, p => postMessage({ maju: p })); for (let i = 0; i < L.length; i++) { L[i] -= vL[i]; R[i] -= vR[i]; }
    postMessage({ vokal: [vL, vR], musik: [L, R] }, [vL.buffer, vR.buffer, L.buffer, R.buffer]);
  } catch (e) { postMessage({ gagal: e.kode || 'proses', ket: String(e?.message || e) }); }
};
