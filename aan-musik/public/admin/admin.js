const $ = (s, d = document) => d.querySelector(s), akar = $('#akar'), dlg = $('#dialog');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const angka = n => n.toLocaleString('id-ID'), tgl = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }), jam = t => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const ukuran = n => n >= 1e9 ? (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' GB' : n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB' : Math.ceil(n / 1e3).toLocaleString('id-ID') + ' KB';
const G = {
  ringkasan: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', pengguna: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3-5.5 6.5-5.5s5.900 1.900 6.500 5.500M16 5a3.500 3.500 0 0 1 0 6.500M18 15c2 .6 3.200 2.300 3.500 5"/>', lagu: '<circle cx="7" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M10 18V6l11-2v12"/>', komentar: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', catatan: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', pengaturan: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  keluar: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', tutup: '<path d="M6 6l12 12M18 6L6 18"/>', cari: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>', luar: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
};
const ikon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${G[n]}</svg>`;
const HAL = { ringkasan: 'Ringkasan', pengguna: 'Pengguna', lagu: 'Lagu', komentar: 'Komentar', catatan: 'Catatan aktivitas', pengaturan: 'Pengaturan' };
const GENRE = ['Pop', 'Dangdut', 'Hip-hop', 'R&B', 'Rock', 'Elektronik', 'Lo-fi', 'Akustik', 'Religi', 'Tradisional', 'Lainnya'];
let nama;

async function minta(metode, jalur, isi) {
  let r; try { r = await fetch('../api/admin/' + jalur, { method: metode, credentials: 'same-origin', headers: { 'X-Aan': '1', ...(isi ? { 'Content-Type': 'application/json' } : {}) }, body: isi && JSON.stringify(isi) }); } catch { throw new Error('Tidak ada sambungan internet.'); }
  if (!r.headers.get('content-type')?.includes('json')) throw new Error('Server tidak menjawab dengan benar. Coba lagi.');
  const d = await r.json(); if (r.ok) return d;
  if (r.status === 401 && nama) { nama = null; dlg.close(); layarMasuk(true, d.pesan); } throw new Error(d.pesan || 'Gagal. Coba lagi.');
}
let tKabar; function kabar(t) { const k = $('#kabar'); k.innerHTML = `<p>${esc(t)}</p>`; clearTimeout(tKabar); tKabar = setTimeout(() => k.replaceChildren(), 3500); }
// Jalankan aksi formulir atau tombol: kunci selama berjalan, tampilkan kesalahan di tempatnya
async function kerja(wadah, fn) { const t = [...wadah.querySelectorAll('button')], s = $('.salah', wadah); t.forEach(b => b.disabled = true); if (s) s.textContent = ''; try { await fn(); } catch (e) { if (s) s.textContent = e.message; else kabar(e.message); } finally { t.forEach(b => b.disabled = false); } }

function layarMasuk(siap, pesan = '') {
  document.title = 'Masuk · Admin Aan Musik';
  akar.innerHTML = `<div class="masuk"><form novalidate><div class="merek"><img src="../assets/ikon.svg" alt="">Aan Musik Admin</div>
    <div><h1>${siap ? 'Masuk ke panel admin' : 'Aktifkan panel admin'}</h1><p class="redup">${siap ? 'Akun admin terpisah dari akun musik.' : 'Buat akun admin pertama dengan kode aktivasi dari server.'}</p></div>
    ${siap ? '' : '<label class="isian">Kode aktivasi<input name="kode" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>'}
    <label class="isian">Nama admin<input name="nama" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
    <label class="isian">Kata sandi<input name="sandi" type="password" autocomplete="${siap ? 'current' : 'new'}-password" required>${siap ? '' : '<small>Minimal 10 karakter. Jangan sama dengan sandi akun musik.</small>'}</label>
    <p class="salah" role="alert">${esc(pesan)}</p><button class="tb utama">${siap ? 'Masuk' : 'Buat akun admin'}</button></form></div>`;
  const f = $('form'); f.elements[0].focus();
  f.onsubmit = e => { e.preventDefault(); kerja(f, async () => { nama = (await minta('POST', siap ? 'masuk' : 'siap', Object.fromEntries(new FormData(f)))).nama; panel(); }); };
}

function panel() {
  akar.innerHTML = `<div class="panel"><header class="atas"><div class="merek"><img src="../assets/ikon.svg" alt="">Aan Musik Admin</div><button aria-label="Menu" aria-expanded="false">${ikon('menu')}</button></header>
    <aside class="sisi"><div class="merek"><img src="../assets/ikon.svg" alt="">Aan Musik Admin</div><nav aria-label="Menu admin">${Object.entries(HAL).map(([k, v]) => `<a href="#${k}">${ikon(k)}${v}</a>`).join('')}</nav>
    <div class="kaki"><p class="kecil redup">Masuk sebagai <b>${esc(nama)}</b></p><a href="/" target="_blank" rel="noopener">${ikon('luar')}Buka Aan Musik</a><button class="keluar">${ikon('keluar')}Keluar</button></div></aside><main tabindex="-1"></main></div>`;
  const m = $('.atas button'); m.onclick = () => laci(!$('.sisi').classList.contains('buka'));
  $('.sisi nav').onclick = e => { if (e.target.closest('a')) laci(false); };
  $('.keluar').onclick = async () => { try { await minta('POST', 'keluar'); nama = null; layarMasuk(true); } catch (e) { kabar(e.message); } }; buka();
}
function laci(b) { const m = $('.atas button'); $('.sisi').classList.toggle('buka', b); m.setAttribute('aria-expanded', b); m.innerHTML = ikon(b ? 'tutup' : 'menu'); }

const kini = () => { const h = location.hash.slice(1); return Object.hasOwn(HAL, h) ? h : 'ringkasan'; };
async function buka() {
  if (!nama) return; const h = kini(), m = $('main'); document.title = `${HAL[h]} · Admin Aan Musik`; scrollTo(0, 0);
  document.querySelectorAll('.sisi nav a').forEach(a => a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  m.innerHTML = '<p class="muat">Memuat…</p>';
  try { await ({ ringkasan, catatan, pengaturan }[h] || (() => tabel(h)))(m); }
  catch (e) { if (nama && h === kini()) { m.innerHTML = `<div class="kosong"><p>${esc(e.message)}</p><p style="margin-top:14px"><button class="tb">Coba lagi</button></p></div>`; $('button', m).onclick = buka; } }
}
addEventListener('hashchange', buka);

function grafik(judul, satuan, d) {
  const L = 560, T = 170, kiri = 30, bawah = 24, atas = 10, puncak = Math.max(...d), langkah = Math.max(1, Math.ceil(puncak / 4)), maks = langkah * 4, x = i => kiri + i * (L - kiri) / 30, y = v => atas + (T - atas - bawah) * (1 - v / maks), hari = i => new Date(Date.now() - (29 - i) * 864e5), nm = i => hari(i).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), w = 11;
  const el = document.createElement('section'); el.className = 'kartu isi-kartu';
  el.innerHTML = `<h2>${judul}</h2><p class="kecil redup">30 hari terakhir, total ${angka(d.reduce((a, b) => a + b, 0))}</p><div class="grafik"><svg viewBox="0 0 ${L} ${T}" preserveAspectRatio="none" role="group" aria-label="${judul} per hari">
    ${[0, 1, 2, 3, 4].map(i => `<line class="grid" x1="${kiri}" x2="${L}" y1="${y(i * langkah)}" y2="${y(i * langkah)}" vector-effect="non-scaling-stroke"/>`).join('')}
    ${d.map((v, i) => { const X = x(i) + (x(1) - x(0) - w) / 2, Y = y(v), D = y(0), r = Math.min(3, D - Y); return `<g data-i="${i}"><rect x="${x(i)}" y="0" width="${x(1) - x(0)}" height="${D}" fill="transparent"/>${v ? `<path class="batang" d="M${X} ${D}V${Y + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${D}z"/>` : ''}</g>`; }).join('')}</svg>
    <p class="tip" hidden></p></div><details class="data"><summary>Lihat sebagai tabel</summary><div><table><tr><th>Tanggal</th><th>${satuan}</th></tr>${d.map((v, i) => `<tr><td>${nm(i)}</td><td>${angka(v)}</td></tr>`).reverse().join('')}</table></div></details>`;
  // Tulisan sumbu di luar svg supaya tidak ikut melar
  const g = $('.grafik', el), svg = $('svg', g), tip = $('.tip', g), label = (t, s) => { const p = document.createElement('span'); p.className = 'kecil redup'; p.textContent = t; p.style.cssText = 'position:absolute;line-height:1;' + s; g.append(p); };
  [0, 2, 4].forEach(i => label(angka(i * langkah), `right:calc(${100 - (kiri - 8) / L * 100}%);top:${y(i * langkah) - 6}px`));
  [0, 10, 20].forEach(i => label(nm(i), `left:${x(i) / L * 100}%;top:${T - 14}px`)); label(nm(29), `right:0;top:${T - 14}px`);
  svg.onpointermove = e => { const b = svg.getBoundingClientRect(), i = Math.floor(((e.clientX - b.left) / b.width * L - kiri) / (x(1) - x(0))); if (i < 0 || i > 29) return tip.hidden = true; tip.hidden = false; tip.textContent = `${nm(i)}: ${angka(d[i])} ${satuan.toLowerCase()}`; tip.style.left = Math.min(84, Math.max(16, (x(i) + 9) / L * 100)) + '%'; };
  svg.onpointerleave = () => tip.hidden = true; return el;
}
async function ringkasan(m) {
  const d = await minta('GET', 'ringkas?geser=' + new Date().getTimezoneOffset()), kotak = (n, v, k) => `<div><dt>${n}</dt><dd>${v}</dd><dd>${k}</dd></div>`, minggu = n => n ? `+${angka(n)} minggu ini` : 'Tidak ada yang baru minggu ini';
  m.innerHTML = `<div class="judul"><h1>Ringkasan</h1></div><dl class="kartu angka">${kotak('Pengguna', angka(d.pengguna.total), minggu(d.pengguna.minggu))}${kotak('Lagu terbit', angka(d.lagu.total), minggu(d.lagu.minggu))}${kotak('Komentar', angka(d.komentar.total), minggu(d.komentar.minggu))}${kotak('Pemutaran', angka(d.putar), 'Sejak awal, termasuk lagu bawaan')}${kotak('Penyimpanan', d.ruang ? ukuran(d.ruang) : '0 MB', 'Audio, proyek, dan gambar')}</dl><div class="dua grafik-dua"></div>
    <div class="dua"><section class="kartu isi-kartu"><h2>Pengguna terbaru</h2>${d.baru.length ? `<ul class="daftar">${d.baru.map(u => `<li>${foto(u)}<span><b>${esc(u.tampil)}</b><span class="kecil redup">@${esc(u.nama)}</span></span><span class="kecil redup">${tgl(u.dibuat)}</span></li>`).join('')}</ul>` : '<p class="kosong">Belum ada pengguna.</p>'}</section>
    <section class="kartu isi-kartu"><h2>Lagu paling sering diputar</h2>${d.laris.length ? `<ol class="daftar">${d.laris.map(p => `<li><span><b>${esc(p.judul)}</b><span class="kecil redup">${esc(p.oleh.tampil)}</span></span><span>${angka(p.putar)} kali</span></li>`).join('')}</ol>` : '<p class="kosong">Belum ada lagu yang diputar.</p>'}</section></div>`;
  $('.grafik-dua', m).append(grafik('Pengguna baru', 'Pengguna', d.pengguna.deret), grafik('Lagu diterbitkan', 'Lagu', d.lagu.deret));
}
const foto = u => u.foto ? `<img class="foto" src="../berkas/${esc(u.foto)}" alt="" loading="lazy">` : `<span class="foto" aria-hidden="true">${esc((u.tampil || '?')[0].toUpperCase())}</span>`;
const oleh = o => o.nama ? '@' + esc(o.nama) : 'Akun terhapus';
const status = u => `<span class="lencana${u.blokir ? ' stop' : ''}">${u.blokir ? 'Diblokir' : 'Aktif'}</span>`;

// kolom: [kunci urut atau '', judul, isi, kelas]
const TABEL = {
  pengguna: { cari: 'Cari nama pengguna', kosong: 'Belum ada pengguna yang mendaftar.', saring: ['status', [['', 'Semua status'], ['aktif', 'Aktif'], ['blokir', 'Diblokir']]], kolom: [['nama', 'Pengguna', u => `<span class="orang">${foto(u)}<span><b>${esc(u.tampil)}</b><span class="kecil redup">@${esc(u.nama)}</span></span></span>`], ['', 'Status', status], ['lagu', 'Lagu', u => angka(u.lagu), 'n'], ['pengikut', 'Pengikut', u => angka(u.pengikut), 'n'], ['ruang', 'Penyimpanan', u => u.ruang ? ukuran(u.ruang) : '0 MB', 'n'], ['', 'Bergabung', u => tgl(u.dibuat), 'n', 'dibuat']], aksi: ['Kelola', kelolaUser] },
  lagu: { cari: 'Cari judul atau musisi', kosong: 'Belum ada lagu.', saring: ['genre', [['', 'Semua genre'], ...GENRE.map(g => [g, g])]], kolom: [['judul', 'Lagu', p => `<span><b>${esc(p.judul)}</b><span class="kecil redup">${p.bawaan ? 'Lagu bawaan' : oleh(p.oleh)}</span></span>`], ['', 'Genre', p => esc(p.genre)], ['putar', 'Diputar', p => angka(p.putar), 'n'], ['suka', 'Suka', p => angka(p.suka), 'n'], ['komentar', 'Komentar', p => angka(p.komentar), 'n'], ['', 'Terbit', p => tgl(p.dibuat), 'n', 'dibuat']], aksi: ['Kelola', kelolaLagu] },
  komentar: { cari: 'Cari isi, pengguna, atau lagu', kosong: 'Belum ada komentar.', kolom: [['', 'Komentar', k => `<span class="isi-komen">${esc(k.isi)}</span>`], ['', 'Pengguna', k => oleh(k.oleh)], ['', 'Lagu', k => esc(k.lagu.judul)], ['', 'Waktu', k => jam(k.dibuat), 'n', 'dibuat']], aksi: ['Hapus', k => pastikan('Hapus komentar ini?', `“${k.isi}” dari ${k.oleh.nama ? '@' + k.oleh.nama : 'akun terhapus'} akan hilang untuk semua orang.`, 'Hapus komentar', () => minta('DELETE', 'komentar/' + k.id), 'Komentar dihapus.')] },
};
for (const t of Object.values(TABEL)) t.s = { q: '', urut: 'dibuat', arah: 'turun', hal: 1 };
let muatUlang = () => {};
async function tabel(h) {
  const T = TABEL[h], s = T.s, m = $('main');
  m.innerHTML = `<div class="judul"><h1>${HAL[h]}</h1></div><section class="kartu"><div class="saring"><label class="cari">${ikon('cari')}<input type="search" value="${esc(s.q)}" placeholder="${T.cari}" aria-label="${T.cari}"></label>${T.saring ? `<select aria-label="${T.saring[1][0][1]}">${T.saring[1].map(([v, n]) => `<option value="${esc(v)}"${s[T.saring[0]] === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}</div><div class="isi"><p class="muat">Memuat…</p></div></section>`;
  const isi = $('.isi', m); let urutan = 0, tunda;
  const ambil = muatUlang = async () => {
    const ke = ++urutan, d = await minta('GET', `${h}?` + new URLSearchParams(s)); if (ke !== urutan || !isi.isConnected) return; s.hal = d.hal;
    if (!d.total) { isi.innerHTML = `<p class="kosong">${s.q || (T.saring && s[T.saring[0]]) ? 'Tidak ada yang cocok dengan pencarian ini.' : T.kosong}</p>`; return; }
    isi.innerHTML = `<table class="tabel"><thead><tr>${T.kolom.map(([k, n, , c, k2]) => { const u = k || k2, on = u && s.urut === u; return `<th scope="col" class="${c || ''}"${on ? ` aria-sort="${s.arah === 'naik' ? 'ascending' : 'descending'}"` : ''}>${u ? `<button data-u="${u}">${n}${on ? (s.arah === 'naik' ? ' ↑' : ' ↓') : ''}</button>` : n}</th>`; }).join('')}<th><span hidden>Aksi</span></th></tr></thead>
      <tbody>${d.baris.map((b, i) => `<tr>${T.kolom.map(([, n, f, c], j) => `<td class="${c || ''}"${j ? ` data-l="${n}"` : ''}>${f(b)}</td>`).join('')}<td class="aksi"><button class="tb${T.aksi[0] === 'Hapus' ? ' bahaya' : ''}" data-i="${i}">${T.aksi[0]}</button></td></tr>`).join('')}</tbody></table>${kakiHal(d)}`;
    isi.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) return T.aksi[1](d.baris[b.dataset.i]); if (b.dataset.u) { s.arah = s.urut === b.dataset.u && s.arah === 'turun' ? 'naik' : 'turun'; s.urut = b.dataset.u; s.hal = 1; } if (b.dataset.h) s.hal += +b.dataset.h; coba(); };
  };
  const coba = () => ambil().catch(e => kabar(e.message));
  $('input', m).oninput = e => { s.q = e.target.value; s.hal = 1; clearTimeout(tunda); tunda = setTimeout(coba, 250); };
  if (T.saring) $('select', m).onchange = e => { s[T.saring[0]] = e.target.value; s.hal = 1; coba(); };
  await ambil();
}
const kakiHal = d => `<div class="hal"><span>${angka((d.hal - 1) * 25 + 1)}–${angka((d.hal - 1) * 25 + d.baris.length)} dari ${angka(d.total)}</span>${d.akhir > 1 ? `<span><button class="tb" data-h="-1"${d.hal < 2 ? ' disabled' : ''}>Sebelumnya</button><button class="tb" data-h="1"${d.hal >= d.akhir ? ' disabled' : ''}>Berikutnya</button></span>` : ''}</div>`;

function dialog(judul, isi) { dlg.innerHTML = `<div class="dk"><h2 id="judul-dialog">${esc(judul)}</h2><button aria-label="Tutup">${ikon('tutup')}</button></div>${isi}`; $('.dk button', dlg).onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('close', () => dlg.replaceChildren()); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
function pastikan(judul, ket, tombol, aksi, berhasil, ketik) {
  dialog(judul, `<p>${esc(ket)}</p>${ketik ? `<label class="isian" style="margin-top:16px"><span>Ketik <b>${esc(ketik)}</b> untuk melanjutkan</span><input autocomplete="off" autocapitalize="none" spellcheck="false"></label>` : ''}<p class="salah" role="alert"></p><div class="tombol kanan"><button class="tb" data-b>Batal</button><button class="tb bahaya utama" data-y${ketik ? ' disabled' : ''}>${esc(tombol)}</button></div>`);
  const y = $('[data-y]', dlg); $('[data-b]', dlg).onclick = () => dlg.close(); if (ketik) { const i = $('input', dlg); i.oninput = () => y.disabled = i.value.trim() !== ketik; i.focus(); }
  y.onclick = () => kerja(dlg, async () => { const h = await aksi(); if (h?.sandi) return tunjukSandi(h.sandi); dlg.close(); kabar(berhasil); await muatUlang(); });
}
function tunjukSandi(sandi) { dialog('Kata sandi baru', `<p>Kirim kata sandi ini ke pengguna. Setelah jendela ini ditutup, sandinya tidak bisa dilihat lagi.</p><p class="sandi-baru">${esc(sandi)}</p><div class="tombol kanan"><button class="tb utama">Salin</button></div>`); $('.tombol button', dlg).onclick = async () => { try { await navigator.clipboard.writeText(sandi); kabar('Kata sandi disalin.'); } catch { kabar('Tidak bisa menyalin otomatis. Tekan lama pada sandinya.'); } }; }
function kelolaUser(u) {
  const id = encodeURIComponent(u.id);
  dialog(u.tampil, `<div class="orang">${foto(u)}<span><span class="redup">@${esc(u.nama)}</span></span><span style="margin-left:auto">${status(u)}</span></div>${u.bio ? `<p style="margin-top:14px;overflow-wrap:anywhere">${esc(u.bio)}</p>` : ''}
    <dl class="rinci"><dt>Bergabung</dt><dd>${jam(u.dibuat)}</dd><dt>Lagu</dt><dd>${angka(u.lagu)}</dd><dt>Pengikut</dt><dd>${angka(u.pengikut)}</dd><dt>Penyimpanan</dt><dd>${u.ruang ? ukuran(u.ruang) : '0 MB'}</dd></dl>
    <div class="tombol"><button class="tb" data-s>Atur ulang sandi</button><button class="tb" data-b>${u.blokir ? 'Buka blokir' : 'Blokir'}</button><button class="tb bahaya" data-h>Hapus akun</button></div>`);
  $('[data-s]', dlg).onclick = () => pastikan('Atur ulang kata sandi?', `@${u.nama} akan dikeluarkan dari semua perangkat dan harus masuk dengan kata sandi baru.`, 'Buat sandi baru', () => minta('POST', `pengguna/${id}/sandi`));
  $('[data-b]', dlg).onclick = () => u.blokir ? kerja(dlg, async () => { await minta('POST', `pengguna/${id}/blokir`, { blokir: false }); dlg.close(); kabar('Blokir dibuka.'); await muatUlang(); }) : pastikan(`Blokir @${u.nama}?`, 'Pengguna langsung dikeluarkan dan tidak bisa masuk lagi. Lagu dan komentarnya tetap tampil.', 'Blokir', () => minta('POST', `pengguna/${id}/blokir`, { blokir: true }), 'Pengguna diblokir.');
  $('[data-h]', dlg).onclick = () => pastikan(`Hapus akun @${u.nama}?`, `Akun, ${angka(u.lagu)} lagu, dan semua komentarnya dihapus permanen. Ini tidak bisa dibatalkan.`, 'Hapus permanen', () => minta('DELETE', 'pengguna/' + id), 'Akun dihapus.', u.nama);
}
function kelolaLagu(p) {
  dialog(p.judul, `<p class="redup">${p.bawaan ? 'Lagu bawaan aplikasi' : oleh(p.oleh)}</p>${p.audio ? `<audio controls preload="none" src="../berkas/${esc(p.audio)}" style="margin-top:14px"></audio>` : ''}${p.ket ? `<p style="margin-top:14px;overflow-wrap:anywhere">${esc(p.ket)}</p>` : ''}
    <dl class="rinci"><dt>Terbit</dt><dd>${jam(p.dibuat)}</dd><dt>Genre</dt><dd>${esc(p.genre)}</dd><dt>Diputar</dt><dd>${angka(p.putar)}</dd><dt>Suka</dt><dd>${angka(p.suka)}</dd><dt>Komentar</dt><dd>${angka(p.komentar)}</dd>${p.ruang ? `<dt>Ukuran file</dt><dd>${ukuran(p.ruang)}</dd>` : ''}</dl>
    <div class="tombol"><a class="tb" style="text-decoration:none;color:inherit" href="/#lagu-${encodeURIComponent(p.id)}" target="_blank" rel="noopener">${ikon('luar')}Lihat di aplikasi</a><button class="tb bahaya" data-h>Hapus lagu</button></div>`);
  $('[data-h]', dlg).onclick = () => pastikan('Hapus lagu ini?', `“${p.judul}” beserta suka dan komentarnya dihapus permanen.`, 'Hapus permanen', () => minta('DELETE', 'lagu/' + encodeURIComponent(p.id)), 'Lagu dihapus.');
}
let halCatatan = 1;
async function catatan(m) {
  const d = await minta('GET', 'catatan?hal=' + halCatatan); halCatatan = d.hal;
  m.innerHTML = `<div class="judul"><h1>Catatan aktivitas</h1></div><section class="kartu"><table class="tabel"><thead><tr><th scope="col">Tindakan</th><th scope="col">Sasaran</th><th scope="col">Admin</th><th scope="col" class="n">Waktu</th></tr></thead><tbody>${d.baris.map(c => `<tr><td><b>${esc(c.aksi)}</b></td><td${c.sasaran ? ' data-l="Sasaran"' : ''}><span class="isi-komen">${esc(c.sasaran)}</span></td><td data-l="Admin">${esc(c.admin)}</td><td class="n" data-l="Waktu">${jam(c.waktu)}</td></tr>`).join('')}</tbody></table>${kakiHal(d)}</section>`;
  $('.hal', m).onclick = e => { const b = e.target.closest('[data-h]'); if (b) { halCatatan += +b.dataset.h; buka(); } };
}
async function pengaturan(m) {
  const d = await minta('GET', 'setelan');
  m.innerHTML = `<div class="judul"><h1>Pengaturan</h1></div><div class="setel"><section class="kartu isi-kartu"><label class="saklar"><span><b>Pendaftaran akun baru</b><br><span class="redup">Kalau dimatikan, pengguna lama tetap bisa masuk.</span></span><input type="checkbox" role="switch"${d.daftar ? ' checked' : ''}></label></section>
    <section class="kartu isi-kartu"><h2>Ganti kata sandi admin</h2><form novalidate><input type="text" autocomplete="username" value="${esc(nama)}" hidden><label class="isian">Kata sandi lama<input type="password" name="lama" autocomplete="current-password"></label><label class="isian">Kata sandi baru<input type="password" name="baru" autocomplete="new-password"><small>Minimal 10 karakter. Perangkat lain akan otomatis keluar.</small></label><p class="salah" role="alert"></p><button class="tb utama">Simpan kata sandi</button></form></section></div>`;
  $('[role=switch]', m).onchange = async e => { const c = e.target; c.disabled = true; try { await minta('PATCH', 'setelan', { daftar: c.checked }); kabar(c.checked ? 'Pendaftaran dibuka.' : 'Pendaftaran ditutup.'); } catch (x) { c.checked = !c.checked; kabar(x.message); } c.disabled = false; };
  const f = $('form', m); f.onsubmit = e => { e.preventDefault(); kerja(f, async () => { await minta('POST', 'sandi', Object.fromEntries(new FormData(f))); f.reset(); kabar('Kata sandi admin diganti.'); }); };
}

try { const s = await minta('GET', 'status'); nama = s.nama; if (nama) panel(); else layarMasuk(s.siap); }
catch (e) { akar.innerHTML = `<div class="kosong"><p>${esc(e.message)}</p><p style="margin-top:14px"><button class="tb">Coba lagi</button></p></div>`; $('button').onclick = () => location.reload(); }
