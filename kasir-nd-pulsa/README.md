# Kasir Konter ND PULSA

Aplikasi kasir untuk konter pulsa: pulsa, paket data, token PLN, e-wallet, voucher game, transfer, tarik tunai, kartu perdana, dan aksesoris. Bisa dipakai di HP, tablet, dan laptop.

Aplikasi ini **mencatat** penjualan. Pengiriman pulsa atau token tetap dilakukan lewat aplikasi server pulsa yang biasa dipakai.

## Menjalankan

Butuh Node.js 22.13 atau lebih baru.

```bash
npm install
npm start
npm test
```

| Variabel | Kegunaan |
|---|---|
| `KODE_SETUP` | Kode yang diminta saat membuat akun pemilik pertama. Disarankan diisi bila website sudah online. |
| `DATA_DIR` | Folder data. Bawaan: `~/kasir-nd-pulsa-data`, di luar folder aplikasi supaya deploy ulang tidak menghapusnya. |
| `PORT` | Port server. Bawaan: 3000. |

Di Hostinger: root directory `kasir-nd-pulsa`, entry file `server.js`, Node.js 22.

## Halaman

- `/kasir` (juga `/`): masuk dengan nama, nomor HP, dan kata sandi. Akun kasir dibuat owner di Pengaturan.
- `/owner`: masuk dengan username dan kata sandi. Hanya untuk akun pemilik.

Sesi keduanya terpisah. Owner yang membuka kasir lewat tombol Buka kasir hanya mendapat hak kasir di sana.

## Data

Semua data ada di `kasir.db` (SQLite). Cadangan harian disimpan 14 hari di folder `backup`. Pemilik bisa mengunduh cadangan dari menu Pengaturan. Untuk memulihkan: matikan aplikasi, ganti `kasir.db` dengan file cadangan, lalu nyalakan lagi.

### Salinan ke Google Drive

Pengaturan owner, bagian Cadangan data, tombol Pasang. Owner membuat aplikasi web Google Apps Script dari skrip yang disediakan di sana, lalu menempelkan alamat `/exec`-nya. Server mengirim salinan (`.db.gz`) sekali sehari ke folder "Cadangan Kasir ND PULSA" dan menyimpan 30 file terakhir. Bila gagal, dicoba lagi tiap jam dan muncul peringatan di Beranda. Untuk memulihkan, ekstrak file `.gz` lebih dulu, lalu ganti `kasir.db` seperti di atas.

## Saat internet mati

Halaman kasir tetap terbuka (service worker `luring.js`) selama pernah dibuka dan masuk saat ada internet. Transaksi disimpan di browser perangkat itu dan dikirim sendiri setelah tersambung, dengan kunci yang sama supaya tidak tercatat dua kali. Waktu aslinya dipakai bila belum lewat 7 hari dan sesudah tutup kasir terakhir. Bila server menolak (misalnya harga berubah atau stok habis), transaksinya ditandai untuk diperiksa kasir. Tutup kasir dan keluar akun menunggu antrean kosong. Data browser jangan dihapus sebelum semuanya terkirim.

## Cara hitung

- Penjualan digital menambah kas atau rekening penerima dan mengurangi saldo server sebesar modal.
- Transfer: pelanggan membayar nominal + admin, rekening berkurang sebesar nominal.
- Tarik tunai: rekening bertambah sebesar nominal, kas laci berkurang sebesar nominal. Pendapatannya hanya biaya admin.
- Modal barang memakai rata-rata tertimbang dari setiap barang masuk.
- Tutup kasir per shift: uang di atas modal laci dipindah ke akun Uang Setoran (hanya owner yang melihatnya). Jam shift dan modal laci diatur di Pengaturan owner.
- Laba bersih = laba kotor - pengeluaran + selisih hitung laci.
- Pembatalan mengembalikan saldo dan stok, tetapi riwayatnya tidak dihapus.
- Nomor pada transaksi (HP, meter, rekening, e-wallet, ID game) tersimpan otomatis ke data pelanggan. Nomor yang sudah ada hanya dilengkapi, tidak ditimpa. Bila notanya dibatalkan, pelanggan yang baru dibuat oleh nota itu ikut dihapus.
- Ketik nama pelanggan di kolom cari Kasir atau di form transaksi, lalu pilih orangnya: nomornya terisi sendiri. Form hanya menawarkan jenis nomor yang sesuai layanannya (misalnya nomor meter untuk token PLN, rekening untuk transfer).
- Satu pelanggan bisa punya banyak nomor (tabel `nomor_lain`). Data dobel digabung owner di menu Pelanggan; penggabungan tidak bisa dibatalkan.
- Setelah pelanggan dipilih di Kasir, pembelian terakhirnya bisa diulang dengan sekali tekan. Riwayat juga punya tombol Ulangi transaksi. Harga produk memakai harga sekarang; admin memakai nilai nota lama.
- Utang bisa diberi tanggal janji bayar. Yang lewat janji tampil paling atas di Beranda owner.

Font Archivo: SIL Open Font License (`public/assets/archivo.LICENSE.txt`).

## Printer struk

Printer Bluetooth 58/80 mm dicetak langsung dari browser dengan perintah ESC/POS (Web Bluetooth). Perlu Chrome di Android atau laptop. Di iPhone perlu browser Bluefy karena Safari tidak mendukungnya. Printer harus punya Bluetooth LE. Printer USB memakai menu cetak perangkat. Pilihannya disimpan per perangkat.

## Logo

`public/assets/logo/` berisi ikon aplikasi resmi tiap brand (sumber: Google Play), dipakai hanya untuk menandai layanan yang dijual. Merek dagang tetap milik pemiliknya. Logo dicocokkan otomatis dari isian Operator / merek, lalu dari nama produk (`LOGO` di `public/app.js`). Produk tanpa brand memakai ikon gambar.

## Dua usaha: Konter dan Makanan & Minuman

Tombol di atas halaman memilih usaha. Produk, akun saldo, transaksi (nomor `ND-` dan `UD-`), pengeluaran, tutup kasir, utang, dan laporan dipisah lewat kolom `usaha`; hanya daftar nama pelanggan dan akun pengguna yang dipakai bersama. Browser mengirim header `X-Usaha: dagang` (atau `?usaha=dagang` untuk unduhan).

Setelah tutup kasir muncul daftar produk terjual. Di halaman owner daftar itu dilengkapi pembukuan (`GET /api/tutup/:id/buku`): modal + biaya admin + untung barang - diskon = total penjualan, lalu dikurangi pengeluaran dan ditambah selisih laci. Di bawahnya ada rincian tiap transaksi: jam, nomor nota, nomor tujuan, modal, admin, dan total. Halaman kasir tidak menerima angka modal dan keuntungan.

## Foto produk

Pemilik bisa memasang foto per produk di Produk & stok, Ubah. Foto dikecilkan di browser dan disimpan di database.

Foto bawaan di `public/assets/foto` berasal dari kontributor [Open Food Facts](https://world.openfoodfacts.org), lisensi [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), latarnya dibuang dan dipotong. Halaman asal tiap foto: `https://world.openfoodfacts.org/product/<barcode>`.

- adem-sari: 8992772585026
- aqua-1500ml: 8886008101091
- aqua-600ml: 8886008101053
- chocolatos: 8992775002735
- cimory: 8993200666133
- frisian-flag-besar: 8992753033720
- frisian-flag-kecil: 8992753182008
- golda: 8998866202893
- indomilk-botol: 8992702005945
- indomilk-kotak: 8993007006842
- lasegar: 8999988778877
- m-150: 8851123212021
- milku: 8998866202725
- milo: 8992696523067
- nescafe: 8992696526051
- power-f: 8998866500401
- susu-beruang: 8992696404441
- teh-botol: 8996006855145
- teh-gelas: 8991102222006
- teh-pucuk: 8996001600146
- ultra-milk: 8998009010552

Foto dari situs resmi produsennya, hak cipta tetap milik masing-masing merek:

- ale-ale, kopi-nongkrong: wingscorp.com
- ocafe-cappuccino, x-teh: sarikebunalam.web.id
- ayeah: ayeahofficial.blogspot.com

Foto sajuak dipotret sendiri di toko; jari di depan gelas dihapus dan badan gelasnya dirapikan.
