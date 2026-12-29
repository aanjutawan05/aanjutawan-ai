// Alur main: tahap hidup di kampung, dari mana uang didapat, bisa dibelikan apa, di mana tempatnya, dan aturan mainnya.
import { rp, esc } from './ui.js';
/* misi dikelompokkan menjadi enam tahap yang berurutan */
export const BAB = [
  ['Kenalan', 'Kenali warga dan desamu', ['makan', 'sapa', 'koin', 'kartu', 'tamu']],
  ['Cari uang', 'Lamar kerja, berkebun, memancing', ['kasir', 'benih', 'tanam', 'siram', 'ikan', 'jual', 'paket']],
  ['Belanja', 'Beli baju dan kendaraan pertama', ['baju', 'kendaraan', 'ojek', 'angkot']],
  ['Punya rumah bagus', 'Kerja lagi, lalu perbaiki rumah', ['masak', 'kantor', 'bangun', 'panen', 'renov']],
  ['Aktif di desa', 'Sekolah, bola, seni, dan ronda', ['sekolah', 'gol', 'seni', 'ronda', 'skin']],
  ['Jelajah Indonesia', 'Desa lain, gunung, dan laut', ['jelajah', 'kargo', 'pergi', 'puncak', 'laut']]];
export const URUT_MISI = BAB.flatMap(b => b[2]);
/* urutan sebelum ada tahap; dipakai sekali untuk memindahkan kemajuan pemain lama */
const LAMA = ['kartu', 'makan', 'koin', 'tamu', 'benih', 'tanam', 'siram', 'sapa', 'jelajah', 'ikan', 'masak', 'jual', 'kasir', 'sekolah', 'ojek', 'baju', 'gol', 'seni', 'ronda', 'kendaraan', 'kargo', 'panen', 'puncak', 'laut', 'renov', 'pergi', 'paket', 'kantor', 'bangun', 'angkot', 'skin'];
export function pindahMisi(S) { if (S.beres) return; S.beres = {}; for (const id of LAMA.slice(0, S.misi || 0)) S.beres[id] = 1; S.misi = 0; }

export function buatAlur(K) {
  const { panel, bunyi } = K, jarak = p => p && K.diDesa() ? Math.round(Math.hypot(p.x - K.pos.x, p.z - K.pos.z)) : null;
  const di = (id, n) => { const p = K.cari(id); if (!p) return ''; const d = jarak(p); return `${n || p.nama}${d === null ? '' : `, ${d} m`}`; };
  const babKini = () => { const id = URUT_MISI[K.S().misi]; return BAB.findIndex(b => b[2].includes(id)); };
  /* ['nama', 'jumlah', tempat, titik di dalam, penjelasan, buka langsung] */
  const DAPAT = () => [
    ['Bekerja', `mulai ${rp(K.upah()[0])}`, '', '', `Lamar satu pekerjaan. Upah tertinggi ${rp(K.upah()[1])}`, K.kerja],
    ['Kebun, sawah, tambak', `sampai ${rp(K.garap())}`, '', '', 'Upah sekali sehari tiap kegiatan', K.bukaGarap],
    ['Misi', 'hadiah tiap misi', '', '', 'Ikuti panah kuning', K.misi],
    ['Hadiah harian', 'masuk sendiri', '', '', 'Datang setiap hari, plus tiga tugas', K.harian],
    ['Jual hasil kebun dan ikan', 'harga pasar', 'pasar', 'jual', 'Bawa isi tasmu ke pengepul'],
    ['Memancing', 'makin besar ikannya, makin mahal', 'pancing', '', 'Ayun joran dengan jari, dekatkan umpan ke bayangan ikan, sentak, lalu tarik dan ulur. Sepersepuluh hasil jualnya membangun desa'],
    ['Panggung seni', `sampai ${rp(70000)}`, 'seni', '', 'Tampil di depan warga'],
    ['Kuis sekolah', `sampai ${rp(40000)}`, 'sekolah', 'kuis', 'Beasiswa menurut jawaban benar'],
    ['Uang di jalan', `sampai ${rp(50000)}`, '', '', '12 titik di dekat rumah, baru lagi besok', K.koin],
    ['Kios sendiri', 'harga darimu', '', '', 'Jual ke pemain lain dan warga', K.usaha],
    ['Bunga tabungan', '0,4% per hari', 'balai', 'bank', 'Simpan di koperasi']];
  const BELI = () => [
    ['Makanan', `mulai ${rp(3000)}`, 'warung', 'warung', 'Langsung dimakan'],
    ['Bekal dan air', `mulai ${rp(3000)}`, 'pasar', 'sembako', 'Masuk ke Tas'],
    ['Benih', K.hargaBenih(), 'pasar', 'benih', 'Masuk ke Tas, tanam di kebunmu'],
    ['Baju dan topi', 'banyak pilihan', 'toko', 'baju', 'Tersimpan di Tokohku, Baju'],
    ['Motor, mobil, perahu', `mulai ${rp(K.kendara())}`, 'dealer', 'dealer', 'Naik lewat tombol kendaraan, kanan bawah'],
    ['Perabot rumah', `mulai ${rp(400000)}`, 'toko', 'perabot', 'Terpasang di dalam rumahmu'],
    ['Rumah', `mulai ${rp(400000)}`, 'toko', 'bangunan', 'Berdiri di tanahmu. Bisa juga lewat menu Rumah'],
    ['Layang-layang, gitar', `mulai ${rp(15000)}`, '', '', 'Dipakai lewat Lainnya, Bermain', K.mainan],
    ['Hewan peliharaan', 'kucing, ayam, kambing', '', '', 'Tinggal di halaman rumahmu', K.hewan],
    ['Tiket ke desa lain', `mulai ${rp(8000)}`, 'terminal', 'tiket', 'Bisa juga lewat menu Pergi'],
    ['Petualangan', 'gunung, laut, udara', '', '', 'Bayar saat mulai', K.seru]];
  let tabU = 'dapat';
  function uang(t = tabU) {
    tabU = t; const S = K.S(), beli = t === 'beli', l = beli ? BELI() : DAPAT();
    const isi = panel({ judul: 'Uang', sub: `Tunai ${rp(S.uang)}${S.bank ? `. Tabungan ${rp(S.bank)}` : ''}`, html: `<div class="pil sar dua-tab"><button type="button" data-t="dapat" aria-pressed="${!beli}">Cara dapat uang</button><button type="button" data-t="beli" aria-pressed="${beli}">Bisa beli apa</button></div>`,
      tombol: l.filter(q => !q[2] || K.cari(q[2])).map(([n, h, id, st, k, f]) => ({ t: n, k: id ? `${di(id)}. ${k}` : k, h, f: () => { if (f) return f() !== false; K.tunjuk(id, st, n); } })) });
    isi.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { bunyi.klik(); uang(b.dataset.t); });
  }
  const tahap = () => { const S = K.S(), kini = babKini(); return `<ol class="tahap">${BAB.map(([n, k, l], i) => { const b = l.filter(id => S.beres?.[id]).length, st = b === l.length ? 'lewat' : i === kini ? 'kini' : ''; return `<li class="${st}"><b>${n}</b><small>${k}</small><em>${b}/${l.length}</em></li>`; }).join('')}</ol>`; };
  const ATURAN = [
    ['Satu pekerjaan', 'Kamu hanya bisa memegang satu pekerjaan. Mau pindah? Mengundurkan diri dulu, paling cepat besoknya.'],
    ['Upah naik', 'Setiap 3 kali kerja, golonganmu naik dan upah bertambah 10%.'],
    ['Jaga tubuhmu', 'Makan, tidur, mandi, dan bergaul. Kalau lapar atau lelah sekali, jalanmu lambat dan kamu belum bisa bekerja.'],
    ['Tidak ada kalah', 'Tokohmu tidak bisa mati. Di gunung, kalau kehabisan tenaga, tim SAR menolong dengan biaya Rp50.000.'],
    ['Waktu asli', 'Jam dan cuaca sama dengan daerahnya. Ronda baru mulai pukul 20.00.'],
    ['Kemajuan tersimpan', 'Uang dan barang tersimpan sendiri. Masuk dengan akun supaya aman saat ganti HP.'],
    ['Uang permainan', 'Uang di sini hanya untuk bermain, bukan uang sungguhan.'],
    ['Sopan', 'Kata kasar, tautan, dan nomor telepon ditolak. Pemain yang mengganggu bisa dilaporkan.']];
  /* panduan ringkas: alur, tombol, aturan. Rinciannya tetap ada di bagian Lengkap */
  function panduan(t = 'alur') {
    const m = K.misiKini(), html = t === 'alur' ? `<p>Kerja, kumpulkan uang, belanja, lalu jelajahi Indonesia.</p>${tahap()}` : t === 'tombol' ? K.tombolMain() : t === 'aturan' ? `<dl class="aturan">${ATURAN.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : K.rinci();
    const isi = panel({ judul: 'Cara main', html: `<div class="pil sar dua-tab">${[['alur', 'Alur'], ['tombol', 'Tombol'], ['aturan', 'Aturan'], ['rinci', 'Lengkap']].map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === t}">${n}</button>`).join('')}</div>${html}`,
      tombol: t === 'alur' ? [m && K.main() && { t: 'Kerjakan misi sekarang', k: m, utama: 1, f: () => { K.misi(); } }, K.main() && { t: 'Dari mana uangnya?', k: 'Cara dapat uang dan yang bisa dibeli', f: () => { uang('dapat'); return true; } }, ...K.ekstra()] : t === 'rinci' ? K.sumber() : [] });
    isi.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { bunyi.klik(); panduan(b.dataset.t); });
  }
  return { uang, panduan, babKini, bab: () => { const i = babKini(); if (i < 0) return null; const l = BAB[i][2]; return { n: BAB[i][0], ke: l.indexOf(URUT_MISI[K.S().misi]) + 1, dari: l.length }; } };
}

/* pilihan obrolan melayang di bawah layar: permainan tetap terlihat dan tetap berjalan */
export function buatBilah(K) {
  const el = document.createElement('div'); el.id = 'bilah'; el.hidden = true; el.setAttribute('role', 'group'); document.querySelector('#hud').append(el);
  let ref = null, gen = 0;
  const tutup = () => { ref = null; gen++; if (!el.hidden) { el.hidden = true; el.replaceChildren(); } };
  function buka(w, tombol) {
    ref = w; const g = ++gen, l = tombol.filter(b => b && b.t); el.setAttribute('aria-label', `Pilihan untuk ${w.nama}`);
    el.innerHTML = `<button type="button" class="tutup" aria-label="Selesai"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${l.map((b, i) => `<button type="button" data-i="${i}"${b.mati ? ' disabled' : ''}>${esc(b.t)}</button>`).join('')}`; el.hidden = false; el.scrollLeft = 0;
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.i === undefined) return tutup(); const f = l[b.dataset.i].f; if ((!f || !f()) && g === gen) tutup(); };
  }
  /* menutup sendiri bila orangnya sudah jauh atau panel lain terbuka */
  const tik = () => { if (!ref) return; const w = ref; if (K.dialog() || K.sibuk() || Math.hypot(w.x - K.pos.x, w.z - K.pos.z) > 6 || (w.o && !w.o.akar.parent)) return tutup(); if (w.diam !== undefined) w.diam = Math.max(w.diam, 1.5); };
  return { buka, tutup, tik, get terbuka() { return !!ref; } };
}
