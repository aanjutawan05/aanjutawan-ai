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

## Cara hitung

- Penjualan digital menambah kas atau rekening penerima dan mengurangi saldo server sebesar modal.
- Transfer: pelanggan membayar nominal + admin, rekening berkurang sebesar nominal.
- Tarik tunai: rekening bertambah sebesar nominal, kas laci berkurang sebesar nominal. Pendapatannya hanya biaya admin.
- Modal barang memakai rata-rata tertimbang dari setiap barang masuk.
- Laba bersih = laba kotor - pengeluaran + selisih hitung laci.
- Pembatalan mengembalikan saldo dan stok, tetapi riwayatnya tidak dihapus.

Font Archivo: SIL Open Font License (`public/assets/archivo.LICENSE.txt`).

## Printer struk

Printer Bluetooth 58/80 mm dicetak langsung dari browser dengan perintah ESC/POS (Web Bluetooth). Perlu Chrome di Android atau laptop. Di iPhone perlu browser Bluefy karena Safari tidak mendukungnya. Printer harus punya Bluetooth LE. Printer USB memakai menu cetak perangkat. Pilihannya disimpan per perangkat.

## Logo

`public/assets/logo/` berisi ikon aplikasi resmi tiap brand (sumber: Google Play), dipakai hanya untuk menandai layanan yang dijual. Merek dagang tetap milik pemiliknya. Logo dicocokkan otomatis dari isian Operator / merek, lalu dari nama produk (`LOGO` di `public/app.js`). Produk tanpa brand memakai ikon gambar.
