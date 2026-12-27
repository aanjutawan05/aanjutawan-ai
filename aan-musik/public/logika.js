import { LAGU_BARU } from './aset.js';
// Aturan bagian sosial. Dipakai server.js, dan juga di browser saat tidak ada server (mode perangkat ini saja).
export const GENRE = ['Pop', 'Dangdut', 'Hip-hop', 'R&B', 'Rock', 'Elektronik', 'Lo-fi', 'Akustik', 'Religi', 'Tradisional', 'Lainnya'];
export const NAMA_SAH = /^[a-z0-9_]{3,20}$/;
export class Gagal extends Error { constructor(status, pesan) { super(pesan); this.status = status; } }
const id = () => crypto.randomUUID().replace(/-/g, '').slice(0, 14);
const teks = (v, maks) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, maks);

// Lagu bawaan dibuat oleh aplikasi, bukan pengguna sungguhan; bunyinya dirender di perangkat saat diputar
const BAWAAN = [['contoh', 'Senja di pantura', 'Lo-fi', 'Piano, gitar, dan suling. Fork lagu ini lalu tambahkan vokalmu.'], ['koplo', 'Goyang koplo', 'Dangdut', 'Kendang koplo dengan organ. Cocok untuk latihan nyanyi.'], ['trap', 'Malam di tol', 'Hip-hop', 'Beat trap 140 BPM, siap diisi rap.'], ['house', 'Lampu kota', 'Elektronik', 'House santai dengan arpeggio.'], ['gamelan', 'Pagi di pendopo', 'Tradisional', 'Kendang jaipong ketemu bonang.']];
BAWAAN.push(...LAGU_BARU.map(x => x.slice(0, 4))); const LAMA = 5; // lagu bawaan versi pertama
const posBawaan = ([k, judul, genre, ket], t) => ({ id: 'bawaan-' + k, u: 'resmi', judul, ket, genre, bawaan: k, dur: 0, puncak: [], putar: 0, fork: true, dibuat: t });
// Data lama: tambahkan lagu bawaan yang baru, tanpa mengembalikan yang sudah dihapus pengelola
export function lengkapi(db) { const ada = db.bawaan ?? LAMA; if (ada < BAWAAN.length) { db.posts.push(...BAWAAN.slice(ada).map((b, i) => posBawaan(b, Date.now() - i * 6e4)).filter(p => !db.posts.some(q => q.id === p.id))); db.bawaan = BAWAAN.length; } return db; }
export function dbBaru() {
  const t = Date.now(), db = { users: [], posts: [], suka: {}, komentar: [], ikut: [], notif: [], sesi: {}, berkas: {} };
  db.users.push({ id: 'resmi', nama: 'aanmusik', tampil: 'Aan Musik', bio: 'Akun resmi. Lagu di sini bawaan aplikasi, silakan di-fork.', dibuat: t });
  BAWAAN.forEach((b, i) => db.posts.push(posBawaan(b, t - i * 6e4))); db.bawaan = BAWAAN.length;
  return db;
}
export function tambahUser(db, nama, lain = {}) {
  nama = teks(nama, 20).toLowerCase();
  if (!NAMA_SAH.test(nama)) throw new Gagal(400, 'Nama pengguna 3 sampai 20 huruf kecil, angka, atau garis bawah.');
  if (db.users.some(u => u.nama === nama)) throw new Gagal(409, 'Nama pengguna itu sudah dipakai.');
  const u = { id: id(), nama, tampil: nama, bio: '', dibuat: Date.now(), ...lain };
  db.users.push(u); return u;
}

const kecil = u => u && { nama: u.nama, tampil: u.tampil, foto: u.foto, resmi: u.id === 'resmi' };
export const publikUser = (db, u, aku) => ({
  ...kecil(u), bio: u.bio, dibuat: u.dibuat, pengikut: db.ikut.filter(x => x[1] === u.id).length, mengikuti: db.ikut.filter(x => x[0] === u.id).length,
  lagu: db.posts.filter(p => p.u === u.id).length, diikuti: !!aku && db.ikut.some(x => x[0] === aku.id && x[1] === u.id), saya: aku?.id === u.id,
});
export function publikPost(db, p, aku) {
  const asal = p.dari && db.posts.find(x => x.id === p.dari), s = db.suka[p.id] || [];
  return {
    id: p.id, judul: p.judul, ket: p.ket, genre: p.genre, dur: p.dur, puncak: p.puncak, audio: p.audio, sampul: p.sampul, bawaan: p.bawaan, bpm: p.bpm, kunci: p.kunci, lirik: p.lirik, putar: p.putar, dibuat: p.dibuat, proyek: p.fork ? p.proyek : undefined, fork: p.fork,
    oleh: kecil(db.users.find(u => u.id === p.u)), suka: s.length, disukai: !!aku && s.includes(aku.id), komentar: db.komentar.filter(k => k.post === p.id).length, forks: db.posts.filter(x => x.dari === p.id).length,
    dari: p.dari && (asal ? { id: asal.id, judul: asal.judul, oleh: db.users.find(u => u.id === asal.u)?.nama } : { judul: 'lagu yang sudah dihapus' }), bolehHapus: !!aku && (aku.id === p.u),
  };
}
const beri = (db, u, dari, jenis, post) => { if (u === dari || u === 'resmi') return; db.notif = db.notif.filter(n => !(n.u === u && n.dari === dari && n.jenis === jenis && n.post === post && jenis !== 'komentar')); db.notif.push({ id: id(), u, dari, jenis, post, dibuat: Date.now(), baca: false }); if (db.notif.length > 5000) db.notif.shift(); };

// Kembalikan data jawaban, atau lempar Gagal. aku: pengguna yang masuk atau undefined
export function proses(db, aku, metode, jalur, q = {}, b = {}) {
  const [a, x, y] = jalur.split('/').filter(Boolean).map(decodeURIComponent), rute = `${metode} ${a}`;
  const wajib = () => { if (!aku) throw new Gagal(401, 'Masuk dulu untuk melakukan ini.'); return aku; };
  const post = pid => db.posts.find(p => p.id === pid) || (() => { throw new Gagal(404, 'Lagu ini sudah tidak ada.'); })();
  const berkas = (v, jenis) => { if (v == null || v === '') return undefined; const f = Object.hasOwn(db.berkas, v) && db.berkas[v]; if (!f || f.jenis !== jenis || f.u !== wajib().id) throw new Gagal(400, 'File unggahan tidak ditemukan.'); return v; };
  if (rute === 'GET aku') return { aku: aku ? { ...publikUser(db, aku, aku), notif: db.notif.filter(n => n.u === aku.id && !n.baca).length } : null };
  if (rute === 'PATCH aku') { wajib(); const t = teks(b.tampil, 40); if (!t) throw new Gagal(400, 'Nama tampilan tidak boleh kosong.'); const foto = b.foto === aku.foto ? aku.foto : berkas(b.foto, 'gambar'); Object.assign(aku, { tampil: t, bio: teks(b.bio, 200), foto }); return publikUser(db, aku, aku); }
  if (rute === 'GET feed') {
    let d = db.posts.slice(); const cari = teks(q.q, 60).toLowerCase(), nama = u => db.users.find(v => v.id === u);
    if (q.jenis === 'mengikuti') { wajib(); const s = new Set(db.ikut.filter(i => i[0] === aku.id).map(i => i[1])); d = d.filter(p => s.has(p.u) || p.u === aku.id); }
    if (GENRE.includes(q.genre)) d = d.filter(p => p.genre === q.genre);
    if (cari) d = d.filter(p => `${p.judul} ${p.ket} ${p.genre} ${nama(p.u)?.nama} ${nama(p.u)?.tampil}`.toLowerCase().includes(cari));
    const skor = p => ((db.suka[p.id]?.length || 0) * 3 + p.putar * .2 + 1) / ((Date.now() - p.dibuat) / 36e5 + 6) ** 1.1;
    if (q.jenis === 'populer') { const m = new Map(d.map(p => [p, skor(p)])); d.sort((m1, m2) => m.get(m2) - m.get(m1)); } else d.sort((m1, m2) => m2.dibuat - m1.dibuat);
    const mulai = Math.max(0, +q.mulai || 0);
    return { posts: d.slice(mulai, mulai + 20).map(p => publikPost(db, p, aku)), lagi: d.length > mulai + 20, orang: cari ? db.users.filter(u => `${u.nama} ${u.tampil}`.toLowerCase().includes(cari)).slice(0, 8).map(u => publikUser(db, u, aku)) : [] };
  }
  if (rute === 'POST post' && !x) {
    wajib(); const judul = teks(b.judul, 60); if (!judul) throw new Gagal(400, 'Judulnya belum diisi.');
    const audio = berkas(b.audio, 'audio'); if (!audio) throw new Gagal(400, 'Audionya belum terunggah.');
    const p = { id: id(), u: aku.id, judul, ket: teks(b.ket, 500), lirik: teks(b.lirik, 5000), genre: GENRE.includes(b.genre) ? b.genre : 'Lainnya', audio, sampul: berkas(b.sampul, 'gambar'), proyek: b.fork ? berkas(b.proyek, 'proyek') : undefined, fork: !!(b.fork && b.proyek), dur: Math.min(3600, Math.max(0, +b.dur || 0)), bpm: Math.min(240, Math.max(40, Math.round(+b.bpm) || 100)), kunci: teks(b.kunci, 4), puncak: (Array.isArray(b.puncak) ? b.puncak : []).slice(0, 120).map(v => Math.min(1, Math.max(0, Math.round(+v * 100) / 100 || 0))), putar: 0, dibuat: Date.now() };
    const asal = b.dari && db.posts.find(o => o.id === b.dari && o.fork); if (asal) { p.dari = asal.id; beri(db, asal.u, aku.id, 'fork', p.id); }
    db.posts.push(p); return publikPost(db, p, aku);
  }
  if (rute === 'GET post') { const p = post(x); return { post: publikPost(db, p, aku), komentar: db.komentar.filter(k => k.post === p.id).map(k => ({ id: k.id, isi: k.isi, dibuat: k.dibuat, oleh: kecil(db.users.find(u => u.id === k.u)), bolehHapus: !!aku && (k.u === aku.id || p.u === aku.id) })) }; }
  if (rute === 'DELETE post') { wajib(); const p = post(x); if (p.u !== aku.id) throw new Gagal(403, 'Ini bukan lagumu.'); db.posts = db.posts.filter(o => o !== p); db.komentar = db.komentar.filter(k => k.post !== p.id); delete db.suka[p.id]; db.notif = db.notif.filter(n => n.post !== p.id); return { hapus: [p.audio, p.proyek, p.sampul].filter(Boolean) }; }
  if (rute === 'POST post' && y === 'suka') { wajib(); const p = post(x), s = db.suka[p.id] ||= [], i = s.indexOf(aku.id); if (i < 0) { s.push(aku.id); beri(db, p.u, aku.id, 'suka', p.id); } else s.splice(i, 1); return { suka: s.length, disukai: i < 0 }; }
  if (rute === 'POST post' && y === 'putar') { const p = post(x); return { putar: ++p.putar }; }
  if (rute === 'POST post' && y === 'komentar') { wajib(); const p = post(x), isi = teks(b.isi, 500); if (!isi) throw new Gagal(400, 'Komentarnya masih kosong.'); db.komentar.push({ id: id(), post: p.id, u: aku.id, isi, dibuat: Date.now() }); beri(db, p.u, aku.id, 'komentar', p.id); return {}; }
  if (rute === 'DELETE komentar') { wajib(); const k = db.komentar.find(k => k.id === x); if (!k) throw new Gagal(404, 'Komentar sudah tidak ada.'); if (k.u !== aku.id && db.posts.find(p => p.id === k.post)?.u !== aku.id) throw new Gagal(403, 'Ini bukan komentarmu.'); db.komentar = db.komentar.filter(o => o !== k); return {}; }
  if (a === 'profil') {
    const u = db.users.find(u => u.nama === x); if (!u) throw new Gagal(404, 'Pengguna ini tidak ditemukan.');
    if (metode === 'GET') return { profil: publikUser(db, u, aku), posts: db.posts.filter(p => p.u === u.id).sort((m, n) => n.dibuat - m.dibuat).map(p => publikPost(db, p, aku)) };
    if (metode === 'POST' && y === 'ikut') { wajib(); if (u.id === aku.id) throw new Gagal(400, 'Tidak bisa mengikuti diri sendiri.'); const i = db.ikut.findIndex(o => o[0] === aku.id && o[1] === u.id); if (i < 0) { db.ikut.push([aku.id, u.id]); beri(db, u.id, aku.id, 'ikut'); } else db.ikut.splice(i, 1); return publikUser(db, u, aku); }
  }
  if (rute === 'GET notif') { wajib(); const n = db.notif.filter(n => n.u === aku.id).slice(-60).reverse().map(n => ({ jenis: n.jenis, post: n.post, judul: db.posts.find(p => p.id === n.post)?.judul, dibuat: n.dibuat, baru: !n.baca, oleh: kecil(db.users.find(u => u.id === n.dari)) })); for (const o of db.notif) if (o.u === aku.id) o.baca = true; return { notif: n }; }
  throw new Gagal(404, 'Alamat tidak dikenal.');
}
// Jenis file dari isinya, bukan dari pengakuan pengirim
export function kenali(u8) {
  if ((u8[0] === 0xff && (u8[1] & 0xe0) === 0xe0) || (u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33)) return u8[0] === 0xff && u8[1] === 0xd8 ? 'gambar' : 'audio';
  if (u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return 'gambar';
  if (new TextDecoder().decode(u8.slice(0, 20)).startsWith('{"jenis":"aan-musik"')) return 'proyek';
  return null;
}
