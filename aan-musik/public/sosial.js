// Layar sosial: feed, jelajah, profil, halaman lagu, notifikasi, dan pemutar.
import { A, minta, masuk, keluar, unggah, alamat, segarkanAku } from './api.js';
import { GENRE } from './logika.js';
import { BAWAAN, WARNA } from './pola.js';
import * as X from './mesin.js';
let K, $, $$, esc, ik; // alat bersama dari app.js
const audio = new Audio(); audio.preload = 'auto';
let kini = null, ingatan = new Map(), jenisFeed = 'untukmu', genre = '', cari = '', no = 0;

const acakan = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const warna = s => WARNA[acakan(s) % 8];
// Sampul bawaan: susunan bidang warna yang tetap untuk tiap lagu
export function sampulPolos(s) {
  const h = acakan(s), w = [0, 3, 5].map(i => WARNA[(h + i) % 8]), b = [(h >>> 3) % 40 + 20, (h >>> 7) % 40 + 25, (h >>> 11) % 40 + 20, (h >>> 15) % 40 + 15, (h >>> 19) % 40 + 25];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${w[0]}"/><circle cx="${h % 60 + 20}" cy="${(h >>> 5) % 40 + 24}" r="${(h >>> 9) % 14 + 22}" fill="${w[1]}"/>${b.map((t, i) => `<rect x="${i * 20}" y="${100 - t}" width="20" height="${t}" fill="${i % 2 ? w[2] : '#141416'}"/>`).join('')}</svg>`;
}
const gambarBerkas = v => `<img data-img="${esc(v)}" alt="">`;
export const isiGambar = el => $$('[data-img]', el).forEach(async i => { try { i.src = await alamat(i.dataset.img); } catch { i.remove(); } });
export const foto = u => `<span class="foto" style="background:${warna(u.nama)}">${u.foto ? gambarBerkas(u.foto) : esc(u.tampil[0].toUpperCase())}</span>`;
const sampul = p => p.sampul ? gambarBerkas(p.sampul) : sampulPolos(p.id);
const waktu = t => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'baru saja' : d < 60 ? Math.floor(d) + ' menit' : d < 1440 ? Math.floor(d / 60) + ' jam' : d < 10080 ? Math.floor(d / 1440) + ' hari' : new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const mnt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const proyekBawaan = new Map(), ambilBawaan = k => { if (!proyekBawaan.has(k)) proyekBawaan.set(k, BAWAAN[k]()); return proyekBawaan.get(k); };
function lengkapi(p) { // lagu bawaan: gelombangnya dihitung dari susunan not
  if (p.bawaan && BAWAAN[p.bawaan] && !p.puncak.length) {
    const y = ambilBawaan(p.bawaan), akhir = X.akhirLagu(y); p.dur = akhir * 60 / y.bpm; p.bpm = y.bpm;
    p.puncak = Array.from({ length: 80 }, (_, i) => { const b = i / 80 * akhir, n = y.tracks.filter(t => t.clips.some(c => c.start <= b && c.start + c.len > b)).length; return Math.min(1, .16 + n * .15 + (acakan(p.id + i) % 100) / 400); });
  }
  ingatan.set(p.id, p); return p;
}

// ---------- pemutar ----------
const urlBawaan = new Map();
async function putar(pid, dari) {
  const p = ingatan.get(pid); if (!p) return;
  if (kini?.id === pid && audio.src) { if (dari != null) { audio.currentTime = dari * (audio.duration || p.dur); audio.play().catch(() => {}); } else audio.paused ? audio.play().catch(() => {}) : audio.pause(); return tandai(); }
  audio.pause(); audio.removeAttribute('src'); kini = p; p.muat = true; gambarMini(); tandai();
  try {
    let u; if (p.bawaan) { if (!urlBawaan.has(p.bawaan)) urlBawaan.set(p.bawaan, URL.createObjectURL(X.wav(await X.render(ambilBawaan(p.bawaan))))); u = urlBawaan.get(p.bawaan); } else u = await alamat(p.audio);
    p.muat = false; if (kini !== p || K.diStudio()) return tandai(); audio.src = u;
    if (dari) audio.addEventListener('loadedmetadata', () => audio.currentTime = dari * audio.duration, { once: true });
    await audio.play(); minta('POST', `post/${pid}/putar`).then(d => { p.putar = d.putar; $$(`[data-putaran="${CSS.escape(pid)}"]`).forEach(e => e.textContent = d.putar); }).catch(() => {});
    if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: p.judul, artist: p.oleh.tampil });
  } catch (e) { p.muat = false; if (kini === p) K.kabar(e.name === 'NotAllowedError' ? 'Ketuk putar sekali lagi untuk mulai.' : 'Lagunya gagal diputar.'); }
  tandai();
}
for (const e of ['play', 'pause', 'ended']) audio.addEventListener(e, () => K && tandai());
audio.addEventListener('ended', () => { const d = $$('.post').map(x => x.dataset.post), n = d[d.indexOf(kini?.id) + 1]; if (n) putar(n); });
audio.addEventListener('timeupdate', () => {
  if (!kini) return; const x = audio.currentTime / (audio.duration || kini.dur || 1), m = $('#mini .maju'); if (m) m.style.width = x * 100 + '%';
  $$(`[data-gel="${CSS.escape(kini.id)}"]`).forEach(g => [...g.children].forEach((i, n, s) => i.classList.toggle('l', n / s.length < x))); $$(`[data-dur="${CSS.escape(kini.id)}"]`).forEach(e => e.textContent = `${mnt(audio.currentTime)} / ${mnt(kini.dur)}`);
});
const ikonPutar = pid => kini?.id === pid && (kini.muat || (!audio.paused && !audio.ended)) ? (kini.muat ? 'jam' : 'jeda') : 'main';
function tandai() { $$('[data-putar]').forEach(b => { const i = ikonPutar(b.dataset.putar); b.innerHTML = b.closest('#mini') ? ik(i) : `<span>${ik(i)}</span>`; b.setAttribute('aria-label', i === 'jeda' ? 'Jeda' : i === 'jam' ? 'Menyiapkan' : 'Putar'); }); }
function gambarMini() {
  const m = $('#mini'); if (!m) return; m.hidden = !kini; if (!kini) return;
  m.innerHTML = `<span class="sampul">${sampul(kini)}</span><button class="t" data-ke="lagu-${esc(kini.id)}"><b>${esc(kini.judul)}</b><span class="kecil">${esc(kini.oleh.tampil)}</span></button><button class="ib" data-putar="${esc(kini.id)}">${ik('main')}</button><button class="ib" id="mini-x" aria-label="Tutup pemutar">${ik('x')}</button><i class="maju"></i>`;
  isiGambar(m); $('#mini-x').onclick = () => { audio.pause(); audio.removeAttribute('src'); kini = null; gambarMini(); tandai(); };
}

// ---------- potongan ----------
const kartuPost = p => {
  lengkapi(p); const i = esc(p.id);
  return `<article class="post" data-post="${i}"><div class="siapa"><button data-ke="u-${esc(p.oleh.nama)}">${foto(p.oleh)}<span><b>${esc(p.oleh.tampil)}</b><span class="kecil">${p.bawaan ? 'Lagu bawaan aplikasi' : `@${esc(p.oleh.nama)} · ${waktu(p.dibuat)}`}</span></span></button>${p.bolehHapus ? `<button class="ib" data-hapus="${i}" aria-label="Hapus lagu ${esc(p.judul)}">${ik('hapus')}</button>` : ''}</div>
    ${p.ket ? `<p class="ket">${esc(p.ket)}</p>` : ''}${p.dari ? `<p class="kecil" style="margin-top:6px">Fork dari ${p.dari.id ? `<button data-ke="lagu-${esc(p.dari.id)}" style="text-decoration:underline">${esc(p.dari.judul)}</button> oleh @${esc(p.dari.oleh)}` : esc(p.dari.judul)}</p>` : ''}
    <div class="kartu"><div class="sampul">${sampul(p)}<button data-putar="${i}" aria-label="Putar"><span>${ik(ikonPutar(p.id))}</span></button></div><div><button class="jd" data-ke="lagu-${i}">${esc(p.judul)}</button><div class="gel" data-gel="${i}">${(p.puncak.length ? p.puncak : [.1]).map(v => `<i style="height:${Math.max(6, v * 100)}%"></i>`).join('')}</div><div class="bw"><span>${esc(p.genre)}${p.bpm ? ` · ${p.bpm} BPM` : ''}</span><span data-dur="${i}">${mnt(p.dur)}</span></div></div></div>
    <div class="aks"><button data-suka="${i}" aria-pressed="${p.disukai}" aria-label="Suka">${ik('hati')}<span>${p.suka}</span></button><button data-ke="lagu-${i}" aria-label="Komentar">${ik('komen')}<span>${p.komentar}</span></button>${p.fork ? `<button data-fork="${i}">${ik('garpu')}<span>Fork${p.forks ? ' ' + p.forks : ''}</span></button>` : ''}<button data-bagi="${i}" aria-label="Bagikan">${ik('bagikan')}</button></div></article>`;
};
const tombolIkut = u => u.saya ? '' : `<button class="garis-pil" data-ikut="${esc(u.nama)}" aria-pressed="${u.diikuti}">${u.diikuti ? 'Mengikuti' : 'Ikuti'}</button>`;
const barisOrang = u => `<div class="siapa" style="padding:6px 0"><button data-ke="u-${esc(u.nama)}">${foto(u)}<span><b>${esc(u.tampil)}</b><span class="kecil">@${esc(u.nama)} · ${u.pengikut} pengikut</span></span></button>${tombolIkut(u)}</div>`;
const kosong = (t, tombol = '') => `<div class="kosong"><p>${t}</p>${tombol}</div>`;

// ---------- halaman ----------
async function daftarPost(el, q, bilaKosong, orang) {
  const isi = async mulai => {
    const d = await minta('GET', 'feed?' + new URLSearchParams({ ...q, mulai }));
    const h = (orang && !mulai && d.orang.length ? `<h2>Orang</h2>${d.orang.map(barisOrang).join('')}` : '') + d.posts.map(kartuPost).join('');
    if (!mulai) el.innerHTML = h || bilaKosong; else { $('#lagi', el)?.remove(); el.insertAdjacentHTML('beforeend', h); }
    if (d.lagi) { el.insertAdjacentHTML('beforeend', '<div class="kosong" id="lagi" style="padding:20px"><button class="tb">Muat lagi</button></div>'); $('#lagi button', el).onclick = () => isi(mulai + 20).catch(gagal); } isiGambar(el);
  };
  await isi(0);
}
const HAL = {
  async feed(el) {
    const n = A.aku?.notif, m = A.aku?.pesan;
    el.innerHTML = `<div class="tabs" role="tablist"><button role="tab" data-f="mengikuti" aria-selected="${jenisFeed === 'mengikuti'}">Mengikuti</button><button role="tab" data-f="untukmu" aria-selected="${jenisFeed === 'untukmu'}">Untukmu</button><button class="ib" data-ke="pesan" aria-label="Pesan${m ? `, ${m} baru` : ''}">${ik('surat')}<span class="titik-baru" data-jml="pesan" ${m ? '' : 'hidden'}>${m}</span></button><button class="ib" data-ke="notif" aria-label="Notifikasi${n ? `, ${n} baru` : ''}">${ik('lonceng')}<span class="titik-baru" data-jml="notif" ${n ? '' : 'hidden'}>${n}</span></button></div><div id="daftar"></div>`;
    $$('[data-f]', el).forEach(b => b.onclick = () => { jenisFeed = b.dataset.f; gambar(); });
    if (jenisFeed === 'mengikuti' && !A.aku) { $('#daftar').innerHTML = kosong('Masuk untuk melihat lagu dari orang yang kamu ikuti.', '<button class="tb utama" data-masuk>Masuk atau daftar</button>'); return; }
    await daftarPost($('#daftar'), { jenis: jenisFeed === 'mengikuti' ? 'mengikuti' : 'populer' }, kosong('Belum ada lagu dari orang yang kamu ikuti.', '<button class="tb" data-ke="jelajah">Cari musisi</button>'));
  },
  async jelajah(el) {
    el.innerHTML = `<header class="kepala-hal"><h1>Jelajah</h1></header><input type="text" id="cari" placeholder="Cari lagu atau musisi" aria-label="Cari" autocomplete="off"><div class="genre">${GENRE.map((g, i) => `<button data-genre="${g}" aria-pressed="${g === genre}" style="background:${WARNA[i % 8]}">${g}</button>`).join('')}</div><h2 id="jd"></h2><div id="daftar"></div>`;
    const c = $('#cari'); c.value = cari; let tm, urut = 0;
    const muat = async () => { const u = ++urut, d = document.createElement('div'); $('#jd').textContent = cari ? 'Hasil pencarian' : genre || 'Terbaru'; $('.genre', el).hidden = !!cari; try { await daftarPost(d, { jenis: 'baru', genre: cari ? '' : genre, q: cari }, kosong(cari ? 'Tidak ada yang cocok.' : 'Belum ada lagu di genre ini.'), true); if (u === urut) { $('#daftar')?.replaceChildren(...d.childNodes); tandai(); } } catch (e) { gagal(e); } };
    c.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { cari = c.value.trim(); muat(); }, 250); };
    $$('[data-genre]', el).forEach(b => b.onclick = () => { genre = genre === b.dataset.genre ? '' : b.dataset.genre; $$('[data-genre]', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.genre === genre)); muat(); }); await muat();
  },
  pustaka: el => K.pustaka(el),
  async notif(el) {
    if (!A.aku) { el.innerHTML = kosong('Masuk untuk melihat notifikasi.', '<button class="tb utama" data-masuk>Masuk atau daftar</button>'); return; }
    const { notif } = await minta('GET', 'notif'), T = { suka: 'menyukai', komentar: 'mengomentari', fork: 'membuat fork', ikut: 'mulai mengikutimu' }; A.aku.notif = 0;
    el.innerHTML = `<header class="kepala-hal"><h1>Notifikasi</h1></header>${notif.filter(n => n.oleh).map(n => `<div class="siapa" style="padding:6px 0"><button data-ke="${n.post ? 'lagu-' + esc(n.post) : 'u-' + esc(n.oleh.nama)}">${foto(n.oleh)}<span><b>${esc(n.oleh.tampil)}</b> ${T[n.jenis]} ${n.judul ? esc(n.judul) : ''}<span class="kecil" style="display:block">${waktu(n.dibuat)}</span></span></button></div>`).join('') || kosong('Belum ada notifikasi.')}`;
  },
  async pesan(el, nama) {
    if (A.lokal) { el.innerHTML = kosong('Pesan butuh versi yang terpasang di server.'); return; }
    if (!A.aku) { el.innerHTML = kosong('Masuk untuk mengirim pesan.', '<button class="tb utama" data-masuk>Masuk atau daftar</button>'); return; }
    return nama ? obrolan(el, nama) : kotakPesan(el);
  },
  async profil(el) {
    if (A.aku) return HAL.orang(el, A.aku.nama);
    el.innerHTML = kosong('Buat akun untuk menerbitkan lagu, mengikuti musisi, dan berkomentar.', '<button class="tb utama" data-masuk>Masuk atau daftar</button>');
  },
  async orang(el, nama) {
    const { profil: u, posts } = await minta('GET', 'profil/' + encodeURIComponent(nama));
    el.innerHTML = `<div class="profil">${foto(u)}<div><h1>${esc(u.tampil)}</h1><p class="kecil">@${esc(u.nama)}</p></div></div>${u.bio ? `<p style="padding-bottom:12px;overflow-wrap:anywhere">${esc(u.bio)}</p>` : ''}<div class="angka"><span><b>${u.lagu}</b> lagu</span><span><b>${u.pengikut}</b> pengikut</span><span><b>${u.mengikuti}</b> mengikuti</span></div>
      <div style="display:flex;gap:8px">${u.saya ? `<button class="tb" id="p-edit">Edit profil</button>${A.lokal ? '' : '<button class="tb" id="p-keluar">Keluar</button>'}` : `${tombolIkut(u)}${u.resmi || A.lokal ? '' : `<button class="tb" data-ke="pesan-${esc(u.nama)}">${ik('surat')}Pesan</button>`}`}</div>${posts.map(kartuPost).join('') || kosong(u.saya ? 'Kamu belum menerbitkan lagu.' : 'Belum ada lagu.', u.saya ? '<button class="tb utama" data-baru>Buat lagu</button>' : '')}`;
    if (u.saya) { $('#p-edit').onclick = () => editProfil(u); if ($('#p-keluar')) $('#p-keluar').onclick = async () => { try { await keluar(); buka('feed'); K.kabar('Kamu sudah keluar.'); } catch (e) { gagal(e); } }; }
  },
  async lagu(el, pid) {
    const { post, komentar } = await minta('GET', 'post/' + encodeURIComponent(pid));
    el.innerHTML = `<header class="kepala-hal" style="padding-bottom:0"><button class="ib" id="ke-blk" aria-label="Kembali" style="margin-left:-12px">${ik('kembali')}</button><span class="kecil"><span data-putaran="${esc(pid)}">${post.putar}</span> kali diputar</span></header>${kartuPost(post)}${post.lirik ? `<h2 style="margin-top:18px">Lirik</h2><div class="lirik">${esc(post.lirik)}</div>` : ''}<h2 style="margin-top:18px">Komentar</h2>
      <form class="tulis"><input type="text" id="k-isi" maxlength="500" placeholder="${A.aku ? 'Tulis komentar' : 'Masuk untuk berkomentar'}" aria-label="Komentar" autocomplete="off"><button class="tb utama">Kirim</button></form>${komentar.filter(k => k.oleh).map(k => `<div class="komen">${foto(k.oleh)}<div><b>${esc(k.oleh.tampil)}</b> <span class="kecil">${waktu(k.dibuat)}</span><p>${esc(k.isi)}</p></div>${k.bolehHapus ? `<button class="ib" data-hk="${esc(k.id)}" aria-label="Hapus komentar">${ik('hapus')}</button>` : ''}</div>`).join('') || '<p class="kecil">Jadilah yang pertama berkomentar.</p>'}`;
    $('#ke-blk').onclick = () => history.length > 1 ? history.back() : buka('feed');
    $('.tulis', el).onsubmit = async e => { e.preventDefault(); const isi = $('#k-isi').value.trim(); if (!A.aku) return lembarMasuk(); if (!isi) return; try { await minta('POST', `post/${encodeURIComponent(pid)}/komentar`, { isi }); gambar(); } catch (x) { gagal(x); } };
    $$('[data-hk]', el).forEach(b => b.onclick = async () => { try { await minta('DELETE', 'komentar/' + b.dataset.hk); gambar(); } catch (x) { gagal(x); } });
  },
};
// ---------- pesan pribadi ----------
async function kotakPesan(el) {
  const isi = async () => {
    const { undangan, obrolan } = await minta('GET', 'pesan'), h = JSON.stringify([undangan, obrolan]); if (el.dataset.h === h) return; el.dataset.h = h;
    el.innerHTML = `<header class="kepala-hal"><h1>Pesan</h1></header>${undangan.map(k => `<div class="siapa" style="padding:8px 0"><button data-ke="u-${esc(k.oleh.nama)}">${foto(k.oleh)}<span><b>${esc(k.oleh.tampil)}</b><span class="kecil">mengajakmu menggarap “${esc(k.nama)}”</span></span></button><button class="tb" data-tk="${esc(k.id)}">Tolak</button><button class="tb utama" data-tr="${esc(k.id)}">Terima</button></div>`).join('')}
      ${obrolan.map(o => `<div class="siapa obrol" style="padding:8px 0"><button data-ke="pesan-${esc(o.orang.nama)}">${foto(o.orang)}<span><b>${esc(o.orang.tampil)}</b><span class="kecil" style="display:block">${o.saya ? 'Kamu: ' : ''}${esc(o.isi)}</span></span></button><span class="kecil">${waktu(o.t)}</span>${o.baru ? `<span class="titik-baru">${o.baru}</span>` : ''}</div>`).join('') || (undangan.length ? '' : kosong('Belum ada pesan. Buka profil musisi lain, lalu ketuk Pesan.', '<button class="tb" data-ke="jelajah">Cari musisi</button>'))}`; isiGambar(el);
    $$('[data-tr]', el).forEach(b => b.onclick = async () => { b.disabled = true; try { await minta('POST', `kolab/${b.dataset.tr}/terima`); await segarkanAku(); await K.bukaKolab(b.dataset.tr); } catch (x) { b.disabled = false; gagal(x); } });
    $$('[data-tk]', el).forEach(b => b.onclick = async () => { try { await minta('DELETE', `kolab/${b.dataset.tk}/anggota/${encodeURIComponent(A.aku.nama)}`); await segarkanAku(); await isi(); } catch (x) { gagal(x); } });
  }; await isi(); ulangi(el, isi, 5000);
}
// Ulangi selama halamannya masih terbuka
function ulangi(el, f, ms) { setTimeout(async () => { if (!el.isConnected) return; if (!document.hidden) await f().catch(() => {}); ulangi(el, f, ms); }, ms); }
async function obrolan(el, nama) {
  const j = 'pesan/' + encodeURIComponent(nama), d = await minta('GET', j), semua = d.pesan; let dibaca = d.dibaca, blokir = d.diblokir, awal = semua.length < 60; const akhir = () => semua.at(-1)?.id || 0;
  el.innerHTML = `<div class="obrolan"><header class="kepala-hal siapa" style="padding-bottom:8px"><button data-ke="u-${esc(d.orang.nama)}">${foto(d.orang)}<span><b>${esc(d.orang.tampil)}</b><span class="kecil">@${esc(d.orang.nama)}</span></span></button><button class="tb" id="o-blok"></button></header><div class="isi" aria-live="polite"></div><form class="tulis"><input type="text" id="o-isi" maxlength="2000" placeholder="Tulis pesan" aria-label="Pesan" autocomplete="off"><button class="tb utama">Kirim</button></form></div>`;
  const kotak = $('.isi', el), gulir = $('#isi'), lagu = location.origin + location.pathname + '#lagu-', teks = t => esc(t).split(esc(lagu)).map((x, i) => i ? x.replace(/^[\w-]+/, v => `<button data-ke="lagu-${v}">Buka lagu</button>`) : x).join('');
  const tulis = () => { let hari = ''; const sy = semua.filter(p => p.saya).at(-1); kotak.innerHTML = (awal ? '' : '<button class="tb hari" id="o-lama">Pesan sebelumnya</button>') + (semua.map(p => { const h = new Date(p.t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }), s = h === hari ? '' : `<span class="kecil hari">${h}</span>`; hari = h; return `${s}<div class="gb ${p.saya ? 'saya' : ''}">${teks(p.isi)}</div>`; }).join('') || `<p class="kecil" style="text-align:center">Mulai obrolan dengan ${esc(d.orang.tampil)}.</p>`) + (sy && sy === semua.at(-1) && dibaca >= sy.id ? '<span class="kecil dibaca">Dibaca</span>' : '');
    if ($('#o-lama')) $('#o-lama').onclick = async () => { try { const l = (await minta('GET', `${j}?sebelum=${semua[0].id}`)).pesan, t = gulir.scrollHeight; awal = l.length < 60; semua.unshift(...l); tulis(); gulir.scrollTop += gulir.scrollHeight - t; } catch (x) { gagal(x); } };
    $('#o-blok').textContent = blokir ? 'Buka blokir' : 'Blokir'; $$('.tulis *', el).forEach(x => x.disabled = blokir); }, bawah = () => gulir.scrollTop = gulir.scrollHeight;
  const muat = async () => { const n = await minta('GET', `${j}?sejak=${akhir()}`), baru = n.pesan.filter(p => p.id > akhir()), dekat = gulir.scrollHeight - gulir.scrollTop - gulir.clientHeight < 120; if (!baru.length && n.dibaca === dibaca) return; semua.push(...baru); dibaca = n.dibaca; tulis(); if (dekat) bawah(); };
  $('.tulis', el).onsubmit = async e => { e.preventDefault(); const i = $('#o-isi'), isi = i.value.trim(); if (!isi) return; i.value = ''; try { await minta('POST', j, { isi }); await muat(); bawah(); } catch (x) { if (!i.value) i.value = isi; gagal(x); } };
  $('#o-blok').onclick = async () => { try { blokir = (await minta('POST', 'tolak/' + encodeURIComponent(d.orang.nama), { tolak: !blokir })).diblokir; tulis(); K.kabar(blokir ? 'Diblokir. Kalian tidak bisa saling berkirim pesan.' : 'Blokir dibuka.'); } catch (x) { gagal(x); } };
  tulis(); requestAnimationFrame(bawah); segarkanAku().catch(() => {}); ulangi(el, muat, 3000);
}
export const gagal = e => { if (e.status === 401 && !A.lokal && A.aku) { A.aku = null; } if (e.status === 401) lembarMasuk(); else { K.kabar(e.status !== undefined ? e.message : 'Ada yang gagal. Coba lagi.'); if (e.status === undefined) console.error(e); } };

const TAB = [['feed', 'rumah', 'Beranda'], ['jelajah', 'cari', 'Jelajah'], ['+', 'tambah', 'Buat'], ['pustaka', 'pustaka', 'Pustaka'], ['profil', 'orang', 'Profil']];
export async function gambar() {
  if (K.diStudio()) return; const h = decodeURIComponent(location.hash.slice(1)) || 'feed', [nama, arg] = h.startsWith('u-') ? ['orang', h.slice(2)] : h.startsWith('lagu-') ? ['lagu', h.slice(5)] : h.startsWith('pesan-') ? ['pesan', h.slice(6)] : [Object.hasOwn(HAL, h) && !['orang', 'lagu'].includes(h) ? h : 'feed'], n = ++no;
  if (!$('.luar')) { K.app.innerHTML = `<div class="luar"><main id="isi"></main><div id="mini" hidden></div><nav class="bawah" aria-label="Menu utama"><div class="merek">Aan Musik</div>${TAB.map(([k, i, t]) => `<button ${k === '+' ? 'class="plus" data-baru aria-label="Buat lagu"' : `data-ke="${k}"`}><span>${ik(i)}</span><span>${t}</span></button>`).join('')}</nav></div>`; gambarMini(); }
  $$('.bawah [data-ke]').forEach(b => { const s = b.dataset.ke === nama || (nama === 'orang' && b.dataset.ke === 'profil' && arg === A.aku?.nama); s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const el = document.createElement('div'); el.className = 'hal'; const tempat = $('#isi'), sama = tempat.dataset.h === h, y = tempat.scrollTop; tempat.dataset.h = h; tempat.replaceChildren(el); if (!sama) tempat.scrollTop = 0;
  try { await HAL[nama](el, arg); } catch (e) { if (n !== no) return; el.innerHTML = kosong(e.status !== undefined ? esc(e.message) : 'Halaman ini gagal dimuat.', '<button class="tb" data-ulang>Coba lagi</button>'); if (e.status === undefined) console.error(e); }
  if (n !== no) return; isiGambar(el); tandai(); if (sama) tempat.scrollTop = y;
}
export function buka(h) { if ((location.hash.slice(1) || 'feed') === h) gambar(); else location.hash = h; }
export function masukStudio() { audio.pause(); no++; }

// ---------- akun ----------
export function lembarMasuk(lanjut) {
  let daftar = A.lokal || true;
  const isi = () => {
    K.bukaLembar(A.lokal ? 'Pilih nama pengguna' : daftar ? 'Buat akun' : 'Masuk', `<form id="f-akun" class="bid" style="grid-template-columns:minmax(0,1fr)"><label>Nama pengguna<input type="text" id="a-nama2" name="username" maxlength="20" autocapitalize="none" autocomplete="username" required></label>${A.lokal ? '' : `<label>Kata sandi<input type="password" id="a-sandi" name="password" minlength="${daftar ? 8 : 1}" autocomplete="${daftar ? 'new-password' : 'current-password'}" required></label>`}
      <p class="kecil">${A.lokal ? 'Pratinjau ini berjalan tanpa server. Profil dan lagumu hanya ada di perangkat ini.' : daftar ? 'Nama 3 sampai 20 huruf kecil, angka, atau garis bawah. Kata sandi minimal 8 karakter.' : ''}</p><div class="kaki">${A.lokal ? '' : `<button type="button" class="tb" id="a-ganti">${daftar ? 'Sudah punya akun' : 'Buat akun baru'}</button>`}<button class="tb utama">${A.lokal ? 'Lanjut' : daftar ? 'Daftar' : 'Masuk'}</button></div></form>`);
    if ($('#a-ganti')) $('#a-ganti').onclick = () => { daftar = !daftar; isi(); };
    $('#f-akun').onsubmit = async e => { e.preventDefault(); const b = $('.utama', e.target); b.disabled = true; try { await masuk(daftar, $('#a-nama2').value.trim().toLowerCase(), $('#a-sandi')?.value); K.lembar.close(); K.kabar(`Halo, ${A.aku.tampil}.`); if (lanjut) lanjut(); else gambar(); } catch (x) { b.disabled = false; K.kabar(x.status !== undefined ? x.message : 'Gagal. Coba lagi.'); } };
  }; isi();
}
let terima;
export function pilihGambar(sisi, f) { terima = { sisi, f }; $('#pilih-gambar').click(); }
async function olahGambar(e) {
  const f = e.target.files[0], t = terima; e.target.value = ''; if (!f || !t) return;
  try { const b = await createImageBitmap(f), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = t.sisi; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.sisi, t.sisi); g.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, t.sisi, t.sisi); t.f(await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), s); } catch { K.kabar('Gambar ini tidak bisa dibuka. Coba JPG atau PNG.'); }
}
function editProfil(u) {
  let baru = null;
  K.bukaLembar('Edit profil', `<div class="terbit"><button id="t-sampul" class="sampul" aria-label="Ganti foto"></button><div><label>Nama tampilan<input type="text" id="e-tampil" maxlength="40"></label><label>Bio<textarea id="e-bio" rows="3" maxlength="200"></textarea></label></div></div><div class="kaki"><button class="tb utama" id="e-ok">Simpan</button></div>`);
  $('#e-tampil').value = u.tampil; $('#e-bio').value = u.bio; const s = $('#t-sampul'); s.innerHTML = (u.foto ? gambarBerkas(u.foto) : '') + '<span>Ganti foto</span>'; s.style.background = warna(u.nama); isiGambar(s);
  s.onclick = () => pilihGambar(256, b => { baru = b; s.innerHTML = `<img src="${URL.createObjectURL(b)}" alt=""><span>Ganti foto</span>`; });
  $('#e-ok').onclick = async e => { e.target.disabled = true; try { await minta('PATCH', 'aku', { tampil: $('#e-tampil').value, bio: $('#e-bio').value, foto: baru ? await unggah(baru) : u.foto }); await segarkanAku(); K.lembar.close(); gambar(); } catch (x) { e.target.disabled = false; gagal(x); } };
}

// ---------- ketukan ----------
async function klik(e) {
  if (K.diStudio()) return; const b = e.target.closest('button,[data-gel]'); if (!b) return; const d = b.dataset;
  if (d.ke) return buka(d.ke); if ('baru' in d) return K.lembarBaru(); if ('masuk' in d) return lembarMasuk(); if ('ulang' in d) return gambar();
  if (d.putar) return putar(d.putar); if (d.gel) { const r = b.getBoundingClientRect(); return putar(d.gel, (e.clientX - r.left) / r.width); }
  if (d.fork) return K.forkLagu(ingatan.get(d.fork));
  try {
    if (d.suka) { if (!A.aku) return lembarMasuk(); const h = await minta('POST', `post/${encodeURIComponent(d.suka)}/suka`); b.setAttribute('aria-pressed', h.disukai); $('span', b).textContent = h.suka; }
    if (d.ikut) { if (!A.aku) return lembarMasuk(); const h = await minta('POST', `profil/${encodeURIComponent(d.ikut)}/ikut`); b.setAttribute('aria-pressed', h.diikuti); b.textContent = h.diikuti ? 'Mengikuti' : 'Ikuti'; }
    if (d.bagi) { const u = location.href.split('#')[0] + '#lagu-' + d.bagi, p = ingatan.get(d.bagi); if (A.lokal) return K.kabar('Berbagi link butuh versi yang terpasang di server.'); if (navigator.share) await navigator.share({ title: p.judul, url: u }).catch(() => {}); else { await navigator.clipboard.writeText(u); K.kabar('Link lagu disalin.'); } }
    if (d.hapus) { const p = ingatan.get(d.hapus); K.bukaLembar('Hapus lagu ini?', `<p>“${esc(p.judul)}” akan hilang dari feed beserta suka dan komentarnya. Proyek di Pustaka tidak ikut terhapus.</p><div class="kaki"><button class="tb" data-tutup>Batal</button><button class="tb bahaya" id="h-ya">Hapus lagu</button></div>`); $('#h-ya').onclick = async () => { try { await minta('DELETE', 'post/' + encodeURIComponent(p.id)); K.lembar.close(); if (kini?.id === p.id) { audio.pause(); kini = null; gambarMini(); } location.hash.startsWith('#lagu-') ? buka('profil') : gambar(); } catch (x) { gagal(x); } }; }
  } catch (x) { gagal(x); }
}
export function mulai(alat) {
  K = alat; ({ $, $$, esc, ik } = K); K.app.addEventListener('click', klik); $('#pilih-gambar').onchange = olahGambar;
  addEventListener('hashchange', async () => { if (location.hash === '#studio') { if (!K.diStudio() && !await K.proyekTerakhir()) buka('pustaka'); return; } if (K.diStudio()) { const h = location.hash.slice(1); await K.keluarStudio(h || 'feed'); } else gambar(); });
}
// Jumlah pesan dan notifikasi baru
setInterval(async () => { if (!K || A.lokal || !A.aku || document.hidden || K.diStudio()) return; try { await segarkanAku(); for (const e of $$('[data-jml]')) { const n = A.aku?.[e.dataset.jml] || 0; e.textContent = n; e.hidden = !n; } } catch { /* coba lagi nanti */ } }, 20000);
export async function awal() { if (location.hash === '#studio' && await K.proyekTerakhir()) return; if (location.hash === '#studio') history.replaceState(null, '', '#feed'); await gambar(); }
