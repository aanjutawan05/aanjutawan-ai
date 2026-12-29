// Data bersama Kampung Indonesia yang harus bertahan: laporan dan larangan, kios pemain, serta peringkat.
// Disimpan sebagai berkas kecil di <data>/kampung-warga. Pemain hanya dikenali dari kode acak perangkatnya, bukan dari akun.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const JAM = 36e5, HARI = 24 * JAM, KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/, ID = /^[0-9a-f]{12}$/;
const KOSONG = { laporan: () => ({ l: [], larang: {} }), kios: () => ({ k: {} }), peringkat: () => ({ mg: 0, w: {}, d: {}, j: {} }), undangan: () => ({ u: {}, s: {} }), kabar: () => ({ a: {} }), guyub: () => ({ d: {} }), pilih: () => ({ b: 0, c: {}, j: {}, a: {} }), tanding: () => ({ mg: 0, d: {}, i: {}, juara: null }) };
export const ALASAN = { kasar: 'Kata-kata kasar', ganggu: 'Mengganggu pemain lain', tipu: 'Menipu atau meminta data pribadi', nama: 'Nama tidak pantas', lain: 'Lainnya' };
const biasa = o => !!o && typeof o === 'object' && !Array.isArray(o), bulat = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;

/* satu berkas JSON; dibaca lagi bila diubah proses lain, ditulis utuh lalu diganti namanya */
export function berkas(folder, nama) {
  const F = path.join(folder, 'kampung-warga', nama + '.json'); let isi = null, mt = -1, cek = 0;
  return {
    baca(segar = true) { const t = Date.now(); if (isi && !segar && t - cek < 2000) return isi; cek = t; let m = 0; try { m = fs.statSync(F).mtimeMs; } catch { /* belum ada */ } if (!isi || m !== mt) { try { isi = m ? { ...KOSONG[nama](), ...JSON.parse(fs.readFileSync(F, 'utf8')) } : KOSONG[nama](); } catch (e) { console.error('Data warga rusak:', nama, e.message); isi ||= KOSONG[nama](); } mt = m; } return isi; },
    tulis(o = isi) { isi = o; fs.mkdirSync(path.dirname(F), { recursive: true }); const t = `${F}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, F); mt = fs.statSync(F).mtimeMs; },
  };
}

// ---------- laporan dan larangan ----------
export function bukaLaporan(folder) {
  const b = berkas(folder, 'laporan'); const rapikan = o => { const t = Date.now(); for (const i in o.larang) if (o.larang[i].s && o.larang[i].s < t) delete o.larang[i]; o.l = o.l.filter(q => t - q.t < 90 * HARI).slice(-500); return o; };
  return {
    /* sampai kapan dilarang: 0 = tidak, -1 = selamanya */
    dilarang(i) { const q = b.baca(false).larang[i]; return !q ? 0 : !q.s ? -1 : q.s > Date.now() ? q.s : 0; },
    /* laporan yang sama dari orang yang sama dalam satu jam tidak ditambah lagi */
    tambah(q) { const o = rapikan(b.baca()), t = Date.now(); if (o.l.some(x => x.dari === q.dari && x.i === q.i && t - x.t < JAM)) return false; o.l.push({ id: crypto.randomBytes(6).toString('hex'), t, ...q }); b.tulis(rapikan(o)); return true; },
    semua() { const o = b.baca(); return { l: [...o.l].reverse().slice(0, 200), larang: Object.entries(o.larang).filter(([, q]) => !q.s || q.s > Date.now()).map(([i, q]) => ({ i, ...q })) }; },
    /* aksi admin: abaikan, atau larang bermain bersama selama n hari (0 = selamanya) */
    putuskan(i, aksi, hari) {
      if (!ID.test(i)) return false; const o = rapikan(b.baca()), n = [...o.l].reverse().find(x => x.i === i)?.n || o.larang[i]?.n || 'Warga';
      if (aksi === 'larang') { if (![1, 7, 30, 0].includes(hari)) return false; o.larang[i] = { n, t: Date.now(), s: hari ? Date.now() + hari * HARI : 0 }; for (const x of o.l) if (x.i === i && !x.beres) x.beres = hari ? `Dilarang ${hari} hari` : 'Dilarang selamanya'; }
      else if (aksi === 'abaikan') { for (const x of o.l) if (x.i === i && !x.beres) x.beres = 'Diabaikan'; }
      else if (aksi === 'buka') delete o.larang[i]; else return false;
      b.tulis(o); return true;
    },
  };
}

// ---------- kios pemain ----------
const SEWA = 7 * HARI, SIMPAN = 30 * HARI, SEDESA = 8, JENIS = 8, BARANG = /^[\p{L}\p{N} .,'()\/-]{2,60}$/u;
export function bukaKios(folder, { bersihNama, bersihPesan }) {
  const b = berkas(folder, 'kios');
  const namaKios = n => { const s = bersihPesan(String(n || '')).replace(/[^\p{L}\p{M}\p{N}'& ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 22); return s.length > 1 && bersihNama(s) !== 'Warga' ? s : ''; };
  /* warga kampung ikut berbelanja walau pemiliknya tidak sedang bermain: makin wajar harganya, makin cepat laku */
  const laku = q => { const t = Math.min(Date.now(), q.s); for (const n in q.b) { const x = q.b[n], r = x.h / x.d, j = r <= 1.2 ? 20 : r <= 1.6 ? 45 : r <= 2 ? 120 : 0; if (!j || !x.j) { x.t = t; continue; } const k = Math.min(x.j, Math.max(0, Math.floor((t - x.t) / (j * 6e4)))); if (!k) continue; x.j -= k; x.t += k * j * 6e4; q.kas += k * x.h; q.laku = (q.laku || 0) + k; } return q; };
  const rapikan = o => { const t = Date.now(); for (const i in o.k) if (t - o.k[i].s > SIMPAN) delete o.k[i]; return o; };
  const barang = q => Object.entries(q.b).filter(([, x]) => x.j > 0).map(([n, x]) => [n, x.j, x.h]), umum = (i, q) => ({ i, nama: q.nama, n: q.n, no: q.no, b: barang(q) }), milik = q => q && { nama: q.nama, k: q.k, no: q.no, s: q.s, kas: q.kas, laku: q.laku || 0, b: Object.entries(q.b).map(([n, x]) => [n, x.j, x.h, x.d]), catat: q.catat || [] };
  return {
    di(k, larang) { const o = b.baca(), t = Date.now(); return Object.entries(o.k).filter(([i, q]) => q.k === k && q.s > t && !larang(i)).map(([i, q]) => umum(i, laku(q))); },
    punya(i) { const q = b.baca().k[i]; return milik(q && laku(q)) || null; },
    aksi(i, nama, a) {
      const o = rapikan(b.baca()), t = Date.now(), q = o.k[i] && laku(o.k[i]), selesai = r => { b.tulis(o); return { kios: milik(o.k[i]) || null, ...r }; }, salah = error => ({ error });
      if (a.aksi === 'sewa') {
        if (q && q.s > t) { if (q.s - t > 3 * SEWA) return salah('Sewa kiosmu masih panjang.'); q.s += SEWA; return selesai(); }
        if (q && (q.kas || Object.values(q.b).some(x => x.j))) { if (q.k !== a.k) return salah('Ambil dulu uang dan barang dari kios lamamu.'); }
        const nm = namaKios(a.nama); if (!nm) return salah('Nama kios tidak bisa dipakai. Pakai huruf biasa, 2 sampai 22 huruf.'); if (!KODE.test(a.k)) return salah('Desa tidak dikenal.');
        const isi = new Set(Object.entries(o.k).filter(([j, x]) => j !== i && x.k === a.k && x.s > t).map(([, x]) => x.no)); let no = 0; while (isi.has(no)) no++; if (no >= SEDESA) return salah('Semua kios di desa ini sudah disewa. Coba desa lain.');
        o.k[i] = { k: a.k, no, nama: nm, n: nama, s: t + SEWA, kas: q?.kas || 0, laku: q?.laku || 0, b: q?.b || {}, catat: q?.catat || [] }; for (const x of Object.values(o.k[i].b)) x.t = t; return selesai();
      }
      if (!q) return salah('Kamu belum punya kios.');
      if (a.aksi === 'nama') { const nm = namaKios(a.nama); if (!nm) return salah('Nama kios tidak bisa dipakai.'); q.nama = nm; return selesai(); }
      if (a.aksi === 'isi') {
        if (q.s <= t) return salah('Masa sewa kiosmu habis.'); if (typeof a.b !== 'string' || !BARANG.test(a.b) || !bersihPesan(a.b)) return salah('Barang ini tidak bisa dijual.'); if (!bulat(a.j, 1, 99) || !bulat(a.d, 100, 200000) || !bulat(a.h, 100, a.d * 3)) return salah('Jumlah atau harga tidak sesuai.');
        // nomor kiriman: permintaan yang diulang jaringan tidak menambah stok dua kali
        if (!Number.isSafeInteger(a.no)) return salah('Data tidak valid.'); if (a.no === q.akhir) return { kios: milik(q) }; const x = q.b[a.b]; if (!x && Object.keys(q.b).filter(n => q.b[n].j).length >= JENIS) return salah('Rak kios penuh, paling banyak 8 jenis barang.'); if ((x?.j || 0) + a.j > 200) return salah('Paling banyak 200 buah tiap barang.');
        for (const n in q.b) if (!q.b[n].j && n !== a.b) delete q.b[n]; q.b[a.b] = { j: (x?.j || 0) + a.j, h: a.h, d: a.d, t: x?.j ? x.t : t }; q.akhir = a.no; q.n = nama; return selesai();
      }
      if (a.aksi === 'harga') { const x = q.b[a.b]; if (!x || !Object.hasOwn(q.b, a.b) || !bulat(a.h, 100, x.d * 3)) return salah('Harga tidak sesuai.'); x.h = a.h; return selesai(); }
      // uang dan barang diserahkan sekali: dikosongkan di server sebelum masuk ke tas pemain
      if (a.aksi === 'kas') { const kas = q.kas; q.kas = 0; q.catat = []; return selesai({ kas }); }
      if (a.aksi === 'ambil') { if (!Object.hasOwn(q.b, a.b)) return salah('Barang tidak ada.'); const j = q.b[a.b].j; delete q.b[a.b]; return selesai({ barang: [[a.b, j]] }); }
      if (a.aksi === 'tutup') { const kas = q.kas, brg = Object.entries(q.b).filter(([, x]) => x.j).map(([n, x]) => [n, x.j]); delete o.k[i]; return selesai({ kas, barang: brg }); }
      return salah('Perintah tidak dikenal.');
    },
    beli(i, nama, a) {
      const o = b.baca(), q = ID.test(a.ke) && Object.hasOwn(o.k, a.ke) && o.k[a.ke]; if (!q || a.ke === i || q.s <= Date.now()) return { error: 'Kios ini sudah tutup.' }; laku(q); const x = typeof a.b === 'string' && Object.hasOwn(q.b, a.b) && q.b[a.b];
      if (!x || !x.j) return { error: 'Barangnya baru saja habis.', b: barang(q) }; if (x.h !== a.h) return { error: 'Harganya baru saja berubah.', b: barang(q) };
      x.j--; q.kas += x.h; q.laku = (q.laku || 0) + 1; q.catat = [...(q.catat || []), [nama, a.b]].slice(-8); b.tulis(o); return { ok: true, h: x.h, b: barang(q) };
    },
  };
}

// ---------- peringkat ----------
/* dihitung server dari waktu bermain bersama, bukan dari angka kiriman pemain, jadi tidak bisa dikarang begitu saja */
const minggu = (t = Date.now()) => Math.floor((t + 7 * JAM - 4 * HARI) / (7 * HARI)); // berganti Senin 00.00 WIB
export function bukaPeringkat(folder) {
  const b = berkas(folder, 'peringkat'); let kotor = false; const buka = () => { const o = kotor ? b.baca(false) : b.baca(), m = minggu(); if (o.mg !== m) { o.mg = m; o.w = {}; o.d = {}; } return o; };
  const potong = (o, n, f) => { const a = Object.entries(o); return a.length <= n ? o : Object.fromEntries(a.sort((x, y) => f(y[1]) - f(x[1])).slice(0, n)); };
  const simpan = () => { if (!kotor) return; const o = b.baca(false); o.w = potong(o.w, 3000, q => q.d); o.d = potong(o.d, 3000, q => q); o.j = potong(o.j, 3000, q => q.p.length); try { b.tulis(o); kotor = false; } catch (e) { console.error('Peringkat gagal disimpan:', e.message); } };
  setInterval(simpan, 30000).unref();
  return {
    simpan, hapus(i) { const o = buka(); if (o.w[i] || o.j[i]) { delete o.w[i]; delete o.j[i]; kotor = true; } },
    catat(i, n, k, dt) { const o = buka(), w = o.w[i] ||= { n, d: 0 }, j = o.j[i] ||= { n, p: [] }, p = k.slice(0, 2); w.n = j.n = n; w.d += dt; o.d[k] = (o.d[k] || 0) + dt; if (!j.p.includes(p)) j.p.push(p); kotor = true; },
    lihat(i, larang) {
      const o = buka(), urut = (a, f) => a.filter(([j]) => !larang(j)).sort((x, y) => f(y[1]) - f(x[1])), w = urut(Object.entries(o.w).filter(([, q]) => q.d >= 60), q => q.d), j = urut(Object.entries(o.j), q => q.p.length), posisi = a => a.findIndex(([x]) => x === i) + 1;
      return { warga: w.slice(0, 10).map(([x, q]) => ({ n: q.n, m: Math.round(q.d / 60), aku: x === i || undefined })), jelajah: j.slice(0, 10).map(([x, q]) => ({ n: q.n, p: q.p.length, aku: x === i || undefined })), desa: Object.entries(o.d).filter(q => q[1] >= 60).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, d]) => ({ k, m: Math.round(d / 60) })), aku: { w: posisi(w), j: posisi(j), m: Math.round((o.w[i]?.d || 0) / 60), p: o.j[i]?.p.length || 0 }, sampai: ((o.mg + 1) * 7 + 4) * HARI - 7 * JAM };
    },
  };
}

// ---------- ajakan ----------
/* seorang pemain baru hanya dihitung sekali; pengajak paling banyak 10 orang sehari */
export function bukaUndangan(folder) {
  const b = berkas(folder, 'undangan');
  return {
    lihat(i) { const a = Object.hasOwn(b.baca().u, i) ? b.baca(false).u[i] : null; return { n: a?.n || 0, nama: a?.l.map(q => q[0]) || [] }; },
    terima(i, nama, ke) { const o = b.baca(), t = Date.now(); if (!ID.test(ke) || ke === i || Object.hasOwn(o.s, i) || (Object.hasOwn(o.u, i) && o.u[i].l.some(q => q[2] === ke))) return false; const q = Object.hasOwn(o.u, ke) ? o.u[ke] : { n: 0, l: [] }; if (q.l.filter(x => t - x[1] < HARI).length >= 10) return false; o.s[i] = ke; o.u[ke] = { n: q.n + 1, l: [...q.l, [nama, t, i]].slice(-20) }; b.tulis(o); return true; },
  };
}

// ---------- backup ----------
export const semuaWarga = folder => Object.fromEntries(Object.keys(KOSONG).map(n => [n, berkas(folder, n).baca()]));
export function pulihkanWarga(folder, o) { if (!biasa(o)) return; for (const n in KOSONG) if (biasa(o[n]) && Object.entries(KOSONG[n]()).every(([k, v]) => o[n][k] === undefined || typeof o[n][k] === typeof v && Array.isArray(o[n][k]) === Array.isArray(v))) berkas(folder, n).tulis({ ...KOSONG[n](), ...o[n] }); }
