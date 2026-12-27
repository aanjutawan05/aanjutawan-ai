// Menyuruh worker mengerjakan hitungan berat. Kalau worker tidak bisa dipakai, dikerjakan langsung.
let w, no = 0; const tunggu = new Map();
const mati = () => { w = null; for (const t of tunggu.values()) t.no(new Error('worker')); tunggu.clear(); };
export async function suruh(kerja, ...isi) {
  try {
    if (!w) { w = new Worker(new URL('./kerja.js', import.meta.url), { type: 'module' }); w.onerror = mati; w.onmessage = ({ data: d }) => { const t = tunggu.get(d.no); tunggu.delete(d.no); d.gagal ? t?.no(new Error(d.gagal)) : t?.ok(d.h); }; }
    const n = ++no; return await new Promise((ok, tolak) => { tunggu.set(n, { ok, no: tolak }); w.postMessage({ no: n, kerja, isi }); });
  } catch { return (await import('./kerja.js')).KERJA[kerja](...isi); }
}
