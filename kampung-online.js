// Pemain Kampung Indonesia yang sedang daring. Posisi dan obrolan hanya di memori; yang disimpan ke berkas ada di kampung-warga.js.
import crypto from 'node:crypto';
import http from 'node:http';
import net from 'node:net';
import express from 'express';
import { ALASAN, berkas, bukaLaporan, bukaKios, bukaPeringkat, bukaUndangan } from './kampung-warga.js';
import { bukaKabar } from './kampung-kabar.js';
import { bukaGuyub } from './kampung-guyub.js';
// PER_IP longgar karena pelanggan satu operator seluler sering berbagi satu alamat internet
const HIDUP = 9000, MAKS = 600, PER_IP = 150, SEKITAR = 24, POSE = ['jalan', 'dadah', 'tari', 'tani', 'pancing', 'duduk', 'lompat', 'layang', 'ngetik', 'tepuk', 'naik', 'makan', 'baca', 'lesehan', 'rebah', 'sujud', 'masak', 'sapu', 'mandi', 'setir', 'panjat', 'gantung', 'tengkurap', 'gantole', 'renang', 'terjun', 'selancar', 'turun'], AKSI = ['', 'jabat', 'tos', 'rangkul', 'rangkulk', 'pundak', 'peluk', 'hormat', 'salim', 'salimt', 'tawa', 'tunjuk', 'suit', 'sorak', 'angguk', 'bisik', 'dadah', 'tepuk', 'nyanyi', 'bawa', 'junjung', 'beri', 'ketuk', 'layani', 'potong', 'setrika', 'aduk', 'bata', 'jongkok', 'catat', 'cap', 'tulis', 'ajarkan', 'pompa', 'masak', 'baca', 'acung', 'mancing', 'lempar', 'tarik', 'angkat', 'geleng', 'cicip', 'gamelan', 'petik', 'tambang', 'dayung'], PESAN = ['ajak', 'terima', 'tolak', 'suit', 'kena', 'ikut', 'teman', 'setuju'], KEND = ['', 'paralayang', 'parasut', 'parasail', 'gantole', 'balon', 'rakit', 'kayak', 'ban', 'selancar', 'papanpasir', 'banana', 'kuda', 'sepedagunung', 'sepeda', 'motor', 'trail', 'pikap', 'mobil', 'angkot', 'sport', 'perahu', 'matic', 'skuter', 'listrik', 'gede', 'becak', 'bajaj', 'atv', 'gokart', 'jip', 'klasik', 'suv', 'minibus', 'karavan', 'truk', 'jetski', 'cepat', 'scoopy', 'vario', 'nmax', 'r15', 'gesits', 'alva', 'foxr', 'brio', 'xpander', 'civic', 'airev', 'atto', 'ioniq', 'seal', 'jimny'];
const KODE = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/, RUANG = /^[a-z]{0,10}[0-9a-f]{0,10}$/, WARNA = /^#[0-9a-f]{6}$/i, BURUK = /anjing|bangsat|kontol|memek|ngentot|jancok|babi|tolol|goblok|bajingan|pelacur|lonte|perek|fuck|shit|bitch|nigger|porn|bokep|telanjang/i;
const angka = (v, m) => Number.isFinite(v) ? Math.max(-m, Math.min(m, Math.round(v * 100) / 100)) : 0, cocok = (v, r, d = '') => typeof v === 'string' && r.test(v) ? v : d;
// hanya huruf: nomor telepon, tautan, dan alamat tidak bisa diselipkan lewat nama
export const bersihNama = n => { const s = String(n || '').normalize('NFKC').replace(/[^\p{L}\p{M}' ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18); return !s || BURUK.test(s.replace(/[' ]/g, '')) ? 'Warga' : s; };
// pesan yang diketik: tanpa kode tersembunyi, tautan, nomor telepon, dan kata kasar; hanya disimpan sebentar di memori
const KASAR = /(^|[^a-z])(anjing|bangsat|kontol|memek|jancok|babi|tolol|goblok|bajingan|pelacur|lonte|perek|shit|bitch|porn|bokep|telanjang)([^a-z]|$)|ngentot|fuck|nigger/i, LUAR = /https?:|www\.|\b[a-z0-9-]{2,}\s?\.\s?(com|net|org|id|io|me|ly|gg|xyz|info|co|site|link|online|shop)\b|\S@\S/i;
export const bersihPesan = v => { if (typeof v !== 'string') return ''; const s = v.normalize('NFKC').replace(/[\p{C}\u2800]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim(); if (!s || s.length > 120) return ''; const h = s.replace(/[\s.,()+_-]/g, ''); return KASAR.test(s) || LUAR.test(s) || /\d{8,}/.test(h) ? '' : s; };
export function kampungOnline(folder) {
  const pemain = new Map(), desa = new Map(), ip = new Map(), rt = express.Router(), nomor = new Map(), laporan = bukaLaporan(folder), kios = bukaKios(folder, { bersihNama, bersihPesan }), peringkat = bukaPeringkat(folder), undangan = bukaUndangan(folder), hp = bukaKabar(folder, berkas(folder, 'kabar')), larang = i => laporan.dilarang(i), guyub = bukaGuyub(folder, { larang });
  const idUmum = s => crypto.createHash('sha256').update('kampung' + s).digest('hex').slice(0, 12), hits = new Map(), sering = (k, n, ms) => { const t = Date.now(), a = (hits.get(k) || []).filter(x => t - x < ms); a.push(t); hits.set(k, a); return a.length > n; }; setInterval(() => { const t = Date.now(); for (const [k, a] of hits) if (t - a[a.length - 1] > 36e5) hits.delete(k); }, 6e5).unref();
  const lepas = p => { pemain.delete(p.rahasia); nomor.delete(p.i); const d = desa.get(p.k); d?.delete(p); if (d && !d.size) desa.delete(p.k); const n = (ip.get(p.ip) || 1) - 1; n > 0 ? ip.set(p.ip, n) : ip.delete(p.ip); };
  const sapu = () => { const t = Date.now(); for (const p of pemain.values()) if (t - p.t > HIDUP) lepas(p); }; setInterval(sapu, 3000).unref();
  const pub = p => ({ i: p.i, n: p.n, k: p.k, x: p.x, z: p.z, a: p.a, y: p.y, v: p.v, p: p.p, e: p.e || undefined, g: p.g, w: p.w, u: p.u, d: p.d, jb: p.jb || undefined, c: p.c.length ? p.c.map(c => [c.no, c.t]) : undefined });
  rt.use((q, r, n) => { r.setHeader('Cache-Control', 'no-store'); n(); });
  rt.post('/sinkron', (req, res) => {
    const alamat = req.alamat || req.ip, b = req.body || {}, t = Date.now(), rahasia = cocok(b.id, /^[0-9a-f]{32}$/), k = cocok(b.k, KODE); if (!rahasia || !k) return res.status(400).json({ error: 'Data tidak valid.' });
    let p = pemain.get(rahasia);
    if (b.pergi) { if (p) lepas(p); return res.json({ ok: true }); }
    const henti = !p && larang(idUmum(rahasia)); if (henti) return res.status(403).json({ error: 'Kamu tidak bisa bermain bersama untuk sementara.', larang: henti });
    if (!p) { if (pemain.size >= MAKS || (ip.get(alamat) || 0) >= PER_IP) return res.status(503).json({ error: 'Kampung sedang penuh.' }); p = { rahasia, i: idUmum(rahasia), ip: alamat, k: '', surat: [], c: [], lama: [], teman: new Set(), gt: t, dt: 0, lt: t, cno: 0, cj: 4, mno: 0, mj: 6, no: 0, kirim: 0, jatah: 20, tj: t }; pemain.set(rahasia, p); nomor.set(p.i, p); ip.set(alamat, (ip.get(alamat) || 0) + 1); }
    p.jatah = Math.min(20, p.jatah + (t - p.tj) / 160); p.tj = t; if (p.jatah < 1) return res.status(429).json({ error: 'Terlalu cepat.' }); p.jatah--;
    // dilarang oleh admin saat sedang bermain: langsung dikeluarkan
    if (t - p.lt > 3000) { p.lt = t; const h = larang(p.i); if (h) { lepas(p); return res.status(403).json({ error: 'Kamu tidak bisa bermain bersama untuk sementara.', larang: h }); } }
    // waktu bermain untuk peringkat: hanya dihitung selama pemain benar-benar bergerak atau berkegiatan
    if (p.k) { const jeda = t - p.t; if (Math.abs(angka(b.x, 500) - p.x) + Math.abs(angka(b.z, 500) - p.z) > .3 || b.p !== p.pp || p.k !== k) p.gt = t; p.pp = b.p; if (b.pr === 0) { if (!p.pr0) { p.pr0 = 1; peringkat.hapus(p.i); } } else { p.pr0 = 0; if (jeda < HIDUP && t - p.gt < 90000) p.dt += jeda / 1000; if (p.dt > 15) { peringkat.catat(p.i, bersihNama(b.n), k, p.dt); p.dt = 0; } } }
    if (p.k !== k) { const d = desa.get(p.k); d?.delete(p); if (d && !d.size) desa.delete(p.k); p.k = k; p.jb = guyub.jabatan(k, p.i); (desa.get(k) || desa.set(k, new Set()).get(k)).add(p); }
    const w = b.w || {}; Object.assign(p, { t, n: bersihNama(b.n), r: cocok(b.r, RUANG), x: angka(b.x, 500), z: angka(b.z, 500), a: angka(b.a, 1e4), y: Number.isFinite(b.y) ? angka(b.y, 400) : undefined, v: angka(b.v, 40), p: POSE.includes(b.p) ? b.p : 'jalan', e: AKSI.includes(b.e) ? b.e : '', g: KEND.includes(b.g) ? b.g : '', d: Number.isFinite(b.d) ? Math.max(0, Math.min(1.2, b.d)) : undefined, w: { k: cocok(w.k, WARNA, '#c68c5e'), r: cocok(w.r, /^[0-9]?(-[0-9]?){0,9}$/) || undefined, b: cocok(w.b, WARNA, '#d8202a'), j: w.j === 'P' ? 'P' : 'L', t: cocok(w.t, /^[a-z]{0,8}$/), o: cocok(w.o, /^[a-z]{0,10}\d{0,2}$/), c: cocok(w.c, WARNA) }, u: Array.isArray(b.u) && Number.isInteger(b.u[0]) && b.u[0] >= 0 && b.u[0] < 40 && Number.isSafeInteger(b.u[1]) ? [b.u[0], b.u[1]] : null });
    // obrolan: nomor urut mencegah pesan ganda, paling banyak 4 pesan beruntun lalu satu tiap 2 detik
    p.c = p.c.filter(c => t - c.w < 12000); p.cj = Math.min(4, p.cj + (t - (p.ct || t)) / 2000); p.ct = t; let c = null; if (Array.isArray(b.c)) for (const q of b.c.slice(0, 4)) if (Array.isArray(q) && Number.isSafeInteger(q[0])) { c ||= { no: p.cno }; if (q[0] <= p.cno) continue; p.cno = c.no = q[0]; const s = bersihPesan(q[1]); if (!s) c.tolak = 'isi'; else if (p.cj < 1) c.tolak = 'cepat'; else { p.cj--; p.c.push({ no: q[0], t: s, w: t }); p.lama = [...p.lama.filter(c => t - c[0] < 6e5), [t, s]].slice(-10); if (p.c.length > 4) p.c.shift(); } }
    if (Number.isSafeInteger(b.s)) p.surat = p.surat.filter(s => s.no > b.s);
    // hadiah barang: penerima harus berada di dekat pengirim; nomor mencegah kiriman ganda saat jaringan mengulang
    let g = null; const h = b.h; if (h && Number.isSafeInteger(h.no)) { if (h.no === p.kirim) g = p.hasil; else { p.kirim = h.no; const ke = [...(desa.get(k) || [])].find(q => q.i === h.ke); p.hasil = !!ke && ke !== p && t - ke.t < HIDUP && ke.r === p.r && Math.hypot(ke.x - p.x, ke.z - p.z) < 12 && ke.surat.length < 20 && typeof h.b === 'string' && /^[\p{L} -]{2,30}$/u.test(h.b); if (p.hasil) ke.surat.push({ no: ++ke.no, dari: p.n, i: p.i, b: h.b }); g = p.hasil; } }
    // ajakan antarpemain (jabat tangan, suit, naik kendaraan bersama): hanya kode pendek, hanya ke orang di dekatnya, dan penerima harus menyetujui
    p.mj = Math.min(6, p.mj + (t - (p.mt || t)) / 1000); p.mt = t; let m = null; if (Array.isArray(b.m)) for (const q of b.m.slice(0, 4)) if (Array.isArray(q) && Number.isSafeInteger(q[0])) { m = Math.max(m || 0, q[0]); if (q[0] <= p.mno) continue; p.mno = q[0]; if (p.mj < 1 || !PESAN.includes(q[2]) || typeof q[3] !== 'string' || !/^[a-z0-9:.]{0,40}$/.test(q[3])) continue; const ke = [...(desa.get(k) || [])].find(e => e.i === q[1]); if (!ke || ke === p || ke.r !== p.r || t - ke.t > HIDUP || ke.surat.length >= 20 || Math.hypot(ke.x - p.x, ke.z - p.z) > (q[2] === 'suit' || q[2] === 'kena' ? 60 : 14)) continue; p.mj--; ke.surat.push({ no: ++ke.no, dari: p.n, i: p.i, t: q[2], v: q[3] }); }
    // desa sebelah ikut terlihat selama pemain di luar ruangan
    const ks = new Set([k]); if (!p.r && Array.isArray(b.sk)) for (const s of b.sk.slice(0, 4)) if (cocok(s, KODE)) ks.add(s);
    // hanya yang terdekat, dipilih sambil jalan: desa berisi ratusan orang tidak perlu diurutkan seluruhnya
    const mx = b.mx === 12 ? 12 : SEKITAR, lain = [], jr = []; for (const s of ks) for (const q of desa.get(s) || []) { if (q === p || q.r !== p.r || t - q.t >= HIDUP) continue; const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (s !== k ? 1e7 : 0); let n = lain.length; if (n === mx) { if (d >= jr[n - 1]) continue; n--; } while (n > 0 && jr[n - 1] > d) { jr[n] = jr[n - 1]; lain[n] = lain[n - 1]; n--; } jr[n] = d; lain[n] = q; }
    res.json({ i: p.i, n: p.n, on: pemain.size, l: lain.map(pub), j: pemain.size > 300 ? .5 : undefined, s: p.surat, ...(c ? { c } : {}), ...(m ? { m } : {}), ...(g === null ? {} : { h: { no: h.no, ok: g } }) });
  });
  rt.get('/ramai', (q, r) => { sapu(); r.json({ on: pemain.size, desa: [...desa].map(([k, d]) => ({ k, n: d.size, nama: [...d].slice(0, 4).map(p => p.n) })).sort((a, b) => b.n - a.n).slice(0, 20) }); });
  // ---------- laporan, teman, kios, peringkat ----------
  const kenal = f => (req, res) => { const b = req.body || {}, s = cocok(b.id, /^[0-9a-f]{32}$/); if (!s) return res.status(400).json({ error: 'Data tidak valid.' }); const alamat = req.alamat || req.ip; if (sering('a' + alamat, 240, 6e4)) return res.status(429).json({ error: 'Terlalu cepat. Coba lagi sebentar.' }); try { f(b, idUmum(s), res, pemain.get(s), alamat); } catch (e) { console.error('Kampung:', e.message); res.status(500).json({ error: 'Gagal. Coba lagi.' }); } };
  rt.post('/lapor', kenal((b, i, res, p, alamat) => {
    const ke = cocok(b.i, /^[0-9a-f]{12}$/), q = nomor.get(ke), toko = !q && cocok(b.k, KODE) && kios.di(b.k, () => 0).find(x => x.i === ke); if (!ke || ke === i || !Object.hasOwn(ALASAN, b.alasan)) return res.status(400).json({ error: 'Laporan tidak valid.' }); if (!q && !toko) return res.status(404).json({ error: 'Pemain itu sudah pergi.' });
    if (sering('l' + i, 5, 36e5) || sering('L' + alamat, 15, 36e5)) return res.status(429).json({ error: 'Kamu sudah mengirim banyak laporan. Coba lagi nanti.' });
    const t = Date.now(); laporan.tambah({ i: ke, n: q ? q.n : toko.n, dari: i, nd: p?.n || bersihNama(b.n), alasan: b.alasan, k: q ? q.k : b.k, kios: (toko || kios.di(q.k, () => 0).find(x => x.i === ke))?.nama, c: q ? q.lama.filter(c => t - c[0] < 6e5) : [] }); res.json({ ok: true });
  }));
  // teman hanya terlihat bila keduanya saling menambahkan; daftarnya tidak disimpan di server
  rt.post('/teman', kenal((b, i, res, p) => { const a = (Array.isArray(b.d) ? b.d : []).slice(0, 60).filter(x => cocok(x, /^[0-9a-f]{12}$/)); const t = Date.now(); if (p) { p.teman = new Set(a); hp.dilihat(i); if (!p.sapa) { p.sapa = 1; if (!larang(i)) for (const x of a) if (!nomor.has(x)) hp.teman(x, i, p.n); } } res.json({ on: a.map(x => nomor.get(x)).filter(q => q && t - q.t < HIDUP && q.teman.has(i)).map(q => ({ i: q.i, n: q.n, k: q.k })) }); }));
  const hentikan = (i, res) => { const h = larang(i); if (h) res.status(403).json({ error: 'Kamu tidak bisa memakai kios untuk sementara.', larang: h }); return h; };
  rt.post('/kios', kenal((b, i, res, p) => { if (b.aksi === 'lihat') return res.json({ d: cocok(b.k, KODE) ? kios.di(b.k, larang) : [], kios: kios.punya(i) }); if (sering('k' + i, 60, 6e4)) return res.status(429).json({ error: 'Terlalu cepat.' }); if (!['kas', 'ambil', 'tutup'].includes(b.aksi) && hentikan(i, res)) return; const h = b.aksi === 'beli' ? kios.beli(i, p?.n || bersihNama(b.n), b) : kios.aksi(i, p?.n || bersihNama(b.n), b); if (b.aksi === 'beli' && h.ok && !nomor.has(b.ke)) hp.kios(b.ke, p?.n || bersihNama(b.n), b.b); res.status(h.error ? 409 : 200).json(h); }));
  rt.post('/peringkat', kenal((b, i, res) => res.json(peringkat.lihat(i, larang))));
  // satu panggilan memuat semua keadaan desa; tiap tindakan dibatasi per pemain dan per alamat
  rt.post('/desa', kenal((b, i, res, p, alamat) => {
    const k = cocok(b.k, KODE), nm = p?.n || bersihNama(b.n), kirim = h => res.status(h.error ? 409 : 200).json(h); if (!k) return res.status(400).json({ error: 'Desa tidak dikenal.' });
    if (b.aksi === 'lihat') return res.json({ g: guyub.gotong(k, i), p: guyub.tampilP(k, i), l: guyub.liga(k, i) });
    if (larang(i)) return res.status(403).json({ error: 'Kamu tidak bisa ikut kegiatan desa untuk sementara.' }); if (!p || p.k !== k) return res.status(409).json({ error: 'Kamu harus sedang berada di desa ini.' }); if (sering('g' + i, 30, 6e4) || sering('G' + alamat, 150, 6e4)) return res.status(429).json({ error: 'Terlalu cepat.' });
    if (b.aksi === 'kerja' || b.aksi === 'iuran') return kirim(guyub.kerja(k, i, nm, b.aksi)); if (b.aksi === 'tanding') return kirim(guyub.tanding(k, i, nm, b.lomba, [...desa.get(k)].filter(q => q !== p && Date.now() - q.t < HIDUP).length, cocok(b.lawan, KODE)));
    kirim(guyub.pemilihan(k, i, nm, b, alamat));
  }));
  rt.post('/undangan', kenal((b, i, res, p, alamat) => { if (b.aksi === 'lihat') return res.json(undangan.lihat(i)); if (sering('u' + alamat, 12, 36e5)) return res.status(429).json({ error: 'Terlalu cepat.' }); const nm = p?.n || bersihNama(b.n), ok = !larang(i) && undangan.terima(i, nm, b.ke); if (ok && !nomor.has(b.ke)) hp.ajak(b.ke, nm); res.json({ ok }); }));
  rt.post('/kabar', kenal((b, i, res) => { if (b.aksi === 'kunci') return res.json({ kunci: hp.kunci(), ada: hp.ada(i) }); if (sering('h' + i, 20, 36e5)) return res.status(429).json({ error: 'Terlalu cepat.' }); if (b.aksi === 'hapus') { hp.hapus(i); return res.json({ ok: true }); } if (!b.sub || typeof b.sub !== 'object' || !hp.simpan(i, b.sub, b.z, b.d)) return res.status(400).json({ error: 'Browser ini belum didukung.' }); res.json({ ok: true }); }));
  rt.ingatkan = () => hp.ingatkan();
  return rt;
}
// Hosting bisa menjalankan beberapa proses sekaligus. Satu proses memegang daftar pemain lewat soket lokal (Linux, hilang sendiri saat
// proses mati), proses lain meneruskan permintaan ke sana. Bila soket tidak didukung, tiap proses memakai daftarnya sendiri.
export function kampungBersama(kunci) {
  const soket = '\0kampung-' + crypto.createHash('sha256').update('kampung' + kunci).digest('hex').slice(0, 24), lokal = kampungOnline(kunci), induk = express(); let peran = '', tunggu = null; setInterval(async () => { if (!peran) await rebut(); if (peran !== 'cabang') lokal.ingatkan().catch(e => console.error('Pengingat:', e.message)); }, 6e5).unref();
  induk.use(express.json({ limit: '20kb' }), (q, r, n) => { q.alamat = String(q.headers['x-alamat'] || ''); n(); }, lokal);
  const rebut = () => tunggu ||= new Promise(ok => { try { // net.Server, bukan http.Server: LiteSpeed/Passenger membajak listen() milik http.Server sehingga panggilan kedua tidak pernah selesai
    const h = http.createServer(induk), s = net.createServer(c => h.emit('connection', c)), batas = setTimeout(() => { peran ||= 'sendiri'; ok(); }, 2000); s.once('error', e => { clearTimeout(batas); peran = e.code === 'EADDRINUSE' ? 'cabang' : 'sendiri'; ok(); }); s.listen(soket, () => { clearTimeout(batas); peran = 'induk'; ok(); }); s.unref(); } catch { peran = 'sendiri'; ok(); } }).finally(() => { tunggu = null; });
  const terus = (req, isi) => new Promise((ok, no) => { const r = http.request({ socketPath: soket, method: req.method, path: req.url, timeout: 4000, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(isi), 'X-Alamat': req.ip || '' } }, j => { const b = []; j.on('data', d => b.push(d)); j.on('end', () => ok([j.statusCode, Buffer.concat(b)])); j.on('error', no); }); r.on('timeout', () => r.destroy(new Error('lama'))); r.on('error', no); r.end(isi); });
  return async (req, res, next) => {
    if (!peran) await rebut();
    for (let i = 0; i < 2 && peran === 'cabang'; i++) try { const [st, b] = await terus(req, req.method === 'POST' ? JSON.stringify(req.body || {}) : ''); return res.status(st).set({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).send(b); } catch { await rebut(); }
    if (peran === 'cabang') return res.status(503).json({ error: 'Coba lagi sebentar.' });
    lokal(req, res, next);
  };
}
