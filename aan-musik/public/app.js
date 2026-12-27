import * as X from './mesin.js';
import { KIT, ALAT, BARIS, bunyiDrum, bunyiNada } from './suara.js';
import { KUNCI, WARNA, LOOP, TEMPLATE, PRESET, id, buatTrack, klipDrum, klipNada, laguContoh, rapikan } from './pola.js';
import { TANGGA, luruskan } from './nada.js';
import * as D from './simpan.js';
const { M } = X;

const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const GAMBAR = {
  kembali: 'M15 5l-7 7 7 7', urung: 'M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-4', ulang: 'M16 5l4 4-4 4M20 9H10a6 6 0 000 12h4', main: 'M7 4.5v15l12-7.5z', jeda: 'M8 5v14M16 5v14', awal: 'M6 5v14M19 5L9 12l10 7z',
  metro: 'M9 3h6l4 18H5zM12 15l6-9M7 15h10', putaran: 'M4 12V9a3 3 0 013-3h12M16 3l3 3-3 3M20 12v3a3 3 0 01-3 3H5M8 21l-3-3 3-3', tambah: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', mik: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
  drum: 'M4 9c0 3 16 3 16 0S4 6 4 9v8c0 3 16 3 16 0V9M3 3l7 5M21 3l-7 5', synth: 'M3 5h18v14H3zM9 5v14M15 5v14M7.500 5v7h3V5M13.500 5v7h3V5', pad: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', loop: 'M12 3v11M12 3l7 2v4l-7-2M12 17a3.500 3 0 11-7 0 3.500 3 0 017 0', impor: 'M12 15V4M8 8l4-4 4 4M4 15v5h16v-5', unduh: 'M12 4v11M8 11l4 4 4-4M4 15v5h16v-5',
  bagi: 'M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4', salin: 'M9 9h11v11H9zM15 9V4H4v11h5', hapus: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', nada: 'M3 15c3 0 3-8 6-8s3 10 6 10 3-6 6-6', titik: 'M12 5h.01M12 12h.01M12 19h.01', besar: 'M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4M8.500 11h5M11 8.500v5', kecil: 'M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4M8.500 11h5', turun: 'M6 9l6 6 6-6', naik: 'M6 15l6-6 6 6', edit: 'M4 20l1-4L16 5l3 3L8 19z',
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${GAMBAR[n]}"/></svg>`;
const ikTrack = t => ik(t.type === 'audio' ? 'mik' : t.type);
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

// ---------- beranda ----------
async function beranda() {
  if (M.rekam) await berhentiRekam();
  X.berhenti(); X.tutupMik(); await simpanKini(); P = null; M.proyek = null; ingat('buka', '');
  const semua = await D.semuaProyek();
  const mini = p => {
    const akhir = X.akhirLagu(p) || 1, n = Math.max(4, p.tracks.length), h = 100 / n;
    return p.tracks.map((t, i) => t.clips.map(c => `<i style="left:${c.start / akhir * 100}%;width:calc(${X.panjangKlip(p, c) / akhir * 100}% - 1px);top:calc(${i * h}% + 1px);height:calc(${h}% - 2px);background:${t.color}"></i>`).join('')).join('');
  };
  app.innerHTML = `<main class="beranda">
    <header><h1>Aan Musik</h1><p>Rekam, susun, dan mix lagumu langsung di HP atau laptop.</p></header>
    <div class="mulai">${TEMPLATE.map((t, i) => `<button data-tpl="${i}" style="background:${t.warna}">${ik(t.ikon)}<span><b>${t.nama}</b><span>${t.ket}</span></span></button>`).join('')}</div>
    <section class="lagu"><div class="atas"><h2>Lagu saya</h2><button class="tb" id="b-impor">${ik('impor')}Buka file .aan</button></div>
    ${semua.length ? `<ul>${semua.map(p => `<li><button class="buka" data-buka="${esc(p.id)}"><span class="mini">${mini(p)}</span><span><b>${esc(p.name)}</b><span class="kecil">${p.tracks.length} track · ${p.bpm} BPM · ${new Date(p.ubah).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span></span></button><button class="ib" data-menu="${esc(p.id)}" aria-label="Pilihan untuk ${esc(p.name)}">${ik('titik')}</button></li>`).join('')}</ul>` : '<p class="kecil">Belum ada lagu. Pilih salah satu di atas untuk mulai.</p>'}
    <p class="kecil" style="margin-top:16px">Lagu tersimpan di perangkat ini saja. Unduh file .aan untuk cadangan.</p></section></main>`;
  $$('[data-tpl]').forEach(b => b.onclick = async () => { const p = TEMPLATE[b.dataset.tpl].buat(); await D.simpanProyek(p); studio(p); });
  $$('[data-buka]').forEach(b => b.onclick = async () => studio(await D.ambilProyek(b.dataset.buka)));
  $$('[data-menu]').forEach(b => b.onclick = () => menuLagu(semua.find(p => p.id === b.dataset.menu)));
  $('#b-impor').onclick = () => $('#pilih-lagu').click();
}
function menuLagu(p) {
  bukaLembar(p.name, `<div class="pilihan"><button id="m-salin">${ik('salin')}Duplikat</button><button id="m-hapus">${ik('hapus')}Hapus lagu</button></div>`);
  $('#m-salin').onclick = async () => { await D.simpanProyek({ ...structuredClone(p), id: id(), name: (p.name + ' (salinan)').slice(0, 60), ubah: Date.now() }); lembar.close(); beranda(); };
  $('#m-hapus').onclick = () => {
    bukaLembar('Hapus lagu ini?', `<p>“${esc(p.name)}” dan rekamannya akan hilang dari perangkat ini dan tidak bisa dikembalikan.</p><div class="kaki"><button class="tb" data-tutup>Batal</button><button class="tb bahaya" id="m-ya">Hapus lagu</button></div>`);
    $('#m-ya').onclick = async () => { await D.hapusProyek(p.id); lembar.close(); beranda(); };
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
lembar.addEventListener('close', () => X.hentikanCoba());

// ---------- studio ----------
async function studio(p) {
  P = p; M.proyek = p; M.posisi = 0; M.loop = null; undo = []; redo = []; cap = potret(); tersimpan = true; ingat('buka', p.id);
  pilTrack = p.tracks[0]?.id; pilKlip = null; tab = 'main'; panelTutup = innerHeight < 480;
  app.innerHTML = `<main class="studio">
    <div class="atas-studio"><button class="ib" id="tb-kembali" aria-label="Ke daftar lagu">${ik('kembali')}</button><input type="text" id="nama" aria-label="Nama lagu" maxlength="60" autocomplete="off">
      <button class="ib" id="tb-undo" aria-label="Urungkan">${ik('urung')}</button><button class="ib" id="tb-redo" aria-label="Ulangi">${ik('ulang')}</button><button class="tb utama" id="tb-ekspor">Simpan lagu</button></div>
    <div class="tengah"><div id="gulir"><div id="papan"></div></div><div id="aksi" class="aksi" hidden></div></div>
    <div class="transport"><button class="ib" id="tb-awal" aria-label="Ke awal">${ik('awal')}</button><button class="ib" id="tb-main" aria-label="Putar">${ik('main')}</button><button class="ib" id="tb-rekam" aria-label="Rekam" aria-pressed="false"><i></i></button>
      <div id="waktu"></div><button id="tempo" aria-label="Tempo dan nada dasar"></button><button class="ib" id="tb-metro" aria-label="Metronom" aria-pressed="${M.metro}">${ik('metro')}</button><button class="ib" id="tb-loop" aria-label="Ulangi bagian" aria-pressed="false">${ik('putaran')}</button></div>
    <section class="panel" id="panel" aria-label="Alat track"></section></main>`;
  $('#nama').value = p.name;
  $('#nama').onchange = e => { P.name = e.target.value.trim() || 'Tanpa judul'; e.target.value = P.name; catatUbah({ papan: false, panel: false }); };
  $('#tb-kembali').onclick = beranda; $('#tb-undo').onclick = () => mundur(undo, redo); $('#tb-redo').onclick = () => mundur(redo, undo);
  $('#tb-ekspor').onclick = lembarEkspor; $('#tb-main').onclick = togelMain; $('#tb-rekam').onclick = togelRekam;
  $('#tb-awal').onclick = () => { if (M.rekam) return; X.lompat(0); $('#gulir').scrollLeft = 0; };
  $('#tb-metro').onclick = e => { M.metro = !M.metro; e.currentTarget.setAttribute('aria-pressed', M.metro); };
  $('#tb-loop').onclick = togelLoop; $('#tempo').onclick = lembarTempo;
  tulisTempo(); tombolUndo(); gambarPapan(); gambarPanel();
  try {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, hilang = await D.muatAudio(new O(1, 1, 44100), p);
    if (hilang) kabar(`${hilang} rekaman tidak ditemukan di perangkat ini.`);
  } catch { kabar('Sebagian rekaman gagal dimuat.'); }
  if (P === p) gambarPapan();
}
const tulisTempo = () => $('#tempo').innerHTML = `${P.bpm}<small>${KUNCI[P.key]}${P.scale === 'minor' ? 'm' : ''}</small>`;

const jumlahBar = () => Math.max(24, Math.ceil(Math.max(X.akhirLagu(P), M.posisi) / 4) + 8);
function gambarPapan() {
  if (!P) return;
  const bar = jumlahBar(), w = bar * 4 * zoom, lebar = zoom * 4, tiap = lebar < 44 ? 4 : 1;
  $('#papan').innerHTML = `
    <div class="garis-bar" style="width:${w}px;background:repeating-linear-gradient(90deg,#5d3349 0 1px,transparent 1px ${lebar}px)${zoom >= 20 ? `,repeating-linear-gradient(90deg,#421f33 0 1px,transparent 1px ${zoom}px)` : ''}"></div>
    <div class="penggaris"><div class="pojok"><button class="ib" id="z-kecil" aria-label="Perkecil">${ik('kecil')}</button><button class="ib" id="z-besar" aria-label="Perbesar">${ik('besar')}</button></div>
      <div id="angka" style="width:${w}px">${Array.from({ length: bar }, (_, i) => i % tiap ? '' : `<span style="left:${i * lebar}px">${i + 1}</span>`).join('')}<div id="pita" hidden><i data-u="0"></i><i data-u="1"></i></div></div></div>
    ${P.tracks.map(t => `<div class="track ${t.id === pilTrack ? 'pilih' : ''} ${X.terdengar(P, t) ? '' : 'diam'}" data-t="${t.id}" style="--w:${t.color}"><div class="kepala">
      <button class="nm" aria-label="Pilih track ${esc(t.name)}">${ikTrack(t)}<span>${esc(t.name)}</span></button><div class="vu"><i></i></div>
      <button class="ms diamkan" aria-pressed="${t.mute}" aria-label="Bisukan ${esc(t.name)}">M</button><button class="ms solo" aria-pressed="${t.solo}" aria-label="Solo ${esc(t.name)}">S</button></div>
      <div class="lajur" style="width:${w}px">${t.clips.map(c => `<div class="klip ${c.id === pilKlip ? 'pilih' : ''}" data-k="${c.id}" style="left:${c.start * zoom}px;width:${Math.max(6, X.panjangKlip(P, c) * zoom - 1)}px"><canvas></canvas><b>${esc(c.buf ? c.name + (c.asli ? ' · nada otomatis' : '') : c.hits ? KIT[t.inst].nama : ALAT[t.inst].nama)}</b><div class="tepi ki" data-e="ki"></div><div class="tepi ka" data-e="ka"></div></div>`).join('')}</div></div>`).join('')}
    <div class="tambah-track"><button class="tb" id="t-track">${ik('tambah')}Tambah track</button><button class="tb" id="t-loop">${ik('loop')}Loop</button></div>
    <div id="jarum"></div>`;
  for (const t of P.tracks) for (const c of t.clips) gambarKlip($(`[data-k="${c.id}"] canvas`), t, c);
  $('#z-kecil').onclick = () => aturZoom(zoom / 1.4); $('#z-besar').onclick = () => aturZoom(zoom * 1.4);
  $('#t-track').onclick = lembarTrack; $('#t-loop').onclick = lembarLoop;
  gambarPita(); gambarAksi(); gambarJarum();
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
  const pj = X.panjangKlip(P, c), w = jepit(Math.round(pj * zoom * 1.5), 8, 4000), h = 80, g = cv.getContext('2d'); cv.width = w; cv.height = h; g.fillStyle = '#2b1220cc';
  if (c.buf) {
    const b = X.audioBuf.get(c.buf); if (!b) return;
    const d = b.getChannelData(0), a = c.off * b.sampleRate, n = c.dur * b.sampleRate / w, lgk = Math.max(1, Math.floor(n / 60));
    for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.floor(a + x * n), e = Math.min(d.length, a + (x + 1) * n); i < e; i += lgk) m = Math.max(m, Math.abs(d[i])); m = Math.min(1, m ** .7 * (c.gain ?? 1)); g.fillRect(x, h / 2 - m * h / 2, 1, Math.max(1, m * h)); }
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
  a.innerHTML = `${c.buf ? `<button data-a="nada" aria-label="Nada otomatis">${ik('nada')}Nada</button>` : `<button data-a="edit">${ik('edit')}Edit</button>`}<button data-a="bagi">${ik('bagi')}Bagi</button><button data-a="salin">${ik('salin')}Duplikat</button><button data-a="hapus">${ik('hapus')}Hapus</button><button data-a="x" aria-label="Batal pilih">${ik('x')}</button>`;
  $$('button', a).forEach(b => b.onclick = () => AKSI[b.dataset.a](t, c));
}
const AKSI = {
  x() { pilKlip = null; gambarPapan(); gambarPanel(); },
  edit() { tab = 'edit'; panelTutup = false; gambarPanel(); },
  hapus(t, c) { if (M.rekam) return; t.clips = t.clips.filter(k => k !== c); pilKlip = null; catatUbah(); },
  salin(t, c) { const b = { ...structuredClone(c), id: id(), start: c.start + X.panjangKlip(P, c) }; if (!c.buf) b.start = Math.round(b.start * 4) / 4; t.clips.push(b); pilKlip = b.id; catatUbah(); tampakkan(); },
  bagi(t, c) {
    const pos = M.main ? X.posisiKini() : M.posisi, d = (c.buf ? pos : Math.round(pos * 4) / 4) - c.start;
    if (d < .05 || d > X.panjangKlip(P, c) - .05) return kabar('Geser garis putar ke dalam klip dulu, lalu ketuk Bagi.');
    const b = { ...structuredClone(c), id: id(), start: c.start + d }, s = d * X.detikPerKetuk(P);
    if (c.buf) { b.off += s; b.dur -= s; c.dur = s; } else { b.off = ((c.off || 0) + d) % c.pl; b.len -= d; c.len = d; }
    t.clips.push(b); pilKlip = b.id; catatUbah();
  },
  nada: lembarNada,
};
function lembarNada(t, c) {
  bukaLembar('Nada otomatis', `<p>Meluruskan nada vokal ke tangga nada lagu. Paling bagus untuk satu suara tanpa musik di belakangnya.</p>
    <div class="bid"><label>Nada dasar<select id="n-kunci">${KUNCI.map((k, i) => `<option value="${i}" ${i === P.key ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>Tangga nada<select id="n-tangga"><option value="mayor">Mayor</option><option value="minor" ${P.scale === 'minor' ? 'selected' : ''}>Minor</option></select></label></div>
    <div class="bid"><label>Kekuatan<select id="n-kuat"><option value="0">Mati (hanya geser nada)</option><option value=".55">Alami</option><option value=".85">Kuat</option><option value="1" selected>Robot</option></select></label>
    <label>Geser nada<select id="n-geser">${Array.from({ length: 25 }, (_, i) => 12 - i).map(n => `<option value="${n}" ${n ? '' : 'selected'}>${n > 0 ? '+' : ''}${n} semitone</option>`).join('')}</select></label></div>
    <div class="kaki">${c.asli ? '<button class="tb" id="n-asli">Kembalikan asli</button>' : ''}<button class="tb utama" id="n-ok">Terapkan</button></div>`);
  if (c.asli) $('#n-asli').onclick = () => { c.buf = c.asli; delete c.asli; lembar.close(); catatUbah(); };
  $('#n-ok').onclick = async e => {
    const b = e.currentTarget, sumber = X.audioBuf.get(c.asli || c.buf); if (!sumber) return kabar('Rekamannya tidak ditemukan.');
    b.disabled = true; b.textContent = 'Memproses…'; await new Promise(r => setTimeout(r, 60));
    const o = { kunci: +$('#n-kunci').value, tangga: TANGGA[$('#n-tangga').value], kuat: +$('#n-kuat').value, geser: +$('#n-geser').value };
    try {
      const n = sumber.length, sr = sumber.sampleRate, mono = new Float32Array(n), J = sumber.numberOfChannels; for (let i = 0; i < J; i++) sumber.getChannelData(i).forEach((v, k) => mono[k] += v / J);
      const h = luruskan(mono, sr, o), baru = X.siap().createBuffer(1, n, sr); baru.copyToChannel(h, 0);
      const bid = await D.simpanAudio(baru), kini = cariKlip(c.id)[1]; if (!kini) return lembar.close();
      kini.asli ||= kini.buf; kini.buf = bid; lembar.close(); catatUbah(); kabar('Nada sudah diluruskan.');
    } catch { b.disabled = false; b.textContent = 'Terapkan'; kabar('Gagal memproses klip ini.'); }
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
    if (c.buf) c.dur = jepit(asal.dur + snap(dx) * spb, .05, (X.audioBuf.get(c.buf)?.duration ?? asal.off + asal.dur) - c.off); else c.len = Math.max(.5, asal.len + snap(dx));
  } else {
    if (c.buf) { const d = jepit(snap(dx) * spb, -Math.min(asal.off, asal.start * spb), asal.dur - .05); c.off = asal.off + d; c.dur = asal.dur - d; c.start = asal.start + d / spb; }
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
  const tb = (type, k, n, i) => `<button data-type="${type}" data-inst="${k}">${ik(i)}${n}</button>`;
  bukaLembar('Tambah track', `<h3>Suara</h3><div class="pilihan">${tb('audio', '', 'Mikrofon', 'mik')}<button id="t-impor">${ik('impor')}Impor file audio</button></div>
    <h3>Drum</h3><div class="pilihan">${Object.entries(KIT).map(([k, v]) => tb('drum', k, v.nama, 'drum')).join('')}</div>
    <h3>Alat musik</h3><div class="pilihan">${Object.entries(ALAT).map(([k, v]) => tb('synth', k, v.nama, 'synth')).join('')}</div>`);
  $$('[data-type]', lembar).forEach(b => b.onclick = () => { lembar.close(); tambahTrack(b.dataset.type, b.dataset.inst); });
  $('#t-impor').onclick = () => { lembar.close(); $('#pilih-audio').click(); };
}
$('#pilih-audio').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !P) return;
  kabar('Membuka audio…');
  try {
    const p = P, buf = await X.siap().decodeAudioData(await f.arrayBuffer()), bid = await D.simpanAudio(buf); if (P !== p) return;
    let t = track(); if (t?.type !== 'audio' || t.clips.length) { t = buatTrack('audio', '', { name: f.name.replace(/\.\w+$/, '').slice(0, 40), color: warnaBaru() }); P.tracks.push(t); }
    const c = { id: id(), start: Math.max(0, Math.round(M.posisi)), buf: bid, name: f.name.replace(/\.\w+$/, '').slice(0, 40), off: 0, dur: buf.duration }; t.clips.push(c); pilTrack = t.id; pilKlip = c.id; tab = 'main'; catatUbah(); tampakkan(); kabar('Audio sudah masuk.');
  } catch { kabar('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); }
};
function lembarLoop() {
  let saring = 'drum', coba = null, tm;
  bukaLembar('Loop siap pakai', `<p class="kecil">Mengikuti tempo dan nada dasar lagumu, dan bisa diedit setelah dimasukkan.</p><div class="pil" style="margin:12px 0">${[['drum', 'Drum'], ['akor', 'Akor dan melodi'], ['bas', 'Bas']].map(([k, n]) => `<button data-s="${k}">${n}</button>`).join('')}</div><div id="l-isi"></div>`);
  const isi = () => {
    $$('[data-s]', lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.s === saring));
    $('#l-isi').innerHTML = LOOP.map((l, i) => ({ l, i })).filter(({ l }) => saring === (l.type === 'drum' ? 'drum' : l.inst.startsWith('bass') ? 'bas' : 'akor')).map(({ l, i }) => `<div class="loop"><button class="ib" data-coba="${i}" aria-label="${coba === i ? 'Hentikan' : 'Dengar'} ${l.nama}">${ik(coba === i ? 'jeda' : 'main')}</button><div><b>${l.nama}</b><span class="kecil">${(l.type === 'drum' ? KIT : ALAT)[l.inst].nama} · ${l.bar} bar</span></div><button class="tb" data-pakai="${i}">Pakai</button></div>`).join('');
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
  $$('[data-s]', lembar).forEach(b => b.onclick = () => { saring = b.dataset.s; isi(); }); isi();
}
function lembarTempo() {
  if (M.rekam) return;
  bukaLembar('Tempo dan nada dasar', `<div class="bid"><label>Tempo (BPM)<input type="number" id="bpm" min="40" max="240" inputmode="numeric" value="${P.bpm}"></label><button class="tb" id="ketuk" style="align-self:end">Ketuk iramanya</button></div>
    <div class="bid"><label>Nada dasar<select id="kunci">${KUNCI.map((k, i) => `<option value="${i}" ${i === P.key ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label>Tangga nada<select id="tangga"><option value="mayor">Mayor</option><option value="minor" ${P.scale === 'minor' ? 'selected' : ''}>Minor</option></select></label></div>
    ${P.tracks.some(t => t.clips.some(c => c.notes)) ? '<label class="cek" style="margin-top:12px"><input type="checkbox" id="ikut" checked>Geser juga nada yang sudah ada ke nada dasar baru</label>' : ''}
    ${P.tracks.some(t => t.clips.some(c => c.buf)) ? '<p class="kecil">Kecepatan rekaman suara tidak ikut berubah saat tempo diganti.</p>' : ''}
    <div class="kaki"><button class="tb utama" id="t-ok">Simpan</button></div>`);
  let tk = [];
  $('#ketuk').onclick = () => { const n = performance.now(); if (n - tk.at(-1) > 2000) tk = []; tk.push(n); tk = tk.slice(-8); if (tk.length > 2) $('#bpm').value = jepit(Math.round(60000 * (tk.length - 1) / (tk.at(-1) - tk[0])), 40, 240); };
  $('#t-ok').onclick = () => {
    const main = M.main; if (main) X.berhenti();
    const k = +$('#kunci').value, sk = $('#tangga').value; let g = k - P.key; if (g > 6) g -= 12; if (g < -6) g += 12;
    if ($('#ikut')?.checked && (g || sk !== P.scale)) {
      const a = TANGGA[P.scale], b = TANGGA[sk];
      for (const t of P.tracks) for (const c of t.clips) for (const n of c.notes || []) { const kelas = (((n.n - P.key) % 12) + 12) % 12, i = a.indexOf(kelas); n.n = jepit(n.n + g + (i < 0 ? 0 : b[i] - a[i]), 12, 120); }
    }
    P.bpm = jepit(Math.round(+$('#bpm').value) || P.bpm, 40, 240); P.key = k; P.scale = sk; lembar.close(); catatUbah(); tulisTempo(); if (main) X.putar();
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
function lembarEkspor() {
  if (M.rekam) return; X.berhenti(); const nama = P.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'lagu', kosong = !X.akhirLagu(P), d = X.akhirLagu(P) * X.detikPerKetuk(P);
  bukaLembar('Simpan lagu', `<p>${kosong ? 'Lagu ini masih kosong. Rekam atau tambah loop dulu.' : `Panjang lagu ${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}. Track yang dibisukan tidak ikut.`}</p><div class="pilihan"><button id="e-wav" ${kosong ? 'disabled' : ''}>${ik('unduh')}<span>Audio WAV<br><span class="kecil">Untuk didengar dan dibagikan</span></span></button><button id="e-aan">${ik('unduh')}<span>File .aan<br><span class="kecil">Cadangan yang bisa diedit lagi</span></span></button></div>`);
  $('#e-wav').onclick = async e => { const b = e.currentTarget; b.disabled = true; kabar('Merender lagu…'); try { await unduh(X.wav(await X.render(P)), nama + '.wav'); lembar.close(); } catch { b.disabled = false; kabar('Gagal merender. Coba tutup aplikasi lain lalu ulangi.'); } };
  $('#e-aan').onclick = async () => { await unduh(D.bungkus(P), nama + '.aan'); lembar.close(); };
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
  if (c) { lubangi(t, c.start, c.start + X.panjangKlip(P, c)); t.clips.push(c); pilKlip = c.id; catatUbah(); tampakkan(); } else { gambarPapan(); gambarPanel(); }
  $('#tb-rekam').setAttribute('aria-pressed', 'false');
}
const senyap = b => { let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); return m < .004; };
const posRekam = () => { const x = X.posisiKini() - M.rekam.mulai - X.latensiKeluar() / X.detikPerKetuk(P); return x > -.3 ? Math.max(0, x) : null; };

function tabuh(b) { const t = track(); if (t?.type !== 'drum') return; const k = X.kanalTrack(t); bunyiDrum(M.ctx, k, t.inst, b, M.ctx.currentTime, 1); if (M.rekam) { const x = posRekam(); if (x !== null) M.rekam.hits.push([b, x]); } const el = $(`.pads [data-b="${b}"]`); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 110); } }
const bunyi = new Map();
function tekanNada(n) {
  const t = track(); if (t?.type !== 'synth' || bunyi.has(n)) return; const k = X.kanalTrack(t);
  bunyi.set(n, bunyiNada(M.ctx, k, t.inst, n, M.ctx.currentTime, null, .8)); $(`.tuts [data-n="${n}"]`)?.classList.add('on');
  if (M.rekam) { const x = posRekam(); if (x !== null) M.rekam.tahan.set(n, x); }
}
function lepasNada(n) {
  bunyi.get(n)?.lepas(M.ctx.currentTime); bunyi.delete(n); $(`.tuts [data-n="${n}"]`)?.classList.remove('on');
  const r = M.rekam; if (r?.tahan.has(n)) { const s = r.tahan.get(n); r.tahan.delete(n); r.notes.push({ t: s, d: Math.max(.1, X.posisiKini() - r.mulai - s), n, v: .8 }); }
}
function cobaNada(n) { const t = track(), k = X.kanalTrack(t); bunyiNada(M.ctx, k, t.inst, n, M.ctx.currentTime, .3, .8); }

// ---------- panel bawah ----------
function gambarPanel() {
  const el = $('#panel'), t = track(); if (!el) return;
  const TAB = t ? { audio: [['main', 'Rekam']], drum: [['main', 'Pad'], ['edit', 'Pola']], synth: [['main', 'Tuts'], ['edit', 'Not']] }[t.type].concat([['efek', 'Efek']]) : [];
  TAB.push(['mixer', 'Mixer']); if (!TAB.some(x => x[0] === tab)) tab = TAB[0][0];
  const isiLama = $('.isi', el), g = $('.pianoroll,.langkah,.isi', el), sk = el.dataset.k, kini = `${tab}:${pilTrack}:${pilKlip}`, gulir = g && [g.scrollLeft, g.scrollTop];
  el.className = 'panel' + (panelTutup ? ' tutup' : ''); el.dataset.k = kini; el.style.setProperty('--w', t?.color || WARNA[1]);
  el.innerHTML = `<div class="tab" role="tablist">${TAB.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}<button class="ib" id="p-tutup" aria-label="${panelTutup ? 'Buka' : 'Tutup'} panel">${ik(panelTutup ? 'naik' : 'turun')}</button></div><div class="isi"></div>`;
  $$('[data-tab]', el).forEach(b => b.onclick = () => { tab = b.dataset.tab; panelTutup = false; gambarPanel(); });
  $('#p-tutup').onclick = () => { panelTutup = !panelTutup; gambarPanel(); };
  if (panelTutup) return;
  const isi = $('.isi', el);
  if (tab === 'mixer') panelMixer(isi); else if (tab === 'efek') panelEfek(isi, t); else if (t.type === 'audio') panelMik(isi); else if (tab === 'main') t.type === 'drum' ? panelPad(isi, t) : panelTuts(isi, t); else t.type === 'drum' ? panelPola(isi, t) : panelNot(isi, t);
  const g2 = $('.pianoroll,.langkah,.isi', el); if (sk === kini && isiLama && gulir) g2.scrollTo(...gulir);
}
const pilihAlat = t => `<select id="alat" aria-label="Bunyi">${Object.entries(t.type === 'drum' ? KIT : ALAT).map(([k, v]) => `<option value="${k}" ${k === t.inst ? 'selected' : ''}>${v.nama}</option>`).join('')}</select>`;
function pasangAlat(t) { $('#alat').onchange = e => { const k = t.type === 'drum' ? KIT : ALAT; if (t.name === k[t.inst].nama) t.name = k[e.target.value].nama; t.inst = e.target.value; catatUbah(); }; }

function panelMik(isi) {
  isi.innerHTML = `<div class="mikpanel"><div><button class="tb" id="m-tes">Tes mikrofon</button><div class="vu"><i id="m-vu"></i></div><p class="kecil">Ketuk tombol merah untuk merekam. Ada 4 ketukan aba-aba. Pakai headset supaya musiknya tidak ikut terekam.</p></div>
    <div><label class="cek"><input type="checkbox" id="m-monitor" ${ingat('monitor') === '1' ? 'checked' : ''}>Dengar suara sendiri saat merekam</label><label class="geser">Koreksi keterlambatan <output id="m-lo"></output><input type="range" id="m-lat" min="-100" max="300" step="5" value="${+(ingat('latensi') || 0)}"></label><p class="kecil">Kalau rekaman terdengar telat dari musik, geser ke kanan. Berlaku untuk rekaman berikutnya.</p><button class="tb" id="m-impor">${ik('impor')}Impor file audio</button></div></div>`;
  const lo = () => $('#m-lo').textContent = $('#m-lat').value + ' ms'; lo();
  $('#m-lat').oninput = e => { ingat('latensi', e.target.value); lo(); }; $('#m-monitor').onchange = e => ingat('monitor', e.target.checked ? '1' : '0');
  $('#m-impor').onclick = () => $('#pilih-audio').click();
  $('#m-tes').onclick = async () => { try { await X.bukaMik(); kabar('Mikrofon aktif. Coba bicara, garisnya harus bergerak.'); } catch { kabar('Mikrofon belum bisa dipakai. Cek izin mikrofon di browser.'); } };
}
function panelPad(isi, t) {
  isi.classList.add('penuh'); isi.innerHTML = `<div class="alat">${pilihAlat(t)}<span class="kecil kb">Keyboard: tombol 1 sampai 8</span></div><div class="pads">${BARIS.map((b, i) => `<button data-b="${b}">${KIT[t.inst].baris[i]}</button>`).join('')}</div>`;
  pasangAlat(t); $$('[data-b]', isi).forEach(b => { b.onpointerdown = e => { e.preventDefault(); tabuh(b.dataset.b); }; b.onclick = e => { if (!e.detail) tabuh(b.dataset.b); }; });
}
const HITAM = [1, 3, 6, 8, 10];
function panelTuts(isi, t) {
  const n0 = oktaf * 12 + 12, jml = innerWidth > 800 ? 3 : 2, putih = [], hitam = [], dasar = n => (((n - P.key) % 12) + 12) % 12 === 0;
  for (let n = n0; n <= n0 + jml * 12; n++) HITAM.includes(n % 12) ? hitam.push([n, putih.length]) : putih.push(n);
  const w = 100 / putih.length;
  isi.classList.add('penuh'); isi.innerHTML = `<div class="alat">${pilihAlat(t)}<button class="tb" id="o-turun" aria-label="Oktaf turun">−</button><span>Oktaf ${oktaf}</span><button class="tb" id="o-naik" aria-label="Oktaf naik">+</button><label class="cek"><input type="checkbox" id="rapi" ${ingat('rapi') === '0' ? '' : 'checked'}>Rapikan ketukan</label></div>
    <div class="tuts"><div style="position:relative;display:flex;flex:1 0 ${putih.length * 42}px">${putih.map(n => `<button class="p ${dasar(n) ? 'dasar' : ''}" data-n="${n}" aria-label="${KUNCI[n % 12]}${Math.floor(n / 12) - 1}">${n % 12 ? '' : 'C' + (n / 12 - 1)}</button>`).join('')}${hitam.map(([n, i]) => `<button class="h" data-n="${n}" aria-label="${KUNCI[n % 12]}${Math.floor(n / 12) - 1}" style="left:${i * w - w * .31}%;width:${w * .62}%"></button>`).join('')}</div></div>`;
  pasangAlat(t); $('#o-turun').onclick = () => { oktaf = Math.max(1, oktaf - 1); gambarPanel(); }; $('#o-naik').onclick = () => { oktaf = Math.min(6, oktaf + 1); gambarPanel(); }; $('#rapi').onchange = e => ingat('rapi', e.target.checked ? '1' : '0');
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
  isi.innerHTML = `<div class="alat">${pilihAlat(t)}${pilihPanjang(c)}<button class="tb" id="acak">Acak</button><button class="tb" id="kosongkan">Kosongkan</button></div><div class="langkah" data-klip="${c.id}">${BARIS.map((b, i) => `<div><button class="nb" data-coba="${b}">${KIT[t.inst].baris[i]}</button>${Array.from({ length: n }, (_, s) => `<button class="st ${s % 8 < 4 ? '' : 'g'} ${s && s % 16 === 0 ? 'ab' : ''}" data-b="${b}" data-s="${s}" aria-pressed="${!!c.hits[b]?.includes(s)}" aria-label="${KIT[t.inst].baris[i]} langkah ${s + 1}"></button>`).join('')}</div>`).join('')}</div>`;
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
    <div id="kisi" style="width:${w}px;height:${(hi - lo + 1) * H}px;background:repeating-linear-gradient(90deg,#8a5a72 0 1px,transparent 1px ${W * 16}px),repeating-linear-gradient(90deg,#5d3349 0 1px,transparent 1px ${W * 4}px),repeating-linear-gradient(90deg,#3d1c2f 0 1px,transparent 1px ${W}px),linear-gradient(${Array.from({ length: 12 }, (_, i) => { const n = hi - i, k = dalam(n) ? '#4b263b' : '#331627'; return `${k} ${i * H}px ${i * H + H - 1}px,#2b1220 ${i * H + H - 1}px ${i * H + H}px`; }).join(',')}) 0 0/100% ${12 * H}px"></div></div></div>`;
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
const EFEK = [['low', 'Bas', -15, 15, 'dB'], ['mid', 'Tengah', -15, 15, 'dB'], ['high', 'Treble', -15, 15, 'dB'], ['comp', 'Kompresor'], ['reverb', 'Gema ruang'], ['delay', 'Echo'], ['drive', 'Distorsi'], ['telp', 'Suara telepon']];
function panelEfek(isi, t) {
  const samaP = p => EFEK.every(([k]) => Math.abs((t.fx[k] || 0) - (p[k] || 0)) < .001), nilai = ([k, , a]) => a ? `${t.fx[k] > 0 ? '+' : ''}${+t.fx[k].toFixed(1)} dB` : Math.round(t.fx[k] * 100) + '%';
  isi.innerHTML = `<div class="pil">${PRESET.map(([n, p], i) => `<button data-p="${i}" aria-pressed="${samaP(p)}">${n}</button>`).join('')}</div><div class="efek">${EFEK.map(e => `<label>${e[1]} <output>${nilai(e)}</output><input type="range" id="fx-${e[0]}" data-fx="${e[0]}" min="${e[2] ?? 0}" max="${e[3] ?? 1}" step="${e[2] ? .5 : .01}" value="${t.fx[e[0]]}"></label>`).join('')}</div>`;
  $$('[data-p]', isi).forEach(b => b.onclick = () => { t.fx = { ...X.FX0, ...PRESET[b.dataset.p][1] }; catatUbah({ papan: false }); });
  $$('[data-fx]', isi).forEach(i => { i.oninput = () => { t.fx[i.dataset.fx] = +i.value; $('output', i.parentNode).textContent = nilai(EFEK.find(e => e[0] === i.dataset.fx)); X.terapkan(); }; i.onchange = () => { catatUbah({ papan: false, panel: false }); $$('[data-p]', isi).forEach(b => b.setAttribute('aria-pressed', samaP(PRESET[b.dataset.p][1]))); }; });
}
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
if (ingat('pernah') !== '1' && !(await D.semuaProyek()).length) { ingat('pernah', '1'); const p = laguContoh(); await D.simpanProyek(p); await studio(p); } else {
  const p = ingat('buka') && await D.ambilProyek(ingat('buka')); p ? await studio(p) : await beranda();
}
requestAnimationFrame(frame);
D.bersihkan().catch(() => {});
if ('serviceWorker' in navigator && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
