// Etalase bergambar untuk kendaraan dan rumah: kelompok di atas, kartu bergambar di bawah.
import { esc, panel } from './ui.js';
import { bunyi } from './suara.js';
const gbr = n => new URL(`../gambar/${n}.webp`, import.meta.url).href;
/* isi: [{ g kelompok, n nama, k keterangan, h harga atau status, img, mati, pakai, f }] ; f dipanggil saat kartu ditekan */
export function galeri({ judul, sub, isi, tombol = [], mulai = null }) {
  const kel = [...new Set(isi.map(q => q.g))]; let kini = mulai && kel.includes(mulai) ? mulai : kel[0]; const isiP = panel({ judul, sub, lebar: true }), el = document.createElement('div'); el.className = 'galeri'; isiP.append(el);
  const gambar = () => { el.innerHTML = `<div class="saring">${kel.map(k => `<button type="button" aria-pressed="${k === kini}">${esc(k)}</button>`).join('')}</div><div class="etalase">${isi.filter(q => q.g === kini).map(q => `<button type="button" data-i="${isi.indexOf(q)}" ${q.mati ? 'disabled' : ''} class="${q.pakai ? 'pakai' : ''}"><img src="${gbr(q.img)}" alt="" loading="lazy" width="300" height="200"><span><b>${esc(q.n)}</b><small>${esc(q.k || '')}</small><em>${esc(q.h)}</em></span></button>`).join('')}</div>${tombol.map((t, i) => `<button type="button" class="lain" data-t="${i}"><b>${esc(t.t)}</b><em>${esc(t.h || '')}</em></button>`).join('')}`; el.querySelectorAll('.lain').forEach(b => b.onclick = () => { bunyi.klik(); tombol[b.dataset.t].f(); });
    el.querySelector('.saring [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); el.querySelectorAll('.saring button').forEach((b, i) => b.onclick = () => { bunyi.klik(); kini = kel[i]; gambar(); isiP.scrollTop = 0; el.closest('.lembar').scrollTop = 0; }); el.querySelectorAll('.etalase button').forEach(b => b.onclick = () => { bunyi.klik(); isi[b.dataset.i].f(kini); }); }; gambar();
}
