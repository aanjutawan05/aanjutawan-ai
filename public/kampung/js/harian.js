// Hadiah harian dan tiga tugas harian. Semua hadiah masuk sendiri, tidak perlu diambil.
// [kejadian, jumlah, teks, hadiah, tempat atau null, petunjuk]
const TUGAS = [
  ['makan', 1, 'Makan sekali', 10000, 'warung'], ['sapa', 3, 'Mengobrol dengan 3 warga', 15000, null, 'Dekati warga mana saja, lalu tekan tombol merah.'], ['koin', 4, 'Pungut 4 uang di jalan', 12000, null, 'Uang berputar di pinggir jalan. Jalan saja melewatinya.'], ['tamu', 1, 'Bertamu ke rumah warga', 12000, null, 'Dekati pintu rumah mana saja.'],
  ['ikan', 2, 'Tangkap 2 ikan', 18000, 'pancing'], ['siram', 3, 'Siram 3 tanaman di kebun', 15000, 'kebun'], ['mandi', 1, 'Mandi di rumah', 8000, 'rumah'], ['masak', 1, 'Masak satu hidangan', 15000, 'rumah'], ['jual', 1, 'Jual hasilmu di pasar', 15000, 'pasar'], ['sekolah', 1, 'Ikut kuis di sekolah', 18000, 'sekolah'],
  ['gol', 1, 'Cetak satu gol', 15000, 'bola'], ['seni', 1, 'Tampil di panggung seni', 20000, 'seni'], ['jelajah', 1, 'Jalan kaki ke desa sebelah', 20000, null, 'Ikuti jalan raya sampai melewati gapura.'], ['wisata', 1, 'Kunjungi satu objek wisata', 20000, null, 'Buka menu, lalu Wisata.'], ['bakti', 1, 'Bersihkan semua sampah desa', 20000, 'balai'], ['baca', 1, 'Baca buku di rak rumahmu', 10000, 'rumah'], ['elus', 1, 'Elus seekor kucing', 10000, null, 'Kucing kampung berkeliaran di pinggir jalan.'],
];
const HADIAH = [10000, 15000, 20000, 25000, 35000, 50000, 100000], BONUS = 25000;
export function buatHarian(K) {
  const { S, hari, acak, rp, kabar } = K, cari = id => TUGAS.find(t => t[0] === id), nanti = [];
  // hari bisa mundur saat pindah zona waktu, jadi hanya hari yang lebih baru yang dianggap hari baru
  const data = () => { const s = S(), h = hari(); let q = s.hr; if (!q || h > q.h || h < q.h - 1) { const r = acak('tugas' + h), a = [...TUGAS], t = []; while (t.length < 3) t.push(a.splice(r() * a.length | 0, 1)[0][0]); q = s.hr = { h, t, c: {}, n: q?.h === h - 1 ? q.n || 0 : 0, dapat: q && q.h >= h ? q.dapat : 0 }; } return q; };
  const beres = (q, id) => (q.c[id] || 0) >= cari(id)[1], sabar = (t, ms) => { nanti.push(setTimeout(() => kabar(t, 'baik'), ms)); };
  /* hadiah masuk: dipanggil saat pemain mulai bermain; kembaliannya true bila hari ini baru datang */
  function datang() { const q = data(); if (q.dapat === q.h) return false; q.dapat = q.h; q.n++; const u = HADIAH[(q.n - 1) % 7]; K.ubah({ uang: u }); sabar(`Hadiah hari ke-${q.n}: ${rp(u)}. ${q.n % 7 ? `Besok ${rp(HADIAH[q.n % 7])}.` : 'Seminggu penuh!'}`, 1800); K.simpan(); return true; }
  function catat(e, n = 1) { const q = data(); if (!q.t.includes(e) || beres(q, e)) return; q.c[e] = (q.c[e] || 0) + n; if (!beres(q, e)) return; const t = cari(e), sisa = q.t.filter(x => !beres(q, x)).length; K.ubah({ uang: t[3], senang: 4 }); if (!sisa) K.ubah({ uang: BONUS }); sabar(sisa ? `Tugas harian selesai: ${t[2]}. Hadiah ${rp(t[3])}, tinggal ${sisa} lagi.` : `Semua tugas hari ini selesai! Hadiah ${rp(t[3])} dan bonus ${rp(BONUS)}.`, 3500); K.lencana(); }
  const sisa = () => { const q = data(); return q.t.filter(x => !beres(q, x)).length; };
  function buka() {
    const q = data(), ke = (q.n - 1) % 7;
    K.panel({ judul: 'Harian', sub: q.n > 1 ? `Kamu datang ${q.n} hari berturut-turut` : 'Hari pertama. Datang lagi besok supaya hadiahnya naik', html: `<ol class="hadiah" aria-label="Hadiah tujuh hari">${HADIAH.map((u, i) => `<li class="${i < ke ? 'lewat' : i === ke ? 'kini' : ''}"><small>${i === ke ? 'Hari ini' : 'Hari ' + (i + 1)}</small><b>${u / 1000} rb</b></li>`).join('')}</ol><p>Hadiah masuk sendiri setiap kali kamu datang di hari baru. Kalau terlewat sehari, hitungannya mulai dari awal.</p><h3>Tugas hari ini</h3>`,
      tombol: [...q.t.map(id => { const [, n, t, u, , k] = cari(id), c = Math.min(n, q.c[id] || 0); return { t, k: c >= n ? 'Selesai, hadiah sudah masuk' : k || 'Ketuk untuk melihat arahnya', h: c >= n ? 'Beres' : n > 1 ? `${c}/${n}, ${rp(u)}` : rp(u), mati: c >= n, f: () => { K.arahkan(cari(id)[4], k, id); } }; }), { t: 'Bonus tiga tugas', k: sisa() ? `Selesaikan ${sisa()} tugas lagi` : 'Sudah masuk. Tugas baru datang besok.', h: rp(BONUS), mati: true }] });
  }
  return { datang, catat, sisa, buka };
}
