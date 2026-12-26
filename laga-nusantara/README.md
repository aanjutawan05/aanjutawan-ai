# Laga Nusantara

Game MOBA 3D di browser: 3 lawan 3 melawan bot, bertema pahlawan Nusantara. Semua model dan suara dibuat lewat kode, tanpa berkas gambar atau audio.

Folder ini berdiri sendiri dan **tidak** disajikan oleh `server.js` situs utama.

## Menjalankan

```bash
python3 -m http.server 8080 --directory laga-nusantara
```

Lalu buka `http://localhost:8080`. Three.js dan font diambil dari CDN, jadi perlu internet.

## Berkas

| Berkas | Isi |
|---|---|
| `sim.js` | Aturan permainan: pahlawan, jurus, pusaka, pasukan, bot. Tanpa grafis. Angka keseimbangan diubah di sini. |
| `view.js` | Model, arena, efek, kamera (Three.js r159) |
| `ui.js` | Menu, kendali, toko, suara |
| `sim.test.js` | Tes otomatis: `node --test laga-nusantara/` |

## Kendali

- **HP:** geser jempol kiri untuk gerak, tahan tombol merah untuk menyerang, ketuk jurus (bidikan otomatis) atau tahan lalu geser (bidik sendiri).
- **Laptop:** WASD gerak, Spasi atau klik kiri serang, Q E R jurus ke arah mouse, F pulihkan, B kembali ke markas, T beli saran, P toko, Esc jeda.
