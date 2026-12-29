// Bekerja yang terlihat: alat di tangan, urutan gerak tiap pekerjaan, kamera mendekat, serta melamar dan mengundurkan diri.
import { kena } from './kolisi.js';
import * as T from '../vendor/three.js';
import { Pahat } from './bangunan.js';
import { bahan } from './bahan.js';
import { lawan, buatJari, buatKawanan } from './mancing.js';
import { nada, desis } from './suara.js';
const pilih = a => a[Math.random() * a.length | 0], jeda = ms => new Promise(r => setTimeout(r, ms));
/* benda kerja. 't' dipegang di tangan kanan (memanjang ke bawah telapak), 'd' didekap di depan dada, 'k' di atas kepala */
export const ALAT = {
  spatula: ['t', b => { b.batang([0, .04, 0], [0, -.26, 0], .014, '#3a2f2a kayu'); b.box(0, -.4, 0, .1, .15, .014, '#c9ced2 logam'); }],
  pisau: ['t', b => { b.box(0, -.06, 0, .03, .1, .03, '#3a2f2a kayu'); b.box(0, -.28, .015, .012, .22, .06, '#dfe5e8 logam'); }],
  piring: ['d', b => { b.putar(0, 0, [[0, 0], [.1, 0], [.19, .035], [.2, .045]], 20, '#f7f5ee keramik'); b.bola(0, .05, 0, .11, '#f1e4c0 kain', .55, 1); b.bola(.05, .09, .03, .04, '#b5502f kulit', .75, 1.25); b.box(-.06, .07, .02, .06, .02, .09, '#4f8f2f daun'); }],
  uang: ['t', b => { for (let i = 0; i < 3; i++) b.box(i * .008, -.13, .004 * i, .012, .15, .075, ['#d85a4a kain', '#4a8fc8 kain', '#6fae5a kain'][i]); }],
  kain: ['t', b => { b.empuk(0, -.12, .02, .16, .06, .12, '#ffd166 kain', .02); }],
  baju: ['d', b => { b.empuk(0, 0, 0, .34, .08, .26, '#d8202a kain', .03); b.empuk(0, .08, 0, .33, .07, .25, '#2f7fc4 kain', .03); }],
  kotak: ['d', b => { b.box(0, 0, 0, .4, .3, .32, '#c79a63 kayu'); b.box(0, .3, 0, .07, .006, .322, '#efe0b8 kain'); b.box(.1, .1, .163, .13, .09, .005, '#ffffff kain'); }],
  kertas: ['t', b => { b.box(0, -.14, .03, .012, .22, .16, '#ffffff kain'); }],
  papan: ['t', b => { b.box(0, -.16, .03, .018, .28, .2, '#8a5a34 kayu'); b.box(.011, -.15, .03, .006, .24, .17, '#ffffff kain'); }],
  cap: ['t', b => { b.tiang(0, -.12, 0, .02, .1, '#7a3b2a kayu'); b.box(0, -.16, 0, .08, .04, .05, '#26262a karet'); }],
  jarum: ['t', b => { b.empuk(0, -.1, .02, .22, .03, .2, '#b0245c batik', .01); }],
  cetok: ['t', b => { b.batang([0, .03, 0], [0, -.12, 0], .017, '#8a5a34 kayu'); b.box(0, -.32, 0, .11, .19, .012, '#c9ced2 logam'); }],
  bata: ['t', b => { b.box(0, -.18, 0, .11, .1, .22, '#b5502f bata'); }],
  kunci: ['t', b => { b.box(0, -.18, 0, .035, .26, .014, '#c9ced2 logam'); b.box(0, -.23, 0, .08, .06, .016, '#c9ced2 logam'); b.box(0, .06, 0, .07, .05, .016, '#c9ced2 logam'); }],
  kapur: ['t', b => { b.batang([0, -.05, 0], [0, -.16, .02], .012, '#ffffff polos'); }],
  tongkat: ['t', b => { b.batang([0, .05, 0], [0, -.75, 0], .011, '#a5784c kayu'); }],
  botol: ['t', b => { b.tiang(0, -.2, 0, .035, .16, '#4fb0c6 polos'); b.tiang(0, -.04, 0, .018, .04, '#ffffff polos'); }],
  setrika: ['t', b => { b.empuk(0, -.2, .03, .12, .07, .22, '#2f7fc4 polos', .02); b.box(0, -.22, .03, .125, .02, .24, '#dfe5e8 logam'); b.box(0, -.11, .02, .03, .03, .15, '#26262a karet'); }],
  selotip: ['t', b => { b.ban(0, -.12, 0, .06, .05, '#c79a63 kayu'); }],
  ponsel: ['t', b => { b.box(0, -.14, .02, .014, .17, .085, '#1c1c22 polos'); b.box(.009, -.13, .02, .003, .15, .074, '#7fd3f0 polos'); }],
  obeng: ['t', b => { b.tiang(0, -.08, 0, .018, .1, '#d8202a polos'); b.batang([0, -.08, 0], [0, -.24, 0], .006, '#c9ced2 logam'); }],
  selang: ['t', b => { b.box(0, -.12, .02, .04, .1, .16, '#d8202a polos'); b.batang([0, -.1, .1], [0, -.3, .2], .014, '#c9ced2 logam'); b.pipa([[0, -.04, -.05], [.04, -.5, -.2], [.1, -.75, -.5]], .018, '#26262a karet', 8); }],
  buku: ['t', b => { for (const s of [-1, 1]) b.box(s * .075, -.16, .04, .14, .2, .02, s > 0 ? '#ffffff kain' : '#fff3d6 kain'); b.box(0, -.17, .028, .3, .22, .01, '#1f8a5b kain'); }],
  pemukul: ['t', b => { b.batang([0, .05, 0], [0, -.32, 0], .016, '#8a5a34 kayu'); }, b => { b.tiang(0, -.42, .02, .055, .34, '#c9a24a anyam', 12); b.box(.05, -.36, .02, .02, .2, .03, '#2a1c10 polos'); }],
  joran: ['t', b => { b.batang([0, .1, 0], [0, -.35, 0], .02, '#3a2f2a karet', .017); b.batang([0, -.35, 0], [0, -1.3, 0], .013, '#a5784c kayu', .009); b.batang([0, -1.3, 0], [0, -2.1, 0], .009, '#c9a24a kayu', .004); b.ban(.035, -.12, 0, .045, .02, '#c9ced2 logam'); }],
  ikan: ['t', b => { b.loft('#8fa9b8 cat', [[-.52, 0, 0], [-.44, .012, .075], [-.41, .012, .03], [-.3, .035, .075], [-.2, .042, .09], [-.1, .034, .07], [-.04, .008, .02]], 12); for (const s of [-1, 1]) b.bola(s * .03, -.11, .03, .011, '#15151a polos'); b.box(0, -.24, .1, .008, .1, .05, '#5f7f92 cat'); }],
  gitar: ['d', b => { b.set(0, .06, -.1); b.bola(-.12, .02, -.1, .17, '#b5702c kayu', 1, .3); b.bola(.06, .05, -.1, .12, '#b5702c kayu', 1, .36); b.bola(-.08, .03, -.045, .045, '#1a120c polos', 1, .3); b.batang([.1, .06, -.09], [.56, .2, -.09], .022, '#4a2f1c kayu'); b.box(.6, .18, -.09, .1, .07, .03, '#3a2416 kayu'); }],
  mikrofon: ['t', b => { b.batang([0, .03, 0], [0, -.16, 0], .017, '#26262a karet'); b.bola(0, -.19, 0, .034, '#c9ced2 logam'); }],
  tampah: ['k', b => { b.putar(0, 0, [[0, 0], [.3, .01], [.36, .07], [.37, .08]], 22, '#b98a52 anyam'); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .05 + i * .02; b.bola(Math.cos(a) * r, .08, Math.sin(a) * r, .05, i % 3 ? '#d99a3c kulit' : '#c8742c kulit', .7, 1); } }],
};
/* langkah: [tulisan, sikap, alat, detik]. Sikap berawalan '=' memakai gerak seluruh badan dari POSE */
const LAKON = {
  kasir: { awal: [['Mengelap meja kasir…', 'setrika', 'kain', 1.6], ['Menghitung belanjaan…', 'layani', '', 2.2], ['Menerima uang…', 'beri', 'uang', 1.6], ['Menghitung kembalian…', 'layani', 'uang', 2], ['Memberi kembalian…', 'beri', 'uang', 1.5], ['Menyerahkan belanjaan…', 'bawa', 'kotak', 1.6]], lawan: 1, kata: ['Berapa semuanya?', 'Ini uangnya, Kak.', 'Kembaliannya pas?', 'Cepat ya pelayanannya.'] },
  masakan: { awal: [['Memotong bumbu…', 'potong', 'pisau', 1.9], ['Menumis bumbu…', 'masak', 'spatula', 2.6], ['Mengaduk masakan…', 'aduk', 'spatula', 2.2], ['Mencicipi rasanya…', 'cicip', 'spatula', 1.5], ['Menyajikan pesanan…', 'bawa', 'piring', 1.8]], uap: 1, kata: ['Harumnya sampai sini!', 'Pedasnya sedang saja, ya.', 'Sudah lapar sekali.'] },
  kantor: { awal: [['Memeriksa berkas warga…', 'baca', 'kertas', 1.7], ['Mengetik data warga…', 'ngetik', '', 4.5], ['Memberi cap dan tanda tangan…', 'cap', 'cap', 1.7]], duduk: 1, kata: ['Surat saya sudah jadi?', 'Namanya jangan salah, ya.'] },
  jahit: { awal: [['Memasang benang…', 'ngetik', 'jarum', 1.5], ['Menjahit baju…', 'ngetik', 'jarum', 4.5], ['Memeriksa jahitan…', 'bawa', 'baju', 1.7]], duduk: 1, kata: ['Bajunya bagus sekali.', 'Lengannya dipendekkan sedikit, ya.'] },
  bangun: { awal: [['Mengaduk semen…', 'aduk', 'cetok', 2], ['Memasang bata…', 'bata', 'bata', 5], ['Meratakan adukan…', 'setrika', 'cetok', 1.8]], tembok: 1, kata: ['Lurus sekali temboknya!'] },
  montir: { awal: [['Memeriksa mesin…', 'jongkok', '', 1.6], ['Mengencangkan baut…', 'jongkok', 'kunci', 4], ['Membersihkan mesin…', 'jongkok', 'kain', 1.6]], kata: ['Motor saya kenapa, Bang?', 'Wah, suaranya sudah halus.'] },
  posyandu: { balita: 1, awal: [['Menimbang balita…', 'potong', '', 2.2], ['Mencatat berat badannya…', 'catat', 'papan', 2.2], ['Memberi vitamin…', 'beri', 'botol', 1.9]], kata: ['Anak saya naik setengah kilo!', 'Terima kasih, Kak.'] },
  ajar: { awal: [['Menulis di papan tulis…', 'tulis', 'kapur', 2.6], ['Menjelaskan pelajaran…', 'ajarkan', 'tongkat', 2.8], ['Bertanya kepada murid…', 'ajarkan', 'buku', 2], ['Jawabannya benar!', 'tepuk', '', 1.6]], kata: ['Saya tahu, Pak Guru!', 'Oh, begitu caranya!', 'Tujuh kali delapan, lima puluh enam!'] },
  setrika: { awal: [['Menyemprot pewangi…', 'beri', 'botol', 1.5], ['Menyetrika baju…', 'setrika', 'setrika', 3], ['Melipat baju…', 'potong', 'kain', 1.8], ['Menata cucian bersih…', 'bawa', 'baju', 1.6]], uap: 1 },
  kemas: { awal: [['Mengambil pesanan…', 'bawa', 'baju', 1.6], ['Membungkus dan merekatkan…', 'potong', 'selotip', 2.6], ['Menempel alamat…', 'setrika', 'kertas', 1.6], ['Siap dikirim!', 'bawa', 'kotak', 1.6]] },
  live: { balik: 1, awal: [['Menyapa penonton…', 'dadah', '', 1.9], ['Memperlihatkan barang…', 'bawa', 'baju', 2.4], ['Menjawab komentar…', 'ajarkan', 'ponsel', 2.4]], kata: ['Laris manis!', 'Yang merah habis!'] },
  servis: { awal: [['Membuka ponsel…', 'potong', 'obeng', 2], ['Mengganti baterai…', 'potong', 'obeng', 2.2], ['Mencoba layarnya…', 'catat', 'ponsel', 1.8]], kata: ['Datanya aman, kan?'] },
  isibensin: { awal: [['Menyapa pengendara…', 'dadah', '', 1.4], ['Mengisi bensin…', 'pompa', 'selang', 3.2], ['Menerima pembayaran…', 'beri', 'uang', 1.6]], kata: ['Isi penuh, Kak!', 'Dimulai dari nol, ya.'] },
  dongeng: { awal: [['Membuka buku cerita…', 'catat', 'buku', 2], ['Menirukan si kancil…', 'ajarkan', 'buku', 2.6], ['Anak-anak bertepuk tangan…', 'tepuk', '', 1.6]], kata: ['Lagi, Kak, lagi!', 'Kancilnya pintar!', 'Hahaha!'] },
  dapur: { uap: 1, titik: 'kompor', awal: [['Memotong bahan…', 'potong', 'pisau', 1.8], ['Memasak…', 'masak', 'spatula', 3], ['Mencicipi rasanya…', 'cicip', 'spatula', 1.4], ['Menata di piring…', 'bawa', 'piring', 1.6]] },
  // tanya jawab: diisi dari luar lewat percakapan
  wawancara: { bicara: 'pemilik', awal: [] },
  kuis: { bicara: 'guru', awal: [] },
  // hiburan: karakter bergerak dengan seluruh badan, diiringi nada daerahnya
  tampil: { nada: 1, penonton: 1, jauh: 6.5, awal: [['', '=tari', '', 9]], kata: ['Bagus sekali!', 'Lagi! Lagi!', 'Hebat!'] },
  gamelan: { nada: 1, awal: [['Menabuh gamelan…', 'gamelan', '', 7]] },
  gitar: { nada: 1, awal: [['', 'petik', 'gitar', 7]], kata: ['Enak didengar.', 'Nyanyikan satu lagi!'] },
  karaoke: { nada: 1, awal: [['', 'nyanyi', 'mikrofon', 7]], kata: ['Suaranya merdu!', 'Hahaha, asyik!', 'Ayo nyanyi bareng!'] },
  // memancing: lemparan, sentakan, dan tarikan mengikuti jari pemain (lihat pancing di bawah)
  memancing: { kail: 1, jauh: 8, awal: [['Memasang umpan…', 'potong', '', 1.1]] },
};
const KAMERA = 4.7;
export function buatKerja(K) {
  const { pos, kabar, bunyi, dudukDi } = K, geo = {}, el = document.querySelector('#sibuk'); let kini = null, waktu = 0, alat = null, kiri = null, namaAlat = '', bantuan = []; const jari = buatJari(), ukur = document.createElement('u'); ukur.id = 'tegang'; ukur.hidden = true; ukur.setAttribute('aria-hidden', 'true'); ukur.innerHTML = '<b></b>'; el.after(ukur); const selesaiB = document.createElement('button'); selesaiB.id = 'usai-pancing'; selesaiB.type = 'button'; selesaiB.textContent = 'Selesai mancing'; selesaiB.hidden = true; selesaiB.onclick = () => { if (kini?.q.kail) tutup(); }; el.after(selesaiB);
  const P = () => K.P(), lepasAlat = () => { alat?.removeFromParent(); kiri?.removeFromParent(); kiri = null; alat = null; namaAlat = ''; };
  function pegang(n) { if (namaAlat === n && alat?.parent) return; lepasAlat(); if (!n) return; const [tempat, f, g] = ALAT[n], bentuk = (k, f) => { if (!geo[k]) { const b = new Pahat(); b.set(0, 0, 0); f(b); geo[k] = b.geo(); } return geo[k]; }; bentuk(n, f); if (g) { kiri = new T.Mesh(bentuk(n + '2', g), bahan); kiri.castShadow = true; P().tulang[4].add(kiri); kiri.position.set(0, -.12, .04); } alat = new T.Mesh(geo[n], bahan); alat.castShadow = true; const t = P().tulang; if (tempat === 't') { t[6].add(alat); alat.position.set(0, -.27, .02); } else if (tempat === 'd') { t[1].add(alat); alat.position.set(0, -.06, .4); } else { t[2].add(alat); alat.position.set(0, .3, 0); } namaAlat = n; }
  const sikap = (n, a) => { kini.sikap = n; pegang(a); };
  function buka(id) {
    const q = LAKON[id], t = K.titik(q.titik || id); if (t && !q.balik && !K.dudukS()) { // berdiri tepat di depan meja kerjanya
      const n = Math.hypot(t.bx - t.x, t.bz - t.z) || 1, ux = (t.bx - t.x) / n, uz = (t.bz - t.z) / n; let m = 0; const kena = (x, z) => K.A().kolider.some(k => !k.rr && kena(k, x, z, .3)); while (m < n - .3 && m < 1.2 && !kena(t.x + ux * (m + .05), t.z + uz * (m + .05))) m += .05; pos.x = t.x + ux * m; pos.z = t.z + uz * m; }
    if (q.duduk && !K.dudukS()) { const d = (K.A().duduk || []).map(d => [Math.hypot(d.x - (t?.bx ?? pos.x), d.z - (t?.bz ?? pos.z)), d]).sort((a, b) => a[0] - b[0])[0]; if (d && d[0] < 2.6) dudukDi(d[1]); }
    kini = { id, q, t: 0, bicara: 1.2, lama: K.kamera(), grup: new T.Group(), uap: [], bata: [] }; if (t && Number.isFinite(t.bx) && !K.dudukS() && Math.hypot(t.bx - pos.x, t.bz - pos.z) > .2) K.arah(Math.atan2(t.bx - pos.x, t.bz - pos.z) + (q.balik ? Math.PI : 0));
    K.grup().add(kini.grup); const a = K.arah(); if (q.uap) { const g = new T.SphereGeometry(.07, 8, 6), m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, depthWrite: false }); for (let i = 0; i < 7; i++) { const u = new T.Mesh(g, m); u.userData.f = i / 7; kini.grup.add(u); kini.uap.push(u); } kini.ux = pos.x + Math.sin(a) * .75; kini.uz = pos.z + Math.cos(a) * .75; }
    if (q.tembok) { const b = new Pahat(); b.set(0, 0, 0); b.box(0, 0, 0, .33, .13, .16, '#b5502f bata'); b.box(0, .13, 0, .34, .015, .17, '#c9c4ba beton'); const g = b.geo(), w = new T.Group(); w.position.set(pos.x + Math.sin(a) * .85, 0, pos.z + Math.cos(a) * .85); w.rotation.y = a; for (let i = 0; i < 20; i++) { const m = new T.Mesh(g, bahan), r = i / 5 | 0; m.position.set((i % 5 - 2) * .35 + (r % 2 ? .12 : -.05), r * .145, 0); m.visible = i < 4; m.castShadow = true; w.add(m); kini.bata.push(m); } kini.grup.add(w); }
    if (q.lawan) { const x = pos.x + Math.sin(a) * 1.75, z = pos.z + Math.cos(a) * 1.75, p = { x, y: 0, z }; K.A().batas?.(p); if (Math.hypot(p.x - x, p.z - z) < .01 && !K.dalam().some(w => Math.hypot(w.x - x, w.z - z) < .8)) datang(x, z, pilih(q.kata), { lama: 1e6, aksi: 'tunjuk' }); }
    if (q.penonton) for (let i = 0; i < 6; i++) { const s = a + (i - 2.5) * .24, d = 4.4 + i % 2 * .9; datang(pos.x + Math.sin(s) * d, pos.z + Math.cos(s) * d, i === 2 ? 'Tampil juga akhirnya!' : '', { lama: 1e6, aksi: 'tepuk', anak: i === 4 }); }
    if (q.bicara) { kini.lawan = lawanBicara(q.bicara); kini.tengah = Math.hypot(kini.lawan.x - pos.x, kini.lawan.z - pos.z) / 2; }
    if (q.kail) {
      const b = new Pahat(); b.set(0, 0, 0); b.bola(0, .05, 0, .07, '#ffffff polos'); b.bola(0, .09, 0, .066, '#d8202a polos'); b.tiang(0, .12, 0, .012, .12, '#ffc93c polos'); const l = new T.BufferGeometry(); l.setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3)); l.setIndex([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8]);
      const f = new T.Mesh(b.geo(), bahan), tali = new T.LineSegments(l, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 })), riak = [0, 1].map(() => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 28), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }), hiu = new T.Group(); { const c = new Pahat(); c.set(0, 0, 0); ALAT.ikan[1](c); const m = new T.Mesh(c.geo(), bahan); m.position.y = .27; m.castShadow = true; hiu.add(m); hiu.visible = false; } tali.frustumCulled = false; kini.grup.add(f, tali, hiu, ...riak); f.visible = tali.visible = false; Object.assign(kini, { f, tali, riak, hiu, fx: pos.x + Math.sin(a) * 4.3, fz: pos.z + Math.cos(a) * 4.3, ujung: new T.Vector3() });
    }
    if (q.balita && t) { const w = datang(t.bx, t.bz, 'Aku berani!', { lama: 1e6, anak: 1, aksi: 'sorak' }); w.o.akar.position.y = .95; w.o.akar.scale.multiplyScalar(.72); }
    document.body.classList.add('sedang-kerja'); bidik(K.arah());
  }
  /* kamera dari samping depan, tetap di dalam ruangan dan tidak terhalang orang */
  function bidik(a) {
    const A = K.A(), orang = [...K.dalam(), ...bantuan.map(b => b.w)].filter(w => w !== kini.lawan), m = kini.tengah || 0, cx = pos.x + Math.sin(a) * m, cz = pos.z + Math.cos(a) * m; let baik = null; for (const jr of m ? [5.8, 4.7] : [KAMERA, 3.6]) for (const s of [1.25, -1.25, .9, -.9, 1.6, -1.6, 2, -2, .5, -.5, 2.4, -2.4]) { const y = a + s, x = cx + Math.sin(y) * jr, z = cz + Math.cos(y) * jr, p = { x, y: 0, z }; A.batas?.(p); const luar = Math.hypot(p.x - x, p.z - z); let n = -luar * 3 - Math.abs(Math.abs(s) - 1.25) * .8 + (jr - 3.6) * .5; for (const w of orang) for (const k of [.4, .7, 1]) { const d = Math.hypot(w.x - cx - (x - cx) * k, w.z - cz - (z - cz) * k); if (d < .8) n -= 1.6 * (1.1 - d); } if (!baik || n > baik[0]) baik = [n, y, jr]; }
    const q = kini.q; if (q.kail) K.aturKamera(a + Math.PI - .34, .42, K.kend() ? 9.5 : 8); else if (q.jauh || K.kend()) K.aturKamera(a + (q.penonton ? .5 : 1.75), .3, K.kend() ? 9 : q.jauh); else K.aturKamera(baik[1], .36, baik[2]);
  }
  /* guru atau pemilik yang sudah ada di dekat situ, atau orang baru di tempat yang kosong */
  function lawanBicara(kerja) {
    const A = K.A(); let w = K.dalam().filter(w => w.kerja === kerja || (kerja === 'pemilik' && /pemilik|penjual|penjaga|petugas|kepala|mandor|mekanik|kader|bidan|ketua|sales|guru/.test(w.kerja))).filter(w => w.o.pose !== 'duduk').map(w => [Math.hypot(w.x - pos.x, w.z - pos.z), w]).filter(q => q[0] < 3.4 && q[0] > .9).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (!w) { let baik = [9, pos.x + Math.sin(K.arah()) * 1.4, pos.z + Math.cos(K.arah()) * 1.4]; for (const s of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.1]) { const a = K.arah() + s, x = pos.x + Math.sin(a) * 1.4, z = pos.z + Math.cos(a) * 1.4, p = { x, y: pos.y, z }; A.batas?.(p); const n = Math.hypot(p.x - x, p.z - z) * 5 + (A.kolider.some(k => !k.rr && kena(k, x, z, .3)) ? 4 : 0) + (K.dalam().some(w => Math.hypot(w.x - x, w.z - z) < .8) ? 4 : 0) + Math.abs(s) * .1; if (n < baik[0]) baik = [n, x, z]; } w = datang(baik[1], baik[2], '', { lama: 1e6, aksi: 'angguk' }); w.o.akar.position.y = pos.y; }
    K.arah(Math.atan2(w.x - pos.x, w.z - pos.z)); const a0 = w.o.akar.rotation.y; w.o.akar.rotation.y = w.a = Math.atan2(pos.x - w.x, pos.z - w.z); kini.pulih = () => { w.o.aksi = ''; w.kata = null; w.o.akar.rotation.y = w.a = a0; }; return w;
  }
  const lama = t => 1.3 + t.length * .035;
  function percakapan(soal, sapa, penutup) {
    const w = kini.lawan, kata = (t, g) => { w.kata = [t, lama(t) + .3]; w.o.aksi = g; }, L = [['', 'jabat', '', lama(sapa), () => kata(sapa, 'jabat')]];
    for (const q of soal) L.push(['', '', '', lama(q.t), () => kata(q.t, 'tunjuk')], ['', kini.id === 'kuis' ? 'acung' : 'ajarkan', '', lama(q.j), () => { w.kata = null; w.o.aksi = 'angguk'; K.ucap(q.j, lama(q.j)); }], ['', q.ok ? 'angguk' : 'geleng', '', lama(q.r), () => { K.ucap('', 0); kata(q.r, q.ok ? 'tepuk' : 'geleng'); if (q.ok) bunyi.uang(); else bunyi.gagal(); }]);
    if (penutup) L.push(['', 'jabat', '', lama(penutup), () => kata(penutup, 'jabat')]); return L;
  }
  function tutup() { if (!kini) return; const usai = kini.usai; ukur.hidden = selesaiB.hidden = true; jari.bersih(); kini.m = null; P().kendali = null; kini.joranGeo?.dispose(); for (const b of bantuan) b.h = 0; kini.pulih?.(); if (kini.lawan) K.ucap('', 0); kini.grup.removeFromParent(); kini.grup.traverse(m => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); const l = kini.lama; lepasAlat(); el.hidden = true; document.body.classList.remove('sedang-kerja', 'memancing'); kini = null; P().pose = K.dudukS() ? K.dudukS().q.pose : K.kend() ? 'naik' : 'jalan'; P().aksi = ''; K.sibuk(0); K.aturKamera(...l); usai?.(); }
  async function langkah(a) { const k = kini; for (const [t, s, al, dt, f] of a) { if (kini !== k) return false; sikap(s, al); f?.(); k.ke = 0; K.sibuk(dt + .3); el.firstElementChild.textContent = t; el.style.setProperty('--t', dt + 's'); el.hidden = !t; await jeda(dt * 1000); } el.hidden = true; return kini === k; }
  /* seluruh pekerjaan berjalan sendiri: gerak, alat, lalu hasilnya. Menggerakkan karakter menghentikannya */
  async function kerjakan(id, selesai, tanya) {
    if (kini) return; const q = LAKON[id]; if (K.kend() && !(q.kail && K.kend() === 'perahu')) K.turun(); buka(id); const k = kini; if (!await langkah(tanya ? percakapan(...tanya) : q.awal)) return;
    if (q.kail) { k.usai = selesai.usai; while (kini === k) { const a = await new Promise(f => { k.beres = f; mulaiPancing(k, selesai); }); if (kini !== k) return; const h = selesai.hasil(a.dapat ? k.ikan : null); if (!await langkah(a.dapat ? [[h.teks, 'angkat', 'ikan', 2.6, () => { alat.scale.setScalar(besar(k.ikan) * .9); }]] : [[a.kata, 'geleng', 'joran', 1.5]])) return; if (!h.lagi) return tutup(); if (!await langkah(q.awal)) return; } return; }
    tutup(); P().aksi = 'sorak'; setTimeout(() => { if (P().aksi === 'sorak') P().aksi = ''; }, 1300); selesai();
  }
  /* orang yang datang sebentar untuk menerima paket, membeli, atau naik */
  function datang(x, z, kata, o = {}) { const w = K.cetak({ ...o }), a = Math.atan2(pos.x - x, pos.z - z); w.o.akar.position.set(x, 0, z); w.o.akar.rotation.y = a; w.x = x; w.z = z; w.a = a; w.kata = [kata, kata ? 3 : 0]; w.o.aksi = o.aksi || 'jabat'; bantuan.push({ w, h: waktu + (o.lama || 3.2) }); return w; }
  /* berhenti sebentar di satu titik tugas: menyerahkan paket, melayani pembeli, atau memukul kentongan */
  function singgah(jenis, q, kata) {
    const a = Number.isFinite(q.bx) ? Math.atan2(q.bx - pos.x, q.bz - pos.z) : K.arah(), kend = K.kend(); if (!kend) K.arah(a); const x = pos.x + Math.sin(a) * 1.15, z = pos.z + Math.cos(a) * 1.15;
    if (jenis === 'paket') { datang(x, z, kata); isyarat('beri', 'kotak', 1.8); } else if (jenis === 'keliling') { datang(x, z, kata); datang(x + Math.cos(a) * .8, z - Math.sin(a) * .8, 'Saya beli tiga!', { anak: 1, aksi: 'sorak' }); isyarat('beri', 'tampah', 2); } else if (jenis === 'ronda') isyarat('ketuk', 'pemukul', 1.8); else if (jenis === 'angkot') { const s = a + Math.PI / 2; for (const i of [0, 1]) datang(pos.x + Math.sin(s) * (1.9 + i * .3) + Math.sin(a) * (i - .5) * 1.3, pos.z + Math.cos(s) * (1.9 + i * .3) + Math.cos(a) * (i - .5) * 1.3, i ? 'Terima kasih, Bang!' : kata, { aksi: i ? 'dadah' : 'tunjuk', lama: 2.6 }); K.sibuk(1.4); }
  }
  let is = null; function isyarat(aksi, al, dt) { is = { aksi, h: waktu + dt }; pegang(al); P().aksi = aksi; K.sibuk(dt); }
  function tik(dt) {
    waktu += dt; bantuan = bantuan.filter(b => { b.w.o.gerak(dt, 0); if (b.w.kata) b.w.kata[1] -= dt; if (waktu < b.h && b.w.o.akar.parent) return true; b.w.o.akar.removeFromParent(); b.w.o.buang(); b.w.habis = 1; return false; });
    if (is) { if (waktu > is.h) { if (P().aksi === is.aksi) P().aksi = ''; is = null; lepasAlat(); } else P().aksi = is.aksi; }
    else if (!kini) { const t = K.tugas(), bawa = t && !K.kend() && K.A() === K.D() && (t.id === 'paket' || t.jenis === 'kargo' ? ['bawa', 'kotak'] : t.id === 'keliling' ? ['junjung', 'tampah'] : t.jenis === 'ronda' ? ['', 'pemukul'] : 0); if (bawa) { pegang(bawa[1]); if (!P().aksi || P().aksi === 'bawa' || P().aksi === 'junjung') P().aksi = bawa[0]; } else if (alat) { lepasAlat(); if (['bawa', 'junjung'].includes(P().aksi)) P().aksi = ''; } }
    if (!kini) return; const k = kini; k.t += dt; k.ke += dt; if (k.t > 1.2 && K.gerak() && !gigit()) { tutup(); return kabar('Kamu berhenti.'); } if (k.q.kail) { if (k.m) pancing(k, dt); if (kini !== k) return; kail(k, dt); } if (k.q.nada && (k.nada = (k.nada || 0) - dt) < 0) { k.nada = pilih([.3, .3, .6]); K.nada(); } if (K.dudukS() || k.sikap === 'ngetik') { P().pose = K.dudukS() ? 'ngetik' : 'masak'; P().aksi = k.sikap === 'ngetik' ? '' : k.sikap; } else if (k.sikap[0] === '=') { P().pose = k.sikap.slice(1); P().aksi = ''; } else { P().pose = K.kend() ? 'naik' : 'jalan'; P().aksi = k.sikap; } if (!alat && namaAlat) pegang(namaAlat);
    for (const u of k.uap) { const f = (u.userData.f + waktu * .45) % 1; u.position.set(k.ux + Math.sin(waktu * 2 + u.userData.f * 20) * .07, 1.05 + f * .8, k.uz + Math.cos(waktu * 1.7 + u.userData.f * 9) * .06); u.scale.setScalar(.6 + f * 1.8); u.visible = f < .93; } k.bata.forEach((m, i) => { m.visible = i < 4 + k.t * 1.1; });
    if (k.q.kata && (k.bicara -= dt) < 0) { k.bicara = 4 + Math.random() * 2; const w = K.dalam().filter(w => Math.hypot(w.x - pos.x, w.z - pos.z) < 7).sort(() => Math.random() - .5)[0]; if (w) { w.kata = [pilih(k.q.kata), 3]; w.o.aksi = pilih(['angguk', 'tunjuk', 'tawa']); setTimeout(() => { w.o.aksi = ''; }, 1600); } }
  }
  // ---------- memancing: lempar, tunggu, sentak, lawan ----------
  const besar = i => Math.max(.55, Math.min(2.4, .45 + Math.cbrt(i.berat) * .42)), haluan = () => K.kend() ? 2.8 : 0, gigit = () => ['sambar', 'lawan'].includes(kini?.m?.fase), getar = p => { try { navigator.vibrate?.(p); } catch { } }, kata = t => { if (el.firstElementChild.textContent !== t) el.firstElementChild.textContent = t; el.hidden = !t; };
  /* titik di air menurut sudut dan jarak dari pemancing; sudut positif = kanan layar */
  const diAir = (s, j) => { const a = K.arah() - s, d = j + haluan(); return [pos.x + Math.sin(a) * d, pos.z + Math.cos(a) * d]; };
  let bayangG = null, bayangM = null; const bayang = () => { if (!bayangG) { const t = [[0, .5], [.09, .36], [.13, .12], [.1, -.14], [.035, -.34], [.13, -.52], [0, -.44]], v = [], ix = []; for (const [x, z] of t) v.push(x, 0, z, -x, 0, z); for (let i = 0; i < t.length - 1; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } bayangG = new T.BufferGeometry(); bayangG.setAttribute('position', new T.Float32BufferAttribute(v, 3)); bayangG.setIndex(ix); bayangM = new T.MeshBasicMaterial({ color: '#06222b', transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide }); } const m = new T.Mesh(bayangG.clone(), bayangM); m.renderOrder = 2; return m; };
  function mulaiPancing(k, S) { jari.bersih(); k.S = S; document.body.classList.add('memancing'); selesaiB.hidden = false; k.m = { fase: 'siap', t: 0 }; if (!k.kawan) { k.kawan = buatKawanan(() => S.ikan(.12)); k.kawan.m = Array.from({ length: 5 }, bayang); kini.grup.add(...k.kawan.m); } k.kawan.isi(); P().kendali = { x: 0, y: 0 }; sikap('joran', 'joran'); }
  const fase = (k, f, t = 0) => { k.m.fase = f; k.m.t = 0; k.m.sisa = t; }, tamat = (k, dapat, kata = '') => { if (k.kawan.kena) { k.kawan.a = k.kawan.a.filter(q => q !== k.kawan.kena); k.kawan.kena = null; } k.m = null; P().kendali = null; ukur.hidden = true; el.hidden = true; k.hiu.visible = false; k.beres({ dapat, kata }); };
  function pancing(k, dt) {
    const m = k.m, ajar = k.S.ajar(), W = k.kawan; m.t += dt; K.sibuk(.6); jari.tik(dt); const o = P().kendali, lk = Math.min(1, dt * 16), gemetar = m.l?.lonjak ? Math.sin(waktu * 31) * .07 : 0; o.x += (jari.x + gemetar - o.x) * lk; o.y += (jari.y + (m.fase === 'sambar' ? -.35 : 0) + gemetar - o.y) * lk;
    if (m.fase === 'siap') { kata(ajar || m.t > 6 ? jari.y > .45 ? 'Ayun ke atas!' : 'Tarik jari ke bawah, lalu ayun ke atas' : ''); W.tik(dt, null);
      if (jari.usap === 'atas' && (jari.id === null || jari.diam > .09 || jari.y < -.6)) { m.kuat = jari.kuat; m.s = jari.sudut; k.jauh = 3.4 + m.kuat * 6.8; [k.fx, k.fz] = diAir(m.s, k.jauh); jari.usap = ''; desis(.35, 1400, .12); fase(k, 'terbang'); } else if (jari.usap === 'bawah') jari.usap = ''; }
    else if (m.fase === 'terbang') { kata(''); W.tik(dt, null); if (m.t > .35 + m.kuat * .55) { jari.usap = ''; fase(k, 'tunggu'); W.kejut(m.s, k.jauh, .55); bunyi.air(); riak(k, 1); } }
    else if (m.fase === 'tunggu') { // joran menyeret umpan: ke samping, atau mendekat bila ditarik
      m.s = Math.max(-.62, Math.min(.62, m.s + o.x * dt * 1.5 / Math.max(2.5, k.jauh))); k.jauh -= Math.max(0, o.y) * dt * 1.5; [k.fx, k.fz] = diAir(m.s, k.jauh); if (k.jauh < 2.2) { fase(k, 'siap'); return; }
      const h = W.tik(dt, { s: m.s, j: k.jauh, goyang: jari.laju }, m.t); if (h === 'colek') { m.colek = .22; m.dicolek = m.t; riak(k, .8); bunyi.air(); getar(20); } m.colek = Math.max(0, (m.colek || 0) - dt);
      kata(m.t < (m.dini || 0) ? 'Terlalu cepat, ikannya kabur' : !ajar ? '' : m.t - (m.dicolek ?? -9) < 1.6 ? 'Tunggu sampai ditelan…' : 'Dekatkan umpan ke bayangan ikan');
      if (h === 'telan') { k.ikan = W.kena.ikan; jari.usap = ''; fase(k, 'sambar', ajar ? 3 : 1.45 - k.ikan.tenaga * .3); getar([60, 40, 90]); bunyi.air(); nada(880, { l: .16, v: .16 }); riak(k, 1.3); } else if (jari.ambil('bawah') && m.t > .4 && m.t - (m.dicolek ?? -9) < 1.2) { W.kejut(m.s, k.jauh, 1.6); m.dini = m.t + 1.6; riak(k, .9); bunyi.air(); } }
    else if (m.fase === 'sambar') { kata('Sentak ke bawah!'); if (jari.ambil('bawah')) { m.l = lawan(k.ikan, Math.max(3.2, k.jauh)); m.sisi = 0; fase(k, 'lawan'); ukur.hidden = false; bunyi.air(); } else if (m.t > m.sisa) tamat(k, false, 'Umpannya habis dimakan'); }
    else { const l = m.l, lompat = l.lonjak, h = l.tick(Math.min(dt, .05), Math.max(0, jari.y), jari.x); W.tik(dt, null); if (l.lonjak && !lompat) { m.lompat = 0; getar(40); bunyi.air(); riak(k, 1.2, k.px, k.pz); }
      if (m.lompat !== undefined) m.lompat += dt; m.sisi += ((l.sisi * (.6 + l.lonjak * 1.3) + jari.x * .6) * Math.min(1, l.jauh / 4) - m.sisi) * Math.min(1, dt * 2.4); m.s *= Math.exp(-dt * .5);
      ukur.style.setProperty('--n', Math.min(1.08, l.tegang)); ukur.className = l.tegang > .86 ? 'bahaya' : ''; kata(l.tegang > .86 ? 'Ulur!' : ajar ? l.lonjak ? `Ikannya lari ke ${l.sisi > 0 ? 'kanan, geser ke kiri' : 'kiri, geser ke kanan'}` : 'Tarik jorannya ke bawah' : '');
      if ((m.bunyi = (m.bunyi || 0) - dt) < 0) { if (l.tegang > .86) { nada(300 + l.tegang * 260, { l: .07, v: .09, t: 'triangle' }); m.bunyi = .11; } else if (jari.y > .15) { nada(1500, { l: .02, v: .025, t: 'square' }); m.bunyi = .16 - jari.y * .08; } }
      if (h === 'dapat') { getar([40, 30, 40]); tamat(k, true); } else if (h) { getar(160); bunyi.gagal?.(); tamat(k, false, h === 'putus' ? 'Senarnya putus!' : 'Yah, ikannya lepas'); } }
  }
  /* joran melengkung ke arah tarikan ikan; hanya bagian di atas gagang yang ditekuk */
  const arahT = new T.Vector3(), balik = new T.Quaternion();
  function lengkung(k, x, y, z, teg) {
    if (!k.joranGeo) { k.joranGeo = geo.joran.clone(); k.joranP = geo.joran.attributes.position; } if (alat.geometry !== k.joranGeo) alat.geometry = k.joranGeo;
    alat.updateWorldMatrix(true, false); const u = k.ujung.set(0, -2.1, 0).applyMatrix4(alat.matrixWorld); arahT.set(x - u.x, y - u.y, z - u.z).normalize().applyQuaternion(alat.getWorldQuaternion(balik).invert()); arahT.y = 0; const L = arahT.length() || 1, b = teg * .75 * Math.min(1, L * 1.4) / L, p = k.joranGeo.attributes.position, q = k.joranP;
    for (let i = 0; i < q.count; i++) { const t = Math.max(0, (-q.getY(i) - .35) / 1.75), w = t * t * b; p.setXYZ(i, q.getX(i) + arahT.x * w, q.getY(i) + w * w * .35, q.getZ(i) + arahT.z * w); } p.needsUpdate = true; u.set(arahT.x * b, -2.1 + b * b * .35, arahT.z * b).applyMatrix4(alat.matrixWorld);
  }
  /* pelampung, tali, riak air, bayangan ikan, dan ikan yang melawan */
  function kail(k, dt) {
    const m = k.m, f = m?.fase, u = k.ujung; for (const q of k.riak) { q.material.opacity = Math.max(0, q.material.opacity - dt * .55); q.scale.setScalar(q.scale.x + dt * 1.1); }
    k.kawan?.m.forEach((b, i) => { const q = k.kawan.a[i]; b.visible = !!q && q !== k.kawan.kena && !!m; if (!b.visible) return; const [x, z] = diAir(q.s, q.j); b.position.set(x, K.air + .015, z); b.scale.setScalar(besar(q.ikan) * 1.05); b.rotation.y = K.arah() - q.s - q.h + Math.sin(waktu * (3 + q.v * 9) + i) * .16; });
    k.f.visible = k.tali.visible = !!f; if (!f || namaAlat !== 'joran' || !alat) { k.hiu.visible = false; return; }
    let x = k.fx, y = K.air + Math.sin(waktu * 2.2) * .025, z = k.fz; k.hiu.visible = false;
    if (f === 'tunggu' && m.colek > 0) y -= .1; if (f === 'sambar') { y -= .18; x += Math.sin(waktu * 21) * .1; if ((k.colek = (k.colek || 0) - dt) < 0) { k.colek = .3; riak(k, 1); } }
    if (f === 'lawan') { const l = m.l, a = K.arah(), n = m.lompat / .75, loncat = n >= 0 && n < 1 && k.ikan.tenaga > .2; [x, z] = diAir(m.s, l.jauh); x -= Math.cos(a) * m.sisi; z += Math.sin(a) * m.sisi; y = K.air - .09 + (loncat ? Math.sin(n * Math.PI) * (.35 + k.ikan.tenaga * .75) : 0);
      k.hiu.visible = true; k.hiu.scale.setScalar(besar(k.ikan)); k.hiu.position.set(x, y, z); k.hiu.rotation.set(0, a + Math.PI / 2 * -l.sisi + Math.sin(waktu * 12) * .3, 0); k.hiu.rotateX(loncat ? 1.2 - n * 2.6 : Math.PI / 2 + Math.sin(waktu * 15) * .12); if (loncat && n + dt / .75 >= 1) { riak(k, 1.4, x, z); bunyi.air(); } if ((k.colek = (k.colek || 0) - dt) < 0) { k.colek = l.lonjak ? .22 : .5; riak(k, .7 + l.lonjak * .4, x, z); } }
    lengkung(k, x, y, z, f === 'lawan' ? Math.min(1, m.l.tegang) : f === 'sambar' ? .5 : .05 + Math.min(.2, jari.laju * .08));
    if (f === 'siap') { x = u.x + Math.sin(waktu * 1.7) * .05; y = u.y - .55; z = u.z; } else if (f === 'terbang') { const n = Math.min(1, m.t / (.35 + m.kuat * .55)); m.awal ||= [u.x, u.y, u.z]; x = m.awal[0] + (k.fx - m.awal[0]) * n; z = m.awal[2] + (k.fz - m.awal[2]) * n; y = m.awal[1] * (1 - n) + K.air * n + Math.sin(n * Math.PI) * (.9 + m.kuat * 1.5); } else m.awal = null;
    k.px = x; k.pz = z; k.f.visible = f !== 'lawan'; k.f.position.set(x, y, z); const p = k.tali.geometry.attributes.position, kendur = f === 'siap' ? 0 : f === 'lawan' ? Math.max(.02, .5 - m.l.tegang * .8) : f === 'sambar' ? .1 : .4 - Math.max(0, jari.y) * .3; for (let i = 0; i < 9; i++) { const n = i / 8; p.setXYZ(i, u.x + (x - u.x) * n, u.y + (y + .2 - u.y) * n - Math.sin(n * Math.PI) * kendur, u.z + (z - u.z) * n); } p.needsUpdate = true;
  }
  const riak = (k, o, x = k.fx, z = k.fz) => { const m = k.riak[k.ir = (k.ir || 0) ^ 1]; m.position.set(x, K.air + .03, z); m.scale.setScalar(.15); m.material.opacity = o * .7; };
  /* selama memancing seluruh layar menggerakkan joran */
  const sentuh = { turun(e) { if (!kini?.m) return !!kini?.q.kail; jari.turun(e); return true; }, geser(e) { if (jari.id === null || e.pointerId !== jari.id) return false; jari.geser(e); return true; }, lepas(e) { jari.lepas(e); } };
  return { sentuh, uji: () => ({ m: kini?.m, ikan: kini?.ikan, jari, kawan: kini?.kawan?.a, jauh: kini?.jauh, P: P()?.kendali }), kerjakan, singgah, tik, tutup, get aktif() { return !!kini; }, get maju() { return kini?.q.kail ? 3.3 : kini?.tengah || 0; }, bantuan: () => bantuan.map(b => b.w) };
}
// ---------- melamar ----------
const UMUM = [
  ['Kenapa kamu ingin bekerja di sini?', 'Saya ingin belajar dan membantu warga.'],
  ['Kalau datang terlambat, apa yang kamu lakukan?', 'Memberi kabar, minta maaf, lalu mengganti waktunya.'],
  ['Ada pelanggan yang marah. Apa sikapmu?', 'Mendengarkan dengan tenang, lalu mencari jalan keluar.'],
  ['Kamu menemukan dompet pelanggan. Apa yang kamu lakukan?', 'Menyimpannya dan mengembalikan ke pemiliknya.'],
  ['Rekan kerjamu kewalahan. Apa yang kamu lakukan?', 'Membantunya setelah tugas saya beres.'],
];
const KHUSUS = {
  kasir: ['Belanja Rp13.000 dibayar Rp20.000. Berapa kembaliannya?', 'Rp7.000'], masakan: ['Sebelum memasak, apa yang dilakukan lebih dulu?', 'Mencuci tangan dan bahan.'], kantor: ['Data warga harus diketik…', 'Teliti dan dijaga kerahasiaannya.'], paket: ['Penerima paket tidak ada di rumah. Apa yang kamu lakukan?', 'Menghubunginya, lalu menitipkan bila diizinkan.'], keliling: ['Gorengan jualanmu jatuh. Apa yang kamu lakukan?', 'Membuangnya dan tidak menjualnya.'],
  angkot: ['Kapan sopir harus berhenti?', 'Saat lampu merah dan saat penumpang turun.'], ojek: ['Apa yang wajib dipakai penumpang ojek?', 'Helm.'], kargo: ['Bagaimana menata barang di kendaraan?', 'Yang berat di bawah dan diikat.'], bangun: ['Apa yang dipakai supaya tembok lurus?', 'Benang dan waterpas.'], jahit: ['Sebelum memotong kain, apa yang dilakukan?', 'Mengukur dulu.'], montir: ['Apa yang diperiksa kalau motor tidak mau hidup?', 'Bensin, busi, dan aki.'],
  posyandu: ['Apa yang dicatat di posyandu?', 'Berat dan tinggi badan balita.'], ajar: ['Muridmu belum paham. Apa yang kamu lakukan?', 'Menjelaskan lagi dengan cara lain.'], ronda: ['Kamu melihat orang mencurigakan. Apa yang kamu lakukan?', 'Menyapa, lalu memberi tahu warga.'],
  setrika: ['Baju sutra disetrika dengan suhu…', 'Rendah.'], kemas: ['Barang pecah belah dikemas dengan…', 'Bantalan yang tebal.'], live: ['Penonton bertanya kekurangan barang. Kamu…', 'Menjawab jujur.'], servis: ['Sebelum memperbaiki ponsel, apa yang dilakukan?', 'Mematikannya dan mengamankan data.'], isibensin: ['Apa yang dilarang di SPBU?', 'Merokok.'], dongeng: ['Supaya anak-anak betah mendengar, kamu…', 'Memakai suara dan gerak yang lucu.'],
};
const acak = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/* percakapan yang berjalan sendiri: 't' ucapan lawan bicara, 'j' ucapan pemain, lalu tanggapan */
export const wawancara = id => [...acak(UMUM).slice(0, 2), KHUSUS[id]].map(([t, j]) => ({ t, j, r: pilih(['Jawaban yang bagus.', 'Baik, saya suka itu.', 'Tepat sekali.']), ok: 1 }));
