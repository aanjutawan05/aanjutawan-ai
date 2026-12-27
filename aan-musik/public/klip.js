// Hitungan satu klip rekaman: fade, balik, dan potongan. Semua waktu dalam detik.
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
export function fade(c) { const i = jepit(c.fi || 0, 0, c.dur), o = jepit(c.fo || 0, 0, c.dur - i); return [i, o]; }
export function kerasKlip(c, d) { const [i, o] = fade(c); return (c.gain ?? 1) * (i ? jepit(d / i, 0, 1) : 1) * (o ? jepit((c.dur - d) / o, 0, 1) : 1); }
// Geser tepi depan (depan) dan belakang (belakang) klip yang terdengar. Klip terbalik mengambil rekaman dari sisi sebaliknya.
export function ruasKlip(c, depan, belakang, total) {
  const kiri = c.off, kanan = total - c.off - c.dur; if (c.balik) { depan = Math.max(depan, -kanan); belakang = Math.min(belakang, kiri); c.off -= belakang; } else { depan = Math.max(depan, -kiri); belakang = Math.min(belakang, kanan); c.off += depan; }
  c.off = Math.max(0, c.off); c.dur = c.dur - depan + belakang; return [depan, belakang];
}
const terbalik = new WeakMap();
export function bufBalik(ctx, b) { let h = terbalik.get(b); if (!h) { h = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let i = 0; i < b.numberOfChannels; i++) h.copyToChannel(b.getChannelData(i).slice().reverse(), i); terbalik.set(b, h); } return h; }
