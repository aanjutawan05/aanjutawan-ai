// Paket siap rilis untuk distributor musik: WAV, sampul besar, dan catatan data lagu dalam satu ZIP.
const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
// ZIP tanpa kompresi: [[nama, Uint8Array], …]
export function zip(daftar) {
  const isi = [], pusat = []; let o = 0; const d = new Date(), jam = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, tgl = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  for (const [nama, u] of daftar) {
    const n = new TextEncoder().encode(nama), k = crc(u), kepala = (tanda, tambah) => { const v = new DataView(new ArrayBuffer(tambah ? 46 : 30)), a = tambah ? 2 : 0; v.setUint32(0, tanda, true); if (tambah) v.setUint16(4, 20, true); v.setUint16(4 + a, 20, true); v.setUint16(6 + a, 0x800, true); v.setUint16(10 + a, jam, true); v.setUint16(12 + a, tgl, true); v.setUint32(14 + a, k, true); v.setUint32(18 + a, u.length, true); v.setUint32(22 + a, u.length, true); v.setUint16(26 + a, n.length, true); if (tambah) v.setUint32(42, o, true); return new Uint8Array(v.buffer); };
    pusat.push(kepala(0x02014b50, true), n); isi.push(kepala(0x04034b50), n, u); o += 30 + n.length + u.length;
  }
  const p = pusat.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, daftar.length, true); e.setUint16(10, daftar.length, true); e.setUint32(12, p, true); e.setUint32(16, o, true);
  return new Blob([...isi, ...pusat, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
export const SISI = 3000;
// Gambar apa pun → JPG persegi 3000 piksel
export async function sampulBesar(blob) {
  const u = URL.createObjectURL(blob); try { const g = new Image(); g.src = u; await g.decode(); const c = document.createElement('canvas'); c.width = c.height = SISI; const x = c.getContext('2d'), s = Math.min(g.naturalWidth, g.naturalHeight); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, SISI, SISI); x.drawImage(g, (g.naturalWidth - s) / 2, (g.naturalHeight - s) / 2, s, s, 0, 0, SISI, SISI); const h = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); c.width = c.height = 0; return h; } finally { URL.revokeObjectURL(u); }
}
export function periksa({ dur, d, sampul }) { // [lolos, keterangan]
  return [[!!d.artis?.trim(), 'Nama artis terisi'], [!!d.judul?.trim(), 'Judul terisi'], [!!d.penulis?.trim(), 'Nama asli penulis lagu terisi'], [dur >= 30, 'Lagu minimal 30 detik'], [!!sampul, 'Sampul sendiri dipilih'], [!!d.hak, 'Semua suara milikmu atau berizin']];
}
export const catatan = (d, { bpm, kunci, dur, lirik }) => `DATA RILIS, dibuat dengan Aan Musik

Judul          : ${d.judul}
Artis          : ${d.artis}
Artis tamu     : ${d.tamu || '-'}
Penulis lagu   : ${d.penulis}
Produser       : ${d.produser || d.artis}
Genre          : ${d.genre}
Bahasa lirik   : ${d.bahasa}
Lirik eksplisit: ${d.eksplisit ? 'Ya' : 'Tidak'}
Rencana rilis  : ${d.tanggal || '-'}
Hak cipta      : (C) ${new Date().getFullYear()} ${d.artis}
Hak rekaman    : (P) ${new Date().getFullYear()} ${d.artis}
Durasi         : ${Math.floor(dur / 60)}:${String(Math.round(dur % 60)).padStart(2, '0')}
Tempo          : ${bpm} BPM, nada dasar ${kunci}

ISRC dan UPC biasanya diberikan oleh distributor saat lagu diunggah.
${lirik ? `\nLIRIK\n\n${lirik}\n` : ''}`;
