# Aanjutawan Ai

Website pembuat video Reels otomatis: landing page, akun, pembayaran sekali bayar (Midtrans), panel admin, dan studio yang menulis naskah otomatis lalu merender video MP4 langsung di browser pengguna.

## Isi paket

| Bagian | Isi |
|---|---|
| `server.js` | Server Node.js: halaman, akun dan login, pembayaran Midtrans, panel admin |
| `public/` | Halaman publik: landing (`index.html`), masuk/daftar, akun, syarat layanan, kebijakan privasi, gambar dan video contoh |
| `app/studio.html` | Studio pembuat video (hanya untuk pengguna yang sudah bayar) |
| `app/admin.html` | Panel admin |
| `public/kampung/` | Game 3D Kampung Indonesia, terbuka untuk umum di `/kampung/` |
| `~/aanjutawan-ai-data/` | Dibuat otomatis **di luar folder aplikasi**: `db.json` (pengguna, pesanan, pengaturan), `secret.key`, dan backup harian. Tidak terhapus saat update. |
| `.env.example` | Contoh pengaturan (semuanya opsional) |
| `aan-musik/` | Aplikasi terpisah: studio musik multi-track di browser ([panduan](aan-musik/README.md)) |

## Yang dibutuhkan

- Hosting yang bisa menjalankan **Node.js 20 atau lebih baru** (disarankan 22): cPanel dengan menu "Setup Node.js App", atau VPS.
- Domain dengan **HTTPS** (SSL).
- Akun **Midtrans** untuk pembayaran otomatis (opsional, bisa menyusul).

Tidak ada API key yang dibutuhkan dan tidak ada biaya per naskah. Di studio, pembeli memilih penulis naskah:
- **Otomatis**: penulis bawaan, langsung jalan di semua perangkat.
- **AI di perangkat**: model AI gratis Qwen3 (lisensi Apache 2.0) yang berjalan di laptop/PC pembeli lewat WebGPU. Diunduh sekali dari Hugging Face (sekitar 1 GB untuk model Ringan atau 2,3 GB untuk Lebih pintar), lalu disimpan di browser. Butuh Chrome atau Edge terbaru di laptop/PC.
- **AI Gemini**: pembeli memakai API key Gemini gratis milik mereka sendiri dari aistudio.google.com/apikey. Key disimpan di browser pembeli dan dipanggil langsung ke Google, tidak lewat server kamu.

## Pemasangan

### 1. Ambil kode

- **cPanel:** buka **Git™ Version Control**, klik **Create**, aktifkan **Clone a Repository**, lalu isi URL repositori GitHub.
- **VPS:** `git clone` repositori ini.

### 2. Jalankan

**cPanel:** buka **Setup Node.js App**, lalu klik **Create Application**. Isi versi Node.js 20 atau 22, **Application root** dengan folder hasil clone, dan **Application startup file** dengan `server.js`. Klik **Run NPM Install**, lalu **Restart**. Variabel environment **tidak wajib diisi**.

**VPS:**

```bash
npm install --omit=dev
```

```bash
npm install -g pm2 && pm2 start server.js --name aanjutawan-ai && pm2 save
```

Lalu arahkan domain ke port 3000 lewat Nginx dan pasang SSL dengan certbot:

```nginx
server {
  server_name aanjutawan.com;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

### 3. Daftar sebagai admin (penting)

Segera setelah website online, buka `https://domainkamu/masuk?mode=daftar` dan daftar. **Akun pertama yang mendaftar otomatis menjadi admin.** Panel admin ada di `https://domainkamu/admin`. Di sana kamu bisa:
- mengatur **harga, harga coret, nomor WhatsApp dan email kontak** yang tampil di website,
- melihat pengguna, pesanan dan pendapatan,
- mengaktifkan atau mencabut akses pembeli secara manual.

### Update

Setelah ada perubahan di GitHub: cPanel, klik **Update from Remote** di menu Git, lalu Restart aplikasi di Setup Node.js App. VPS, jalankan `git pull && npm install --omit=dev && pm2 restart aanjutawan-ai`.

## Panduan untuk pelanggan

Halaman `/panduan` berisi video tutorial bernarasi bahasa Indonesia (versi layar lebar 16:9 dan versi HP 9:16, bisa diunduh untuk promosi di Reels) dan langkah bergambar: daftar, membuat video, menambah suara, mengedit naskah, unggah ke Instagram, penulis AI, dan tanya jawab. Link-nya ada di menu beranda, halaman akun, dan studio. File video dan gambarnya ada di `public/assets/panduan/`.

## Pembayaran manual (QRIS, transfer bank, e-wallet)

- Tanpa Midtrans, pembeli melihat QRIS (nominal terisi otomatis), daftar rekening bank dan e-wallet, plus **kode unik 3 digit** di nominal supaya mudah dicocokkan dengan mutasi.
- Pembeli klik **Saya sudah bayar** (boleh melampirkan foto bukti). Admin mendapat daftar **Pembayaran perlu dicek** di `/admin`; klik **Sudah masuk, buka akses** dan akses pembeli langsung aktif. Kalau email SMTP diatur, admin juga dikirimi email.
- Rekening, e-wallet dan QRIS diubah di `/admin` bagian **Rekening dan QRIS** (QRIS bisa diunggah dari gambar QR asli).
- Kalau Midtrans diisi, pembeli bisa memilih bayar otomatis atau manual.

## Campur gaya (sutradara gaya)

Di pilihan gaya ada tab **Satu gaya**, **Campur otomatis**, dan **Campur pilihan** (2 sampai 8 gaya). Naskah dibaca per kalimat dan dinilai temanya (data, uang, teknologi, kenangan, perjalanan, haru, penjelasan, santai, fakta, semangat, religi, alam, anak, kerja, bahaya). Kalimat dikelompokkan menjadi babak berisi 2 sampai 4 kalimat. Tiap babak mendapat gaya yang cocok dengan temanya (kategori tidak berulang berturut-turut), gerak kamera sendiri (dorong, mundur, geser, angkat, miring), dan transisi ke babak berikutnya (iris, sapu, dorong, glitch, kilat, zoom, sobek kertas, tinta). Gaya tiap kalimat bisa diganti manual di Naskah dan adegan.

## Tokoh dan gerakan otomatis

- **Tokoh mengikuti cerita:** studio membaca ide dan naskah, lalu memilih tokohnya (ibu, ayah, bayi, anak, kakek, nenek, guru, dokter, pasangan, teman) beserta pakaian yang cocok (kantor, dokter, guru, seragam sekolah, jaket kampus, ojol, petani, koki, polisi, pedagang, olahraga, baju muslim). Penulis AI juga mengirim daftar tokoh. Semua bisa diubah di **Tokoh di video**.
- **Gerakan mengikuti kalimat:** 24 gerakan (berjalan datang, berlari, duduk, tidur, menangis, tertawa, berpikir, menunjuk, main HP, membaca, makan, kerja di laptop, berpelukan, melambai, melompat, semangat, sedih, terjatuh, berdoa, menari, mengangkat beban, menghitung uang, kaget, bicara), dipilih dari isi kalimat atau oleh penulis AI, dan bisa diganti per kalimat.
- **Gerak luwes:** kerangka bersendi dengan langkah kaki yang menapak, gerak susulan pada kepala dan tangan, perpindahan antar gerakan yang dibaurkan, tokoh baru berjalan masuk ke adegan, dan mulut bergerak saat kata diucapkan. Dipakai oleh gaya Stickman, gaya ilustrasi, Kartun 3D, dan Diorama.

## Suara narasi otomatis

Studio bisa membuat suara narasi dengan Gemini TTS memakai API key Gemini gratis milik pengguna (tidak ada biaya di server). Nada otomatis mengikuti gaya bahasa dan emosi tiap kalimat; mode dialog memakai dua suara. Suara juga bisa diunggah dari ElevenLabs, Google AI Studio atau rekaman sendiri.

## Data pelanggan dan update

- Data disimpan di folder **`aanjutawan-ai-data`** di folder utama akun hosting (di luar folder aplikasi), jadi update atau deploy ulang dari GitHub tidak menghapusnya. Lokasi persisnya tampil di `/admin` bagian **Data dan backup**. Bisa diganti dengan variabel `DATA_DIR`.
- Di Hostinger, folder itu terpisah untuk tiap domain (`/home/<akun>/domains/<domain>/aanjutawan-ai-data`), jadi akun dan pesanan dua domain tidak otomatis sama. Supaya sama, isi `DATA_DIR` keduanya dengan folder yang sama.
- Versi lama menyimpan data di `folder-aplikasi/data`. Saat versi baru pertama kali jalan, data itu otomatis disalin ke folder baru.
- Backup otomatis dibuat setiap hari di `aanjutawan-ai-data/backups` (14 hari terakhir).
- Di `/admin` ada tombol **Unduh backup** (simpan ke HP/laptop) dan **Pulihkan dari file**.

## Admin

- Kalau `ADMIN_EMAIL` diisi, **hanya** akun dengan email itu yang menjadi admin. Kalau kosong, akun pertama yang mendaftar menjadi admin.
- Di `/admin`, tabel pengguna punya tombol **Jadikan admin** / **Cabut admin**. Pakai untuk mencabut status admin dari akun yang tidak seharusnya admin.
- Kalau memakai cache hosting (LiteSpeed Cache, Cloudflare), halaman akun/admin dan `/api/` otomatis ditandai tidak boleh di-cache.

## Lupa kata sandi

Pengguna yang lupa kata sandi klik **Lupa kata sandi?** di halaman masuk.

- **Dengan email (otomatis):** buat akun email di cPanel > Email Accounts (misalnya `noreply@domainkamu.com`). Lalu di `/admin` bagian **Email**, isi server SMTP (lihat "Connect Devices" di cPanel, biasanya `mail.domainkamu.com`), port `465`, alamat email dan kata sandinya. Klik **Kirim email tes** untuk mencoba. Setelah itu, pengguna langsung menerima link reset di email (berlaku 1 jam, sekali pakai).
- **Tanpa email (manual):** kalau pengaturan email kosong, pengguna diarahkan chat WhatsApp admin. Admin membuka `/admin`, klik **Link reset sandi** pada pengguna tersebut, lalu salin dan kirim link-nya.

Setelah kata sandi diganti, semua perangkat lain yang masih masuk dengan akun itu otomatis keluar. Pengguna juga bisa mengganti kata sandi sendiri di halaman `/akun`.

## Pembayaran Midtrans

1. Mulai dari mode **Sandbox**: ambil **Server Key** di Midtrans Dashboard > Settings > Access Keys, isi `MIDTRANS_SERVER_KEY`, dan biarkan `MIDTRANS_PRODUCTION=false`.
2. Di Settings > Payment > Notification URL, isi `https://domainkamu/api/midtrans/notify`.
3. Di Settings > Snap Preferences, isi Finish URL `https://domainkamu/akun`.
   Di cPanel, isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_PRODUCTION` lewat kolom Environment variables di Setup Node.js App, lalu Restart.
4. Coba beli dengan simulator pembayaran sandbox Midtrans. Akses harus aktif otomatis.
5. Setelah akun Midtrans disetujui untuk produksi, ganti dengan Server Key produksi dan `MIDTRANS_PRODUCTION=true`.

Akses diaktifkan hanya jika tanda tangan notifikasi Midtrans cocok dan nominalnya sama dengan pesanan.

## Perawatan

- **Backup**: selain backup harian otomatis, unduh backup dari `/admin` secara rutin. `db.json` berisi semua akun, pesanan dan pengaturan, dan `secret.key` adalah kunci login. Jangan hapus folder `aanjutawan-ai-data`.
- File `.env` (kalau dipakai) dan folder `data` jangan diunggah ke repositori publik.
- Penyimpanan berupa file JSON cocok untuk ribuan pengguna. Jika pengguna sudah sangat banyak, pertimbangkan pindah ke database seperti MySQL atau PostgreSQL.
- Video dan suara pengguna tidak disimpan di server. Semuanya diproses di browser pengguna, sehingga hemat bandwidth dan penyimpanan.

## Dukungan browser

Pembuatan video cepat (lebih cepat dari durasi video) memakai WebCodecs: Chrome, Edge, dan Safari versi terbaru. Browser lain tetap bisa, tetapi waktu pembuatannya sama dengan durasi video. Untuk video panjang, sebaiknya pakai laptop.

## Lisensi pihak ketiga

- `qrcode-generator` (MIT) dan `jsQR` (Apache-2.0) di `public/vendor` untuk QRIS
- `mp4-muxer` (public/vendor) - MIT, lihat `public/vendor/mp4-muxer.LICENSE`
- `express`, `nodemailer` - MIT
- Suara narasi video panduan: suara pemilik (ElevenLabs)
- `@mlc-ai/web-llm` (public/vendor/web-llm.js) - Apache 2.0, lihat `public/vendor/web-llm.LICENSE`
- Model Qwen3 (diunduh pembeli dari Hugging Face) - Apache 2.0
- Font Sora, Inter, Caveat, Permanent Marker, VT323, Playfair Display, Bebas Neue, Press Start 2P - SIL Open Font License, dimuat dari Google Fonts

Halaman Syarat Layanan dan Kebijakan Privasi adalah draf umum. Sesuaikan dengan usahamu, dan sebaiknya diperiksa oleh ahli hukum sebelum mulai berjualan.

## Masuk dengan Google atau Instagram

Tombolnya baru tampil di `/masuk` setelah kuncinya diisi di `/admin` (atau lewat `.env`, lihat `.env.example`).

- **Google:** di [Google Cloud Console](https://console.cloud.google.com/apis/credentials) buat **OAuth client ID** jenis **Web application**. Isi **Authorized redirect URI** dengan alamat yang tampil di `/admin` (`https://<domain>/auth/google/callback`), lalu salin Client ID dan Client secret ke `/admin`. Bila email Google sama dengan akun lama, akunnya digabung dan kata sandi lamanya tidak berlaku lagi (bisa dibuat ulang lewat **Lupa kata sandi**).
- **Instagram:** di [Meta for Developers](https://developers.facebook.com/apps) buat app dengan produk Instagram (*API setup with Instagram login*), isi redirect URI `https://<domain>/auth/instagram/callback`, lalu salin Instagram App ID dan Secret ke `/admin`. Meta hanya mengizinkan akun **Bisnis atau Kreator**, dan app perlu lolos App Review sebelum dipakai umum. Instagram tidak memberi alamat email, jadi akunnya terpisah dari akun Google atau email.

## Game Kampung Indonesia (`/kampung/`)

Karya **Aanjutawan**. Game simulasi kehidupan desa 3D yang berjalan sepenuhnya di browser (HP dan laptop), tanpa login. Pemain memilih provinsi, kota/kabupaten, kecamatan, lalu satu dari 83.762 desa/kelurahan. Desa-desa di satu pulau menyambung dan bisa ditembus lewat jalan atau jembatan. Bangunan umum dan rumah warga bisa dimasuki, laut bisa diseberangi dengan perahu, gunung bisa didaki (suhu, minum, energi), dan uang hasil kerja dipakai untuk kendaraan, baju, perabot, dan renovasi rumah.

- **Dunia menyambung:** `data/pulau.json` menyusun desa tiap pulau menjadi kisi. Letak antardesa adalah perkiraan dari titik kecamatan, bukan batas desa asli.

- **Nama wilayah asli.** Desa disusun otomatis dari kode wilayahnya, jadi desa yang sama selalu tampil sama. Pesisir dan arah gunung mengikuti data lokasi. Jalan dan bangunannya mengikuti peta dan citra satelit terbuka; desa yang belum ada di sumber mana pun memakai denah rekaan.
- **Ciri daerah** (rumah adat, salam, makanan, kesenian, hasil bumi) diatur per provinsi di `public/kampung/js/budaya.js`.
- **Simpanan** ada di browser pemain (localStorage), belum di akun.
- **Bertemu pemain lain** (`kampung-online.js`): browser mengirim posisi sekitar 2–3 kali per detik ke `/api/kampung/sinkron` (lebih jarang bila tidak ada pemain di dekatnya). Daftar pemain hanya di memori, tidak masuk `db.json`, dan hilang saat server dimulai ulang. Batas: 600 pemain sekaligus dan 24 pemain terlihat. Chat disimpan di memori paling lama 10 menit untuk bukti laporan. Pemain bisa mengetik pesan sendiri; tautan, nomor telepon, dan kata kasar yang umum ditolak, dan pengiriman dibatasi. Saringan ini sederhana, jadi pantau bila pemain sudah ramai.
- **Beranda:** pemain memilih kegiatan dulu, lalu masuk ke permainan dengan tampilan bersih. Menu lengkap ada di tombol kiri atas.
- **Waktu dan cuaca asli** (`kampung-cuaca.js`): jam mengikuti WIB/WITA/WIT. Cuaca diambil dari prakiraan BMKG per 3 jam untuk desa itu, jadi bisa sedikit berbeda dari langit saat itu. Nama BMKG wajib tetap dicantumkan.
- **Pekerjaan dan rumah:** 16 pekerjaan dengan upah dan golongan. Uangnya dipakai untuk upgrade rumah (4 tingkat), cat, perabot, kendaraan, baju, dan skin.
- **Kemajuan di akun** (`kampung-simpanan.js`): pemain yang masuk punya satu berkas simpanan di `<folder data>/kampung/<id>.json`, terpisah dari `db.json`. Bila dua perangkat berbeda isi, pemain memilih. Ikut dalam **Unduh backup** dan **Pulihkan dari file**, tetapi tidak dalam backup harian otomatis.
- **Uang tidak boleh hilang:** perubahan uang dikirim dalam 2,5 detik dan saat halaman ditutup. Isi sebelum ditimpa perangkat lain disimpan di `<id>.sebelum.json`. Di domain game, `www` diarahkan ke domain utama karena dulu keduanya punya login dan simpanan sendiri; simpanan tamu di `www` diambil sekali lewat `/pindah-simpanan`.
- **Bangunan sesuai tempat nyata** (`kampung-desa.js`, `public/kampung/js/jenis.js`, `kios.js`): nama dan jenis tempat di tiap desa diambil dari OpenStreetMap lewat Overpass, sekali per desa, lalu disimpan 14 hari di `<folder data>/kampung-desa/`. Tempat yang didaftarkan di `/admin` selalu didahulukan. Bila sumbernya mati, desa memakai bangunan umum. Alamat sumber bisa diganti dengan `OVERPASS_URL`.
- **Isi ruangan tiap jenis tempat** (`public/kampung/js/isi.js`): 21 jenis tempat dengan perabot, warga, dan kegiatan sendiri. Id tiap titik kegiatan harus ada di `AKSI` (`game.js`). Bangunan pokok desa (balai, toko, dealer, dan lainnya) tetap memakai ruangan di `gedung.js` karena berisi tempat kerja dan misi.
- **Menu Sekitar** (`bukaSekitar` di `game.js`): daftar tempat, pemain, warga, dan permainan terdekat. Pemain bisa langsung main atau minta ditunjukkan arahnya.
- **Tubuh tokoh** (`orang.js`): 17 tulang (termasuk pergelangan tangan dan kaki), lekuk otot dan tulang lewat `b.ubah`, jari dan kuku, serta baju yang mengikuti badan. Kain lurik ada di `bahan.js` dan dua pakaiannya di `outfit.js`.
- **Kendali sentuh** (`game.js`): tanpa lingkaran di layar. Geser di setengah kiri untuk berjalan (makin jauh makin cepat), di setengah kanan untuk memutar pandangan, ketuk tanah untuk berjalan ke sana, ketuk dua kali untuk melompat.
- **Memancing** (`mancing.js`, `pancing` dan `kail` di `kerja.js`): jari menggerakkan joran langsung (`buatJari`, pose `joran`), dan jorannya melengkung mengikuti tarikan. Tarik ke bawah lalu ayun ke atas untuk melempar; arah dan kekuatan ayunan menentukan jatuhnya umpan. Ikan terlihat sebagai bayangan yang berenang (`buatKawanan`); joran menyeret umpan mendekatinya, ikan mencolek beberapa kali lalu menelan. Sentakan terlalu cepat membuatnya kabur. Setelah tersangkut: tarik, ulur saat ikan melawan, dan geser berlawanan arah larinya; senar putus bila terlalu tegang, ikan lepas bila terlalu kendur. Harga ikut ukuran (`besar` 1,6 kali, `raksasa` 3 kali); rekor berat tersimpan di `S.ikan`. Sepuluh persen hasil jual ikan masuk kas desa (`sumbang` di `guyub.js`): tiap Rp10.000 menambah satu kerja gotong royong, memakai jatah iuran 5 kali sehari.
- **Menu dan suara tokoh** (`UTAMA`, `lainnya` di `game.js`; `suaraku.js`): beranda dan menu dalam game hanya memuat enam pilihan, sisanya di **Lainnya**. iPhone baru membuka suara dari sentuhan pertama, jadi `buka()` memancing `speechSynthesis` di `touchend`; bila suara HP tidak mulai dalam 1,6 detik, kalimatnya diulang dengan suara buatan.
- **Bergaul** (`gaul.js`): obrolan bertopik, jabat tangan, tos, rangkul, joget, suit, tebak-tebakan, oper bola, dan jalan bareng. Keakraban tersimpan di `S.akrab`. Dengan pemain sungguhan, setiap ajakan harus diterima dulu; pesannya lewat antrean `m` di `kampung-online.js`.
- **Perjalanan** (`kabin.js`, `berangkat` di `game.js`): angkot, mobil, bus, kereta, kapal, dan pesawat. Bagian dalam bisa dijelajahi, pemandangannya bergerak, dan bisa dilihat dari luar.
- **Denah asli** (`kampung-desa.js`, `kampung-peta.js`, `kampung-ubin.js`, `denah.js`): saat desa pertama dibuka, server mengambil bangunan, jalan, sungai, dan tempat dari Overture Maps (gabungan OpenStreetMap, Google Open Buildings, dan Microsoft), biasanya 1 sampai 3 detik, lalu menyimpannya 14 hari di `<DATA_DIR>/kampung-desa/`. Bila Overpass sedang longgar, denah dari OpenStreetMap yang lebih teliti menggantikan versi ubinnya di latar belakang. Edisi Overture terbaru dicari sendiri; alamatnya bisa diganti dengan `OVERTURE_URL`.
- **Seluruh wilayah desa** (`kampung-wilayah.js`): satu desa dibagi menjadi petak 394 x 293 m yang bersambung dengan petak pusatnya. Pemain berjalan terus ke petak berikutnya, atau memilih bagian di Peta desa > Seluruh desa. Kode petak: `<kode desa>~<kolom>_<baris>`. Petak dimuat saat didatangi; yang tidak berisi bangunan dilewati. Batas desa dari peta bila ada, selain itu bangunan ikut titik desa terdekat sampai 8 km (kelurahan 3 km). Jangkauannya paling jauh 70 petak ke samping dan 90 ke utara atau selatan (sekitar 27 km). Hasil contoh satu desa di tiap 514 kabupaten/kota: semua kecuali satu punya bangunan asli, tengahnya 890 bangunan per desa. Batas RT dan RW tidak tersedia sebagai data terbuka, jadi tidak ditampilkan.
- **Simpanan ubin**: ubin peta mentah disimpan di `<DATA_DIR>/kampung-ubin/`, paling banyak 400 MB; yang terlama dihapus sendiri.
- **Letak desa** (`letakDesa`): dicari dari nama desa di peta. Bila namanya belum tercatat, dipakai permukiman nyata di kecamatan yang sama dan peta desa menyebutkannya sebagai perkiraan. Contoh acak 152 desa di 38 provinsi: 149 punya bangunan asli, 140 punya sedikitnya 10, dan 44 memakai letak perkiraan. Permukiman tanpa jalan di peta mendapat jalan setapak perkiraan.
- **Tinggi dari satelit** (`kampung-tinggi.js`, `data-tinggi.json`): Google Open Buildings 2.5D Temporal 2023, rincian sekitar 4 m. Cukup baik untuk rumah, terlalu rendah untuk menara. `data-tinggi.json` adalah daftar berkasnya untuk Indonesia; alamatnya bisa diganti dengan `TINGGI_URL`.
- **Alam asli** (`kampung-alam.js`, `alam.js`): tutupan lahan 10 m (ESA WorldCover), ketinggian, garis pegunungan di cakrawala, sungai, dan jarak ke laut diambil per bagian desa lalu dipakai untuk warna tanah, jenis pohon, sawah, bakau, dan relief sekitar. Bila sumbernya gagal, desa tetap terbuka dengan alam perkiraan dan dicoba lagi nanti.
- **Foto permukaan** (`public/kampung/foto/`, `bahan.js`): rumput, tanah, aspal, bata, genteng, kayu, anyaman, kulit pohon, dan daun memakai foto asli Poly Haven. `*-w.webp` warna (akar dari nilai linear dibagi dua kali rata-rata), `*-n.webp` arah permukaan (RG) dan kekasaran (B), `daun.webp` 4 x 3 petak daun. Bila foto lambat atau gagal, pola hitungan dipakai dulu.
- **Bangunan berukuran asli** (`denah.js`, `nyata.js`, `kolisi.js`): satu desa 400 x 400 m berskala 1:1. Bagian utara (394 x 293 m) dari peta: dinding berdiri tepat di garis denahnya, jadi letak, arah, bentuk, dan luasnya sama. Tinggi memakai `height`, lalu `building:levels` x 3,15 m; lalu ukuran satelit; bila semuanya kosong tingginya **taksiran** dari jenis dan luas. Bahan dan warna juga taksiran kecuali tercatat. Fasilitas game yang tidak ada di peta (rumah pemain, toko, dealer, kebun, lapangan) berderet di jalur selatan. Yang bisa diperbaiki warga: melengkapi tinggi atau jumlah lantai di openstreetmap.org, lalu game memakainya setelah simpanan 14 hari habis.
- **Kinerja desa:** dinding dan atap selalu digambar; jendela, kaca, benda kecil, rumput, dan bentuk rinci pohon hanya di dekat kamera (`userData.halus`). Desa sebelah disusun saat pemain kurang dari 130 m dari batasnya dan dilepas setelah lebih dari 210 m.
- **Fasilitas umum dan pendidikan** (`umum.js`, `didik.js`): atap mengikuti daerah lewat `atapDaerah`. Jenjang sekolah dibaca dari namanya (`jenjang`): SD, SMP, SMA, SMK, madrasah, pesantren, kampus, dan perpustakaan.
- **Objek wisata** (`data/wisata.json`, `ikon.js`, `ikon-asli.js`, `wisata.js`): 656 tempat di 38 provinsi, `[nama, bentuk, kode desa]`, dengan 179 bentuk. Tempat terkenal punya bentuk sendiri; pantai, danau, curug, dan sejenisnya memakai bentuk umum menurut jenisnya.
- **Wisata alam** (`data/wisata-alam.json`): 6.620 pantai, pulau, air terjun, danau, bukit, hutan, gua, dan lainnya dari nama tempat di Overture Maps. Digabung dengan `wisata.json` oleh `muatWisata()`; titiknya ada di `kampung-titik.json`.
- **Medan asli wisata** (`kampung-wisata.js`, `medan.js`, `GET /api/kampung/wisata?k=&n=&b=`): tinggi tanah, garis air, sungai, jalan, bangunan, tutupan lahan, dan warna satelit 10 m di titik tempat itu, disimpan server 90 hari. Tempat di `wisata.json` disiapkan sendiri oleh server satu per satu sejak 3 menit sesudah menyala (`TANPA_SIAP=1` mematikannya). Titik di dekat air digeser ke tepinya, paling jauh 3 km. Air terjun (`terjun.js`), tebingnya, mulut gua, warung, dermaga, dan pengunjung tetap buatan. Tanpa koordinat atau saat sumber gagal, dipakai bentuk umum menurut jenis (`wisata.js`).
- **Warna tanah desa** (`kampung-warna.js`, `warnaSatelitDesa()` di `alam.js`): warna Sentinel-2 tiap 10 m di petak desa, diminta sesudah desa tampil supaya tidak menambah waktu tunggu.
- **RT dan RW** (`kampung-rtrw.json`): 14.014 batas yang ada di Overture Maps, terutama di kota tertentu; tampil di Peta desa dan baris lokasi. Desa tanpa data tidak diberi batas karangan.
- **Berkas gabungan** (`rakit-game.mjs`): jalankan `node rakit-game.mjs` setiap kali `public/kampung/js`, `vendor`, atau `gaya.css` berubah; bila lupa, server memakai berkas terpisah.
- **Berkas rakitan** (`rakit-game.mjs`, `public/kampung/rakit/game.js`): semua modul disatukan supaya halaman tidak meminta 60 berkas sekaligus (pelindung hosting menolak sebagian). Jalankan `node rakit-game.mjs` setiap kali `js/` atau `gaya.css` berubah; kalau lupa, server otomatis memakai modul aslinya.
- **Alur main** (`alur.js`): 31 misi dalam enam tahap (`BAB`), panel Uang (dari mana didapat, bisa dibelikan apa, di mana tempatnya, dengan panah ke titik jualnya), panel Cara main (alur, tombol, aturan), dan `buatBilah`, pilihan obrolan melayang supaya menyapa warga tidak menutup permainan. Misi yang selesai disimpan di `S.beres`; `pindahMisi` memindahkan simpanan lama.
- **Pendakian gunung** (`mendaki.js`, `puncak.js`, `data/gunung.json`, `data/gunung/<id>.json`): 111 gunung yang biasa didaki dengan 196 jalur. Puncak lain (`data/puncak.json`, 20.581 nama) dibangun server saat dipilih (`kampung-gunung.js`, `GET /api/kampung/gunung?i=`): medan, tutupan lahan, dan danau dari data asli, jalurnya dihitung menurut kontur. Bentuk gunung dari data ketinggian Mapzen Terrain Tiles; ukurannya diperkecil supaya satu pendakian selesai beberapa menit. Jalur mengikuti jalan setapak di Overture Maps bila ada; `tr` adalah bagian jalur yang cocok dengan data (0 sampai 1), sisanya perkiraan menurut lereng. Data ini bukan panduan mendaki sungguhan. Kegiatannya di `CARA`: mendaki, kemah, matahari terbit, bersih gunung, porter, penolong, lari gunung, dan upacara 17 Agustus.
- **Kegiatan dan video** (`seru.js`, `alat.js`, `film.js`, `hantu.js`): 23 petualangan, rekam layar, ngevlog, film dari cerita pemain (memakai aturan kata, bukan AI), hantu malam, dan bayi. Video hanya disimpan di perangkat pemain.
- **Kebun, sawah, dan usaha warga** (`ladang.js`): 30 kegiatan memakai satu mesin. Nama, upah, dan provinsi khasnya di `LADANG`; medan, jarak titik, dan urutan geraknya di `ATUR`; bentuk benda sebelum dan sesudah dikerjakan di `BENDA`. Gambar menunya `gambar/garap-<id>.webp`. Upah tiap kegiatan sekali sehari, dicatat di `S.garap[id] = [berapa kali, tanggal terakhir]`.
- Menambah objek wisata cukup satu baris di `wisata.json`. Sebagian lokasi hanya cocok sampai kecamatan, jadi desanya memakai desa pertama di kecamatan itu.
- **Google Maps** (`tautanGoogle` di `game.js`): hanya tautan ke Google Maps dan Street View di titik pemain, tanpa kunci API. Jangan menyalin, menyimpan, atau menjiplak data Google untuk isi game; ketentuannya melarang (pasal 3.2.3).
- **Pekerjaan** (`kerja.js`, `KERJA` dan `gerbang` di `game.js`): pemain melamar, diwawancara (percakapan berjalan sendiri), dan memegang satu pekerjaan (`S.kerja`). Mengundurkan diri paling cepat sehari setelah diterima. Semua kegiatan berjalan sendiri tanpa tombol permainan dan berhenti bila pemain berjalan. Urutan gerak dan alat tiap pekerjaan ada di `LAKON` dan `ALAT`; gerak barunya juga harus didaftarkan di `AKSI` pada `kampung-online.js` supaya terlihat pemain lain.
- **Laporan, kios, teman, peringkat** (`kampung-warga.js`, `wargaku.js`): laporan muncul di `/admin` bagian **Laporan pemain** dan pemain bisa dilarang 1, 7, 30 hari, atau selamanya. Datanya di `<DATA_DIR>/kampung-warga/` dan ikut dalam **Unduh backup**. Pemain dikenali dari kode acak `S.kid` yang ikut tersimpan bersama kemajuannya. Kios disewa Rp150.000 per 7 hari, 8 kios tiap desa; warga kampung ikut membeli bila harganya wajar. Teman hanya terlihat bila keduanya setuju. Peringkat dihitung server dari lama bermain bersama dan diulang tiap Senin.
- **Panduan warga baru** (`panduan.js`): lima langkah, `S.pd` nomor langkahnya dan dihapus setelah selesai. Simpanan lama tidak punya `S.pd`, jadi tidak dituntun.
- **Foto** (`foto.js`): gambar diambil dari kanvas tepat sesudah `R.render`, diberi bingkai 1080×1350, lalu dibagikan dengan Web Share.
- **Ajakan** (`kabarhp.js`, `bukaUndangan`): tautan `?desa=…&a=<kode pengajak>`; keduanya mendapat Rp50.000 setelah pemain baru mulai bermain. Satu pemain baru dihitung sekali.
- **Gotong royong, pemerintah desa, tanding antardesa** (`kampung-guyub.js` di server, `guyub.js` di browser): enam bangunan desa dikerjakan ramai-ramai dan tampak tumbuh; Kepala Desa dan Ketua RT dipilih warga setiap bulan; tarik tambang, balap perahu, dan adu penalti mengumpulkan nilai desa per minggu. Data bersama tersimpan di `guyub.json`, `pilih.json`, `tanding.json`, dan ikut cadangan.
- **Usaha sungguhan**: di `/admin`, isi **Tempat di game** dengan nama, titik peta, jenis, nomor WhatsApp, dan keterangan. Format tersimpannya `Nama | lokasi | jenis | WhatsApp | keterangan`. Tokonya mendapat papan nama di desanya, tombol WhatsApp, dan masuk menu **Usaha warga** (`GET /api/kampung/usaha`).
- **Keluarga dan peliharaan** (`keluarga.js`): melamar warga yang sudah menjadi sahabat (keakraban 60), punya sampai tiga anak yang tumbuh besar, serta memelihara kucing, ayam, dan kambing. Semuanya ada di `S.kel`.
- **Pengatur suara** (`aturSuara` di `game.js`, `suara.js`): tiga jalur (`musik`, `efek`, `orang`) dengan keras masing-masing, tersimpan di perangkat. Langkah kaki (`pijak`), mesin kendaraan (`mesin`), dan alat kerja (`bunyi.kerja`) dibentuk di perangkat, tanpa berkas rekaman.
- **Suara dan musik daerah** (`musik.js`, berkas di `public/kampung/suara/`): azan pada empat waktu salat sesuai letak desa (Subuh hanya bedug), malam, hujan, ayam jantan, dan tokek dari rekaman berlisensi bebas; gamelan dan angklung dimainkan dari contoh nada alat aslinya; alat musik daerah lain dibentuk di browser. Lagunya disusun dari kode desa, tidak menyalin lagu yang ada. Sumber dan lisensinya tercantum di `SUMBER` dan di **Cara main › Sumber suara**. `ayam.mp3` tetap berlisensi CC BY-SA 3.0.
- **Pemberitahuan HP** (`kampung-kabar.js`, `sw.js`): Web Push tanpa paket tambahan. Kuncinya di `<DATA_DIR>/kampung-warga/kunci-kabar.json`, dibuat sendiri, dan tidak ikut backup. Dikirim hanya pukul 07.00 sampai 21.00 waktu pemain. Di iPhone, game harus dipasang ke layar utama dulu.
- **Hadiah dan tugas harian** (`harian.js`): hadiah naik sampai hari ke-7, tiga tugas tiap hari. Semua masuk sendiri.
- **Hari besar dan acara desa** (`hariraya.js`, `semarak.js`, `acara.js`): 17 Agustus, Ramadan, Lebaran, Nyepi, Natal, Imlek, tahun baru, hajatan, dan pasar malam. **Tanggal 2027 dari SKB 3 Menteri; 2028 dan 2029 perkiraan, jadi perbarui tabel `LAIN` setiap SKB baru terbit.** Waktu salat dihitung dari letak desa dengan kriteria Kemenag. Hiasan bisa terpasang beberapa hari, tetapi ucapannya hanya pada hari utama (`puncak`), dan tiap acara diumumkan sekali sehari (`baru` di `acara.js`).
- **Pasang di HP:** `manifest.webmanifest` dan `ikon/`. `sw.js` hanya menerima pemberitahuan dan tidak menyimpan berkas, jadi game tetap perlu internet.
- **Grafik ringan:** `HEMAT` di `bahan.js`, dipilih pemain dari menu Lainnya.
- **Panah penunjuk** (`arah.js`): menunjuk misi, pekerjaan yang dipilih, atau tugas yang sedang berjalan, di luar dan di dalam bangunan.
- **Cari alamat** (`kampung-tempat.js`): kolom cari di peta menerima nama tempat, alamat, koordinat, atau tautan Google Maps. Tempat yang belum ada di OpenStreetMap didaftarkan di `/admin` bagian **Tempat di Kampung Indonesia**, satu baris per tempat: `Nama | tautan Google Maps | jenis`. Beda ejaan umum (mesjid/masjid, Alhaqim/Al Hakim, SMAN/SMA Negeri) dicoba otomatis, dan tempat yang dekat desa pemain didahulukan.
- **Memperbarui data wilayah:** ambil paket `@nusawilayah/data` dan `@nusawilayah/geo-data`, lalu jalankan `node tools/bangun-data-kampung.mjs <dist data> <dist geo-data>`.
- **Sumber:** Kepmendagri No. 300.2.2-2430 Tahun 2025 (nama); BPS 2020 via HDX, CC BY 3.0 IGO (batas wilayah, wajib dicantumkan); three.js (MIT); BMKG (cuaca); © kontributor OpenStreetMap (ODbL); Overture Maps Foundation dan Microsoft (ODbL); Google Research Open Buildings (CC BY 4.0); © ESA WorldCover 2021, data Copernicus Sentinel diolah konsorsium ESA WorldCover (CC BY 4.0), termasuk mosaik warna Sentinel-2 2021; Mapzen Terrain Tiles di AWS (SRTM, GMTED2010, ETOPO1); Poly Haven (CC0, foto permukaan dan daun).
