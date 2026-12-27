// Ubah tempo tanpa mengubah nada (WSOLA), ubah nada tanpa mengubah tempo, dan tebak tempo rekaman.
function regang(kanal, sr, f) { // f: panjang baru / panjang lama
  const n = kanal[0].length, N = Math.round(sr * .046 / 2) * 2, H = N / 2, S = Math.round(sr * .012), D = 8, z = Math.max(1, Math.round(n * f)), out = kanal.map(() => new Float32Array(z + N)), w = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  const m = new Float32Array(n), k = new Float32Array(Math.ceil(n / D)); for (const d of kanal) for (let i = 0; i < n; i++) m[i] += d[i]; for (let i = 0; i < k.length; i++) { let s = 0; for (let j = i * D, e = Math.min(n, j + D); j < e; j++) s += m[j]; k[i] = s; }
  // Cari potongan yang paling menyambung dengan akhir potongan sebelumnya
  const mirip = (x, a, b, L, lgk) => { let s = 0, e = 1e-9; for (let i = 0; i < L; i += lgk) { const u = x[a + i] || 0, v = x[b + i] || 0; s += u * v; e += v * v; } return s / Math.sqrt(e); };
  let lalu = -1;
  for (let t = 0, i = 0; t < z + H; t += H, i++) {
    const cita = Math.round(t / f - H); let a = cita;
    if (i > 0) {
      const lanjut = lalu + H; let baik = -Infinity, g = cita; for (let d = -S; d <= S; d += D) { const v = mirip(k, Math.round(lanjut / D), Math.round((cita + d) / D), H / D, 1); if (v > baik) { baik = v; g = cita + d; } }
      baik = -Infinity; for (let d = -D; d <= D; d++) { const v = mirip(m, lanjut, g + d, H, 3); if (v > baik) { baik = v; a = g + d; } }
    }
    for (let c = 0; c < kanal.length; c++) { const x = kanal[c], y = out[c]; for (let j = Math.max(0, H - t); j < N; j++) { const s = a + j; if (s >= 0 && s < n) y[t - H + j] += x[s] * w[j]; } }
    lalu = a;
  }
  return out.map(d => d.slice(0, z));
}
const cuplik = (x, r) => { const n = Math.max(1, Math.round(x.length / r)), y = new Float32Array(n), q = i => x[Math.min(x.length - 1, Math.max(0, i))]; for (let i = 0; i < n; i++) { const p = i * r, k = Math.floor(p), t = p - k, a = q(k - 1), b = q(k), c = q(k + 1), d = q(k + 2); y[i] = b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); } return y; };
export function ubahTempo(kanal, sr, { laju = 1, semi = 0 }) {
  const r = 2 ** (semi / 12), f = r / laju, y = Math.abs(f - 1) < 1e-4 ? kanal.map(x => x.slice()) : regang(kanal, sr, f); return semi ? y.map(x => cuplik(x, r)) : y;
}
export function tebakTempo(x, sr) {
  const B = Math.round(sr / 200), n = Math.floor(x.length / B); if (n < 800) return null; const e = new Float32Array(n); let l = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * B, z = j + B; j < z; j++) { const d = x[j] - l; l = x[j]; s += d * d + x[j] * x[j] * .1; } e[i] = Math.log(1e-6 + s / B); }
  const o = new Float32Array(n); let r = 0; for (let i = 1; i < n; i++) o[i] = Math.max(0, e[i] - e[i - 1]); for (const v of o) r += v / n; for (let i = 0; i < n; i++) o[i] -= r;
  const ac = t => { const k = Math.floor(t), p = t - k; let s = 0; for (let i = 0; i + k + 1 < n; i++) s += o[i] * (o[i + k] * (1 - p) + o[i + k + 1] * p); return s / (n - k); };
  let baik = 0, bpm = null; for (let b = 60; b <= 190; b += .5) { const t = 12000 / b, v = (ac(t) + .6 * ac(t * 2) + .4 * ac(t * 4)) * Math.exp(-.5 * (Math.log2(b / 112) / .8) ** 2); if (v > baik) { baik = v; bpm = b; } } return bpm && Math.round(bpm * 2) / 2;
}
