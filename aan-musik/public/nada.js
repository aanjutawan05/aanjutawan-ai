// Nada otomatis: deteksi nada (YIN) lalu geser ke tangga nada terdekat (PSOLA), panjang suara tetap.
export const TANGGA = { mayor: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

export function deteksi(x, sr) {
  const q = Math.max(1, Math.round(sr / 11025)), r = sr / q, n = Math.floor(x.length / q), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < q; j++) s += x[i * q + j]; y[i] = s / q; }
  const tMin = Math.floor(r / 900), tMax = Math.ceil(r / 70), W = 300, hop = Math.round(r * .01), f0 = [], d = new Float32Array(tMax + 2);
  for (let a = 0; a + W + tMax + 2 < n; a += hop) {
    let e = 0; for (let i = 0; i < W; i++) e += y[a + i] ** 2;
    if (e / W < 1e-5) { f0.push(0); continue; }
    let jum = 0, hasil = 0; d[0] = 1;
    for (let t = 1; t <= tMax + 1; t++) {
      let s = 0; for (let i = 0; i < W; i++) { const v = y[a + i] - y[a + i + t]; s += v * v; }
      jum += s; d[t] = jum ? s * t / jum : 1;
    }
    for (let t = tMin; t <= tMax; t++) {
      if (d[t] < .18) {
        while (t < tMax && d[t + 1] < d[t]) t++;
        const p = d[t - 1], c = d[t], k = d[t + 1], b = p - 2 * c + k;
        hasil = r / (t + (b ? (p - k) / (2 * b) : 0)); break;
      }
    }
    f0.push(hasil);
  }
  // median 5 supaya salah oktaf sesaat hilang
  const halus = f0.map((v, i) => { if (!v) return 0; const s = f0.slice(Math.max(0, i - 2), i + 3).filter(Boolean).sort((a, b) => a - b); return s[s.length >> 1]; });
  return { f0: halus, hop: hop * q };
}

export const GAYA = {
  mati: { nama: 'Mati' }, alami: { nama: 'Alami', kuat: .5 }, modern: { nama: 'Modern', kuat: .85 }, robot: { nama: 'Robot', kuat: 1 },
  dua: { nama: 'Dua suara', kuat: .85, dua: -12 }, berat: { nama: 'Berat', kuat: .6, geser: -5 }, tinggi: { nama: 'Tinggi', kuat: .6, geser: 5 },
};
export function gayakan(x, sr, o) { // o: { gaya, kunci, tangga, geser }
  const g = GAYA[o.gaya] || GAYA.mati, geser = (g.geser || 0) + (o.geser || 0), dasar = { kunci: o.kunci, tangga: o.tangga, kuat: g.kuat || 0 }, y = luruskan(x, sr, { ...dasar, geser });
  if (g.dua) { const z = luruskan(x, sr, { ...dasar, geser: geser + g.dua }); for (let i = 0; i < y.length; i++) y[i] = y[i] * .75 + z[i] * .5; }
  return y;
}

const midi = f => 69 + 12 * Math.log2(f / 440);
export function terdekat(m, kunci, tangga) {
  let baik = Math.round(m), jarak = 99;
  for (let n = Math.floor(m) - 2; n <= m + 2; n++) if (tangga.includes((((n - kunci) % 12) + 12) % 12) && Math.abs(n - m) < jarak) { jarak = Math.abs(n - m); baik = n; }
  return baik;
}

export function luruskan(x, sr, { kunci = 0, tangga = TANGGA.mayor, kuat = 1, geser = 0 } = {}) {
  const { f0, hop } = deteksi(x, sr), n = x.length, rasio = new Float32Array(f0.length).fill(1);
  let tujuan = null, kini = 0;
  f0.forEach((f, i) => {
    if (!f) { tujuan = null; rasio[i] = 2 ** (geser / 12); return; }
    const m = midi(f), t = terdekat(m, kunci, tangga);
    if (tujuan === null) { tujuan = t; kini = (t - m) * kuat; }
    else if (Math.abs(m - tujuan) > .65) tujuan = t; // histeresis: jangan bolak-balik di antara dua nada
    kini += ((tujuan - m) * kuat - kini) * (.25 + .7 * kuat);
    rasio[i] = 2 ** ((kini + geser) / 12);
  });
  const di = p => Math.min(f0.length - 1, Math.max(0, Math.round(p / hop - .5)));
  // tanda nada pada suara asli
  const tanda = []; let p = 0;
  while (p < n) {
    const f = f0[di(p)] || 0, T = f ? sr / f : sr * .008;
    if (f) {
      const r = Math.floor(T * (tanda.at(-1)?.f ? .15 : .5)); let b = p, v = -9;
      for (let i = Math.max(0, p - r); i < Math.min(n, p + r); i++) if (x[i] > v) { v = x[i]; b = i; }
      p = b;
    }
    if (tanda.length && p <= tanda.at(-1).p) p = tanda.at(-1).p + Math.max(1, Math.round(T / 2));
    tanda.push({ p, T, f }); p = Math.round(p + T);
  }
  if (!tanda.length) return x.slice();
  const out = new Float32Array(n), w = new Float32Array(n); let ts = tanda[0].p, j = 0;
  while (ts < n) {
    while (j < tanda.length - 1 && Math.abs(tanda[j + 1].p - ts) <= Math.abs(tanda[j].p - ts)) j++;
    const { p: a, T, f } = tanda[j], L = Math.floor(T), o = Math.round(ts);
    for (let i = -L; i < L; i++) {
      if (a + i < 0 || a + i >= n || o + i < 0 || o + i >= n) continue;
      const h = .5 + .5 * Math.cos(Math.PI * i / L); out[o + i] += x[a + i] * h; w[o + i] += h;
    }
    ts += f ? T / rasio[di(ts)] : T;
  }
  for (let i = 0; i < n; i++) out[i] /= Math.max(w[i], .5);
  return out;
}
