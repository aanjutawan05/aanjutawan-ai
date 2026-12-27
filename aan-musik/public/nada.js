// Nada otomatis: deteksi nada (YIN) lalu geser ke tangga nada terdekat (PSOLA), panjang suara tetap.
export const TANGGA = { mayor: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
// Tangga nada untuk autotune; dua yang pertama juga dipakai sebagai tangga nada lagu
export const TANGGA_NADA = {
  mayor: ['Mayor', TANGGA.mayor], minor: ['Minor', TANGGA.minor], harmonik: ['Minor harmonik', [0, 2, 3, 5, 7, 8, 11]], pentamayor: ['Pentatonik mayor', [0, 2, 4, 7, 9]], pentaminor: ['Pentatonik minor', [0, 3, 5, 7, 10]],
  blues: ['Blues', [0, 3, 5, 6, 7, 10]], dorian: ['Dorian', [0, 2, 3, 5, 7, 9, 10]], mixolydian: ['Mixolydian', [0, 2, 4, 5, 7, 9, 10]], pelog: ['Mirip pelog', [0, 1, 3, 7, 8]], kromatik: ['Semua nada', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
};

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

// kuat: sejauh apa ditarik ke nada yang benar. cepat: secepat apa ditarik (1 = seketika, terdengar robot).
// lapis: suara tambahan [langkah di tangga nada, semiton, volume]
export const GAYA = {
  mati: { nama: 'Mati' }, alami: { nama: 'Alami', kuat: .6, cepat: .35 }, modern: { nama: 'Modern', kuat: .9, cepat: .75 }, trap: { nama: 'Trap', kuat: 1, cepat: .92 }, robot: { nama: 'Robot', kuat: 1, cepat: 1, datar: true },
  dua: { nama: 'Dua suara', kuat: .85, cepat: .7, lapis: [[0, -12, .65]] }, harmoni: { nama: 'Harmoni', kuat: .9, cepat: .75, lapis: [[2, 0, .55]] }, paduan: { nama: 'Paduan suara', kuat: .85, cepat: .6, lapis: [[2, 0, .45], [4, 0, .4], [0, -12, .4]] },
  berat: { nama: 'Berat', kuat: .6, cepat: .5, geser: -5 }, tinggi: { nama: 'Tinggi', kuat: .6, cepat: .5, geser: 5 }, monster: { nama: 'Monster', kuat: .5, cepat: .5, geser: -12, lapis: [[0, -17, .5]] },
};
export function gayakan(x, sr, o) { // o: { gaya, kunci, tangga, geser, kuat?, cepat? }
  const g = GAYA[o.gaya] || GAYA.mati, geser = (g.geser || 0) + (o.geser || 0), det = deteksi(x, sr), dasar = { kunci: o.kunci, tangga: o.tangga, kuat: g.kuat ? o.kuat ?? g.kuat : 0, cepat: o.cepat ?? g.cepat ?? 1, datar: g.datar, det };
  const y = luruskan(x, sr, { ...dasar, geser }), L = g.lapis || [], u = L.length ? .8 : 1; if (!L.length) return y;
  for (let i = 0; i < y.length; i++) y[i] *= u;
  for (const [langkah, semi, vol] of L) { const z = luruskan(x, sr, { ...dasar, langkah, geser: geser + semi }); for (let i = 0; i < y.length; i++) y[i] += z[i] * vol; }
  return y;
}

// Tebak nada dasar dari nada-nada yang dinyanyikan (pola Krumhansl-Kessler)
const POLA = { mayor: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], minor: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17] };
export function kunciDariHitungan(h, tambah) { // tambah(kunci, tangga): nilai ekstra dari petunjuk lain
  const rata = a => a.reduce((s, v) => s + v, 0) / 12, mh = rata(h); let baik = null; if (!mh) return null;
  for (const t in POLA) {
    const p = POLA[t], mp = rata(p);
    for (let k = 0; k < 12; k++) { let a = 0, b = 0, c = 0; for (let i = 0; i < 12; i++) { const u = h[(i + k) % 12] - mh, v = p[i] - mp; a += u * v; b += u * u; c += v * v; } const r = a / Math.sqrt(b * c || 1) + (tambah?.(k, t) || 0); if (!baik || r > baik.yakin) baik = { kunci: k, tangga: t, yakin: r }; }
  }
  return baik;
}
export function tebakKunci(x, sr) {
  const h = Array(12).fill(0); let n = 0; for (const f of deteksi(x, sr).f0) if (f) { const m = midi(f), b = Math.round(m); h[((b % 12) + 12) % 12] += 1 - Math.abs(m - b); n++; }
  return n < 50 ? null : kunciDariHitungan(h);
}

const midi = f => 69 + 12 * Math.log2(f / 440);
export function terdekat(m, kunci, tangga) {
  let baik = Math.round(m), jarak = 99;
  for (let n = Math.floor(m) - 2; n <= m + 2; n++) if (tangga.includes((((n - kunci) % 12) + 12) % 12) && Math.abs(n - m) < jarak) { jarak = Math.abs(n - m); baik = n; }
  return baik;
}

export function luruskan(x, sr, { kunci = 0, tangga = TANGGA.mayor, kuat = 1, cepat = 1, geser = 0, langkah = 0, datar = false, det } = {}) {
  const { f0, hop } = det || deteksi(x, sr), n = x.length, rasio = new Float32Array(f0.length).fill(1);
  // Naik/turun sekian langkah di tangga nada, untuk harmoni
  const naik = t => { if (!langkah) return 0; let m = t; for (let i = 0; i < Math.abs(langkah);) { m += Math.sign(langkah); if (tangga.includes((((m - kunci) % 12) + 12) % 12)) i++; } return m - t; };
  const laju = cepat >= 1 ? 1 : 1 - Math.exp(-hop / sr / (.012 + (1 - cepat) ** 2 * .4)); let tujuan = null, kini = 0;
  f0.forEach((f, i) => {
    if (!f) { tujuan = null; rasio[i] = 2 ** (geser / 12); return; }
    const m = midi(f), t = terdekat(m, kunci, tangga);
    if (tujuan === null) { tujuan = t; kini = cepat > .9 ? (t - m) * kuat : 0; }
    else if (Math.abs(m - tujuan) > (datar ? .75 : .65)) tujuan = t; // histeresis: jangan bolak-balik di antara dua nada
    kini += ((tujuan - m) * kuat - kini) * laju;
    rasio[i] = 2 ** ((kini + naik(tujuan) + geser) / 12);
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
