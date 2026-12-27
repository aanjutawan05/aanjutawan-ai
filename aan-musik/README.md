# Aan Musik

Studio musik dan komunitas lagu di browser, dengan pola pemakaian seperti BandLab. Jalan di HP dan laptop, dan bisa dipasang ke layar utama.

## Yang bisa dilakukan

**Komunitas:** feed Mengikuti dan Untukmu, jelajah per genre, cari, profil, ikuti, suka, komentar, notifikasi, fork proyek orang lain, dan pemutar yang tetap jalan saat pindah halaman.

**Studio**
- Rekam vokal atau gitar lewat mikrofon, dengan aba-aba, metronom, dan koreksi keterlambatan.
- **Autotune** dengan 10 gaya (dari Alami sampai Trap, Robot, Harmoni, Paduan suara), pengatur kekuatan dan kecepatan, 10 tangga nada, dan pencari nada dasar dari rekaman.
- **FX:** 16 efek dan 52 preset untuk vokal, gitar, bas, drum, dan kreatif.
- **Mastering:** 10 preset, kekuatan, equalizer, banding asli dan hasil, keras diukur dalam LUFS. Bisa meniru warna dan keras lagu acuan, dan bisa untuk file dari luar.
- **Mix otomatis:** tiap track didengar dan diukur, lalu volume, EQ, gema, dan posisi kiri-kanannya diseimbangkan.
- **Pisah lagu** jadi 2, 4, atau 6 bagian (vokal, drum, bas, gitar, piano, lainnya). Diproses di perangkat pengguna.
- **Cari akor** dan nada dasar dari file, klip, atau seluruh lagu, lalu dibuatkan track iringan.
- **Senandung jadi not**, pembersih noise, fade, putar terbalik, ubah tempo dan nada rekaman, rapikan ketukan not.
- **Garis otomatis** untuk volume, kiri-kanan, gema, echo, filter, bas, dan treble sepanjang lagu.
- **Video lagu** (tegak, kotak, mendatar) dengan sampul, gelombang, dan lirik berjalan; serta **musik untuk video** milik sendiri.
- **Ide lagu:** 10 genre dan 4 suasana. Berbasis aturan musik di perangkat, bukan model AI.
- **Kolaborasi langsung** dan pesan pribadi. **Paket rilis** (WAV, sampul 3000 piksel, data lagu) untuk diunggah ke distributor; aplikasi ini tidak mengirim ke Spotify sendiri.
- 52 instrumen, 14 kit drum, 117 loop, 30 efek suara, 14 paket looper, sampler 8 pad, keyboard MIDI.
- Edit klip, pola, dan not. Mixer, lirik, tuner, riwayat versi.
- Unduh MP3, WAV, atau file `.aan` yang bisa diedit lagi. Terbitkan langsung ke feed.

Semua bunyi disintesis oleh aplikasi ini, tanpa sampel milik pihak lain. MP3 dibuat dengan [lamejs](https://www.npmjs.com/package/@breezystack/lamejs) (LGPL-3.0, di `public/vendor/`). Pemisah vokal memakai ONNX Runtime Web dan model Spleeter 2 stems dari Deezer; keterangan lisensinya di `public/vendor/PISAH-LISENSI.txt`.

## Menjalankan

Butuh Node.js 22.13 atau lebih baru. Tidak ada paket yang perlu dipasang.

```bash
npm start
```

Buka `http://localhost:3100`. Di cPanel: **Setup Node.js App**, Application root `aan-musik`, startup file `server.js`.

- **Mikrofon hanya jalan lewat HTTPS** (atau localhost).
- **Panel admin ada di `/admin`**, dengan akun dan login sendiri, terpisah dari akun musik. Saat pertama dibuka, panel meminta kode aktivasi dari file `kode-admin.txt` di folder data. File itu hilang setelah admin dibuat.
- Aman dijalankan beberapa proses sekaligus (Hostinger melakukannya), karena data disimpan di SQLite dengan penguncian.
- **Model pemisah lagu (39 MB untuk 2 bagian, lebih besar untuk 4 dan 6 bagian)** diunduh server dari Hugging Face saat pertama kali dipakai, dicocokkan sidik SHA-256-nya, lalu disimpan di folder data (`model/`). Tanpa server, taruh sendiri di `public/model/vokal.onnx` dan `public/model/musik.onnx`.
- Kalau `public/` dipasang di hosting statis tanpa server, studio tetap jalan, tapi bagian komunitas hanya tersimpan di perangkat masing-masing.

## Tempat penyimpanan

- **Akun, lagu yang diterbitkan, komentar:** di server, folder `~/aan-musik-data` (atau `DATA_DIR`). Cadangkan folder ini. Batas 60 MB per file dan 1 GB per pengguna.
- **Proyek studio:** di browser pengguna (IndexedDB). Menghapus data browser ikut menghapusnya, jadi unduh file `.aan` untuk cadangan.

## Pintasan keyboard

| Tombol | Fungsi |
|---|---|
| Spasi | Putar / jeda |
| Shift + R | Rekam |
| Ctrl + Z, Ctrl + Y | Urungkan, ulangi |
| Ctrl + D, Ctrl + B | Duplikat, bagi klip |
| Delete | Hapus klip |
| A W S E D F … | Tuts (track alat musik) |
| 1 – 8 | Pad drum |

## Isi kode

| File | Isi |
|---|---|
| `public/mesin.js` | Penjadwalan, efek, perekaman, ekspor |
| `public/suara.js` | Sintesis drum dan alat musik |
| `public/aset.js` | Resep instrumen, kit drum, loop, efek suara, dan lagu bawaan tambahan |
| `public/telinga.js` | Bersih noise, senandung jadi not, cari akor, ukuran mix |
| `public/olah.js`, `public/klip.js`, `public/lirik.js` | Alat klip, mix otomatis, video, waktu lirik |
| `bersama.js`, `public/kolab.js`, `public/gabung.js` | Pesan dan kolaborasi |
| `public/nada.js` | Deteksi dan pelurusan nada |
| `public/efek.js` | Efek tambahan dan preset FX |
| `public/master.js` | Mastering dan pengukur LUFS |
| `public/alat.js` | Layar mastering dan pisah vokal |
| `public/pisah-kerja.js` | Pemisah vokal (worker) |
| `public/kerja.js`, `public/tukang.js` | Hitungan berat di worker |
| `public/pola.js` | Data lagu, loop, template |
| `public/simpan.js` | IndexedDB dan file `.aan` |
| `public/app.js` | Studio |
| `public/sosial.js` | Feed, profil, pemutar |
| `public/logika.js` | Aturan komunitas, dipakai server dan mode tanpa server |
| `public/api.js` | Penghubung ke server |
| `server.js` | Akun, unggahan, API |
| `admin.js`, `public/admin/` | Panel admin |

Tes: `npm test`
