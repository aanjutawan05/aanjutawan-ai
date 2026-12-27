// Lirik dengan tanda waktu [menit:detik] di awal baris, supaya bisa muncul mengikuti lagu.
const TANDA = /^\s*\[(\d{1,2}):(\d{1,2}(?:\.\d{1,2})?)\]\s?/;
export const tanpaWaktu = t => String(t || '').split('\n').map(b => b.replace(TANDA, '')).join('\n');
export const tulisWaktu = d => { const s = Math.round(Math.max(0, d) * 10), m = Math.floor(s / 600); return `[${m}:${((s - m * 600) / 10).toFixed(1).padStart(4, '0')}]`; };
// Pasang waktu ke baris yang dinyanyikan; baris kosong dan penanda seperti [Reff] dibiarkan
export function pasangWaktu(teks, waktu) { let i = 0; return tanpaWaktu(teks).split('\n').map(b => b.trim() && !/^\s*\[[^\]]*\]\s*$/.test(b) ? (i < waktu.length ? tulisWaktu(waktu[i++]) + ' ' : '') + b.trim() : b).join('\n'); }
// Baris yang berisi, dengan detik mulainya. Tanpa tanda waktu, baris dibagi rata sepanjang lagu.
export function barisLirik(teks, total) {
  const isi = String(teks || '').split('\n').map(b => { const m = TANDA.exec(b); return { t: m ? m[1] * 60 + +m[2] : null, isi: b.replace(TANDA, '').trim() }; }).filter(b => b.isi && !/^\[[^\]]*\]$/.test(b.isi)); if (!isi.length) return [];
  if (!isi.some(b => b.t != null)) return isi.map((b, i) => ({ t: total * (i + .3) / isi.length, isi: b.isi })); let lalu = 0; return isi.map(b => ({ t: lalu = b.t ?? lalu + 2, isi: b.isi })).sort((a, b) => a.t - b.t);
}
