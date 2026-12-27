# Aan Musik

Studio musik dan komunitas lagu di browser, dengan pola pemakaian seperti BandLab. Jalan di HP dan laptop, dan bisa dipasang ke layar utama.

## Yang bisa dilakukan

**Komunitas:** feed Mengikuti dan Untukmu, jelajah per genre, cari, profil, ikuti, suka, komentar, notifikasi, fork proyek orang lain, dan pemutar yang tetap jalan saat pindah halaman.

**Studio**
- Rekam vokal atau gitar lewat mikrofon, dengan aba-aba, metronom, dan koreksi keterlambatan.
- **Autotune** dengan 10 gaya (dari Alami sampai Trap, Robot, Harmoni, Paduan suara), pengatur kekuatan dan kecepatan, 10 tangga nada, dan pencari nada dasar dari rekaman.
- **FX:** 16 efek dan 28 preset untuk vokal, gitar, bas, drum, dan kreatif.
- **Mastering:** 10 preset, kekuatan, equalizer, banding asli dan hasil, keras diukur dalam LUFS. Bisa juga untuk file lagu dari luar.
- **Pisah vokal:** memisahkan vokal dan musik, lalu diunduh atau dibuka di studio. Diproses di perangkat pengguna, lagunya tidak dikirim ke server.
- Mesin drum (4 kit, termasuk kendang dangdut), 11 alat musik, sampler 8 pad, looper 4 paket, 25 loop.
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
- **Model pemisah vokal (39 MB)** diunduh server dari Hugging Face saat pertama kali dipakai, dicocokkan sidik SHA-256-nya, lalu disimpan di folder data (`model/`). Tanpa server, taruh sendiri di `public/model/vokal.onnx` dan `public/model/musik.onnx`.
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
