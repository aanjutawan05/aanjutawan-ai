// Penampilan tokoh: bentuk wajah, rambut, mata, hidung, kumis dan jenggot, kacamata, badan, dan nada suara. Disimpan sebagai deret angka pendek.
import { $, panel } from './ui.js';
import { bunyi } from './suara.js';
export const WARNA_RAMBUT = ['#1f1a1a', '#3b2418', '#6b4024', '#c79a4e', '#8a2c22', '#8f9296', '#ece8e0', '#2f5fa8', '#c94f8f'];
/* [kunci, judul, pilihan]; urutan kunci adalah urutan simpanan, jangan diubah */
export const RUPA = [
  ['muka', 'Bentuk wajah', ['Oval', 'Bulat', 'Persegi', 'Lonjong', 'Hati']],
  ['gaya', 'Model rambut', null],
  ['warna', 'Warna rambut', WARNA_RAMBUT],
  ['mata', 'Mata', ['Biasa', 'Bulat besar', 'Sipit', 'Tajam']],
  ['hidung', 'Hidung', ['Biasa', 'Mancung', 'Pesek', 'Lebar']],
  ['janggut', 'Kumis dan jenggot', ['Tanpa', 'Kumis tipis', 'Kumis tebal', 'Jenggot', 'Brewok']],
  ['kacamata', 'Kacamata', ['Tanpa', 'Bulat', 'Kotak', 'Hitam']],
  ['badan', 'Badan', ['Sedang', 'Kurus', 'Berisi', 'Gemuk', 'Tinggi', 'Pendek']],
  ['nada', 'Suara', ['Biasa', 'Berat', 'Rendah', 'Tinggi', 'Melengking']],
  ['usia', 'Usia', ['Dewasa', 'Balita', 'Anak', 'Remaja', 'Paruh baya', 'Tua']],
];
const URUT_USIA = [1, 2, 3, 0, 4, 5], KECIL = { 1: .53, 2: .7, 3: .89 };
const GAYA_L = [['Pendek rapi', 0], ['Jambul', 1], ['Cepak', 2], ['Botak', 3], ['Kribo', 4], ['Gondrong', 5], ['Mohawk', 7], ['Poni', 8]], GAYA_P = [['Sanggul', 0], ['Kuncir', 1], ['Sebahu', 2], ['Panjang terurai', 5], ['Kepang dua', 6], ['Poni', 8], ['Kribo', 4], ['Cepak', 3]];
const UBAN = ['#5a5552', '#b9b7b2'];
export const gayaRambut = jk => jk === 'P' ? GAYA_P : GAYA_L;
export const bacaRupa = s => { const a = String(s || '').split('-'); return Object.fromEntries(RUPA.map(([k], i) => [k, a[i] === undefined || a[i] === '' ? -1 : +a[i] | 0])); };
export const tulisRupa = o => RUPA.map(([k]) => o[k] >= 0 ? o[k] : '').join('-').replace(/-+$/, '');
/* pilihan untuk pembuat tokoh; yang belum dipilih memakai bawaan */
export function pakaiRupa(s) { if (!s) return {}; const q = bacaRupa(s), o = {}; for (const k of ['muka', 'gaya', 'mata', 'hidung', 'janggut', 'kacamata', 'badan']) if (q[k] >= 0) o[k] = q[k]; if (q.warna >= 0) o.rambut = WARNA_RAMBUT[q.warna] || WARNA_RAMBUT[0]; if (q.badan === 4) o.k = 1.07; if (q.badan === 5) o.k = .92; if (q.usia > 0) { o.usia = q.usia; o.k = (KECIL[q.usia] || (q.usia === 5 ? .96 : 1)) * (o.k || 1); if (q.warna < 0 && q.usia > 3) o.rambut = UBAN[q.usia - 4]; } return o; }
export const dewasa = s => ![1, 2, 3].includes(bacaRupa(s).usia);
/* wajah warga: tetap sama untuk nama yang sama */
export function wajahWarga(n, cewek, anak) { let h = 2166136261; for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = m => { h = Math.imul(h ^ h >>> 15, 2246822519) + 1 | 0; return ((h ^ h >>> 13) >>> 0) % m; }, o = { muka: r(5), hidung: r(4), mata: r(4), badan: anak ? 0 : [0, 0, 1, 2, 2, 3][r(6)] }; if (anak) return o; const u = r(10), kc = r(9), jg = r(12); if (u < 2) { o.usia = 5; o.rambut = UBAN[1]; } else if (u < 5) { o.usia = 4; if (r(2)) o.rambut = UBAN[0]; } if (kc === 0) o.kacamata = 1; if (kc === 1) o.kacamata = 2; if (!cewek) { if (jg < 4) o.janggut = jg + 1; o.gaya = [0, 1, 2, 0, 8, 5, 3][r(7)]; } return o; }

export function buatPenataRupa(K) {
  let aktif = false;
  function buka(selesai) {
    if (!K.boleh()) return; const S = K.S(), q = bacaRupa(S.rupa), pulih = K.siap(); aktif = true; let gambar = 0;
    const pil = ([k, n, a]) => { const l = k === 'usia' ? URUT_USIA.filter(i => !K.menikah() || i % 4 === 0 || i === 5).map(i => [a[i], i]) : k === 'gaya' ? gayaRambut(S.jk) : a.map((t, i) => [t, i]), w = k === 'warna'; if (k === 'janggut' && S.jk === 'P') return ''; return `<div class="bidang"><span>${n}</span><div class="pil sar" data-k="${k}">${l.map(([t, v]) => `<button type="button" data-v="${v}" aria-pressed="${(q[k] < 0 ? k === 'gaya' ? -1 : 0 : q[k]) === v}" ${w ? `style="--b:${t}" aria-label="Warna ${v + 1}"` : ''}>${w ? '' : t}</button>`).join('')}</div></div>`; };
    const kulit = `<div class="bidang"><span>Warna kulit</span><div class="pil sar" data-k="kulit">${K.kulit.map((c, i) => `<button type="button" data-v="${c}" aria-pressed="${S.kulit === c}" style="--b:${c}" aria-label="Kulit ${i + 1}"></button>`).join('')}</div></div>`;
    const isi = panel({ judul: 'Wajah dan rambut', html: pil(RUPA[9]) + kulit + RUPA.slice(0, 9).map(pil).join(''), tombol: [{ t: 'Selesai', utama: 1 }], tutup: () => { aktif = false; pulih(); K.simpan(); selesai?.(); } }); $('#dialog').classList.add('cermin');
    isi.addEventListener('click', e => { const b = e.target.closest('.pil button'); if (!b) return; bunyi.klik(); const k = b.parentElement.dataset.k; if (k === 'kulit') S.kulit = b.dataset.v; else { q[k] = +b.dataset.v; S.rupa = tulisRupa(q); } b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (k === 'nada' || k === 'usia') { if (k === 'usia') K.gambar(); K.ucap(k === 'nada' ? 'Halo, ini suaraku. Apa kabar?' : ['Halo, aku sudah dewasa.', 'Halo! Aku masih kecil.', 'Halo, aku anak kampung sini!', 'Hai, aku sudah remaja.', 'Halo, apa kabar?', 'Halo, cucuku.'][q.usia]); return; } if (k === 'nada') return K.ucap('Halo, ini suaraku. Apa kabar?'); clearTimeout(gambar); gambar = setTimeout(K.gambar, 30); });
  }
  return { buka, boleh: K.boleh, siap: K.siap, get aktif() { return aktif; } };
}
