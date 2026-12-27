import * as X from './mesin.js';
import { KIT, ALAT, BARIS, bunyiNada } from './suara.js';
import * as Sos from './sosial.js';
import * as Api from './api.js';
import { GENRE } from './logika.js';
import { mp3 } from './mp3.js';
import { KUNCI, WARNA, LOOP, PAKET, BAWAAN, PRESET, buatProyek, id, buatTrack, klipDrum, klipNada, rapikan } from './pola.js';
import { TANGGA, TANGGA_NADA, GAYA, deteksi } from './nada.js';
import { KELOMPOK } from './efek.js';
import { suruh } from './tukang.js';
import { kerasKlip, ruasKlip } from './klip.js';
import * as Olah from './olah.js';
import { EFEK_SUARA, KELOMPOK_ALAT } from './aset.js';
import * as Alat from './alat.js';
import * as Kolab from './kolab.js';
import { gabung, tuang } from './gabung.js';
import { GENRE_IDE, SUASANA, buatIde } from './ide.js';
import { catatan, periksa, sampulBesar, zip } from './rilis.js';
import { adaMidi, padMidi, sambungMidi, sudahIzin } from './midi.js';
import * as D from './simpan.js';
import { barisLirik, pasangWaktu, tanpaWaktu } from './lirik.js';
const { M } = X;

const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const GAMBAR = {
  kembali: 'M15 5l-7 7 7 7', urung: 'M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-4', ulang: 'M16 5l4 4-4 4M20 9H10a6 6 0 000 12h4', main: 'M7 4.5v15l12-7.5z', jeda: 'M8 5v14M16 5v14', awal: 'M6 5v14M19 5L9 12l10 7z',
  metro: 'M9 3h6l4 18H5zM12 15l6-9M7 15h10', putaran: 'M4 12V9a3 3 0 013-3h12M16 3l3 3-3 3M20 12v3a3 3 0 01-3 3H5M8 21l-3-3 3-3', tambah: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', mik: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
  drum: 'M4 9c0 3 16 3 16 0S4 6 4 9v8c0 3 16 3 16 0V9M3 3l7 5M21 3l-7 5', synth: 'M3 5h18v14H3zM9 5v14M15 5v14M7.500 5v7h3V5M13.500 5v7h3V5', pad: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', loop: 'M12 3v11M12 3l7 2v4l-7-2M12 17a3.500 3 0 11-7 0 3.500 3 0 017 0', impor: 'M12 15V4M8 8l4-4 4 4M4 15v5h16v-5', unduh: 'M12 4v11M8 11l4 4 4-4M4 15v5h16v-5',
  bagi: 'M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4', salin: 'M9 9h11v11H9zM15 9V4H4v11h5', hapus: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', nada: 'M3 15c3 0 3-8 6-8s3 10 6 10 3-6 6-6', titik: 'M12 5h.01M12 12h.01M12 19h.01', besar: 'M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4M8.500 11h5M11 8.500v5', kecil: 'M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4M8.500 11h5', turun: 'M6 9l6 6 6-6', naik: 'M6 15l6-6 6 6', gitar: 'M20 4l-6 6M18 3l3 3M14 9c-2-2-5-1-6 1s-4 1-5 4 1 7 4 7 3-2 4-4 4-1 4-4c0-2 0-3-1-4zM10 14h.01', sampler: 'M4 4h16v16H4zM8 14v-3M11 16V8M14 15v-5M17 13v-2', looper: 'M12 4a8 8 0 108 8M12 4l3-2M12 4l3 3M12 12h.01', tuner: 'M4 17a9 9 0 0116 0M12 17l4-7M12 17h.01', lirik: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5', jam: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2', master: 'M5 4v16M12 4v16M19 4v16M3 9h4M10 15h4M17 7h4', kirim: 'M12 19V5M6 11l6-6 6 6',
  bersih: 'M4 20l9-9M13 11l3-3 4 4-3 3zM6 4v4M4 6h4M18 3v3M16.500 4.500h3', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4', geser: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', timbang: 'M12 4v16M5 20h14M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z',
  tempo: 'M12 5a8 8 0 108 8M12 13l4-5M10 2h4M12 2v3', kabel: 'M8 3v5M16 3v5M6 8h12v4a6 6 0 01-12 0zM12 18v3', otomatis: 'M3 18l6-9 5 5 7-9M9 9h.01M14 14h.01',
  surat: 'M3 6h18v13H3zM3 7l9 7 9-7', grup: 'M9 5a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM2 20c0-8 14-8 14 0M16 5.500a3.500 3.500 0 010 6.500M18 14.500c3 .8 4 3 4 5.500', bohlam: 'M9 18h6M10 21h4M8 15c-6-5-2-12 4-12s10 7 4 12v0H8z', roket: 'M12 3c5 3 6 9 4 14H8C6 12 7 6 12 3zM12 9v2M8 13l-4 4v3l4-3M16 13l4 4v3l-4-3',
  pisah: 'M12 3v18M3 10v4M6 7v10M9 9v6M15 8v8M18 5v14M21 10v4',
  rumah: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', cari: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', pustaka: 'M4 4v16M9 4v16M14 5l5 14', orang: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-9 16-9 16 0', hati: 'M12 20C2 13 4 5 8.500 5 11 5 12 8 12 8s1-3 3.500-3C20 5 22 13 12 20z', komen: 'M4 5h16v11H10l-5 4v-4H4z', garpu: 'M7 4v6c0 3 10 2 10 5v5M17 4v5c0 2-3 3-5 3M7 4h.01M17 4h.01M17 20h.01', bagikan: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8', lonceng: 'M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4', edit: 'M4 20l1-4L16 5l3 3L8 19z',
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${GAMBAR[n]}"/></svg>`;
const ikTrack = t => ik(t.type === 'audio' ? 'mik' : t.inst === 'sampler' ? 'sampler' : t.inst === 'gitar' ? 'gitar' : t.type);
const app = $('#app'), lembar = $('#lembar');

let P = null, pilTrack = null, pilKlip = null, tab = 'main', panelTutup = false, zoom = +(ingat('zoom') || 26), undo = [], redo = [], cap = '', panjangNot = .5, oktaf = 4, tersimpan = true;
function ingat(k, v) { try { if (v === undefined) return localStorage.getItem('aan-musik:' + k); localStorage.setItem('aan-musik:' + k, v); } catch { return null; } }
const track = () => P.tracks.find(t => t.id === pilTrack);
const cariKlip = kid => { for (const t of P.tracks) { const c = t.clips.find(c => c.id === kid); if (c) return [t, c]; } return []; };
const klip = () => cariKlip(pilKlip)[1];

let kabarT;
function kabar(t) { const k = $('#kabar'); k.textContent = t; k.className = 'ada'; clearTimeout(kabarT); kabarT = setTimeout(() => k.className = '', 3200); }

// ---------- simpan dan urungkan ----------
let simpanT;
const potret = () => { const { ubah, ...x } = P; return JSON.stringify(x); };
function simpanNanti() { tersimpan = false; clearTimeout(simpanT); simpanT = setTimeout(simpanKini, 500); }
async function simpanKini() {
  clearTimeout(simpanT); if (!P || tersimpan) return;
  tersimpan = true; P.ubah = Date.now();
  try { await D.simpanProyek(P); } catch { tersimpan = false; kabar('Gagal menyimpan. Penyimpanan perangkat mungkin penuh.'); }
}
addEventListener('pagehide', simpanKini);
document.addEventListener('visibilitychange', () => document.hidden && simpanKini());

// Panggil setelah setiap perubahan selesai
function catatUbah({ papan = true, panel = true } = {}) {
  const s = potret(); if (s === cap) return;
  undo.push(cap); if (undo.length > 80) undo.shift(); redo = []; cap = s;
  simpanNanti(); X.segarkan(); if (papan) gambarPapan(); if (panel) gambarPanel(); tombolUndo();
}
function mundur(dari, ke) {
  if (!dari.length || M.rekam) return;
  ke.push(cap); cap = dari.pop(); P = JSON.parse(cap); M.proyek = P;
  if (!track()) pilTrack = P.tracks[0]?.id; if (!klip()) pilKlip = null;
  if (M.loop && M.loop[1] <= M.loop[0]) M.loop = null;
  simpanNanti(); X.segarkan(); $('#nama').value = P.name; gambarPapan(); gambarPanel(); tombolUndo(); tulisTempo();
}
const tombolUndo = () => { $('#tb-undo').disabled = !undo.length; $('#tb-redo').disabled = !redo.length; };

// ---------- pustaka dan lagu baru ----------
async function keluarStudio(tujuan = 'pustaka') {
  if (M.rekam) await berhentiRekam();
  X.berhenti(); X.tutupMik(); await Kolab.tuntas(); Kolab.putus(); await simpanKini(); const p = P; if (p) await D.tambahRevisi(p, potret()).catch(() => {});
  P = null; M.proyek = null; Sos.buka(tujuan);
}
const miniLagu = p => {
  const akhir = X.akhirLagu(p) || 1, h = 100 / Math.max(4, p.tracks.length);
  return p.tracks.map((t, i) => t.clips.map(c => `<i style="left:${c.start / akhir * 100}%;width:calc(${X.panjangKlip(p, c) / akhir * 100}% - 1px);top:calc(${i * h}% + 1px);height:calc(${h}% - 2px);background:${t.color}"></i>`).join('')).join('');
};
async function pustaka(el) {
  const semua = await D.semuaProyek(), luar = Api.A.aku && !Api.A.lokal ? (await Api.minta('GET', 'kolab').catch(() => ({ kolab: [] }))).kolab.filter(k => !semua.some(p => p.kolab === k.id)) : [];
  el.innerHTML = `<header class="kepala-hal"><h1>Pustaka</h1><button class="tb" id="b-impor">${ik('impor')}Buka .aan</button></header>
    <input type="text" id="cari-proyek" placeholder="Cari proyek" aria-label="Cari proyek" ${semua.length > 4 ? '' : 'hidden'}>
    ${luar.length ? `<h2>Kolaborasi</h2>${luar.map(k => `<div class="loop"><div><b>${esc(k.nama)}</b><span class="kecil">${k.orang} orang</span></div><button class="tb" data-kb="${esc(k.id)}">Buka</button></div>`).join('')}<h2 style="margin-top:18px">Proyekmu</h2>` : ''}
    ${semua.length ? `<ul class="proyek">${semua.map(p => `<li data-n="${esc(p.name.toLowerCase())}"><button class="buka" data-buka="${esc(p.id)}"><span class="mini">${miniLagu(p)}</span><span><b>${esc(p.name)}</b><span class="kecil">${p.kolab ? 'Kolaborasi · ' : ''}${p.tracks.length} track · ${p.bpm} BPM · ${new Date(p.ubah).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span></span></button><button class="ib" data-menu="${esc(p.id)}" aria-label="Pilihan untuk ${esc(p.name)}">${ik('titik')}</button></li>`).join('')}</ul>` : `<div class="kosong"><p>Proyekmu akan muncul di sini.</p><button class="tb utama" id="b-baru">${ik('tambah')}Buat lagu pertama</button></div>`}
    <p class="kecil">Proyek tersimpan di perangkat ini. Unduh file .aan untuk cadangan.</p>`;
  $$('[data-kb]', el).forEach(b => b.onclick = () => bukaKolab(b.dataset.kb));
  $$('[data-buka]', el).forEach(b => b.onclick = async () => studio(await D.ambilProyek(b.dataset.buka)));
  $$('[data-menu]', el).forEach(b => b.onclick = () => menuLagu(semua.find(p => p.id === b.dataset.menu)));
  $('#b-impor').onclick = () => $('#pilih-lagu').click(); if ($('#b-baru')) $('#b-baru').onclick = lembarBaru;
  $('#cari-proyek').oninput = e => $$('.proyek li', el).forEach(l => l.hidden = !l.dataset.n.includes(e.target.value.trim().toLowerCase()));
}
const SUMBER = [['mik', 'Suara / mik', '#e5263a', ['audio', '']], ['gitar', 'Gitar / bas', '#e8772e', ['audio', '', 'Gitar']], ['synth', 'Instrumen', '#2f7de1', ['synth', 'piano']], ['drum', 'Mesin drum', '#8b5cf0', ['drum', 'pop']], ['sampler', 'Sampler', '#0f9d8a', ['drum', 'sampler']], ['looper', 'Looper', '#c9378f', 'looper'], ['loop', 'Loop', '#a37a00', 'loop'], ['impor', 'Impor audio', '#5a6472', 'impor']];
const petakSumber = () => `<div class="sumber">${SUMBER.map(([i, n, w], k) => `<button data-sumber="${k}"><span style="background:${w}">${ik(i)}</span>${n}</button>`).join('')}</div>`;
function pasangSumber(siapkan) {
  $$('[data-sumber]', lembar).forEach(b => b.onclick = async () => {
    const [, , , a] = SUMBER[b.dataset.sumber]; lembar.close(); await siapkan();
    if (a === 'looper') lembarLooper(); else if (a === 'loop') lembarLoop(); else if (a === 'impor') $('#pilih-audio').click();
    else { const t = tambahTrack(a[0], a[1]); if (a[2]) { t.name = a[2]; t.fx = { ...X.FX0, comp: .3, reverb: .1 }; catatUbah(); } if (a[1] === 'piano') lembarInstrumen(t); }
  });
}
function lembarBaru() {
  bukaLembar('Buat lagu baru', `<p class="kecil">Mau mulai dari apa?</p>${petakSumber()}<h3>Alat bantu</h3><div class="pilihan"><button id="b-pisah">${ik('pisah')}<span>Pisah lagu<br><span class="kecil">Vokal, drum, bas, gitar, piano</span></span></button><button id="b-akor">${ik('gitar')}<span>Cari akor lagu<br><span class="kecil">Dari file MP3, dapat akor dan temponya</span></span></button><button id="b-ide">${ik('bohlam')}<span>Buat ide lagu<br><span class="kecil">Pilih genre, dapat 3 ide siap pakai</span></span></button><button id="b-master">${ik('master')}<span>Mastering<br><span class="kecil">Lagu jadi lebih padat dan jernih</span></span></button></div><div class="kaki"><button class="tb" id="b-kosong">Proyek kosong</button></div>`);
  const buat = async () => { const p = buatProyek('Lagu baru'); await D.simpanProyek(p); await studio(p); };
  pasangSumber(buat); $('#b-pisah').onclick = Alat.pisahFile; $('#b-akor').onclick = Olah.akorFile; $('#b-ide').onclick = lembarIde; $('#b-master').onclick = Alat.masteringFile; $('#b-kosong').onclick = async () => { lembar.close(); await buat(); };
}
// Hasil mastering atau pemisah vokal → track audio. klip: potongan asal di studio, dibisukan supaya tidak dobel
async function taruhLagu(nama, isi, klip) {
  try {
    if (!P) { const p = buatProyek(nama); await D.simpanProyek(p); await studio(p); }
    const p = P, asal = klip && p.tracks.find(t => t.clips.some(c => c.id === klip.id)), start = klip ? klip.start : 0, baru = [];
    for (const [n, b] of isi) { const buf = await D.simpanAudio(b); baru.push([n, { id: id(), start, buf, name: `${nama} ${n.toLowerCase()}`.slice(0, 40), off: 0, dur: b.duration, gain: klip?.gain ?? 1, ...(klip && { fi: klip.fi, fo: klip.fo, balik: klip.balik }) }]); }
    if (P !== p) return;
    for (const [n, c] of baru) { const t = buatTrack('audio', '', { name: n, color: warnaBaru(), clips: [c] }); if (asal) Object.assign(t, { vol: asal.vol, pan: asal.pan, fx: { ...asal.fx } }); p.tracks.splice(asal ? p.tracks.indexOf(asal) + 1 + baru.findIndex(x => x[1] === c) : p.tracks.length, 0, t); if (!pilKlip || c === baru[0][1]) { pilTrack = t.id; pilKlip = c.id; } }
    if (asal) { if (asal.clips.length === 1) asal.mute = true; else asal.clips.find(c => c.id === klip.id).gain = 0; }
    tab = 'main'; catatUbah(); tampakkan(); kabar(asal ? `Jadi ${isi.length} track. Klip aslinya dibisukan.` : isi.length > 1 ? `Jadi ${isi.length} track.` : 'Lagunya sudah masuk.');
  } catch { kabar('Gagal menyimpan ke studio. Mungkin memori perangkat penuh.'); }
}
async function forkLagu(post) {
  kabar('Menyiapkan proyeknya…');
  try {
    const p = post.bawaan ? BAWAAN[post.bawaan]() : await D.bukaBungkus(await Api.teksBerkas(post.proyek), X.siap(), rapikan);
    p.name = post.judul.slice(0, 50) + ' (fork)'; p.dari = post.id; await D.simpanProyek(p); await studio(p); kabar('Proyek ini salinanmu. Ubah sesukamu.');
  } catch (e) { kabar(e.status ? e.message : 'Proyeknya gagal dibuka.'); }
}
function menuLagu(p) {
  bukaLembar(p.name, `<div class="pilihan"><button id="m-salin">${ik('salin')}Duplikat</button><button id="m-hapus">${ik('hapus')}Hapus lagu</button></div>`);
  $('#m-salin').onclick = async () => { await D.simpanProyek({ ...structuredClone(p), kolab: undefined, id: id(), name: (p.name + ' (salinan)').slice(0, 60), ubah: Date.now() }); lembar.close(); Sos.gambar(); };
  $('#m-hapus').onclick = () => {
    bukaLembar('Hapus lagu ini?', `<p>“${esc(p.name)}” dan rekamannya akan hilang dari perangkat ini dan tidak bisa dikembalikan.</p><div class="kaki"><button class="tb" data-tutup>Batal</button><button class="tb bahaya" id="m-ya">Hapus lagu</button></div>`);
    $('#m-ya').onclick = async () => { await D.hapusProyek(p.id); await D.hapusUmum('rev:' + p.id); if (p.kolab) await D.hapusUmum('kolab:' + p.kolab); lembar.close(); Sos.gambar(); };
  };
}
$('#pilih-lagu').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const p = await D.bukaBungkus(await f.text(), X.siap(), rapikan); await D.simpanProyek(p); studio(p); } catch { kabar('File ini bukan lagu Aan Musik yang bisa dibuka.'); }
};

// ---------- lembar ----------
function bukaLembar(judul, isi) {
  lembar.innerHTML = `<h2 id="judul-lembar">${esc(judul)}</h2><button class="ib x" data-tutup aria-label="Tutup">${ik('x')}</button>${isi}`;
  $$('[data-tutup]', lembar).forEach(b => b.onclick = () => lembar.close());
  if (!lembar.open) lembar.showModal();
}
lembar.addEventListener('click', e => { if (e.target === lembar) { const r = lembar.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) lembar.close(); } });
lembar.addEventListener('close', () => { X.hentikanCoba(); hentikanIde(); });

// ---------- studio ----------
async function studio(p) {
  Sos.masukStudio(); if (location.hash !== '#studio') history.pushState(null, '', '#studio');
  P = p; M.proyek = p; M.posisi = 0; M.loop = null; undo = []; redo = []; cap = potret(); tersimpan = true; ingat('buka', p.id);
  pilTrack = p.tracks[0]?.id; pilKlip = null; tab = 'main'; panelTutup = innerHeight < 480;
  app.innerHTML = `<main class="studio">
    <div class="atas-studio"><button class="ib" id="tb-kembali" aria-label="Ke daftar lagu">${ik('kembali')}</button><input type="text" id="nama" aria-label="Nama lagu" maxlength="60" autocomplete="off">
      <button class="ib" id="tb-undo" aria-label="Urungkan">${ik('urung')}</button><button class="ib" id="tb-redo" aria-label="Ulangi">${ik('ulang')}</button><button class="ib" id="tb-kolab" aria-label="Kolaborasi" hidden>${ik('grup')}<span class="titik-baru"></span></button><button class="ib" id="tb-menu" aria-label="Alat lain">${ik('titik')}</button><button class="tb utama" id="tb-terbit">Terbitkan</button></div>
    <div class="tengah"><div id="gulir"><div id="papan"></div></div><div id="aksi" class="aksi" hidden></div></div>
    <div class="transport"><button class="ib" id="tb-awal" aria-label="Ke awal">${ik('awal')}</button><button class="ib" id="tb-main" aria-label="Putar">${ik('main')}</button><button class="ib" id="tb-rekam" aria-label="Rekam" aria-pressed="false"><i></i></button>
      <div id="waktu"></div><button id="tempo" aria-label="Tempo dan nada dasar"></button><button class="ib" id="tb-metro" aria-label="Metronom" aria-pressed="${M.metro}">${ik('metro')}</button><button class="ib" id="tb-loop" aria-label="Ulangi bagian" aria-pressed="false">${ik('putaran')}</button></div>
    <section class="panel" id="panel" aria-label="Alat track"></section></main>`;
  $('#nama').value = p.name;
  $('#nama').onchange = e => { P.name = e.target.value.trim() || 'Tanpa judul'; e.target.value = P.name; catatUbah({ papan: false, panel: false }); };
  $('#tb-kembali').onclick = () => keluarStudio(); $('#tb-undo').onclick = () => mundur(undo, redo); $('#tb-redo').onclick = () => mundur(redo, undo);
  $('#tb-kolab').onclick = lembarKolab; $('#tb-menu').onclick = menuStudio; $('#tb-terbit').onclick = lembarTerbit; $('#tb-main').onclick = togelMain; $('#tb-rekam').onclick = togelRekam;
  $('#tb-awal').onclick = () => { if (M.rekam) return; X.lompat(0); $('#gulir').scrollLeft = 0; };
  $('#tb-metro').onclick = e => { M.metro = !M.metro; e.currentTarget.setAttribute('aria-pressed', M.metro); };
  $('#tb-loop').onclick = togelLoop; $('#tempo').onclick = lembarTempo;
  tulisTempo(); tombolUndo(); gambarPapan(); gambarPanel();
  try {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, hilang = await D.muatAudio(new O(1, 1, 44100), p);
    if (hilang) kabar(`${hilang} rekaman tidak ditemukan di perangkat ini.`);
  } catch { kabar('Sebagian rekaman gagal dimuat.'); }
  if (P?.id === p.id) { gambarPapan(); if (P.kolab) await Kolab.sambung(P); }
}
const tulisTempo = () => $('#tempo').innerHTML = `${P.bpm}<small>${KUNCI[P.key]}${P.scale === 'minor' ? 'm' : ''}</small>`;

const jumlahBar = () => Math.max(24, Math.ceil(Math.max(X.akhirLagu(P), M.posisi) / 4) + 8);
function gambarPapan() {
  if (!P) return;
  const bar = jumlahBar(), w = bar * 4 * zoom, lebar = zoom * 4, tiap = lebar < 44 ? 4 : 1;
  $('#papan').innerHTML = `
    <div class="garis-bar" style="width:${w}px;background:repeating-linear-gradient(90deg,#2f2f34 0 1px,transparent 1px ${lebar}px)${zoom >= 20 ? `,repeating-linear-gradient(90deg,#1d1d20 0 1px,transparent 1px ${zoom}px)` : ''}"></div>
    <div class="penggaris"><div class="pojok"><button class="ib" id="z-kecil" aria-label="Perkecil">${ik('kecil')}</button><button class="ib" id="z-besar" aria-label="Perbesar">${ik('besar')}</button></div>
      <div id="angka" style="width:${w}px">${Array.from({ length: bar }, (_, i) => i % tiap ? '' : `<span style="left:${i * lebar}px">${i + 1}</span>`).join('')}<div id="pita" hidden><i data-u="0"></i><i data-u="1"></i></div></div></div>
    ${P.tracks.map(t => `<div class="track ${t.id === pilTrack ? 'pilih' : ''} ${X.terdengar(P, t) ? '' : 'diam'}" data-t="${t.id}" style="--w:${t.color}"><div class="kepala">
      <button class="nm" aria-label="Pilih track ${esc(t.name)}">${ikTrack(t)}<span>${esc(t.name)}</span></button><div class="vu"><i></i></div>
      <button class="ms diamkan" aria-pressed="${t.mute}" aria-label="Bisukan ${esc(t.name)}">M</button><button class="ms solo" aria-pressed="${t.solo}" aria-label="Solo ${esc(t.name)}">S</button></div>
      <div class="lajur" style="width:${w}px">${t.clips.map(c => `<div class="klip ${c.id === pilKlip ? 'pilih' : ''}" data-k="${c.id}" style="left:${c.start * zoom}px;width:${Math.max(6, X.panjangKlip(P, c) * zoom - 1)}px"><canvas></canvas><b>${esc(c.buf ? c.name + (c.asli ? ' · ' + (GAYA[t.ap?.gaya]?.nama || 'Nada') : '') : c.hits ? KIT[t.inst].nama : ALAT[t.inst].nama)}</b><div class="tepi ki" data-e="ki"></div><div class="tepi ka" data-e="ka"></div></div>`).join('')}</div></div>`).join('')}
    <div class="tambah-track"><button class="tb" id="t-track">${ik('tambah')}Tambah track</button><button class="tb" id="t-loop">${ik('loop')}Loop</button></div>
    <div id="jarum"></div>`;
  for (const t of P.tracks) for (const c of t.clips) gambarKlip($(`[data-k="${c.id}"] canvas`), t, c);
  $('#z-kecil').onclick = () => aturZoom(zoom / 1.4); $('#z-besar').onclick = () => aturZoom(zoom * 1.4);
  $('#t-track').onclick = lembarTrack; $('#t-loop').onclick = lembarLoop;
  gambarPita(); gambarAksi(); gambarJarum(); gambarHadir();
}
// Gulir papan sampai klip terpilih terlihat
function tampakkan() {
  const g = $('#gulir'), el = $('.klip.pilih'); if (!el) return;
  const x = el.offsetLeft, l = g.clientWidth - $('.pojok').offsetWidth, tr = el.closest('.track'), y = tr.offsetTop;
  if (x < g.scrollLeft || x > g.scrollLeft + l - 60) g.scrollLeft = x - 30;
  if (y - 34 < g.scrollTop) g.scrollTop = y - 34; else if (y + tr.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = y + tr.offsetHeight - g.clientHeight;
}
function aturZoom(z) {
  const g = $('#gulir'), kiri = g.scrollLeft / zoom; zoom = jepit(z, 5, 110); ingat('zoom', zoom); gambarPapan(); g.scrollLeft = kiri * zoom;
}
function gambarKlip(cv, t, c) {
  const pj = X.panjangKlip(P, c), w = jepit(Math.round(pj * zoom * 1.5), 8, 4000), h = 80, g = cv.getContext('2d'); cv.width = w; cv.height = h; g.fillStyle = '#141416cc';
  if (c.buf) {
    const b = X.audioBuf.get(c.buf); if (!b) return;
    const d = b.getChannelData(0), a = c.off * b.sampleRate, n = c.dur * b.sampleRate / w, lgk = Math.max(1, Math.floor(n / 60));
    for (let x = 0; x < w; x++) { let m = 0; const y = c.balik ? w - 1 - x : x; for (let i = Math.floor(a + y * n), e = Math.min(d.length, a + (y + 1) * n); i < e; i += lgk) m = Math.max(m, Math.abs(d[i])); m = Math.min(1, m ** .7 * kerasKlip(c, (x + .5) / w * c.dur)); g.fillRect(x, h / 2 - m * h / 2, 1, Math.max(1, m * h)); }
    return;
  }
  const px = w / pj, asal = -(c.off || 0);
  const ns = c.notes?.map(n => n.n) || [], lo = Math.min(...ns) - 2, hi = Math.max(...ns) + 2;
  for (let k = 0; asal + k * c.pl < pj; k++) {
    const b = asal + k * c.pl;
    if (c.hits) BARIS.forEach((r, i) => (c.hits[r] || []).forEach(s => { if (s * .25 < c.pl) g.fillRect((b + s * .25) * px, i * h / 8 + 1, Math.max(2, .17 * px), h / 8 - 3); }));
    else for (const n of c.notes) if (n.t < c.pl) g.fillRect((b + n.t) * px, (hi - n.n) / (hi - lo) * (h - 8), Math.max(2, n.d * px - 1), Math.max(4, h / (hi - lo) - 1));
    if (k) { g.globalAlpha = .35; g.fillRect(b * px, 0, 2, h); g.globalAlpha = 1; }
  }
}
function gambarPita() {
  const p = $('#pita'); p.hidden = !M.loop; $('#tb-loop').setAttribute('aria-pressed', !!M.loop);
  if (M.loop) { p.style.left = M.loop[0] * zoom + 'px'; p.style.width = (M.loop[1] - M.loop[0]) * zoom + 'px'; }
}
function togelLoop() {
  if (M.loop) M.loop = null;
  else { const c = klip(), b = Math.floor(M.posisi / 4) * 4; M.loop = c ? [Math.floor(c.start), Math.max(Math.floor(c.start) + 1, Math.ceil(c.start + X.panjangKlip(P, c)))] : [b, b + 16]; }
  gambarPita();
}

// ---------- aksi klip ----------
function gambarAksi() {
  const a = $('#aksi'), [t, c] = cariKlip(pilKlip); a.hidden = !c; if (!c) return;
  a.innerHTML = `${c.buf ? `<button data-a="nada" aria-label="Nada otomatis">${ik('nada')}Nada</button><button data-a="tempo">${ik('tempo')}Tempo</button><button data-a="pisah">${ik('pisah')}Pisah</button>` : `<button data-a="edit">${ik('edit')}Edit</button>`}<button data-a="atur">${ik('geser')}Atur</button><button data-a="bagi">${ik('bagi')}Bagi</button><button data-a="salin">${ik('salin')}Duplikat</button><button data-a="hapus">${ik('hapus')}Hapus</button><button data-a="x" aria-label="Batal pilih">${ik('x')}</button>`;
  $$('button', a).forEach(b => b.onclick = () => AKSI[b.dataset.a](t, c));
}
const AKSI = {
  nada() { tab = 'nada'; panelTutup = false; gambarPanel(); },
  tempo(t, c) { if (!M.rekam) Alat.tempoKlip(c, (l, s) => ubahLaju([[t, c, l, s]])); },
  pisah(t, c) { if (!M.rekam) Alat.pisahKlip(c); },
  atur(t, c) { if (!M.rekam) Olah.aturKlip(t, c); },
  x() { pilKlip = null; gambarPapan(); gambarPanel(); },
  edit() { tab = 'edit'; panelTutup = false; gambarPanel(); },
  hapus(t, c) { if (M.rekam) return; t.clips = t.clips.filter(k => k !== c); pilKlip = null; catatUbah(); },
  salin(t, c) { const b = { ...structuredClone(c), id: id(), start: c.start + X.panjangKlip(P, c) }; if (!c.buf) b.start = Math.round(b.start * 4) / 4; t.clips.push(b); pilKlip = b.id; catatUbah(); tampakkan(); },
  bagi(t, c) {
    const pos = M.main ? X.posisiKini() : M.posisi, d = (c.buf ? pos : Math.round(pos * 4) / 4) - c.start;
    if (d < .05 || d > X.panjangKlip(P, c) - .05) return kabar('Geser garis putar ke dalam klip dulu, lalu ketuk Bagi.');
    const b = { ...structuredClone(c), id: id(), start: c.start + d }, s = d * X.detikPerKetuk(P);
    if (c.buf) { const L = X.audioBuf.get(c.buf)?.duration ?? c.off + c.dur; ruasKlip(b, s, 0, L); ruasKlip(c, 0, s - c.dur, L); b.fi = c.fo = undefined; } else { b.off = ((c.off || 0) + d) % c.pl; b.len -= d; c.len = d; }
    t.clips.push(b); pilKlip = b.id; catatUbah();
  },
};
// Ubah tempo/nada klip audio. daftar: [track, klip, laju, semiton]; laju dihitung terhadap rekaman aslinya
async function ubahLaju(daftar, sekalian) {
  const p = P, jadi = new Map(); kabar('Memproses rekaman…');
  try {
    for (const [, c, laju, semi] of daftar) {
      const asal = c.awal || c.asli || c.buf, k = `${asal}:${laju}:${semi}`; if (jadi.has(k) || (laju === 1 && !semi)) continue; const b = X.audioBuf.get(asal); if (!b) continue;
      const y = await suruh('regang', [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i).slice()), b.sampleRate, { laju, semi }), n = X.siap().createBuffer(y.length, y[0].length, b.sampleRate); y.forEach((d, i) => n.copyToChannel(d, i)); jadi.set(k, await D.simpanAudio(n)); if (P?.id !== p.id) return;
    }
  } catch { return kabar('Rekaman ini gagal diproses.'); }
  if (P?.id !== p.id) return; sekalian?.(); const kena = new Set();
  for (const [t0, c0, laju, semi] of daftar) {
    const t = P.tracks.find(x => x.id === t0.id), c = t?.clips.find(x => x.id === c0.id); if (!c) continue; const asal = c.awal || c.asli || c.buf, k = jadi.get(`${asal}:${laju}:${semi}`), polos = laju === 1 && !semi; if (!k && !polos) continue;
    const r = (c.laju || 1) / laju; c.off *= r; c.dur *= r; delete c.asli; c.buf = polos ? asal : k; if (polos) { delete c.awal; delete c.laju; delete c.semi; } else Object.assign(c, { awal: asal, laju, semi }); kena.add(t);
  }
  catatUbah(); kabar('Rekaman sudah disesuaikan.'); for (const t of kena) if (t.ap && (t.ap.gaya !== 'mati' || t.ap.geser)) await terapkanNada(t);
}
// Proses semua rekaman di track sesuai gaya nada otomatis yang dipilih
let kerjaNada = 0;
async function terapkanNada(t) {
  const no = ++kerjaNada, p = P, a = t.ap || { gaya: 'mati', geser: 0 }, mati = a.gaya === 'mati' && !a.geser, jadi = new Map(), klips = t.clips.filter(c => c.buf);
  if (!mati && klips.length) kabar('Memproses nada…');
  try {
    for (const c of klips) {
      const asal = c.asli || c.buf; if (mati || jadi.has(asal)) continue;
      const b = X.audioBuf.get(asal); if (!b) continue; await new Promise(r => setTimeout(r, 40));
      const J = b.numberOfChannels, m = new Float32Array(b.length); for (let i = 0; i < J; i++) b.getChannelData(i).forEach((v, k) => m[k] += v / J);
      const h = await suruh('nada', m, b.sampleRate, { ...a, kunci: a.kunci ?? P.key, tangga: TANGGA_NADA[a.tangga || P.scale][1] }), n = X.siap().createBuffer(1, b.length, b.sampleRate); n.copyToChannel(h, 0);
      if (no !== kerjaNada || P !== p) return; jadi.set(asal, await D.simpanAudio(n));
    }
  } catch { return kabar('Rekaman ini gagal diproses.'); }
  if (no !== kerjaNada || P !== p) return; const kini = P.tracks.find(x => x.id === t.id); if (!kini) return;
  for (const c of kini.clips) { const asal = c.asli || c.buf; if (mati) { if (c.asli) { c.buf = c.asli; delete c.asli; } } else if (jadi.has(asal)) { c.asli = asal; c.buf = jadi.get(asal); } }
  catatUbah(); if (!mati && klips.length) kabar('Nada otomatis dipasang.');
}
function panelNada(isi, t) {
  const a = t.ap ||= { gaya: 'mati', geser: 0 }, g = GAYA[a.gaya], aktif = a.gaya !== 'mati', pct = v => Math.round(v * 100) + '%';
  isi.innerHTML = `<div class="gaya">${Object.entries(GAYA).map(([k, g]) => `<button data-g="${k}" aria-pressed="${k === a.gaya}">${g.nama}</button>`).join('')}</div>
    <div class="efek">${aktif ? `<label>Kekuatan <output>${pct(a.kuat ?? g.kuat)}</output><input type="range" id="ap-kuat" min="0" max="1" step=".05" value="${a.kuat ?? g.kuat}"></label><label>Kecepatan <output>${pct(a.cepat ?? g.cepat)}</output><input type="range" id="ap-cepat" min="0" max="1" step=".05" value="${a.cepat ?? g.cepat}"></label>` : ''}<label>Geser nada <output>${a.geser > 0 ? '+' : ''}${a.geser}</output><input type="range" id="ap-geser" min="-12" max="12" step="1" value="${a.geser}"></label></div>
    ${aktif ? `<div class="bid"><label>Nada dasar<select id="ap-dasar"><option value="">Ikuti lagu (${KUNCI[P.key]})</option>${KUNCI.map((k, i) => `<option value="${i}" ${a.kunci === i ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label>Tangga nada<select id="ap-tangga"><option value="">Ikuti lagu (${P.scale})</option>${Object.entries(TANGGA_NADA).map(([k, [n]]) => `<option value="${k}" ${a.tangga === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="tb" id="ap-cari" style="align-self:end">${ik('cari')}Cari dari rekaman</button></div>` : ''}
    <p class="kecil">${aktif ? 'Kecepatan tinggi terdengar seperti robot, kecepatan rendah terdengar alami. ' : ''}Berlaku untuk semua rekaman di track ini, termasuk yang berikutnya.</p>`;
  const jadi = () => { catatUbah({ papan: false }); terapkanNada(track()); };
  $$('[data-g]', isi).forEach(b => b.onclick = () => { if (M.rekam) return; a.gaya = b.dataset.g; delete a.kuat; delete a.cepat; jadi(); });
  for (const k of ['kuat', 'cepat', 'geser']) { const i = $('#ap-' + k); if (!i) continue; i.oninput = () => $('output', i.parentNode).textContent = k === 'geser' ? (i.value > 0 ? '+' : '') + i.value : pct(+i.value); i.onchange = () => { a[k] = +i.value; jadi(); }; }
  if (!aktif) return;
  $('#ap-dasar').onchange = e => { if (e.target.value === '') delete a.kunci; else a.kunci = +e.target.value; jadi(); }; $('#ap-tangga').onchange = e => { if (e.target.value) a.tangga = e.target.value; else delete a.tangga; jadi(); };
  $('#ap-cari').onclick = async () => {
    const c = t.clips.filter(c => c.buf).sort((x, y) => y.dur - x.dur)[0], b = c && X.audioBuf.get(c.asli || c.buf), p = P; if (!b) return kabar('Rekam atau impor suara dulu di track ini.');
    kabar('Mencari nada dasar…'); const h = await suruh('kunci', b.getChannelData(0).slice(Math.floor(c.off * b.sampleRate), Math.floor((c.off + c.dur) * b.sampleRate)), b.sampleRate).catch(() => null); if (P !== p) return;
    const kini = P.tracks.find(x => x.id === t.id); if (!kini) return; if (!h || h.yakin < .5) return kabar('Nada dasarnya belum jelas. Pilih sendiri, atau coba rekaman yang lebih panjang.');
    Object.assign(kini.ap ||= a, { kunci: h.kunci, tangga: h.tangga }); catatUbah({ papan: false }); await terapkanNada(kini); kabar(`Kemungkinan besar ${KUNCI[h.kunci]} ${h.tangga}. Sudah dipasang.`);
  };
}

// ---------- sentuhan di papan ----------
app.addEventListener('click', e => {
  if (!P) return; const tr = e.target.closest('.track'); if (!tr) return;
  const t = P.tracks.find(x => x.id === tr.dataset.t);
  if (e.target.closest('.diamkan')) { t.mute = !t.mute; return catatUbah({ panel: tab === 'mixer' }); }
  if (e.target.closest('.solo')) { t.solo = !t.solo; return catatUbah({ panel: tab === 'mixer' }); }
  if (e.target.closest('.nm')) { if (pilTrack === t.id && !pilKlip) return lembarAturTrack(t); pilihTrack(t.id); return; }
  if (e.target.closest('.klip')) return;
  if (e.target.closest('.lajur')) { pilihTrack(t.id); if (!M.rekam) X.lompat(jepret((e.clientX - $('.lajur', tr).getBoundingClientRect().left) / zoom)); }
});
const jepret = b => { const s = zoom > 60 ? .25 : zoom > 14 ? 1 : 4; return Math.max(0, Math.round(b / s) * s); };
function pilihTrack(tid, kid = null) {
  if (M.rekam && tid !== pilTrack) return;
  const lama = track()?.type; pilTrack = tid; pilKlip = kid; if (track()?.type !== lama && !['mixer', 'efek'].includes(tab)) tab = 'main';
  gambarPapan(); gambarPanel();
}
let tarik = null;
app.addEventListener('pointerdown', e => {
  if (!P || e.button) return;
  const u = e.target.closest('#pita i');
  if (u) { tarik = { jenis: 'pita', u: +u.dataset.u, x: e.clientX, awal: [...M.loop] }; e.preventDefault(); return; }
  if (e.target.closest('#angka') && !M.rekam) { X.lompat(jepret((e.clientX - $('#angka').getBoundingClientRect().left) / zoom)); return; }
  const el = e.target.closest('.klip'); if (!el || M.rekam) return;
  const [t, c] = cariKlip(el.dataset.k); if (!c) return;
  if (c.id !== pilKlip) {
    if (e.pointerType !== 'mouse') { tarik = { jenis: 'ketuk', x: e.clientX, y: e.clientY, t, c }; return; }
    pilihTrack(t.id, c.id);
  }
  tarik = { jenis: e.target.dataset.e || 'geser', x: e.clientX, y: e.clientY, t, c, asal: structuredClone(c), ptr: e.pointerId };
  e.preventDefault();
});
addEventListener('pointermove', e => {
  if (!tarik) return; const k = tarik, dx = (e.clientX - k.x) / zoom;
  if (k.jenis === 'ketuk') return;
  if (k.jenis === 'pita') { const v = Math.max(0, Math.round(k.awal[k.u] + dx)); if (k.u ? v > M.loop[0] : v < M.loop[1]) M.loop = k.u ? [M.loop[0], v] : [v, M.loop[1]]; return gambarPita(); }
  if (!k.jalan && Math.hypot(e.clientX - k.x, e.clientY - k.y) < 5) return; k.jalan = true;
  const { c, asal } = k, spb = X.detikPerKetuk(P), sn = e.shiftKey ? .01 : zoom > 60 ? .25 : .5, snap = b => Math.round(b / sn) * sn, el = $(`[data-k="${c.id}"]`);
  if (k.jenis === 'geser') {
    c.start = Math.max(0, asal.start + snap(dx));
    const tj = document.elementFromPoint(e.clientX, e.clientY)?.closest('.track'), t2 = tj && P.tracks.find(t => t.id === tj.dataset.t);
    if (t2 && t2 !== k.t && t2.type === k.t.type) { k.t.clips = k.t.clips.filter(x => x !== c); t2.clips.push(c); k.t = t2; pilTrack = t2.id; $('.lajur', tj).append(el); }
  } else if (k.jenis === 'ka') {
    if (c.buf) { Object.assign(c, { off: asal.off, dur: asal.dur }); ruasKlip(c, 0, Math.max(.05 - asal.dur, snap(dx) * spb), X.audioBuf.get(c.buf)?.duration ?? asal.off + asal.dur); } else c.len = Math.max(.5, asal.len + snap(dx));
  } else {
    if (c.buf) { Object.assign(c, { off: asal.off, dur: asal.dur }); const [d] = ruasKlip(c, jepit(snap(dx) * spb, -asal.start * spb, asal.dur - .05), 0, X.audioBuf.get(c.buf)?.duration ?? asal.off + asal.dur); c.start = asal.start + d / spb; }
    else { const d = jepit(snap(dx), -asal.start, asal.len - .5); c.start = asal.start + d; c.len = asal.len - d; c.off = (((asal.off || 0) + d) % c.pl + c.pl) % c.pl; }
  }
  el.style.left = c.start * zoom + 'px'; el.style.width = X.panjangKlip(P, c) * zoom - 1 + 'px'; if (k.jenis !== 'geser') gambarKlip($('canvas', el), k.t, c);
});
addEventListener('pointerup', e => {
  const k = tarik; tarik = null; if (!k) return;
  if (k.jenis === 'ketuk') { if (Math.hypot(e.clientX - k.x, e.clientY - k.y) < 10) pilihTrack(k.t.id, k.c.id); tampakkan(); } else if (k.jalan) catatUbah();
});
addEventListener('pointercancel', () => { const k = tarik; tarik = null; if (k?.jalan) catatUbah(); });

// ---------- lembar tambah track, loop, tempo ----------
const warnaBaru = () => WARNA.find(w => !P.tracks.some(t => t.color === w)) || WARNA[P.tracks.length % 8];
function tambahTrack(type, inst) { const t = buatTrack(type, inst, { color: warnaBaru() }); P.tracks.push(t); pilTrack = t.id; pilKlip = null; tab = 'main'; panelTutup = false; catatUbah(); $(`[data-t="${t.id}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' }); return t; }
function lembarTrack() {
  bukaLembar('Tambah track', petakSumber()); pasangSumber(async () => {});
}
function lembarInstrumen(t) {
  const k = t.type === 'drum' ? KIT : ALAT;
  const tombol = x => `<button data-i="${x}" aria-pressed="${x === t.inst}">${ik(t.type)}${k[x].nama}</button>`;
  bukaLembar('Pilih instrumen', t.type === 'drum' ? `<div class="pilihan">${Object.keys(k).filter(x => x !== 'sampler').map(tombol).join('')}</div>` : Object.entries(KELOMPOK_ALAT).map(([n, isi]) => `<h3>${n}</h3><div class="pilihan">${isi.map(tombol).join('')}</div>`).join(''));
  $$('[data-i]', lembar).forEach(b => b.onclick = () => { const kini = track(); if (kini.name === k[kini.inst].nama) kini.name = k[b.dataset.i].nama; kini.inst = b.dataset.i; lembar.close(); catatUbah(); });
}
let imporKe = null;
$('#pilih-audio').oncancel = () => imporKe = null;
$('#pilih-audio').onchange = async e => {
  const f = e.target.files[0], ke = imporKe; imporKe = null; e.target.value = ''; if (!f || !P) return;
  if (ke) return isiPadFile(ke, f);
  kabar('Membuka audio…');
  try {
    const p = P, buf = await X.siap().decodeAudioData(await f.arrayBuffer()), bid = await D.simpanAudio(buf); if (P !== p) return;
    let t = track(); if (t?.type !== 'audio' || t.clips.length) { t = buatTrack('audio', '', { name: f.name.replace(/\.\w+$/, '').slice(0, 40), color: warnaBaru() }); P.tracks.push(t); }
    const c = { id: id(), start: Math.max(0, Math.round(M.posisi)), buf: bid, name: f.name.replace(/\.\w+$/, '').slice(0, 40), off: 0, dur: buf.duration }; t.clips.push(c); pilTrack = t.id; pilKlip = c.id; tab = 'main'; catatUbah(); tampakkan(); kabar('Audio sudah masuk.');
  } catch { kabar('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); }
};
function lembarLoop() {
  let saring = 'drum', coba = null, tm;
  bukaLembar('Loop siap pakai', `<p class="kecil">Mengikuti tempo dan nada dasar lagumu, dan bisa diedit setelah dimasukkan.</p><div class="pil" style="margin:12px 0">${[['drum', 'Drum'], ['akor', 'Akor dan melodi'], ['bas', 'Bas'], ['efek', 'Efek suara']].map(([k, n]) => `<button data-s="${k}">${n}</button>`).join('')}</div><input type="text" id="l-cari" placeholder="Cari, misalnya koplo atau gitar" aria-label="Cari loop"><div id="l-isi"></div>`);
  let cari = ''; $('#l-cari').oninput = e => { cari = e.target.value.trim().toLowerCase(); isi(); };
  const isi = () => {
    $$('[data-s]', lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.s === saring));
    if (saring === 'efek') return isiEfek(); const kena = l => !cari || `${l.nama} ${(l.type === 'drum' ? KIT : ALAT)[l.inst].nama}`.toLowerCase().includes(cari);
    $('#l-isi').innerHTML = LOOP.map((l, i) => ({ l, i })).filter(({ l }) => saring === (l.type === 'drum' ? 'drum' : l.inst.startsWith('bass') ? 'bas' : 'akor') && kena(l)).map(({ l, i }) => `<div class="loop"><button class="ib" data-coba="${i}" aria-label="${coba === i ? 'Hentikan' : 'Dengar'} ${l.nama}">${ik(coba === i ? 'jeda' : 'main')}</button><div><b>${l.nama}</b><span class="kecil">${(l.type === 'drum' ? KIT : ALAT)[l.inst].nama} · ${l.bar} bar</span></div><button class="tb" data-pakai="${i}">Pakai</button></div>`).join('') || '<p class="kecil" style="padding:16px 0">Tidak ada yang cocok. Coba kata lain, atau pilih kelompok lain di atas.</p>';
    $$('[data-coba]', lembar).forEach(b => b.onclick = () => {
      const i = +b.dataset.coba; clearTimeout(tm); X.hentikanCoba();
      if (coba === i) coba = null; else { if (M.main) X.berhenti(); coba = i; const l = LOOP[i], d = X.cobaLoop(buatTrack(l.type, l.inst, { clips: [l.buat(P, 0)] })); tm = setTimeout(() => { coba = null; if (lembar.open && $('#l-isi')) isi(); }, d * 1000 + 300); }
      isi();
    });
    $$('[data-pakai]', lembar).forEach(b => b.onclick = () => {
      clearTimeout(tm); lembar.close(); const l = LOOP[b.dataset.pakai]; let t = track();
      if (!(t && t.type === l.type && t.inst === l.inst)) { t = P.tracks.find(x => x.type === l.type && x.inst === l.inst); if (!t) { t = buatTrack(l.type, l.inst, { color: warnaBaru() }); P.tracks.push(t); } }
      let s = Math.floor(M.posisi / 4 + .01) * 4; const c = l.buat(P, s);
      while (t.clips.some(k => k.start < s + c.len && k.start + k.len > s)) s += 4; // cari bar kosong berikutnya
      c.start = s; t.clips.push(c); pilTrack = t.id; pilKlip = c.id; tab = 'edit'; catatUbah(); tampakkan(); kabar(`${l.nama} masuk di bar ${s / 4 + 1}. Tarik tepi kanannya untuk memanjangkan.`);
    });
  };
  function isiEfek() {
    let k0 = ''; $('#l-isi').innerHTML = Object.entries(EFEK_SUARA).filter(([, [n, k]]) => !cari || `${n} ${k}`.toLowerCase().includes(cari)).map(([k, [n, kel, d]]) => `${kel === k0 ? '' : `<h3>${k0 = kel}</h3>`}<div class="loop"><button class="ib" data-ce="${k}" aria-label="Dengar ${n}">${ik('main')}</button><div><b>${n}</b><span class="kecil">${String(d).replace('.', ',')} detik</span></div><button class="tb" data-pe="${k}">Pakai</button></div>`).join('') || '<p class="kecil" style="padding:16px 0">Tidak ada yang cocok.</p>';
    $$('[data-ce]', lembar).forEach(b => b.onclick = async () => { X.hentikanCoba(); if (M.main) X.berhenti(); const x = await Olah.bufEfek(b.dataset.ce); if (!b.isConnected) return; X.cobaBuf(x); });
    $$('[data-pe]', lembar).forEach(b => b.onclick = async () => {
      b.disabled = true; const k = b.dataset.pe, [n] = EFEK_SUARA[k], p = P, x = await Olah.bufEfek(k), ada = P.tracks.flatMap(t => t.clips).find(c => c.name === n && c.buf && X.audioBuf.get(c.buf)?.length === x.length), buf = ada?.buf || await D.simpanAudio(x); if (P !== p) return; lembar.close();
      const start = M.posisi, len = x.duration / X.detikPerKetuk(P); let t = P.tracks.find(t => t.type === 'audio' && t.name.startsWith('Efek suara') && !t.clips.some(c => c.start < start + len && c.start + X.panjangKlip(P, c) > start)); if (!t) { t = buatTrack('audio', '', { name: 'Efek suara', color: warnaBaru() }); P.tracks.push(t); }
      const c = { id: id(), start, buf, name: n, off: 0, dur: x.duration, gain: 1 }; t.clips.push(c); pilTrack = t.id; pilKlip = c.id; tab = 'main'; catatUbah(); tampakkan(); kabar(`${n} masuk di garis putar.`);
    });
  }
  $$('[data-s]', lembar).forEach(b => b.onclick = () => { clearTimeout(tm); X.hentikanCoba(); coba = null; saring = b.dataset.s; isi(); }); isi();
}
function lembarTempo() {
  if (M.rekam) return;
  bukaLembar('Tempo dan nada dasar', `<div class="bid"><label>Tempo (BPM)<input type="number" id="bpm" min="40" max="240" inputmode="numeric" value="${P.bpm}"></label><button class="tb" id="ketuk" style="align-self:end">Ketuk iramanya</button></div>
    <div class="bid"><label>Nada dasar<select id="kunci">${KUNCI.map((k, i) => `<option value="${i}" ${i === P.key ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label>Tangga nada<select id="tangga"><option value="mayor">Mayor</option><option value="minor" ${P.scale === 'minor' ? 'selected' : ''}>Minor</option></select></label></div>
    ${P.tracks.some(t => t.clips.some(c => c.notes)) ? '<label class="cek" style="margin-top:12px"><input type="checkbox" id="ikut" checked>Geser juga nada yang sudah ada ke nada dasar baru</label>' : ''}
    ${P.tracks.some(t => t.clips.some(c => c.buf)) ? '<label class="cek"><input type="checkbox" id="ikut-tempo" checked>Sesuaikan juga kecepatan rekaman suara</label>' : ''}
    <div class="kaki"><button class="tb utama" id="t-ok">Simpan</button></div>`);
  let tk = [];
  $('#ketuk').onclick = () => { const n = performance.now(); if (n - tk.at(-1) > 2000) tk = []; tk.push(n); tk = tk.slice(-8); if (tk.length > 2) $('#bpm').value = jepit(Math.round(60000 * (tk.length - 1) / (tk.at(-1) - tk[0])), 40, 240); };
  $('#t-ok').onclick = async () => {
    const main = M.main; if (main) X.berhenti();
    const k = +$('#kunci').value, sk = $('#tangga').value, skLama = P.scale; let g = k - P.key; if (g > 6) g -= 12; if (g < -6) g += 12;
    if ($('#ikut')?.checked && (g || sk !== P.scale)) {
      const a = TANGGA[P.scale], b = TANGGA[sk];
      for (const t of P.tracks) for (const c of t.clips) for (const n of c.notes || []) { const kelas = (((n.n - P.key) % 12) + 12) % 12, i = a.indexOf(kelas); n.n = jepit(n.n + g + (i < 0 ? 0 : b[i] - a[i]), 12, 120); }
    }
    const bpmLama = P.bpm, bpm = jepit(Math.round(+$('#bpm').value) || P.bpm, 40, 240), rekaman = $('#ikut-tempo')?.checked && bpm !== bpmLama ? P.tracks.flatMap(t => t.clips.filter(c => c.buf).map(c => [t, c, jepit((c.laju || 1) * bpm / bpmLama, .25, 4), c.semi || 0])) : []; P.key = k; P.scale = sk; lembar.close();
    if (rekaman.length) { catatUbah(); await ubahLaju(rekaman, () => { P.bpm = bpm; }); } else { P.bpm = bpm; catatUbah(); } if (!P) return; tulisTempo(); if (main) X.putar(); if (g || sk !== skLama) for (const t of P.tracks) if (t.ap && t.ap.gaya !== 'mati' && t.clips.length) terapkanNada(t);
  };
}
function lembarAturTrack(t) {
  bukaLembar('Atur track', `<div class="bid"><label>Nama<input type="text" id="a-nama" maxlength="40" value="${esc(t.name)}"></label></div><h3>Warna</h3><div class="pil" style="margin-top:8px">${WARNA.map(w => `<button data-w="${w}" aria-label="Warna ${w}" aria-pressed="${w === t.color}" style="background:${w};width:44px;padding:0;${w === t.color ? 'box-shadow:inset 0 0 0 4px var(--bg)' : ''}"></button>`).join('')}</div>
    <div class="kaki"><button class="tb bahaya" id="a-hapus">${ik('hapus')}Hapus track</button><button class="tb" id="a-salin">${ik('salin')}Duplikat</button><button class="tb utama" id="a-ok">Simpan</button></div>`);
  let w = t.color; if (M.rekam) $$('#a-hapus,#a-salin').forEach(b => b.disabled = true);
  $$('[data-w]', lembar).forEach(b => b.onclick = () => { w = b.dataset.w; $$('[data-w]', lembar).forEach(x => x.style.boxShadow = x === b ? 'inset 0 0 0 4px var(--bg)' : ''); });
  $('#a-ok').onclick = () => { t.name = $('#a-nama').value.trim() || t.name; t.color = w; lembar.close(); catatUbah(); };
  $('#a-salin').onclick = () => { const b = structuredClone(t); b.id = id(); b.name = (t.name + ' 2').slice(0, 40); b.color = warnaBaru(); b.clips.forEach(c => c.id = id()); P.tracks.splice(P.tracks.indexOf(t) + 1, 0, b); pilTrack = b.id; pilKlip = null; lembar.close(); catatUbah(); };
  $('#a-hapus').onclick = () => { P.tracks = P.tracks.filter(x => x !== t); pilTrack = P.tracks[0]?.id; pilKlip = null; tab = 'main'; lembar.close(); catatUbah(); kabar('Track dihapus. Ketuk Urungkan untuk mengembalikan.'); };
}

// ---------- ekspor ----------
async function unduh(blob, nama) {
  if (window.claude?.use) {
    const d = await window.claude.use('downloads'); if (!d) return kabar('Unduhan tidak tersedia di tampilan ini.');
    try { await d.save({ filename: nama, data: blob }); } catch { return kabar('Unduhan dibatalkan.'); }
  } else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  kabar(nama + ' disimpan.');
}
const namaFile = () => P.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'lagu', lama = d => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
// ---------- ide lagu ----------
let ideAudio = null, idePilih = ['pop', 'ceria'];
function hentikanIde() { if (ideAudio) { ideAudio.pause(); URL.revokeObjectURL(ideAudio.src); ideAudio = null; } $$('[data-id-main]').forEach(b => { b.innerHTML = ik('main'); }); }
function lembarIde() {
  if (P) X.berhenti(); let ide = [];
  const pil = (nama, daftar, i) => `<h3>${nama}</h3><div class="pil bungkus">${Object.entries(daftar).map(([k, v]) => `<button data-ip="${i}:${k}" aria-pressed="${idePilih[i] === k}">${v.nama}</button>`).join('')}</div>`;
  bukaLembar('Ide lagu', `<p class="kecil">Aplikasi menyusun akor, bas, drum, dan melodi baru di perangkatmu. Hasilnya milikmu dan bisa diubah semuanya.</p>${pil('Genre', GENRE_IDE, 0)}${pil('Suasana', SUASANA, 1)}<div id="ide-isi" style="margin-top:14px"></div><div class="kaki"><button class="tb" id="ide-lagi">${ik('putaran')}3 ide lain</button></div>`);
  const buat = () => {
    hentikanIde(); ide = [0, 1, 2].map(() => buatIde(...idePilih)); $('#ide-isi').innerHTML = ide.map((p, i) => `<div class="ide"><button class="ib" data-id-main="${i}" aria-label="Dengar ${esc(p.name)}">${ik('main')}</button><div><b>${esc(p.name)}</b><span class="kecil">${p.bpm} BPM · ${KUNCI[p.key]}${p.scale === 'minor' ? 'm' : ''} · ${p.tracks.slice(1).map(t => t.name.toLowerCase()).slice(0, 4).join(', ')}</span></div><button class="tb utama" data-id-pakai="${i}">Pakai</button></div>`).join('');
    $$('[data-id-main]', lembar).forEach(b => b.onclick = async () => {
      const i = +b.dataset.idMain, p = ide[i], sama = ideAudio?.ke === p; hentikanIde(); if (sama) return; const a = ideAudio = new Audio(); a.ke = p; b.innerHTML = ik('jam');
      try { const u = URL.createObjectURL(X.wav(await X.render(p))); if (ideAudio !== a) return URL.revokeObjectURL(u); a.src = u; a.onended = hentikanIde; await a.play(); b.innerHTML = ik('jeda'); } catch (e) { if (ideAudio === a) { hentikanIde(); kabar(e.name === 'NotAllowedError' ? 'Ketuk sekali lagi untuk memutar.' : 'Idenya gagal diputar.'); } }
    });
    $$('[data-id-pakai]', lembar).forEach(b => b.onclick = async () => { const { prog, ...p } = ide[b.dataset.idPakai]; lembar.close(); if (P) { await Kolab.tuntas(); Kolab.putus(); await simpanKini(); await D.tambahRevisi(P, potret()).catch(() => {}); } await D.simpanProyek(p); await studio(p); kabar('Idenya siap. Ubah, tambah vokal, atau rekam di atasnya.'); });
  };
  $$('[data-ip]', lembar).forEach(b => b.onclick = () => { const [i, k] = b.dataset.ip.split(':'); idePilih[i] = k; $$(`[data-ip^="${i}:"]`, lembar).forEach(x => x.setAttribute('aria-pressed', x === b)); buat(); }); $('#ide-lagi').onclick = buat; buat();
}

// ---------- kolaborasi ----------
const TETAP = ['id', 'dibuat', 'ubah', 'kolab', 'dari', 'solo', 'rilis'];
Kolab.mulai({
  proyek: () => P, pilih: () => pilTrack, kabar, sibuk: () => !!M.rekam || sibuk,
  terapkan(h, dasar, dia) {
    const main = M.main && h.bpm !== P.bpm; if (main) X.berhenti(); tuang(P, structuredClone(h), TETAP); for (const t of P.tracks) t.solo = !!t.solo;
    // Riwayat Urungkan ikut memuat perubahan teman, supaya Urungkan hanya membatalkan perubahanmu sendiri
    const ikut = s => { const p = JSON.parse(s); tuang(p, structuredClone(gabung(dasar, Kolab.bagian(p), dia)), TETAP); for (const t of p.tracks) t.solo = !!t.solo; return JSON.stringify(p); }; undo = undo.map(ikut); redo = redo.map(ikut); cap = potret();
    if (!track()) pilTrack = P.tracks[0]?.id; if (!klip()) pilKlip = null; simpanNanti(); X.segarkan(); if (document.activeElement !== $('#nama')) $('#nama').value = P.name; gambarPapan(); if (!$('#panel').contains(document.activeElement) || !document.activeElement.matches('input[type=text],input[type=number]')) gambarPanel(); tombolUndo(); tulisTempo(); if (main) X.putar();
  },
  suaraMasuk: () => { gambarPapan(); X.segarkan(); }, hadir: gambarHadir,
  lepas(pesan) { if (P) { delete P.kolab; cap = potret(); undo = []; redo = []; simpanNanti(); tombolUndo(); gambarHadir(); } kabar(pesan); },
});
function gambarHadir() {
  const b = $('#tb-kolab'); if (!b || !P) return; const s = Kolab.kini(), lain = (s?.info?.anggota || []).filter(a => a.aktif && !a.saya); b.hidden = !P.kolab; const n = $('.titik-baru', b); n.textContent = s?.putus ? '!' : lain.length + 1; b.setAttribute('aria-label', s?.putus ? 'Kolaborasi terputus' : `Kolaborasi, ${lain.length + 1} orang di sini`);
  $$('.kepala .foto').forEach(f => f.remove()); for (const a of lain) { const k = $(`.track[data-t="${CSS.escape(a.di)}"] .kepala`); if (a.di && k && !$('.foto', k)) { k.insertAdjacentHTML('beforeend', Sos.foto({ ...a, foto: null })); $('.foto', k).title = a.tampil; } }
}
async function bukaKolab(kid) {
  const ada = (await D.semuaProyek()).find(p => p.kolab === kid); if (ada) return studio(ada); kabar('Membuka kolaborasi…');
  try { const d = await Api.minta('GET', 'kolab/' + kid), p = buatProyek(d.nama); Object.assign(p, Kolab.bagian(d.isi), { kolab: kid }); for (const t of p.tracks) t.solo = false; await D.simpanProyek(p); await D.simpanUmum('kolab:' + kid, { versi: d.versi, dasar: Kolab.bagian(d.isi) }); if (D.idAudio(p).size) kabar('Mengunduh rekaman…'); await studio(p); } catch (e) { Sos.gagal(e); }
}
function lembarKolab() {
  if (M.rekam) return; if (Api.A.lokal) return kabar('Kolaborasi butuh versi yang terpasang di server.'); if (!Api.A.aku) return Sos.lembarMasuk(lembarKolab);
  if (!P.kolab) {
    bukaLembar('Kolaborasi', `<p>Garap lagu ini bersama teman dari perangkat masing-masing. Perubahan tiap orang muncul dalam beberapa detik.</p><p class="kecil">Not, setelan, dan rekaman lagu ini akan disimpan di server supaya anggota bisa membukanya. Hanya orang yang kamu undang yang bisa melihatnya.</p><div class="kaki"><button class="tb utama" id="kb-mulai">Mulai kolaborasi</button></div>`);
    $('#kb-mulai').onclick = async e => { e.currentTarget.disabled = true; const p = P; try { const k = await Kolab.buat(p); if (P?.id !== p.id) return; P.kolab = k; undo = []; redo = []; cap = potret(); tersimpan = false; await simpanKini(); tombolUndo(); await Kolab.sambung(P); if (lembar.open) lembarKolab(); } catch (x) { Sos.gagal(x); if ($('#kb-mulai')) $('#kb-mulai').disabled = false; } }; return;
  }
  const kid = P.kolab; bukaLembar('Kolaborasi', '<div id="kb-isi"><p class="kecil">Memuat…</p></div>');
  const tulis = d => {
    const w = $('#kb-isi'); if (!w) return; const saya = d.anggota.find(a => a.saya);
    w.innerHTML = `<form class="tulis" style="padding-top:4px"><input type="text" id="kb-nama" maxlength="21" placeholder="Nama pengguna temanmu" aria-label="Nama pengguna" autocapitalize="none" autocomplete="off"><button class="tb utama">Undang</button></form>${d.anggota.map(a => `<div class="siapa" style="padding:6px 0"><button type="button" tabindex="-1">${Sos.foto(a)}<span><b>${esc(a.tampil)}${a.saya ? ' (kamu)' : ''}</b><span class="kecil">${!a.ikut ? 'Belum menerima undangan' : a.aktif || a.saya ? 'Sedang di sini' : 'Tidak aktif'}${a.pemilik ? ' · Pembuat' : ''}</span></span></button>${d.pemilik && !a.saya ? `<button class="tb" data-keluar="${esc(a.nama)}">Keluarkan</button>` : ''}</div>`).join('')}
      <div class="kaki"><button class="tb bahaya" id="kb-henti">${d.pemilik ? 'Akhiri kolaborasi' : 'Keluar dari kolaborasi'}</button></div>`; Sos.isiGambar(w);
    $('form', w).onsubmit = async e => { e.preventDefault(); const nama = $('#kb-nama').value.trim(); if (!nama) return; try { tulis(await Api.minta('POST', `kolab/${kid}/undang`, { nama })); kabar('Undangan terkirim. Temanmu bisa menerimanya di halaman Pesan.'); } catch (x) { Sos.gagal(x); } };
    $$('[data-keluar]', w).forEach(b => b.onclick = async () => { try { tulis(await Api.minta('DELETE', `kolab/${kid}/anggota/${encodeURIComponent(b.dataset.keluar)}`)); } catch (x) { Sos.gagal(x); } });
    $('#kb-henti').onclick = () => {
      bukaLembar(d.pemilik ? 'Akhiri kolaborasi?' : 'Keluar dari kolaborasi?', `<p>${d.pemilik ? 'Salinan di server dihapus. Tiap anggota menyimpan salinan terakhirnya sendiri.' : 'Kamu tetap punya salinan proyek ini, tapi perubahan teman tidak masuk lagi.'}</p><div class="kaki"><button class="tb" data-tutup>Batal</button><button class="tb bahaya" id="kb-ya">${d.pemilik ? 'Akhiri' : 'Keluar'}</button></div>`);
      $('#kb-ya').onclick = async e => { e.currentTarget.disabled = true; await Kolab.tuntas(); Kolab.putus(); try { await Api.minta('DELETE', d.pemilik ? `kolab/${kid}` : `kolab/${kid}/anggota/${encodeURIComponent(saya.nama)}`); await D.hapusUmum('kolab:' + kid); delete P.kolab; cap = potret(); undo = []; redo = []; tersimpan = false; await simpanKini(); tombolUndo(); gambarPapan(); lembar.close(); kabar('Proyek ini sekarang salinanmu sendiri.'); } catch (x) { Kolab.sambung(P); lembar.close(); Sos.gagal(x); } };
    };
  };
  Api.minta('GET', 'kolab/' + kid).then(tulis).catch(x => { lembar.close(); Sos.gagal(x); });
}

// ---------- paket rilis ----------
function lembarRilis() {
  X.berhenti(); if (!X.akhirLagu(P)) return kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.'); const dur = X.akhirLagu(P) * X.detikPerKetuk(P), r = { judul: P.name, artis: Api.A.aku?.tampil || '', genre: 'Pop', bahasa: 'Indonesia', ...P.rilis }; let sampul = null;
  const teks = (k, n, x = '') => `<label>${n}<input type="text" data-r="${k}" maxlength="100" ${x}></label>`;
  bukaLembar('Rilis ke Spotify', `<p>Spotify menerima lagu lewat distributor musik, bukan langsung dari aplikasi. Di sini kamu menyiapkan semua filenya, lalu mengunggahnya ke distributor pilihanmu.</p>
    <div class="terbit" style="margin-top:12px"><button id="r-sampul" class="sampul" aria-label="Pilih sampul"></button><div>${teks('judul', 'Judul')}${teks('artis', 'Nama artis')}</div></div><div class="bid" style="margin-top:12px">${teks('penulis', 'Nama asli penulis lagu')}${teks('tamu', 'Artis tamu (bila ada)')}${teks('produser', 'Produser (bila ada)')}<label>Genre<select data-r="genre">${GENRE.map(g => `<option>${g}</option>`).join('')}</select></label><label>Bahasa lirik<select data-r="bahasa">${['Indonesia', 'Jawa', 'Sunda', 'Melayu', 'Inggris', 'Lainnya', 'Tanpa vokal'].map(g => `<option>${g}</option>`).join('')}</select></label><label>Rencana rilis<input type="date" data-r="tanggal"></label></div>
    <h3>Mastering</h3>${pilihanMaster()}<label class="cek" style="margin-top:12px"><input type="checkbox" data-r="eksplisit">Liriknya mengandung kata kasar atau dewasa</label><label class="cek"><input type="checkbox" data-r="hak">Semua suara di lagu ini milikku atau sudah berizin</label>
    <h3>Daftar periksa</h3><ul class="periksa"></ul><div class="kaki"><button class="tb utama" id="r-ok">${ik('unduh')}Unduh paket rilis</button></div>
    <h3>Setelah itu</h3><p class="kecil">Daftar di distributor, misalnya DistroKid, TuneCore, atau CD Baby, lalu unggah isi paketnya. Biaya dan syaratnya berbeda-beda, jadi baca dulu di situs mereka. Unggah beberapa minggu sebelum tanggal rilis supaya sempat diperiksa.</p>`);
  const isi = $$('[data-r]', lembar), s = $('#r-sampul'), cek = () => { const h = periksa({ dur, d: r, sampul }); $('.periksa').innerHTML = h.map(([y, t]) => `<li class="${y ? 'ya' : ''}">${t}</li>`).join(''); $('#r-ok').disabled = !h.filter((_, i) => i !== 4).every(x => x[0]); };
  for (const i of isi) { const k = i.dataset.r; if (i.type === 'checkbox') i.checked = !!r[k]; else i.value = r[k] ?? ''; i.oninput = i.onchange = () => { r[k] = i.type === 'checkbox' ? i.checked : i.value; P.rilis = { ...r }; cap = potret(); simpanNanti(); cek(); }; }
  s.innerHTML = Sos.sampulPolos(P.id) + '<span>Pilih</span>'; s.onclick = () => Sos.pilihGambar(3000, (b, asli) => { sampul = b; if (!s.isConnected) return; s.innerHTML = `<img src="${URL.createObjectURL(b)}" alt=""><span>Ganti</span>`; cek(); if (asli < 3000) kabar(`Gambarmu ${asli} piksel dan diperbesar jadi 3000. Hasilnya bisa kurang tajam.`); }); pasangMaster(); cek();
  $('#r-ok').onclick = async e => {
    const b = e.currentTarget, p = P; b.disabled = true;
    try {
      b.textContent = 'Merender…'; const w = X.wav(await X.render(p)); b.textContent = 'Membuat sampul…'; const g = sampul || await sampulBesar(new Blob([Sos.sampulPolos(p.id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="3000" ')], { type: 'image/svg+xml' })), nama = r.judul.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'lagu', u8 = async x => new Uint8Array(await x.arrayBuffer());
      await unduh(zip([[nama + '.wav', await u8(w)], ['sampul 3000x3000.jpg', await u8(g)], ['data rilis.txt', new TextEncoder().encode(catatan(r, { bpm: p.bpm, kunci: KUNCI[p.key] + (p.scale === 'minor' ? 'm' : ''), dur, lirik: tanpaWaktu(p.lirik) }))]]), `${nama} (siap rilis).zip`);
    } catch (x) { console.error(x); kabar('Paketnya gagal dibuat. Tutup aplikasi lain lalu coba lagi.'); } if (b.isConnected) { b.innerHTML = `${ik('unduh')}Unduh paket rilis`; cek(); }
  };
}
function menuStudio() {
  if (M.rekam) return;
  bukaLembar('Alat', `<div class="pilihan">${[['unduh', 'unduh', 'Unduh lagu'], ['master', 'master', 'Mastering'], ['mix', 'timbang', 'Mix otomatis'], ['akor', 'gitar', 'Cari akor'], ['pisah', 'pisah', 'Pisah lagu'], ['video', 'video', 'Video lagu'], ['musikv', 'film', 'Musik untuk video'], ['lirik', 'lirik', 'Lirik'], ['tuner', 'tuner', 'Tuner'], ['looper', 'looper', 'Looper'], ['kolab', 'grup', 'Kolaborasi'], ['rilis', 'roket', 'Rilis ke Spotify'], ['ide', 'bohlam', 'Ide lagu'], ['revisi', 'jam', 'Riwayat versi']].map(([k, i, n]) => `<button data-m="${k}">${ik(i)}${n}</button>`).join('')}</div>`);
  const f = { unduh: lembarEkspor, master: Alat.masteringLagu, pisah: Alat.pisahFile, mix: Olah.mixOtomatis, akor: Olah.akorLagu, video: Olah.videoLagu, musikv: Olah.musikVideo, lirik: lembarLirik, tuner: lembarTuner, looper: lembarLooper, revisi: lembarRevisi, kolab: lembarKolab, rilis: lembarRilis, ide: lembarIde };
  $$('[data-m]', lembar).forEach(b => b.onclick = () => f[b.dataset.m]());
}
function lembarEkspor() {
  X.berhenti(); const kosong = !X.akhirLagu(P), nama = namaFile();
  bukaLembar('Unduh lagu', `<p>${kosong ? 'Lagu ini masih kosong. Rekam atau tambah loop dulu.' : `Panjang ${lama(X.akhirLagu(P) * X.detikPerKetuk(P))}, mastering ${X.MASTERING[P.master || 'mati'].nama.toLowerCase()}. Track yang dibisukan tidak ikut.`}</p><div class="pilihan">${[['mp3', 'MP3', 'Kecil, untuk WhatsApp dan medsos'], ['wav', 'WAV', 'Kualitas penuh'], ['aan', 'File .aan', 'Cadangan yang bisa diedit lagi']].map(([k, n, d]) => `<button data-e="${k}" ${kosong && k !== 'aan' ? 'disabled' : ''}>${ik('unduh')}<span>${n}<br><span class="kecil">${d}</span></span></button>`).join('')}</div>`);
  $$('[data-e]', lembar).forEach(b => b.onclick = async () => {
    const k = b.dataset.e; $$('[data-e]', lembar).forEach(x => x.disabled = true); kabar('Menyiapkan file…');
    try { const h = k === 'aan' ? D.bungkus(P) : await X.render(P); await unduh(k === 'aan' ? h : k === 'wav' ? X.wav(h) : await mp3(h), `${nama}.${k}`); lembar.close(); } catch { $$('[data-e]', lembar).forEach(x => x.disabled = false); kabar('Gagal membuat file. Coba tutup aplikasi lain lalu ulangi.'); }
  });
}
const pilihanMaster = () => `<div class="pil bungkus">${Object.entries(X.MASTERING).map(([k, m]) => `<button data-ms="${k}" aria-pressed="${k === (P.master || 'mati')}">${m.nama}</button>`).join('')}</div>`;
const pasangMaster = () => $$('[data-ms]', lembar).forEach(b => b.onclick = () => { P.master = b.dataset.ms; $$('[data-ms]', lembar).forEach(x => x.setAttribute('aria-pressed', x === b)); catatUbah({ papan: false, panel: false }); });
function lembarLirik() {
  bukaLembar('Lirik', `<textarea id="lirik" rows="14" maxlength="5000" placeholder="Tulis lirikmu di sini…" aria-label="Lirik"></textarea><p class="kecil">Angka seperti [0:12.5] di depan baris adalah waktunya di lagu. Dipakai untuk video dan tidak ikut diterbitkan.</p><div class="kaki"><button class="tb" id="l-waktu">Pasang ke lagu</button><button class="tb utama" id="l-ok">Simpan lirik</button></div>`);
  $('#lirik').value = P.lirik || ''; $('#lirik').oninput = e => { P.lirik = e.target.value; simpanNanti(); }; $('#l-ok').onclick = () => { catatUbah({ papan: false, panel: false }); lembar.close(); }; $('#l-waktu').onclick = () => { if (!P.lirik?.trim()) return kabar('Tulis liriknya dulu.'); if (!X.akhirLagu(P)) return kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.'); lembarWaktu(); };
}
// Ketuk sekali tiap baris mulai dinyanyikan
function lembarWaktu() {
  const baris = barisLirik(tanpaWaktu(P.lirik), 1).map(b => b.isi), w = []; X.berhenti(); M.posisi = 0; const loop = M.loop; M.loop = null;
  bukaLembar('Pasang lirik ke lagu', `<p>Ketuk tombol besar tepat saat tiap baris mulai dinyanyikan.</p><ol class="waktu-lirik" id="lw-isi">${baris.map(b => `<li>${esc(b)}</li>`).join('')}</ol><button class="tb utama besar" id="lw-ketuk">Mulai lagunya</button><div class="kaki"><button class="tb" id="lw-ulang">Ulang</button><button class="tb utama" id="lw-ok" disabled>Simpan</button></div>`);
  const L = $$('#lw-isi li'), tb = $('#lw-ketuk'), segar = () => { L.forEach((l, i) => l.className = i < w.length ? 'sudah' : i === w.length ? 'kini' : ''); L[Math.min(w.length, L.length - 1)].scrollIntoView({ block: 'center' }); $('#lw-ok').disabled = !w.length; tb.disabled = w.length >= L.length; tb.textContent = !M.main ? 'Mulai lagunya' : w.length < L.length ? 'Baris ini mulai' : 'Semua sudah terpasang'; }; segar();
  tb.onclick = () => { if (!M.main) { w.length = 0; M.posisi = 0; X.putar(); } else w.push(Math.max(0, X.posisiKini() * X.detikPerKetuk(P) - X.latensiKeluar() - .1)); segar(); };
  $('#lw-ulang').onclick = () => { X.berhenti(); w.length = 0; segar(); }; $('#lw-ok').onclick = () => { X.berhenti(); P.lirik = pasangWaktu(P.lirik, w); catatUbah({ papan: false, panel: false }); lembarLirik(); kabar('Lirik sudah mengikuti lagu.'); };
  lembar.addEventListener('close', () => { X.berhenti(); M.loop = loop; }, { once: true });
}
async function lembarRevisi() {
  await D.tambahRevisi(P, potret()); const r = await D.ambilRevisi(P.id);
  bukaLembar('Riwayat versi', `<p class="kecil">Versi disimpan otomatis setiap kamu keluar dari studio atau membuka halaman ini. 15 terakhir disimpan.</p><div style="margin-top:12px">${r.map((v, i) => `<div class="loop"><div><b>${i ? new Date(v.w).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Versi sekarang'}</b><span class="kecil">${JSON.parse(v.isi).tracks.length} track</span></div>${i ? `<button class="tb" data-r="${i}">Kembalikan</button>` : ''}</div>`).join('')}</div>`);
  $$('[data-r]', lembar).forEach(b => b.onclick = async () => { X.berhenti(); const { kolab } = P; P = JSON.parse(r[b.dataset.r].isi); if (kolab) P.kolab = kolab; else delete P.kolab; M.proyek = P; pilTrack = P.tracks[0]?.id; pilKlip = null; lembar.close(); await D.muatAudio(X.siap(), P); catatUbah(); $('#nama').value = P.name; tulisTempo(); kabar('Versi lama dikembalikan. Ketuk Urungkan kalau berubah pikiran.'); });
}
async function lembarTuner() {
  X.berhenti();
  bukaLembar('Tuner', `<div class="tuner"><div id="tn-nada">–</div><div class="skala"><i id="tn-jarum"></i></div><p id="tn-ket">Petik satu senar</p><p class="kecil">Senar gitar: E2 A2 D3 G3 B3 E4</p></div>`);
  try { await X.bukaMik(); } catch { if ($('#tn-ket')) $('#tn-ket').textContent = 'Mikrofon belum bisa dipakai. Izinkan mikrofon di browser.'; return; }
  let diam = 0;
  (function lihat() {
    if (!lembar.open || !$('#tn-nada')) return X.tutupMik();
    const f = deteksi(X.sampelMik(), M.ctx.sampleRate).f0.filter(Boolean).sort((a, b) => a - b);
    if (f.length > 1) { const m = 69 + 12 * Math.log2(f[f.length >> 1] / 440), n = Math.round(m), c = Math.round((m - n) * 100), pas = Math.abs(c) < 6; diam = 0; $('#tn-nada').textContent = KUNCI[n % 12] + (Math.floor(n / 12) - 1); $('#tn-nada').className = pas ? 'pas' : ''; $('#tn-jarum').style.left = 50 + c + '%'; $('#tn-ket').textContent = pas ? 'Sudah pas' : c < 0 ? `Terlalu rendah ${-c} sen, kencangkan` : `Terlalu tinggi ${c} sen, kendurkan`; } else if (++diam > 15) { $('#tn-nada').textContent = '–'; $('#tn-nada').className = ''; $('#tn-ket').textContent = 'Petik satu senar'; }
    setTimeout(lihat, 90);
  })();
}

// ---------- looper: loop dinyalakan dan dimatikan tepat di awal bar, dan langsung terekam ----------
function lembarLooper() {
  if (M.rekam) return; X.berhenti(); X.siap(); const asal = P, posAsal = M.posisi, loopAsal = M.loop; let pk = null, L = null, jalan = true; M.loop = null;
  const siapkan = k => {
    X.berhenti(); pk = PAKET[k]; const dasar = P.tracks.length ? { ...pk, bpm: P.bpm, key: P.key } : pk; // ikut lagu yang sudah ada
    L = buatProyek('looper', { bpm: dasar.bpm, key: dasar.key, scale: dasar.scale }); L.master = 'mati';
    L.tracks = pk.isi.map((n, i) => { const l = LOOP.find(x => x.nama === n), t = buatTrack(l.type, l.inst, { name: n, color: WARNA[i] }); t.pola = l.buat(L, 0, pk.prog); if (l.type === 'synth') t.vol = .62; return t; });
    L.tracks.push({ ...buatTrack('drum', 'pop'), clips: [{ ...klipDrum(0), len: 1e5 }] }); M.proyek = L; M.posisi = 0; X.terapkan(); gambar();
  };
  const barNanti = () => M.main ? Math.ceil((X.posisiKini() + .35 / X.detikPerKetuk(L)) / 4) : 0;
  const nyala = t => t.clips.find(c => c.len > 5e4);
  function togel(i) {
    const t = L.tracks[i], c = nyala(t), b = barNanti() * 4;
    if (c) { if (c.start >= b) t.clips.pop(); else c.len = b - c.start; } else t.clips.push({ ...structuredClone(t.pola), id: id(), start: b, len: 1e5, off: b % t.pola.pl });
    if (!M.main) X.putar(); status();
  }
  function gambar() {
    bukaLembar('Looper', `<div class="pil" style="margin:12px 0">${PAKET.map((p, i) => `<button data-pk="${i}" aria-pressed="${p === pk}">${p.nama}</button>`).join('')}</div>
      <div class="looper">${L.tracks.slice(0, 8).map((t, i) => `<button data-lp="${i}" style="--w:${t.color}"><b>${t.name}</b><span class="kecil">${(t.type === 'drum' ? KIT : ALAT)[t.inst].nama}</span></button>`).join('')}</div>
      <p class="kecil" id="lp-ket"></p><div class="kaki"><button class="tb" id="lp-ulang">Ulang dari awal</button><button class="tb utama" id="lp-ok">Masukkan ke lagu</button></div>`);
    $$('[data-pk]', lembar).forEach(b => b.onclick = () => siapkan(b.dataset.pk)); $$('[data-lp]', lembar).forEach(b => b.onclick = () => togel(b.dataset.lp));
    $('#lp-ulang').onclick = () => siapkan(PAKET.indexOf(pk)); $('#lp-ok').onclick = masukkan; status();
  }
  function status() {
    if (!jalan || !$('#lp-ket')) return; const b = X.posisiKini();
    $$('[data-lp]', lembar).forEach((el, i) => { const c = nyala(L.tracks[i]); el.className = c ? c.start > b + .01 && M.main ? 'tunggu' : 'on' : ''; el.setAttribute('aria-pressed', !!c); });
    $('#lp-ket').textContent = M.main ? `Bar ${Math.floor(b / 4) + 1}. Permainanmu terekam.` : 'Ketuk kotak untuk memulai. Semua loop selalu seirama.';
  }
  const tm = setInterval(status, 120);
  function masukkan() {
    const akhir = Math.ceil(X.posisiKini() / 4) * 4, isian = L.tracks.slice(0, 8).map(t => ({ ...t, clips: t.clips.map(c => ({ ...c, len: Math.min(c.len, akhir - c.start) })).filter(c => c.len > .2) })).filter(t => t.clips.length);
    if (!isian.length) return kabar('Nyalakan beberapa loop dulu.');
    tutup(); if (!asal.tracks.length) Object.assign(asal, { bpm: L.bpm, key: L.key, scale: L.scale });
    const s = Math.ceil(posAsal / 4) * 4; for (const t of isian) { delete t.pola; t.color = warnaBaru(); t.clips.forEach(c => c.start += s); asal.tracks.push(t); }
    pilTrack = isian[0].id; pilKlip = null; lembar.close(); catatUbah(); tulisTempo(); kabar('Permainan looper masuk ke lagu.');
  }
  function tutup() { if (!jalan) return; jalan = false; clearInterval(tm); X.berhenti(); M.proyek = asal; M.posisi = posAsal; M.loop = loopAsal; X.terapkan(); }
  siapkan(0); lembar.addEventListener('close', tutup, { once: true });
}

// ---------- terbitkan ----------
const kePuncak = (b, n = 100) => { const d = b.getChannelData(0), k = d.length / n, o = []; for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * k); j < (i + 1) * k; j += 16) m = Math.max(m, Math.abs(d[j])); o.push(Math.round(m * 100) / 100); } return o; };
function lembarTerbit() {
  if (M.rekam) return; X.berhenti();
  if (!X.akhirLagu(P)) return kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.');
  if (!Api.A.aku) return Sos.lembarMasuk(lembarTerbit);
  bukaLembar('Terbitkan lagu', `<div class="terbit"><button id="t-sampul" class="sampul" aria-label="Ganti sampul"></button><div><label>Judul<input type="text" id="t-judul" maxlength="60"></label><label>Genre<select id="t-genre">${GENRE.map(g => `<option>${g}</option>`).join('')}</select></label></div></div>
    <label class="blok">Keterangan<textarea id="t-ket" rows="3" maxlength="500" placeholder="Ceritakan lagunya, atau cari teman kolaborasi"></textarea></label>
    <h3>Mastering</h3>${pilihanMaster()}
    <label class="cek" style="margin-top:12px"><input type="checkbox" id="t-fork" checked>Izinkan orang lain fork proyek ini</label>${P.lirik ? '<label class="cek"><input type="checkbox" id="t-lirik" checked>Sertakan lirik</label>' : ''}
    <p class="kecil">${Api.A.lokal ? 'Pratinjau ini berjalan tanpa server, jadi lagunya hanya terlihat di perangkatmu.' : 'Lagu akan terlihat oleh semua orang. Pastikan suara yang kamu pakai milikmu sendiri atau boleh dipakai.'}</p><div class="kaki"><button class="tb utama" id="t-ok">${ik('kirim')}Terbitkan</button></div>`);
  let gambar = null; const sampul = $('#t-sampul'); sampul.innerHTML = Sos.sampulPolos(P.id) + '<span>Ganti</span>'; $('#t-judul').value = P.name; pasangMaster();
  sampul.onclick = () => Sos.pilihGambar(500, b => { gambar = b; if (sampul.isConnected) sampul.innerHTML = `<img src="${URL.createObjectURL(b)}" alt=""><span>Ganti</span>`; });
  $('#t-ok').onclick = async e => {
    const b = e.currentTarget, p = P, tulis = t => b.textContent = t, isi = { judul: $('#t-judul').value.trim(), genre: $('#t-genre').value, ket: $('#t-ket').value, fork: $('#t-fork').checked, lirik: $('#t-lirik')?.checked ? tanpaWaktu(p.lirik) : '', bpm: p.bpm, kunci: KUNCI[p.key] + (p.scale === 'minor' ? 'm' : ''), dari: p.dari };
    if (!isi.judul) return kabar('Judulnya belum diisi.'); b.disabled = true;
    try {
      tulis('Merender…'); const r = await X.render(p); isi.puncak = kePuncak(r); isi.dur = r.duration;
      const m = await mp3(r, 192, x => tulis(`Membuat MP3 ${Math.round(x * 100)}%`)); tulis('Mengunggah…'); isi.audio = await Api.unggah(m);
      if (gambar) isi.sampul = await Api.unggah(gambar); let besar = false; if (isi.fork) { const f = D.bungkus(p); if (f.size > 59e6 && !Api.A.lokal) { besar = true; isi.fork = false; } else isi.proyek = await Api.unggah(f); }
      const h = await Api.minta('POST', 'post', isi); lembar.close(); await keluarStudio('lagu-' + h.id); kabar(besar ? 'Lagumu sudah terbit. Proyeknya terlalu besar untuk di-fork, jadi hanya lagunya yang dibagikan.' : 'Lagumu sudah terbit.');
    } catch (x) { b.disabled = false; tulis('Coba lagi'); kabar(x.status !== undefined ? x.message : 'Gagal menerbitkan. Coba lagi.'); }
  };
}

// ---------- putar dan rekam ----------
function togelMain() { if (M.rekam) return berhentiRekam(); if (M.main) X.berhenti(); else { if (!M.loop && X.akhirLagu(P) && M.posisi >= X.akhirLagu(P)) M.posisi = 0; X.putar(); } }
let sibuk = false;
async function togelRekam() {
  if (M.rekam) return berhentiRekam(); if (sibuk) return;
  let t = track(); if (!t) t = tambahTrack('audio', '');
  sibuk = true;
  try {
    if (t.type === 'audio') await X.bukaMik();
  } catch (e) {
    return bukaLembar('Mikrofon belum bisa dipakai', `<p>${e.name === 'NotFoundError' ? 'Tidak ada mikrofon yang terhubung ke perangkat ini.' : e.name === 'NotAllowedError' ? 'Izin mikrofon ditolak. Buka pengaturan situs di browser, izinkan Mikrofon, lalu ketuk Rekam lagi.' : e.name === 'NotSupportedError' ? 'Browser ini tidak memberi akses mikrofon. Buka aplikasinya lewat alamat https.' : 'Mikrofon sedang dipakai aplikasi lain, atau browser menolaknya. Tutup aplikasi lain lalu coba lagi.'}</p><p>Sementara itu kamu tetap bisa memakai drum, alat musik, loop, dan impor audio.</p><div class="kaki"><button class="tb utama" data-tutup>Mengerti</button></div>`);
  } finally { sibuk = false; }
  X.berhenti(); X.siap(); M.posisi = Math.floor(M.posisi * 4 + .001) / 4;
  const mulai = M.posisi; M.rekam = { tid: t.id, mulai, senyap: t.type === 'audio' ? t.id : null, hits: [], notes: [], tahan: new Map() };
  if (t.type === 'audio') X.mulaiPotong(t, ingat('monitor') === '1');
  M.rekam.t0 = X.putar(4);
  pilKlip = null; gambarPapan(); $(`[data-t="${t.id}"] .lajur`).insertAdjacentHTML('beforeend', `<div class="klip baru" id="baru" style="left:${mulai * zoom}px;width:0"><b>Merekam</b></div>`);
  $('#tb-rekam').setAttribute('aria-pressed', 'true'); if (t.type !== 'audio') { tab = 'main'; panelTutup = false; } gambarPanel();
}
// Rekaman baru menggantikan bagian klip lama yang tertimpa
function lubangi(t, a, b) {
  const spb = X.detikPerKetuk(P);
  t.clips = t.clips.flatMap(c => {
    const s = c.start, e = s + X.panjangKlip(P, c); if (e <= a + .001 || s >= b - .001) return [c]; const h = [];
    if (s < a - .01) h.push(c.buf ? { ...c, dur: (a - s) * spb } : { ...structuredClone(c), len: a - s });
    if (e > b + .01) h.push({ ...structuredClone(c), id: id(), start: b, ...(c.buf ? { off: c.off + (b - s) * spb, dur: (e - b) * spb } : { off: ((c.off || 0) + b - s) % c.pl, len: e - b }) });
    return h;
  });
}
async function berhentiRekam() {
  const r = M.rekam; if (!r || r.usai) return; r.usai = true;
  const akhir = X.posisiKini(), t = P.tracks.find(x => x.id === r.tid), p = P;
  let c;
  if (t.type === 'audio') {
    await new Promise(k => setTimeout(k, 200)); // tunggu sisa suara karena latensi
    const h = X.selesaiPotong(r.t0, +(ingat('latensi') || 0)), dur = h && Math.min(h.buf.duration - h.off, (akhir - r.mulai) * X.detikPerKetuk(P));
    X.berhenti();
    if (h && dur > .1) {
      try { const bid = await D.simpanAudio(h.buf); c = { id: id(), start: r.mulai, buf: bid, name: `Rekaman ${t.clips.length + 1}`, off: h.off, dur }; } catch { kabar('Rekaman gagal disimpan. Penyimpanan perangkat mungkin penuh.'); }
      if (c && senyap(h.buf)) kabar('Rekamannya hampir tanpa suara. Cek mikrofonnya.');
    }
  } else {
    for (const n of [...r.tahan.keys()]) lepasNada(n); X.berhenti();
    const bar = Math.max(1, Math.ceil((akhir - r.mulai) / 4 - .05));
    if (r.hits.length) { c = klipDrum(r.mulai, bar); for (const [b, x] of r.hits) { const s = Math.round(x * 4); if (s < bar * 16) (c.hits[b] ||= []).includes(s) || c.hits[b].push(s); } }
    if (r.notes.length) c = klipNada(r.mulai, bar, r.notes.map(n => ingat('rapi') === '0' ? n : { ...n, t: Math.round(n.t * 4) / 4, d: Math.max(.25, Math.round(n.d * 4) / 4) }).filter(n => n.t < bar * 4));
  }
  M.rekam = null; M.posisi = r.mulai; if (P !== p) return;
  if (c) { lubangi(t, c.start, c.start + X.panjangKlip(P, c)); t.clips.push(c); pilKlip = c.id; catatUbah(); tampakkan(); if (c.buf && t.ap && (t.ap.gaya !== 'mati' || t.ap.geser)) terapkanNada(t); } else { gambarPapan(); gambarPanel(); }
  $('#tb-rekam').setAttribute('aria-pressed', 'false');
}
const senyap = b => { let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); return m < .004; };
const posRekam = () => { const x = X.posisiKini() - M.rekam.mulai - X.latensiKeluar() / X.detikPerKetuk(P); return x > -.3 ? Math.max(0, x) : null; };

function tabuh(b) { const t = track(); if (t?.type !== 'drum') return; const k = X.kanalTrack(t); X.bunyiPad(M.ctx, k, t, b, M.ctx.currentTime); if (M.rekam) { const x = posRekam(); if (x !== null) M.rekam.hits.push([b, x]); } const el = $(`.pads [data-b="${b}"]`); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 110); } }
const bunyi = new Map();
// ---------- keyboard MIDI ----------
let alatMidi = null;
async function pasangMidi(diam) {
  if (!adaMidi()) return diam || kabar('Browser ini belum mendukung MIDI. Pakai Chrome atau Edge.');
  try {
    alatMidi = await sambungMidi({ nyala(n, v) { if (!P || lembar.open) return; const t = track(); if (t?.type === 'synth') tekanNada(n, Math.max(.15, v)); else if (t?.type === 'drum') tabuh(padMidi(n, BARIS)); }, mati: n => P && lepasNada(n), semuaMati() { for (const n of [...bunyi.keys()]) lepasNada(n); }, ubah(d) { const baru = alatMidi && d.length > alatMidi.length; alatMidi = d; if (baru) kabar(`${d.at(-1)} tersambung.`); if (P && tab === 'main' && track()?.type !== 'audio') gambarPanel(); } });
    if (!diam) kabar(alatMidi.length ? `${alatMidi.join(', ')} siap dimainkan.` : 'MIDI aktif. Colokkan keyboard lewat USB, nanti tersambung sendiri.'); if (P) gambarPanel();
  } catch { if (!diam) kabar('Izin MIDI ditolak. Aktifkan di pengaturan situs pada browser.'); }
}
const tombolMidi = () => adaMidi() ? `<button class="tb" id="b-midi" aria-pressed="${!!alatMidi?.length}">${ik('kabel')}${alatMidi?.length ? esc(alatMidi[0].slice(0, 22)) : 'MIDI'}</button>` : '';
sudahIzin().then(y => y && pasangMidi(true));
function tekanNada(n, v = .8) {
  const t = track(); if (t?.type !== 'synth' || bunyi.has(n)) return; const k = X.kanalTrack(t);
  bunyi.set(n, bunyiNada(M.ctx, k, t.inst, n, M.ctx.currentTime, null, v)); $(`.tuts [data-n="${n}"]`)?.classList.add('on');
  if (M.rekam) { const x = posRekam(); if (x !== null) M.rekam.tahan.set(n, [x, v]); }
}
function lepasNada(n) {
  bunyi.get(n)?.lepas(M.ctx.currentTime); bunyi.delete(n); $(`.tuts [data-n="${n}"]`)?.classList.remove('on');
  const r = M.rekam; if (r?.tahan.has(n)) { const [s, v] = r.tahan.get(n); r.tahan.delete(n); r.notes.push({ t: s, d: Math.max(.1, X.posisiKini() - r.mulai - s), n, v }); }
}
function cobaNada(n) { const t = track(), k = X.kanalTrack(t); bunyiNada(M.ctx, k, t.inst, n, M.ctx.currentTime, .3, .8); }

// ---------- panel bawah ----------
function gambarPanel() {
  const el = $('#panel'), t = track(); if (!el) return;
  const TAB = t ? { audio: [['main', 'Rekam'], ['nada', 'Nada otomatis']], drum: [['main', 'Pad'], ['edit', 'Pola']], synth: [['main', 'Tuts'], ['edit', 'Not']] }[t.type].concat([['efek', 'Efek'], ['oto', 'Otomatis']]) : [];
  TAB.push(['mixer', 'Mixer']); if (!TAB.some(x => x[0] === tab)) tab = TAB[0][0];
  const isiLama = $('.isi', el), g = $('.pianoroll,.langkah,.isi', el), sk = el.dataset.k, kini = `${tab}:${pilTrack}:${pilKlip}`, gulir = g && [g.scrollLeft, g.scrollTop];
  el.className = 'panel' + (panelTutup ? ' tutup' : ''); el.dataset.k = kini; el.style.setProperty('--w', t?.color || WARNA[1]);
  el.innerHTML = `<div class="tab" role="tablist">${TAB.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}<button class="ib" id="p-tutup" aria-label="${panelTutup ? 'Buka' : 'Tutup'} panel">${ik(panelTutup ? 'naik' : 'turun')}</button></div><div class="isi"></div>`;
  $$('[data-tab]', el).forEach(b => b.onclick = () => { tab = b.dataset.tab; panelTutup = false; gambarPanel(); });
  $('#p-tutup').onclick = () => { panelTutup = !panelTutup; gambarPanel(); };
  if (panelTutup) return;
  const isi = $('.isi', el);
  if (tab === 'mixer') panelMixer(isi); else if (tab === 'efek') panelEfek(isi, t); else if (tab === 'oto') panelOto(isi, t); else if (tab === 'nada') panelNada(isi, t); else if (t.type === 'audio') panelMik(isi); else if (tab === 'main') t.type === 'drum' ? panelPad(isi, t) : panelTuts(isi, t); else t.type === 'drum' ? panelPola(isi, t) : panelNot(isi, t);
  const g2 = $('.pianoroll,.langkah,.isi', el); if (sk === kini && isiLama && gulir) g2.scrollTo(...gulir);
}
const pilihAlat = t => `<select id="alat" aria-label="Bunyi">${(t.type === 'drum' ? [[null, Object.keys(KIT)]] : Object.entries(KELOMPOK_ALAT)).map(([n, isi]) => { const o = isi.map(k => `<option value="${k}" ${k === t.inst ? 'selected' : ''}>${(t.type === 'drum' ? KIT : ALAT)[k].nama}</option>`).join(''); return n ? `<optgroup label="${n}">${o}</optgroup>` : o; }).join('')}</select>`;
function pasangAlat(t) { $('#alat').onchange = e => { const k = t.type === 'drum' ? KIT : ALAT; if (t.name === k[t.inst].nama) t.name = k[e.target.value].nama; t.inst = e.target.value; catatUbah(); }; }

function panelMik(isi) {
  isi.innerHTML = `<div class="mikpanel"><div><button class="tb" id="m-tes">Tes mikrofon</button><div class="vu"><i id="m-vu"></i></div><p class="kecil">Ketuk tombol merah untuk merekam. Ada 4 ketukan aba-aba. Pakai headset supaya musiknya tidak ikut terekam.</p></div>
    <div><label class="cek"><input type="checkbox" id="m-monitor" ${ingat('monitor') === '1' ? 'checked' : ''}>Dengar suara sendiri saat merekam</label><label class="geser">Koreksi keterlambatan <output id="m-lo"></output><input type="range" id="m-lat" min="-100" max="300" step="5" value="${+(ingat('latensi') || 0)}"></label><p class="kecil">Kalau rekaman terdengar telat dari musik, geser ke kanan. Berlaku untuk rekaman berikutnya.</p><button class="tb" id="m-impor">${ik('impor')}Impor file audio</button></div></div>`;
  const lo = () => $('#m-lo').textContent = $('#m-lat').value + ' ms'; lo();
  $('#m-lat').oninput = e => { ingat('latensi', e.target.value); lo(); }; $('#m-monitor').onchange = e => ingat('monitor', e.target.checked ? '1' : '0');
  $('#m-impor').onclick = () => $('#pilih-audio').click();
  $('#m-tes').onclick = async () => { try { await X.bukaMik(); kabar('Mikrofon aktif. Coba bicara, garisnya harus bergerak.'); } catch { kabar('Mikrofon belum bisa dipakai. Cek izin mikrofon di browser.'); } };
}
const namaPad = (t, i) => esc(t.inst === 'sampler' ? t.pads?.[BARIS[i]]?.name || `Pad ${i + 1}` : KIT[t.inst].baris[i]);
function lembarPad(b) {
  const t = track(), i = BARIS.indexOf(b), ada = t.pads?.[b]; let rek = false, tm;
  bukaLembar(ada ? ada.name : `Isi pad ${i + 1}`, `<p class="kecil">Rekam bunyi apa saja: tepuk tangan, suara mulut, ketukan meja. Maksimal 15 detik.</p><div class="pilihan"><button id="pd-rekam">${ik('mik')}<span>Rekam</span></button><button id="pd-impor">${ik('impor')}Ambil dari file</button>${ada ? `<button id="pd-hapus">${ik('hapus')}Kosongkan pad</button>` : ''}</div>`);
  const usai = async () => {
    if (!rek) return; rek = false; clearTimeout(tm); const h = X.selesaiPotong(-Infinity, 0); X.tutupMik(); if (!h) return lembar.close();
    const d = h.buf.getChannelData(0); let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < .02) a++; while (z > a && Math.abs(d[z]) < .01) z--;
    if (z - a < 800) { lembar.close(); return kabar('Tidak ada suara yang terekam.'); } a = Math.max(0, a - 200); z = Math.min(d.length, z + 2000);
    const n = M.ctx.createBuffer(1, z - a, h.buf.sampleRate); n.copyToChannel(d.slice(a, z), 0); await isiPad(t.id, b, n, `Rekaman ${i + 1}`);
  };
  $('#pd-rekam').onclick = async e => {
    if (rek) return usai(); const el = e.currentTarget; X.berhenti(); try { await X.bukaMik(); } catch { return kabar('Mikrofon belum bisa dipakai. Izinkan mikrofon di browser.'); }
    X.mulaiPotong(null, false); rek = true; el.classList.add('merekam'); $('span', el).textContent = 'Ketuk untuk berhenti'; tm = setTimeout(usai, 15000);
  };
  $('#pd-impor').onclick = () => { imporKe = { tid: t.id, b }; lembar.close(); $('#pilih-audio').click(); };
  if (ada) $('#pd-hapus').onclick = () => { delete t.pads[b]; lembar.close(); catatUbah(); };
  lembar.addEventListener('close', () => { if (rek) { rek = false; clearTimeout(tm); X.selesaiPotong(0, 0); X.tutupMik(); } }, { once: true });
}
async function isiPad(tid, b, buf, name) { try { const bid = await D.simpanAudio(buf), t = P?.tracks.find(t => t.id === tid); if (!t) return; (t.pads ||= {})[b] = { buf: bid, name }; if (lembar.open) lembar.close(); catatUbah(); tabuh(b); } catch { kabar('Bunyinya gagal disimpan.'); } }
async function isiPadFile({ tid, b }, f) { try { const x = await X.siap().decodeAudioData(await f.arrayBuffer()); if (x.duration > 60) return kabar('Untuk pad, pakai file di bawah 60 detik.'); await isiPad(tid, b, x, f.name.replace(/\.\w+$/, '').slice(0, 20)); } catch { kabar('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); } }
let aturPad = false;
function panelPad(isi, t) {
  const smp = t.inst === 'sampler';
  isi.classList.add('penuh'); isi.innerHTML = `<div class="alat">${pilihAlat(t)}${smp ? `<button class="tb" id="pad-atur" aria-pressed="${aturPad}">${aturPad ? 'Selesai mengatur' : 'Atur pad'}</button>` : ''}${tombolMidi()}<span class="kecil kb">Keyboard: tombol 1 sampai 8</span></div><div class="pads">${BARIS.map((b, i) => `<button data-b="${b}" class="${smp && !t.pads?.[b] ? 'hampa' : ''}">${smp && !t.pads?.[b] ? ik('tambah') : namaPad(t, i)}</button>`).join('')}</div>`;
  pasangAlat(t); if ($('#b-midi')) $('#b-midi').onclick = () => pasangMidi(); if (smp) $('#pad-atur').onclick = () => { aturPad = !aturPad; gambarPanel(); };
  $$('[data-b]', isi).forEach(b => { const atur = () => smp && !M.rekam && (aturPad || !t.pads?.[b.dataset.b]); b.onpointerdown = e => { e.preventDefault(); if (!atur()) tabuh(b.dataset.b); }; b.onclick = e => { if (atur()) lembarPad(b.dataset.b); else if (!e.detail) tabuh(b.dataset.b); }; });
}
const HITAM = [1, 3, 6, 8, 10];
function panelTuts(isi, t) {
  const n0 = oktaf * 12 + 12, jml = innerWidth > 800 ? 3 : 2, putih = [], hitam = [], dasar = n => (((n - P.key) % 12) + 12) % 12 === 0;
  for (let n = n0; n <= n0 + jml * 12; n++) HITAM.includes(n % 12) ? hitam.push([n, putih.length]) : putih.push(n);
  const w = 100 / putih.length;
  isi.classList.add('penuh'); isi.innerHTML = `<div class="alat">${pilihAlat(t)}<button class="tb" id="o-turun" aria-label="Oktaf turun">−</button><span>Oktaf ${oktaf}</span><button class="tb" id="o-naik" aria-label="Oktaf naik">+</button><label class="cek"><input type="checkbox" id="rapi" ${ingat('rapi') === '0' ? '' : 'checked'}>Rapikan ketukan</label>${tombolMidi()}</div>
    <div class="tuts"><div style="position:relative;display:flex;flex:1 0 ${putih.length * 42}px">${putih.map(n => `<button class="p ${dasar(n) ? 'dasar' : ''}" data-n="${n}" aria-label="${KUNCI[n % 12]}${Math.floor(n / 12) - 1}">${n % 12 ? '' : 'C' + (n / 12 - 1)}</button>`).join('')}${hitam.map(([n, i]) => `<button class="h" data-n="${n}" aria-label="${KUNCI[n % 12]}${Math.floor(n / 12) - 1}" style="left:${i * w - w * .31}%;width:${w * .62}%"></button>`).join('')}</div></div>`;
  pasangAlat(t); if ($('#b-midi')) $('#b-midi').onclick = () => pasangMidi(); $('#o-turun').onclick = () => { oktaf = Math.max(1, oktaf - 1); gambarPanel(); }; $('#o-naik').onclick = () => { oktaf = Math.min(6, oktaf + 1); gambarPanel(); }; $('#rapi').onchange = e => ingat('rapi', e.target.checked ? '1' : '0');
  const ts = $('.tuts', isi), jari = new Map(), di = e => +document.elementFromPoint(e.clientX, e.clientY)?.closest('.tuts [data-n]')?.dataset.n || null;
  ts.onpointerdown = e => { const n = di(e); if (!n) return; e.preventDefault(); try { ts.setPointerCapture(e.pointerId); } catch { /* pointer buatan */ } jari.set(e.pointerId, n); tekanNada(n); };
  ts.onpointermove = e => { if (!jari.has(e.pointerId)) return; const n = di(e), l = jari.get(e.pointerId); if (n !== l) { if (l) lepasNada(l); if (n) tekanNada(n); jari.set(e.pointerId, n); } };
  ts.onpointerup = ts.onpointercancel = e => { const l = jari.get(e.pointerId); jari.delete(e.pointerId); if (l) lepasNada(l); };
  ts.onclick = e => { if (!e.detail && e.target.dataset.n) cobaNada(+e.target.dataset.n); };
}
// Klip yang diedit: yang dipilih, atau yang ada di garis putar
function klipEdit(t) { return t.clips.find(c => c.id === pilKlip) || t.clips.find(c => M.posisi >= c.start && M.posisi < c.start + c.len); }
function tanpaKlip(isi, t) {
  isi.innerHTML = `<div class="kosong"><p>${t.clips.length ? 'Ketuk klip di garis waktu untuk mengeditnya, atau buat yang baru.' : 'Track ini masih kosong.'}</p><button class="tb utama" id="k-baru">${ik('tambah')}Buat klip di bar ${Math.floor(M.posisi / 4) + 1}</button></div>`;
  $('#k-baru').onclick = () => { const s = Math.floor(M.posisi / 4) * 4, c = t.type === 'drum' ? klipDrum(s) : klipNada(s, 2); t.clips.push(c); pilKlip = c.id; catatUbah(); };
}
const pilihPanjang = c => `<select id="pj" aria-label="Panjang pola">${[1, 2, 4, 8].map(b => `<option value="${b}" ${c.pl === b * 4 ? 'selected' : ''}>${b} bar</option>`).join('')}</select>`;
function pasangPanjang(c) { $('#pj').onchange = e => { const l = c.pl; c.pl = e.target.value * 4; if (c.len <= l) c.len = c.pl; c.off = 0; catatUbah(); }; }
function panelPola(isi, t) {
  const c = klipEdit(t); if (!c) return tanpaKlip(isi, t);
  const n = c.pl * 4; isi.classList.add('penuh');
  isi.innerHTML = `<div class="alat">${pilihAlat(t)}${pilihPanjang(c)}<button class="tb" id="acak">Acak</button><button class="tb" id="kosongkan">Kosongkan</button></div><div class="langkah" data-klip="${c.id}">${BARIS.map((b, i) => `<div><button class="nb" data-coba="${b}">${namaPad(t, i)}</button>${Array.from({ length: n }, (_, s) => `<button class="st ${s % 8 < 4 ? '' : 'g'} ${s && s % 16 === 0 ? 'ab' : ''}" data-b="${b}" data-s="${s}" aria-pressed="${!!c.hits[b]?.includes(s)}" aria-label="${namaPad(t, i)} langkah ${s + 1}"></button>`).join('')}</div>`).join('')}</div>`;
  pasangAlat(t); pasangPanjang(c);
  $('.langkah', isi).onclick = e => {
    const d = e.target.dataset; if (d.coba) return tabuh(d.coba); if (!d.s) return; const h = c.hits[d.b] ||= [], s = +d.s, i = h.indexOf(s);
    if (i < 0) { h.push(s); if (!M.main) tabuh(d.b); } else h.splice(i, 1);
    e.target.setAttribute('aria-pressed', i < 0); catatUbah({ panel: false });
  };
  $('#kosongkan').onclick = () => { c.hits = {}; catatUbah(); };
  $('#acak').onclick = () => { const r = x => Math.random() < x; c.hits = { kick: [], snare: [], hat: [], perc: [], open: [] }; for (let s = 0; s < n; s++) { const m = s % 16; if (m === 0 || r(m % 4 === 2 ? .3 : .08)) c.hits.kick.push(s); if (m === 4 || m === 12 || (m === 15 && r(.3))) c.hits.snare.push(s); if (s % 2 === 0 || r(.15)) c.hits.hat.push(s); if (r(.06)) c.hits.perc.push(s); if (m === 14 && r(.4)) c.hits.open.push(s); } catatUbah(); };
}
function panelNot(isi, t) {
  const c = klipEdit(t); if (!c) return tanpaKlip(isi, t);
  const hi = 96, lo = 24, H = 22, W = 26, w = c.pl * 4 * W, tg = TANGGA[P.scale], dalam = n => tg.includes((((n - P.key) % 12) + 12) % 12);
  isi.classList.add('penuh');
  isi.innerHTML = `<div class="alat">${pilihAlat(t)}${pilihPanjang(c)}<select id="pn" aria-label="Panjang not">${[[.25, '1/16'], [.5, '1/8'], [1, '1/4'], [2, '1/2'], [4, '1 bar']].map(([v, n]) => `<option value="${v}" ${v === panjangNot ? 'selected' : ''}>Not ${n}</option>`).join('')}</select><button class="tb" id="kosongkan">Kosongkan</button><span class="kecil">Ketuk untuk menambah atau menghapus not. Tarik untuk menggeser.</span></div>
    <div class="pianoroll" data-klip="${c.id}"><div class="pr"><div class="nn">${Array.from({ length: hi - lo + 1 }, (_, i) => hi - i).map(n => `<button class="${HITAM.includes(n % 12) ? 'hh' : ''}" data-c="${n}">${KUNCI[n % 12]}${n % 12 ? '' : n / 12 - 1}</button>`).join('')}</div>
    <div id="kisi" style="width:${w}px;height:${(hi - lo + 1) * H}px;background:repeating-linear-gradient(90deg,#5a5a63 0 1px,transparent 1px ${W * 16}px),repeating-linear-gradient(90deg,#2f2f34 0 1px,transparent 1px ${W * 4}px),repeating-linear-gradient(90deg,#202024 0 1px,transparent 1px ${W}px),linear-gradient(${Array.from({ length: 12 }, (_, i) => { const n = hi - i, k = dalam(n) ? '#26262b' : '#19191c'; return `${k} ${i * H}px ${i * H + H - 1}px,#141416 ${i * H + H - 1}px ${i * H + H}px`; }).join(',')}) 0 0/100% ${12 * H}px"></div></div></div>`;
  pasangAlat(t); pasangPanjang(c); $('#pn').onchange = e => panjangNot = +e.target.value; $('#kosongkan').onclick = () => { c.notes = []; catatUbah(); };
  const K = $('#kisi'), letak = (el, n) => { el.style.cssText = `left:${n.t * 4 * W}px;top:${(hi - n.n) * H + 1}px;width:${Math.max(8, n.d * 4 * W - 1)}px`; };
  const pasang = n => { const el = document.createElement('div'); el.className = 'not'; letak(el, n); el._n = n; K.append(el); };
  c.notes.filter(n => n.t < c.pl).forEach(pasang);
  let g = null;
  K.onpointerdown = e => { const el = e.target.closest('.not'); if (!el) return; e.preventDefault(); K.setPointerCapture(e.pointerId); const r = el.getBoundingClientRect(); g = { el, n: el._n, a: { ...el._n }, x: e.clientX, y: e.clientY, uk: r.right - e.clientX < Math.min(12, r.width / 3) }; };
  K.onpointermove = e => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.jalan && Math.hypot(dx, dy) < 5) return; g.jalan = true; const q = Math.round(dx / W) / 4;
    if (g.uk) g.n.d = Math.max(.25, Math.round((g.a.d + q) * 4) / 4); else { g.n.t = jepit(g.a.t + q, 0, c.pl - .25); const nn = jepit(g.a.n - Math.round(dy / H), lo, hi); if (nn !== g.n.n) { g.n.n = nn; if (!M.main) cobaNada(nn); } } letak(g.el, g.n);
  };
  let baruTarik = false;
  K.onpointerup = () => { if (!g) return; if (!g.jalan) { c.notes.splice(c.notes.indexOf(g.n), 1); g.el.remove(); } g = null; baruTarik = true; setTimeout(() => baruTarik = false, 50); catatUbah({ panel: false }); };
  K.onpointercancel = () => { g = null; catatUbah(); };
  K.onclick = e => { if (baruTarik || e.target !== K) return; const r = K.getBoundingClientRect(), n = { t: Math.floor((e.clientX - r.left) / W) / 4, d: panjangNot, n: hi - Math.floor((e.clientY - r.top) / H), v: .8 }; if (n.n < lo) return; c.notes.push(n); pasang(n); if (!M.main) cobaNada(n.n); catatUbah({ panel: false }); };
  $('.nn', isi).onclick = e => e.target.dataset.c && cobaNada(+e.target.dataset.c);
  const rt = c.notes.length ? c.notes.reduce((s, n) => s + n.n, 0) / c.notes.length : t.inst.startsWith('bass') ? 38 : 64, pr = $('.pianoroll', isi); pr.scrollTop = (hi - rt) * H - pr.clientHeight / 2;
}
const EFEK = KELOMPOK.flatMap(k => k[1]); let kelPreset = 0;
function panelEfek(isi, t) {
  const samaP = p => EFEK.every(([k]) => Math.abs((t.fx[k] || 0) - (p[k] || 0)) < .001), nilai = ([k, , a]) => { const v = t.fx[k] || 0; return a ? `${v > 0 ? '+' : ''}${+v.toFixed(1)} dB` : Math.round(v * 100) + '%'; };
  isi.innerHTML = `<div class="pil kategori">${PRESET.map(([n], i) => `<button data-kp="${i}" aria-pressed="${i === kelPreset}">${n}</button>`).join('')}</div><div class="pil">${PRESET[kelPreset][1].map(([n, p], i) => `<button data-p="${i}" aria-pressed="${samaP(p)}">${n}</button>`).join('')}</div>
    ${KELOMPOK.map(([n, isiK]) => `<h3>${n}</h3><div class="efek">${isiK.map(e => `<label>${e[1]} <output>${nilai(e)}</output><input type="range" id="fx-${e[0]}" data-fx="${e[0]}" min="${e[2] ?? 0}" max="${e[3] ?? 1}" step="${e[2] ? .5 : .01}" value="${t.fx[e[0]] || 0}"></label>`).join('')}</div>`).join('')}`;
  const ps = PRESET[kelPreset][1]; $$('[data-kp]', isi).forEach(b => b.onclick = () => { kelPreset = +b.dataset.kp; gambarPanel(); });
  $$('[data-p]', isi).forEach(b => b.onclick = () => { t.fx = { ...X.FX0, ...ps[b.dataset.p][1] }; catatUbah({ papan: false }); });
  $$('[data-fx]', isi).forEach(i => { i.oninput = () => { t.fx[i.dataset.fx] = +i.value; $('output', i.parentNode).textContent = nilai(EFEK.find(e => e[0] === i.dataset.fx)); X.terapkan(); }; i.onchange = () => { catatUbah({ papan: false, panel: false }); $$('[data-p]', isi).forEach(b => b.setAttribute('aria-pressed', samaP(ps[b.dataset.p][1]))); }; });
}
// ---------- volume dan efek yang berubah sepanjang lagu ----------
let otoKini = 'vol', otoPilih = -1;
function panelOto(isi, t) {
  const [nama, lo, hi] = X.OTO[otoKini], T = t.auto?.[otoKini] || [], akhir = Math.max(16, Math.ceil(X.akhirLagu(P) / 4) * 4), H = 130, W = Math.max(isi.clientWidth - 24, akhir * 5), px = b => b / akhir * (W - 20) + 10, py = v => 12 + (hi - v) / (hi - lo) * (H - 24);
  const dasar = { vol: t.vol, pan: t.pan, filter: 1 }[otoKini] ?? t.fx[otoKini] ?? 0, tulis = v => hi === 15 ? `${v > 0 ? '+' : ''}${v.toFixed(1)} dB` : otoKini === 'pan' ? (Math.abs(v) < .03 ? 'tengah' : `${v < 0 ? 'kiri' : 'kanan'} ${Math.round(Math.abs(v) * 100)}%`) : Math.round(v * 100) + '%';
  if (otoPilih >= T.length) otoPilih = -1; const garis = () => T.length ? `M0 ${py(T[0][1])}` + T.map(([b, v]) => `L${px(b)} ${py(v)}`).join('') + `L${W} ${py(T.at(-1)[1])}` : `M0 ${py(dasar)}L${W} ${py(dasar)}`;
  isi.innerHTML = `<div class="pil">${Object.entries(X.OTO).map(([k, [n]]) => `<button data-o="${k}" aria-pressed="${k === otoKini}">${n}${t.auto?.[k]?.length ? ' •' : ''}</button>`).join('')}</div>
    <div class="oto"><svg width="${W}" height="${H}" role="img" aria-label="Garis ${nama} sepanjang lagu">${Array.from({ length: akhir / 4 + 1 }, (_, i) => `<path d="M${px(i * 4)} 0V${H}" stroke="#ffffff${i % 4 ? '12' : '30'}"/>`).join('')}<path id="oto-g" d="${garis()}" fill="none" stroke="${t.color}" stroke-width="2.5" ${T.length ? '' : 'stroke-dasharray="5 5"'}/>${T.map(([b, v], i) => `<g data-i="${i}"><circle cx="${px(b)}" cy="${py(v)}" r="${i === otoPilih ? 9 : 6}" fill="${i === otoPilih ? '#fff' : t.color}"/><circle class="kena" cx="${px(b)}" cy="${py(v)}" r="20"/></g>`).join('')}</svg><div class="jrm" id="oto-j"></div></div>
    <div class="alat" style="margin-top:10px"><button class="tb" id="oto-in">Masuk pelan</button><button class="tb" id="oto-out">Keluar pelan</button><button class="tb" id="oto-hapus" ${otoPilih < 0 ? 'disabled' : ''}>${ik('hapus')}Titik</button><button class="tb" id="oto-kosong" ${T.length ? '' : 'disabled'}>Kosongkan</button><span class="kecil" id="oto-ket">${otoPilih >= 0 ? `Bar ${Math.floor(T[otoPilih][0] / 4) + 1}: ${tulis(T[otoPilih][1])}` : 'Ketuk untuk menambah titik, tarik untuk menggesernya.'}</span></div>`;
  const simpan = L => { t.auto = { ...t.auto, [otoKini]: L.sort((a, b) => a[0] - b[0]) }; if (!L.length) delete t.auto[otoKini]; if (!Object.keys(t.auto).length) delete t.auto; catatUbah({ papan: false }); }, svg = $('svg', isi), nilai = y => jepit(hi - (y - 12) / (H - 24) * (hi - lo), lo, hi), ketuk = x => jepit(Math.round((x - 10) / (W - 20) * akhir * 2) / 2, 0, akhir);
  $$('[data-o]', isi).forEach(b => b.onclick = () => { otoKini = b.dataset.o; otoPilih = -1; gambarPanel(); });
  svg.onclick = e => { if (e.target.closest('[data-i]')) return; const r = svg.getBoundingClientRect(), n = [ketuk(e.clientX - r.left), nilai(e.clientY - r.top)], L = [...T.filter(x => x[0] !== n[0]), n].sort((a, b) => a[0] - b[0]); otoPilih = L.indexOf(n); simpan(L); };
  $$('[data-i]', svg).forEach(g => g.onpointerdown = e => {
    const i = +g.dataset.i, r = svg.getBoundingClientRect(); let geser = false; g.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY;
    g.onpointermove = m => { if (!geser && Math.hypot(m.clientX - x0, m.clientY - y0) < 4) return; geser = true; T[i] = [jepit(ketuk(m.clientX - r.left), T[i - 1] ? T[i - 1][0] + .5 : 0, T[i + 1] ? T[i + 1][0] - .5 : akhir), nilai(m.clientY - r.top)]; $$('circle', g).forEach(c => { c.setAttribute('cx', px(T[i][0])); c.setAttribute('cy', py(T[i][1])); }); $('#oto-g').setAttribute('d', garis()); $('#oto-ket').textContent = `Bar ${Math.floor(T[i][0] / 4) + 1}: ${tulis(T[i][1])}`; };
    g.onpointerup = g.onpointercancel = () => { g.onpointermove = g.onpointerup = g.onpointercancel = null; otoPilih = i; if (geser) simpan([...T]); else gambarPanel(); };
  });
  const puncak = otoKini === 'pan' ? 1 : hi === 15 ? 0 : dasar || (otoKini === 'vol' ? .8 : .5), dasarBawah = otoKini === 'pan' ? -1 : lo, ujung = Math.max(8, X.akhirLagu(P)), p = Math.min(16, ujung / 4);
  $('#oto-in').onclick = () => { otoPilih = -1; simpan([[0, dasarBawah], [p, puncak], ...T.filter(x => x[0] > p)]); }; $('#oto-out').onclick = () => { otoPilih = -1; simpan([...(T.length ? T.filter(x => x[0] < ujung - p) : []), [ujung - p, T.length ? X.nilaiOto(T, ujung - p) : puncak], [ujung, dasarBawah]]); };
  $('#oto-hapus').onclick = () => { const L = T.filter((_, i) => i !== otoPilih); otoPilih = -1; simpan(L); }; $('#oto-kosong').onclick = () => { otoPilih = -1; simpan([]); };
  otoLebar = b => px(b);
}
let otoLebar = null;
function panelMixer(isi) {
  isi.innerHTML = P.tracks.length ? `<div class="mixer">${P.tracks.map(t => `<div class="jalur" data-j="${t.id}" style="--w:${t.color}"><b>${esc(t.name)}</b><input type="range" id="pan-${t.id}" data-pan min="-1" max="1" step=".05" value="${t.pan}" aria-label="Kiri kanan ${esc(t.name)}"><div class="fader"><input type="range" id="vol-${t.id}" data-vol min="0" max="1" step=".01" value="${t.vol}" aria-label="Volume ${esc(t.name)}"><div class="vu"><i></i></div></div><output class="kecil">${Math.round(t.vol * 100)}</output></div>`).join('')}</div>` : '<div class="kosong"><p>Tambah track dulu untuk mengatur volumenya.</p></div>';
  $$('.jalur', isi).forEach(j => { const t = P.tracks.find(x => x.id === j.dataset.j), v = $('[data-vol]', j), p = $('[data-pan]', j), slesai = () => catatUbah({ papan: false, panel: false });
    v.oninput = () => { t.vol = +v.value; $('output', j).textContent = Math.round(t.vol * 100); X.terapkan(); }; p.oninput = () => { t.pan = Math.abs(p.value) < .08 ? 0 : +p.value; X.terapkan(); }; v.onchange = p.onchange = slesai; p.ondblclick = () => { p.value = t.pan = 0; X.terapkan(); slesai(); }; });
}

// ---------- gerak tiap frame ----------
let ikonMain = null, stLama = [];
function gambarJarum() {
  const b = M.main ? X.posisiKini() : M.posisi, j = $('#jarum'); if (!j) return b;
  j.style.transform = `translateX(${Math.max(0, b) * zoom - 1}px)`; return b;
}
function frame() {
  requestAnimationFrame(frame); if (!P || !$('#waktu')) return;
  const b = gambarJarum(), g = $('#gulir'), x = Math.max(0, b), s = x * X.detikPerKetuk(P), aba = M.rekam && b < M.rekam.mulai - .02;
  $('#waktu').innerHTML = aba ? `${Math.min(4, 5 - Math.ceil(M.rekam.mulai - b))}<small>aba-aba</small>` : `${Math.floor(x / 4) + 1}.${Math.floor(x % 4) + 1}<small>${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}</small>`;
  if (ikonMain !== M.main || !$('#tb-main svg')) { ikonMain = M.main; $('#tb-main').innerHTML = ik(M.main ? 'jeda' : 'main'); $('#tb-main').setAttribute('aria-label', M.main ? 'Jeda' : 'Putar'); }
  if (M.main && !tarik) { const kp = $('.pojok').offsetWidth, px = x * zoom - g.scrollLeft, l = g.clientWidth - kp; if (px > l * .92 || px < -5) g.scrollLeft = x * zoom - l * .12; }
  const oj = $('#oto-j'); if (oj && otoLebar) oj.style.transform = `translateX(${otoLebar(x)}px)`;
  const br = $('#baru'); if (br && M.rekam && !aba) { br.style.width = Math.max(0, (b - M.rekam.mulai) * zoom) + 'px'; if (b > jumlahBarTampil() - 4) lebarkan(); }
  for (const t of P.tracks) { const k = M.kanal.get(t.id), v = k && M.ctx.state === 'running' ? Math.min(1, X.level(k.an) ** .6) : 0; const a = $(`[data-t="${t.id}"] .vu i`); if (a) a.style.transform = `scaleX(${v})`; if (tab === 'mixer') { const m = $(`[data-j="${t.id}"] .vu i`); if (m) m.style.transform = `scaleY(${v})`; } }
  const mv = $('#m-vu'); if (mv) mv.style.transform = `scaleX(${Math.min(1, X.levelMik() ** .6)})`;
  stLama.forEach(e => e.classList.remove('kini')); stLama = [];
  const lg = $('.langkah'); if (lg && M.main) { const c = cariKlip(lg.dataset.klip)[1]; if (c && x >= c.start && x < c.start + c.len) { stLama = $$(`[data-s="${Math.floor(((x - c.start + (c.off || 0)) % c.pl) * 4)}"]`, lg); stLama.forEach(e => e.classList.add('kini')); } }
}
const jumlahBarTampil = () => $('#angka').offsetWidth / zoom;
function lebarkan() { const w = $('#angka').offsetWidth + 64 * zoom; $('#angka').style.width = w + 'px'; $('.garis-bar').style.width = w + 'px'; $$('.lajur').forEach(l => l.style.width = w + 'px'); }

// ---------- keyboard ----------
const HURUF = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15 }, tekan = new Map();
addEventListener('keydown', e => {
  if (!P || lembar.open || e.target.matches('input:not([type=range]):not([type=checkbox]),select')) return;
  const c = klip(), pr = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (pr) { const f = { z: () => e.shiftKey ? mundur(redo, undo) : mundur(undo, redo), y: () => mundur(redo, undo), d: () => c && AKSI.salin(...cariKlip(pilKlip)), b: () => c && AKSI.bagi(...cariKlip(pilKlip)) }[k]; if (f && !M.rekam) { e.preventDefault(); f(); } return; }
  if (e.repeat || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); e.target.blur?.(); return togelMain(); }
  if (e.shiftKey) { if (k === 'r') togelRekam(); return; }
  if ((k === 'delete' || k === 'backspace') && c) return AKSI.hapus(...cariKlip(pilKlip));
  const t = track();
  if (t?.type === 'synth' && e.code in HURUF) { const n = oktaf * 12 + 12 + HURUF[e.code]; tekan.set(e.code, n); tekanNada(n); }
  if (t?.type === 'drum' && /^Digit[1-8]$/.test(e.code)) tabuh(BARIS[e.code[5] - 1]);
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target.matches?.('button')) e.preventDefault(); if (tekan.has(e.code)) { lepasNada(tekan.get(e.code)); tekan.delete(e.code); } });
addEventListener('blur', () => { for (const n of [...bunyi.keys()]) lepasNada(n); tekan.clear(); });

// ---------- mulai ----------
if (!await D.buka()) setTimeout(() => kabar('Penyimpanan browser tidak aktif. Lagu akan hilang saat halaman ditutup.'), 500);
await Api.mulai();
Alat.mulai({ $, $$, esc, ik, lembar, bukaLembar, kabar, unduh, lama, catatUbah, taruhLagu, proyek: () => P }); Alat.pasangTutup();
Olah.mulai({ $, $$, esc, ik, lembar, bukaLembar, kabar, unduh, lama, catatUbah, taruhLagu, warnaBaru, namaFile, proyek: () => P, sampulPolos: Sos.sampulPolos, artis: () => Api.A.aku?.tampil || '',
  pilih(t, c, ke) { pilTrack = t.id; pilKlip = c?.id || null; tab = ke; panelTutup = false; catatUbah(); tampakkan(); }, async studioBaru({ nama, bpm, key, scale }) { const p = buatProyek(nama, { bpm, key, scale }); await D.simpanProyek(p); await studio(p); } });
Sos.mulai({ $, $$, esc, ik, app, lembar, bukaLembar, kabar, pustaka, lembarBaru, bukaKolab, forkLagu, studio, diStudio: () => !!P, keluarStudio, proyekTerakhir: async () => { const p = ingat('buka') && await D.ambilProyek(ingat('buka')); if (p) await studio(p); return !!p; } });
await Sos.awal();
requestAnimationFrame(frame);
D.bersihkan().catch(() => {});
if ('serviceWorker' in navigator && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
