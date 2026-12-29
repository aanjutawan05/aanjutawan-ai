// Lemari pakaian: daftar model dan ruang ganti yang langsung dicoba pada tokoh.
import { $, panel, rp } from './ui.js';
import { bunyi } from './suara.js';
/* [id, nama, harga, bentuk, keterangan]; bentuk dibaca pembuat tokoh di orang.js */
const o = (id, n, h, b, k) => [id, n, h, b, k];
export const OUTFIT = {
  'Sehari-hari': [
    o('polo', 'Kaus polos dan celana pendek', 35000, { baju: '#4fae7a', celana: '#c9ab76', bawah: 'pendek', sandal: '#3a2a20' }),
    o('singlet', 'Singlet dan sarung', 40000, { baju: '#f3efe6', celana: '#2f6f5a', lengan: 'buntung', bawah: 'sarung', sandal: '#3a2a20' }),
    o('daster', 'Daster batik', 65000, { baju: '#b0486a', celana: '#b0486a', motif: 'batik', bawah: 'gamis', panjang: .34, sandal: '#d8545d' }),
    o('hoodie', 'Hoodie dan jins', 150000, { baju: '#5a5f73', celana: '#2f4a73', lengan: 'panjang', tambah: ['tudung', 'saku'], sepatu: '#f3f3f0' }),
    o('flanel', 'Kemeja flanel', 130000, { baju: '#a5302c', celana: '#2b2b30', lengan: 'panjang', motif: 'kotak', warna2: '#1f2733', sepatu: '#5a3a26' }),
    o('jumpsuit', 'Baju kodok jins', 140000, { baju: '#f2c14e', celana: '#3a5f8f', tambah: ['kodok'], sepatu: '#f3f3f0' }),
    o('rokmini', 'Kaus dan rok lipit', 120000, { baju: '#f7c8d6', celana: '#6a7fb5', bawah: 'rok', panjang: .5, sepatu: '#ffffff' }),
    o('piyama', 'Piyama bintang', 80000, { baju: '#7fa8d8', celana: '#7fa8d8', lengan: 'panjang', tambah: ['kerahkontras'], warna2: '#f7f4ec', sandal: '#f4b8a0' }),
    o('jaketjins', 'Jaket jins', 190000, { baju: '#4a6f9c', celana: '#22252e', lengan: 'panjang', motif: 'terbuka', warna2: '#f7f4ec', sepatu: '#c8383a' }),
    o('kulit', 'Jaket kulit pengendara', 450000, { baju: '#1c1a1c', celana: '#22252e', lengan: 'panjang', motif: 'terbuka', warna2: '#c9ced2', sepatu: '#17171b' }),
  ],
  'Daerah dan ibadah': [
    o('kebaya', 'Kebaya dan kain batik', 280000, { baju: '#d8809a', celana: '#6b3a22', lengan: 'panjang', bawah: 'gamis2', warna2: '#f2c14e', tambah: ['bros', 'renda'], sandal: '#c9973a' }),
    o('gamis', 'Gamis', 220000, { baju: '#3f7a6a', celana: '#3f7a6a', lengan: 'panjang', bawah: 'gamis', tambah: ['renda'], warna2: '#e8d9b0' }),
    o('kokosarung', 'Koko dan sarung', 150000, { baju: '#f3f6ee', celana: '#5a2f6b', lengan: 'panjang', bawah: 'sarung', tambah: ['bordir'], warna2: '#6aa88a', sandal: '#3a2a20' }),
    o('jubah', 'Jubah putih', 200000, { baju: '#f7f5ee', celana: '#f7f5ee', lengan: 'panjang', bawah: 'gamis', sandal: '#5a3a26' }),
    o('beskap', 'Beskap dan jarik', 420000, { baju: '#1b1b1f', celana: '#6b3a22', lengan: 'panjang', bawah: 'gamis2', warna2: '#e8c14a', tambah: ['kancing', 'keris'], sandal: '#1b1b1f' }),
    o('lurik', 'Surjan lurik dan jarik', 260000, { baju: '#6b4428', celana: '#6b3a22', lengan: 'panjang', motif: 'lurik', bawah: 'gamis2', topi: 'blangkon', sandal: '#3a2a20' }),
    o('luriksantai', 'Kemeja lurik', 140000, { baju: '#3f5a7a', celana: '#2b2b30', motif: 'lurik', sepatu: '#5a3a26' }),
    o('pangsi', 'Pangsi hitam', 130000, { baju: '#17171b', celana: '#17171b', lengan: 'panjang', tambah: ['ikat'], warna2: '#a5702c', sandal: '#5a3a26' }),
    o('balisafari', 'Safari putih dan kamen', 240000, { baju: '#f7f7f2', celana: '#c98a2a', bawah: 'gamis2', tambah: ['saput'], warna2: '#f2c14e', sandal: '#3a2a20' }),
  ],
  'Kerja dan seragam': [
    o('koki', 'Koki', 170000, { baju: '#ffffff', celana: '#3a3a44', lengan: 'panjang', tambah: ['celemek', 'kancing'], warna2: '#d8202a', topi: 'koki' }),
    o('petani', 'Petani', 60000, { baju: '#7a8f4a', celana: '#4a4038', lengan: 'panjang', tambah: ['handuk'], warna2: '#f3efe2', sepatu: '#2f5a3a', bot: 1, topi: 'caping' }),
    o('damkar', 'Pemadam kebakaran', 350000, { baju: '#c8481c', celana: '#c8481c', lengan: 'panjang', tambah: ['pantul', 'sabuk'], warna2: '#e9f03a', sepatu: '#17171b', bot: 1, topi: 'proyek' }),
    o('sar', 'Tim SAR', 300000, { baju: '#f2731f', celana: '#26303f', lengan: 'panjang', tambah: ['rompi', 'pantul'], warna2: '#26303f', sepatu: '#17171b', bot: 1 }),
    o('perawat', 'Perawat', 160000, { baju: '#9fd8d0', celana: '#9fd8d0', sepatu: '#ffffff', tambah: ['saku'] }),
    o('montir', 'Baju montir', 150000, { baju: '#33558a', celana: '#33558a', lengan: 'panjang', tambah: ['sabuk', 'saku'], sepatu: '#3a2a20', bot: 1 }),
    o('barista', 'Barista', 120000, { baju: '#2b2b30', celana: '#4a4038', tambah: ['celemek'], warna2: '#8a5a34', sepatu: '#17171b' }),
    o('pramuka', 'Pramuka', 110000, { baju: '#b98f5a', celana: '#5a3a22', bawah: 'pendek', tambah: ['kacu', 'sabuk'], warna2: '#d8202a', sepatu: '#17171b' }),
    o('sd', 'Seragam merah putih', 90000, { baju: '#ffffff', celana: '#c8202a', bawah: 'pendek', tambah: ['dasi'], warna2: '#c8202a', sepatu: '#17171b' }),
  ],
  'Olahraga dan petualangan': [
    o('lari', 'Setelan lari', 140000, { baju: '#e8f03a', celana: '#22252e', lengan: 'buntung', bawah: 'pendek', tambah: ['pantul'], warna2: '#22252e', sepatu: '#f2542d' }),
    o('training', 'Training olahraga', 170000, { baju: '#1f4fa8', celana: '#1f4fa8', lengan: 'panjang', tambah: ['strip'], warna2: '#ffffff', sepatu: '#ffffff' }),
    o('silat', 'Seragam silat', 120000, { baju: '#17171b', celana: '#17171b', lengan: 'panjang', tambah: ['sabukkain'], warna2: '#d8202a', sandal: '#c68c5e' }),
    o('basket', 'Jersei basket', 130000, { baju: '#d8202a', celana: '#d8202a', lengan: 'buntung', bawah: 'pendek', tambah: ['nomor'], warna2: '#ffffff', sepatu: '#ffffff' }),
    o('balap', 'Baju balap', 600000, { baju: '#d8202a', celana: '#17171b', lengan: 'panjang', tambah: ['strip', 'nomor'], warna2: '#ffffff', sepatu: '#17171b', bot: 1 }),
    o('selam', 'Baju selam', 550000, { baju: '#17212b', celana: '#17212b', lengan: 'panjang', tambah: ['strip', 'tabung'], warna2: '#2fb4d8', sepatu: '#2fb4d8' }),
    o('pantai', 'Baju pantai', 90000, { baju: '#2fa8b8', celana: '#f2c14e', motif: 'batik', bawah: 'pendek', sandal: '#d8545d', topi: 'pantai' }),
    o('pendaki', 'Pendaki lengkap', 480000, { baju: '#2f7f5a', celana: '#5a4f3f', lengan: 'panjang', tambah: ['ransel', 'syal'], warna2: '#f2a02c', sepatu: '#6b4024', bot: 1 }, 'Badan tetap hangat saat mendaki'),
    o('parasut', 'Penerjun payung', 650000, { baju: '#2a5fc8', celana: '#2a5fc8', lengan: 'panjang', tambah: ['ransel', 'strip'], warna2: '#f7d23a', sepatu: '#17171b' }),
  ],
  'Pesta dan panggung': [
    o('gaun', 'Gaun pesta', 520000, { baju: '#8a1f4f', celana: '#8a1f4f', lengan: 'buntung', bawah: 'gamis', lebar: 1.35, tambah: ['sabukkain', 'kalung'], warna2: '#f2c14e', sandal: '#c9973a' }),
    o('tuksedo', 'Tuksedo kupu-kupu', 900000, { baju: '#101014', celana: '#101014', motif: 'jas', warna2: '#101014', tambah: ['kupu'], sepatu: '#101014' }),
    o('dangdut', 'Kostum dangdut', 700000, { baju: '#d8a02a', celana: '#f7f4ec', lengan: 'panjang', motif: 'emas', tambah: ['rumbai', 'sabuk'], warna2: '#f7f4ec', sepatu: '#f7f4ec' }),
    o('rok80', 'Bintang rok', 480000, { baju: '#17171b', celana: '#3a3a44', lengan: 'buntung', tambah: ['kalung', 'sabuk'], warna2: '#c9ced2', sepatu: '#17171b', bot: 1 }),
    o('superhero', 'Pahlawan super', 1100000, { baju: '#c8202a', celana: '#1f3f9c', lengan: 'panjang', tambah: ['jubahpanjang', 'sabuk', 'lambang'], warna2: '#f2c14e', sepatu: '#c8202a', bot: 1 }, 'Lengkap dengan jubah'),
    o('ninja', 'Ninja kampung', 380000, { baju: '#1c1f2b', celana: '#1c1f2b', lengan: 'panjang', tambah: ['sabukkain', 'masker'], warna2: '#8a1f2a', sepatu: '#1c1f2b' }),
    o('astronot', 'Astronot', 1800000, { baju: '#eef1f4', celana: '#eef1f4', lengan: 'panjang', tambah: ['ransel', 'pantul', 'lambang'], warna2: '#2a5fc8', sepatu: '#c9ced2', bot: 1, topi: 'astronot' }, 'Siap ke bulan'),
  ],
};
export const SEMUA = Object.values(OUTFIT).flat(), HANGAT = ['jaket', 'pendaki', 'astronot'];

export function buatRuangGanti(K) {
  let aktif = false, kat = '';
  /* toko: seluruh barang; lemari: hanya milik sendiri */
  function buka(toko, lagi) {
    if (!K.boleh()) return; const S = K.S(), pulih = K.siap(true); aktif = true; let coba = S.pakai, cobaT = S.topi; const TP = K.topi(), semua = K.daftar(), kats = Object.keys(semua), milik = id => !id || S.lemari.includes(id), milikT = id => !id || S.topi2.includes(id) || id === 'hijab' || K.cari(coba)?.[3].topi === id; if (!kats.includes(kat)) kat = toko ? kats[0] : '';
    const isi = panel({ judul: toko ? 'Toko baju' : 'Lemari baju', html: '<div class="bidang ganti"></div>', tombol: [{ t: 'Pakai', utama: 1, f: () => { const b = !milik(coba) && K.cari(coba), t = !milikT(cobaT) && TP.find(q => q[0] === cobaT), h = (b ? b[2] : 0) + (t ? t[2] : 0); if (h && !K.bayar(h)) return true; if (b) { S.lemari.push(coba); const tp = b[3].topi; if (tp && !S.topi2.includes(tp)) S.topi2.push(tp); K.catat('baju'); } if (t) { S.topi2.push(cobaT); K.catat('baju'); } if (h) bunyi.sukses(); S.pakai = coba; S.topi = cobaT; K.ubah(h ? { senang: 6 } : {}); } }], tutup: () => { aktif = false; pulih(); K.gambar(); K.simpan(); } }), el = isi.querySelector('.ganti'), tb = $('#dialog .pilihan button'); $('#dialog').classList.add('cermin');
    const lukis = () => { const l = kat === 'Penutup kepala' ? [] : (semua[kat] || []).filter(q => toko || milik(q[0])), b = K.cari(coba), h = (milik(coba) ? 0 : b?.[2] || 0) + (milikT(cobaT) ? 0 : TP.find(q => q[0] === cobaT)?.[2] || 0); const ada = toko ? kats : kats.filter(k => semua[k].some(q => milik(q[0])));
      el.innerHTML = `<div class="pil sar">${(toko ? [] : [['', 'Biasa']]).concat(ada.map(k => [k, k]), [['Penutup kepala', 'Penutup kepala']]).map(([v, t]) => `<button type="button" data-k="${v}" aria-pressed="${kat === v}">${t}</button>`).join('')}</div><div class="rak-baju">${kat === 'Penutup kepala' ? [['', 'Tanpa penutup', 0], ...(S.jk === 'P' ? [['hijab', 'Kerudung', 0]] : []), ...TP].filter(q => toko || milikT(q[0])).map(q => `<button type="button" data-t="${q[0]}" aria-pressed="${(cobaT || '') === q[0]}"><b>${q[1]}</b><em>${milikT(q[0]) ? 'milikmu' : rp(q[2])}</em></button>`).join('') : (kat === '' ? [['', 'Baju sehari-hari', 0]] : l).map(q => `<button type="button" data-b="${q[0]}" aria-pressed="${coba === q[0]}"><b>${q[1]}</b><em>${milik(q[0]) ? 'milikmu' : rp(q[2])}</em></button>`).join('')}${toko ? '<button type="button" data-m><b>Ke toko mainan</b></button>' : ''}</div>`;
      tb.disabled = h > S.uang; tb.innerHTML = `<span><b>${h ? h > S.uang ? 'Uangmu belum cukup' : 'Beli dan pakai' : 'Pakai'}</b></span>${h ? `<em>${rp(h)}</em>` : ''}`; };
    let j = 0; el.onclick = e => { const b = e.target.closest('button'); if (!b) return; bunyi.klik(); if (b.dataset.m !== undefined) { K.tutup(); setTimeout(K.mainan, 0); return; } if (b.dataset.k !== undefined) kat = b.dataset.k; else { if (b.dataset.b !== undefined) { coba = b.dataset.b; const t = K.cari(coba)?.[3].topi; if (t) cobaT = t; else if (cobaT !== S.topi && !milikT(cobaT)) cobaT = S.topi; } else cobaT = b.dataset.t; clearTimeout(j); j = setTimeout(() => { const a = [S.pakai, S.topi]; S.pakai = coba; S.topi = cobaT; K.gambar(); [S.pakai, S.topi] = a; }, 30); } const y = isi.scrollTop; lukis(); isi.scrollTop = b.dataset.k !== undefined ? 0 : y; }; lukis();
  }
  return { buka, get aktif() { return aktif; } };
}
