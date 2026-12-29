// Panduan warga baru: lima langkah pertama, dituntun Pak RT. Tidak menghentikan permainan; tiap langkah selesai sendiri begitu dilakukan.
const HADIAH = 25000;
export function buatPanduan(K) {
  const LANGKAH = [
    { n: 'Jalan-jalan dulu', k: hp => hp ? 'Geser jari di sisi kiri layar, atau ketuk tanah yang mau dituju.' : 'Tekan W A S D atau tombol panah.', p: 5 },
    { n: 'Lihat sekelilingmu', k: hp => hp ? 'Geser jari di sisi kanan layar untuk memutar pandangan.' : 'Tahan klik, lalu geser untuk memutar pandangan.', p: 1.6 },
    { n: 'Sapa satu warga', k: () => 'Ikuti panah kuning, lalu tekan tombol merah di dekat warga.', e: 'sapa', p: 1, q: { e: 'sapa' } },
    { n: 'Pungut uang di jalan', k: () => 'Ada uang berputar di pinggir jalan. Lewati saja, uangnya masuk sendiri.', e: 'koin', p: 3, q: { e: 'koin' } },
    { n: 'Makan di warung', k: () => 'Pakai uangmu untuk makan. Ikuti panah, masuk, lalu pesan makanan.', e: 'makan', p: 1, q: { e: 'makan', id: 'warung', st: 'makan' } }];
  const el = document.createElement('section'); el.id = 'panduan'; el.hidden = true; el.setAttribute('role', 'status'); el.innerHTML = '<p><b></b><span></span></p><button type="button">Lewati</button><u><i></i></u>'; document.querySelector('#hud').append(el);
  const kini = () => { const S = K.S(); return S && !S.contoh && Number.isInteger(S.pd) ? LANGKAH[S.pd] : null; };
  let maju = 0, dulu = null, yaw = null, teks = '';
  const lukis = () => { const g = kini(), S = K.S(), tampil = !!g && !K.sibuk(); if (el.hidden === tampil) el.hidden = !tampil; document.body.classList.toggle('dipandu', !!g); if (!tampil) return; const t = S.pd + g.n + Math.floor(maju / g.p * 20); if (t === teks) return; teks = t; el.querySelector('b').textContent = `${S.pd + 1}/${LANGKAH.length} ${g.n}`; el.querySelector('span').textContent = g.k(K.HP) + (g.e && g.p > 1 ? ` (${Math.min(g.p, maju)} dari ${g.p})` : ''); el.querySelector('i').style.width = `${(S.pd + Math.min(1, maju / g.p)) / LANGKAH.length * 100}%`; };
  const tamat = (lewat) => { const S = K.S(); delete S.pd; if (!lewat) { K.ubah({ uang: HADIAH, senang: 10 }); K.bunyi.sukses(); K.kabar(`Kamu sudah resmi jadi warga! Hadiah ${K.rp(HADIAH)}. Berikutnya, cari kerja lewat Menu. Ketuk uangmu di kanan atas untuk melihat kegunaannya.`, 'baik'); } else K.kabar('Panduan dilewati. Bisa diulang dari Cara main.'); K.selesai(); lukis(); };
  const lanjut = () => { const S = K.S(); maju = 0; dulu = yaw = null; S.pd++; if (S.pd >= LANGKAH.length) return tamat(); K.bunyi.klik(); K.simpan(); lukis(); };
  el.querySelector('button').onclick = () => tamat(true);
  return {
    get q() { return kini()?.q; }, get aktif() { return !!kini(); }, ulang() { K.S().pd = 0; maju = 0; dulu = yaw = null; lukis(); },
    catat(e, n) { const g = kini(); if (g?.e !== e) return; maju += n; if (maju >= g.p) setTimeout(() => kini() === g && lanjut(), 900); lukis(); },
    tik(pos, y) { const g = kini(); if (g && !K.sibuk() && !g.e) { if (K.S().pd === 0) { if (dulu) { const d = Math.hypot(pos.x - dulu.x, pos.z - dulu.z); if (d < 2) maju += d; } dulu = { x: pos.x, z: pos.z }; } else { if (yaw !== null) maju += Math.min(.5, Math.abs(y - yaw)); yaw = y; } if (maju >= g.p) lanjut(); } lukis(); }
  };
}
