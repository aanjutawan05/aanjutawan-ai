# Aan Musik

Studio musik multi-track di browser, terinspirasi BandLab. Jalan di HP dan laptop, bisa dipasang ke layar utama, dan tetap terbuka saat offline.

## Yang bisa dilakukan

- **Rekam vokal atau alat musik** lewat mikrofon, dengan aba-aba 4 ketukan, metronom, dan koreksi keterlambatan.
- **Nada otomatis**: meluruskan nada vokal ke tangga nada lagu, dari alami sampai robot. Bisa dikembalikan ke rekaman asli.
- **Drum**: 4 kit (pop, trap 808, lo-fi, kendang dangdut), pad sentuh, dan pola langkah.
- **11 alat musik**: piano, gitar, organ, suling, gamelan, bas 808, dan lain-lain. Main lewat tuts layar atau keyboard, lalu edit not-nya.
- **25 loop siap pakai** yang mengikuti tempo dan nada dasar lagu.
- **Susun klip**: geser, potong, bagi, duplikat, panjangkan, urungkan.
- **Efek dan mixer** per track: EQ, kompresor, gema, echo, distorsi, suara telepon, 8 preset.
- **Simpan** ke WAV, atau ke file `.aan` untuk cadangan dan dibuka lagi di perangkat lain.

Semua bunyi disintesis oleh kode aplikasi ini, tanpa sampel milik pihak lain.

## Menjalankan

Butuh Node.js 20 atau lebih baru. Tidak ada paket yang perlu dipasang.

```bash
npm start
```

Buka `http://localhost:3100`. Di cPanel: **Setup Node.js App**, Application root `aan-musik`, startup file `server.js`. Folder `public/` juga bisa diunggah ke hosting statis mana pun.

**Mikrofon hanya jalan lewat HTTPS** (atau localhost).

## Tempat penyimpanan

Lagu dan rekaman disimpan di browser pengguna (IndexedDB), tidak dikirim ke server. Menghapus data browser ikut menghapus lagunya, jadi unduh file `.aan` untuk cadangan.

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
| `public/pola.js` | Data lagu, loop, template, preset |
| `public/simpan.js` | IndexedDB dan file `.aan` |
| `public/app.js` | Antarmuka |

Tes: `npm test`
