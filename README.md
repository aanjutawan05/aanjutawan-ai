# Aanjutawan Ai

Website pembuat video Reels otomatis: landing page, akun, pembayaran sekali bayar (Midtrans), panel admin, dan studio yang menulis naskah dengan AI lalu merender video MP4 langsung di browser pengguna.

## Isi paket

| Bagian | Isi |
|---|---|
| `server.js` | Server Node.js: halaman, akun dan login, pembayaran Midtrans, penulis naskah (API Claude), panel admin |
| `public/` | Halaman publik: landing (`index.html`), masuk/daftar, akun, syarat layanan, kebijakan privasi, gambar dan video contoh |
| `app/studio.html` | Studio pembuat video (hanya untuk pengguna yang sudah bayar) |
| `app/admin.html` | Panel admin |
| `data/db.json` | Dibuat otomatis: data pengguna, pesanan, pemakaian. **Wajib di-backup.** |
| `.env.example` | Contoh pengaturan |

## Yang dibutuhkan

- Hosting yang bisa menjalankan **Node.js 18.17 atau lebih baru** (disarankan 20 atau 22): VPS, atau cPanel dengan menu "Setup Node.js App".
- Domain dengan **HTTPS** (SSL).
- Akun **Anthropic** dengan API key dan saldo, untuk penulis naskah AI: https://console.anthropic.com
- Akun **Midtrans** untuk pembayaran otomatis: https://dashboard.midtrans.com (bisa menyusul; tanpa Midtrans, admin mengaktifkan akses secara manual).

## Pemasangan

### 1. Unggah file dan pasang paket

Unggah semua isi folder ini ke hosting (tanpa `node_modules`), lalu di folder tersebut jalankan:

```bash
npm install --omit=dev
```

### 2. Buat file `.env`

Salin `.env.example` menjadi `.env`, lalu isi. Yang wajib:

| Nama | Isi |
|---|---|
| `BASE_URL` | Alamat website, misalnya `https://aanjutawan.com` |
| `SESSION_SECRET` | Teks acak panjang. Buat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `ADMIN_EMAIL` | Email kamu. Akun yang mendaftar dengan email ini otomatis menjadi admin |
| `ANTHROPIC_API_KEY` | API key dari Anthropic Console |
| `PRICE_IDR` | Harga akses, misalnya `149000` |
| `CONTACT_WHATSAPP`, `CONTACT_EMAIL` | Kontak yang tampil di website |

Di cPanel, nilai yang sama juga bisa diisi lewat kolom "Environment variables" di menu Setup Node.js App.

### 3a. Menjalankan di cPanel

1. Buka **Setup Node.js App** lalu klik **Create Application**.
2. Pilih versi Node.js 20 atau 22, **Application root** = folder tempat file diunggah, **Application URL** = domain kamu, **Application startup file** = `server.js`.
3. Klik **Run NPM Install**, lalu **Restart**.

### 3b. Menjalankan di VPS

```bash
npm install -g pm2
```

```bash
pm2 start server.js --name aanjutawan-ai
```

```bash
pm2 save && pm2 startup
```

Contoh pengaturan Nginx (pasang SSL dengan certbot). `proxy_buffering off` penting supaya tulisan AI tampil bertahap:

```nginx
server {
  server_name aanjutawan.com;
  client_max_body_size 1m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 300s;
  }
}
```

### 4. Buat akun admin

Buka `https://domainkamu/masuk?mode=daftar`, lalu daftar dengan email yang sama dengan `ADMIN_EMAIL`. Panel admin ada di `https://domainkamu/admin`. Di sana kamu bisa melihat pengguna, pesanan dan pendapatan, serta mengaktifkan atau mencabut akses secara manual.

## Pembayaran Midtrans

1. Mulai dari mode **Sandbox**: ambil **Server Key** di Midtrans Dashboard > Settings > Access Keys, isi `MIDTRANS_SERVER_KEY`, dan biarkan `MIDTRANS_PRODUCTION=false`.
2. Di Settings > Payment > Notification URL, isi `https://domainkamu/api/midtrans/notify`.
3. Di Settings > Snap Preferences, isi Finish URL `https://domainkamu/akun`.
4. Coba beli dengan simulator pembayaran sandbox Midtrans. Akses harus aktif otomatis.
5. Setelah akun Midtrans disetujui untuk produksi, ganti dengan Server Key produksi dan `MIDTRANS_PRODUCTION=true`.

Akses diaktifkan hanya jika tanda tangan notifikasi Midtrans cocok dan nominalnya sama dengan pesanan.

## Biaya API Claude

Penulis naskah memakai model yang diatur di `CLAUDE_MODEL` (bawaan `claude-opus-5-5`, $4 per juta token masuk dan $20 per juta token keluar) dengan `CLAUDE_EFFORT=medium`. Sebagai perkiraan kasar, satu naskah 1 menit memakai beberapa ribu token, jadi sekitar beberapa sen dolar. Naskah 30 menit ditulis dalam beberapa bagian dan bisa sekitar 1 dolar. Angka sebenarnya tergantung panjang naskah, jadi pantau di Anthropic Console dan pasang batas pengeluaran (spend limit) di sana.

Biaya ditekan dengan:
- `DAILY_SCRIPT_LIMIT`: batas naskah AI per pengguna per hari (bawaan 40).
- Hanya pengguna yang sudah bayar yang bisa memakai penulis AI.
- Permintaan yang bukan penulisan naskah video ditolak.

Kalau API key belum diisi atau sedang bermasalah, studio tetap bisa dipakai dengan penulis naskah offline.

## Perawatan

- **Backup** `data/db.json` secara rutin (berisi semua akun dan pesanan). Jangan hapus folder `data`.
- File `.env` berisi kunci rahasia: jangan dibagikan atau diunggah ke repositori publik.
- Penyimpanan berupa file JSON cocok untuk ribuan pengguna. Jika pengguna sudah sangat banyak, pertimbangkan pindah ke database seperti MySQL atau PostgreSQL.
- Video dan suara pengguna tidak disimpan di server. Semuanya diproses di browser pengguna, sehingga hemat bandwidth dan penyimpanan.

## Dukungan browser

Pembuatan video cepat (lebih cepat dari durasi video) memakai WebCodecs: Chrome, Edge, dan Safari versi terbaru. Browser lain tetap bisa, tetapi waktu pembuatannya sama dengan durasi video. Untuk video panjang, sebaiknya pakai laptop.

## Lisensi pihak ketiga

- `mp4-muxer` (public/vendor) - MIT, lihat `public/vendor/mp4-muxer.LICENSE`
- `@anthropic-ai/sdk`, `express` - MIT
- Font Sora, Inter, Caveat, Permanent Marker, VT323, Playfair Display, Bebas Neue, Press Start 2P - SIL Open Font License, dimuat dari Google Fonts

Halaman Syarat Layanan dan Kebijakan Privasi adalah draf umum. Sesuaikan dengan usahamu, dan sebaiknya diperiksa oleh ahli hukum sebelum mulai berjualan.
