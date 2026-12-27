// Lembar Mastering dan Pisah vokal. Bisa dipakai di dalam studio maupun langsung untuk file lagu dari luar.
import * as X from './mesin.js';
import * as D from './simpan.js';
import { MASTERING, EQ0, masterkan } from './master.js';
import { mp3 } from './mp3.js';
import { suruh } from './tukang.js';
import { tiru } from './telinga.js';

let K, $, $$, ik, esc; export const mulai = k => { K = k; ({ $, $$, ik, esc } = k); };
const SR = 44100, O = () => window.OfflineAudioContext || window.webkitOfflineAudioContext, persen = v => Math.round(v * 100) + '%';
export const buka44 = async f => new (O())(2, 1, SR).decodeAudioData(await f.arrayBuffer()), tanpaAkhiran = n => n.replace(/\.\w+$/, '').slice(0, 40);
export async function ke44(buf, dari = 0, lama = buf.duration) { const c = new (O())(2, Math.max(1, Math.round(lama * SR)), SR), s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.start(0, dari, lama); return c.startRendering(); }
export function pilihFile(cb, jenis = 'audio/*') { const i = $('#pilih-alat'); i.accept = jenis; i.onchange = () => { const f = i.files[0]; i.value = ''; if (f) cb(f); }; i.click(); }

// Pemutar beberapa lapis yang selalu sejajar, untuk membandingkan atau mencampur
export function pemutar(lapis, saatUsai) {
  const ctx = X.siap(), g = {}, vol = {}; let src = [], mulai = 0, pos = 0, main = false; const dur = () => Math.max(...Object.values(lapis).map(b => b.duration));
  for (const k in lapis) { g[k] = ctx.createGain(); g[k].connect(ctx.destination); vol[k] = 1; }
  const posisi = () => main ? Math.min(dur(), pos + Math.max(0, ctx.currentTime - mulai)) : pos;
  const berhenti = () => { pos = posisi(); main = false; for (const s of src) { s.onended = null; try { s.stop(); } catch { /* sudah berhenti */ } } src = []; };
  const putar = () => {
    X.siap(); berhenti(); if (pos > dur() - .05) pos = 0; main = true; mulai = ctx.currentTime + .03;
    src = Object.entries(lapis).filter(([, b]) => b.duration > pos).map(([k, b]) => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(g[k]); s.start(mulai, pos); return s; });
    if (src[0]) src[0].onended = () => { berhenti(); pos = 0; saatUsai?.(); };
  };
  return { putar, berhenti, posisi, dur, get main() { return main; }, ke(d) { const m = main; berhenti(); pos = d; if (m) putar(); }, vol(k, v) { vol[k] = v; g[k].gain.setTargetAtTime(v, ctx.currentTime, .012); }, ganti(k, b) { const m = main; berhenti(); lapis[k] = b; if (m) putar(); }, tutup() { berhenti(); for (const k in g) g[k].disconnect(); } };
}
export const panelPutar = '<div class="putar"><button class="ib" id="al-main" aria-label="Putar"></button><input type="range" id="al-pos" min="0" max="1000" value="0" aria-label="Posisi lagu"><span class="kecil" id="al-waktu"></span></div>';
export function pasangPutar(p) {
  let geser = false; const pos = $('#al-pos'), tb = $('#al-main'); let ikon;
  tb.onclick = () => p.main ? p.berhenti() : p.putar(); pos.oninput = () => geser = true; pos.onchange = () => { p.ke(pos.value / 1000 * p.dur()); geser = false; };
  (function gerak() { if (!pos.isConnected || !K.lembar.open) return; if (ikon !== p.main) { ikon = p.main; tb.innerHTML = ik(ikon ? 'jeda' : 'main'); tb.setAttribute('aria-label', ikon ? 'Jeda' : 'Putar'); } if (!geser) pos.value = p.posisi() / p.dur() * 1000; $('#al-waktu').textContent = `${K.lama(p.posisi())} / ${K.lama(p.dur())}`; requestAnimationFrame(gerak); })();
}
// Jalankan sekali saat lembar ditutup atau isinya diganti
let bersih; export function saatTutup(f) { bersih?.(); bersih = () => { bersih = null; f(); }; }
export const pasangTutup = () => K.lembar.addEventListener('close', () => bersih?.());
export const kemajuan = (judul, ket) => { K.bukaLembar(judul, `<p id="al-ket" role="status">${ket}</p><progress id="al-maju" max="1" aria-label="Kemajuan"></progress><div class="kaki"><button class="tb" data-tutup>Batal</button></div>`); return (t, v) => { if ($('#al-ket')) { $('#al-ket').textContent = t; if (v == null) $('#al-maju').removeAttribute('value'); else $('#al-maju').value = v; } }; };
async function unduhBuf(buf, nama, jenis, tb) {
  const isi = tb.innerHTML; tb.disabled = true;
  try { await K.unduh(jenis === 'wav' ? X.wav(buf) : await mp3(buf, 256, v => tb.textContent = persen(v)), `${nama.replace(/[^\p{L}\p{N} _()-]/gu, '').trim() || 'lagu'}.${jenis}`); } catch { K.kabar('Gagal membuat file. Tutup aplikasi lain lalu coba lagi.'); }
  tb.disabled = false; tb.innerHTML = isi;
}

// ---------- mastering ----------
export function masteringFile() {
  saatTutup(() => {}); K.bukaLembar('Mastering', `<p>Pilih lagu yang sudah jadi (MP3, WAV, M4A). Kerasnya diratakan, warnanya dirapikan, lalu bisa kamu unduh.</p><div class="kaki"><button class="tb utama" id="al-file">${ik('impor')}Pilih lagu</button></div>`);
  $('#al-file').onclick = () => pilihFile(async f => {
    kemajuan('Mastering', 'Membuka lagu…'); let batal = false; saatTutup(() => batal = true);
    try { const b = await buka44(f); if (!batal) await layarMaster(b, { master: 'seimbang', mkuat: 1, meq: { ...EQ0 } }, tanpaAkhiran(f.name)); } catch { if (!batal) { K.lembar.close(); K.kabar('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); } }
  });
}
export async function masteringLagu() {
  const P = K.proyek(); X.berhenti(); if (!X.akhirLagu(P)) return K.kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.');
  kemajuan('Mastering', 'Menyiapkan lagumu…'); let batal = false; saatTutup(() => batal = true);
  try { const b = await X.renderMentah({ ...P, master: 'seimbang' }); if (!batal) await layarMaster(b, P, null); } catch { if (!batal) { K.lembar.close(); K.kabar('Lagu ini gagal disiapkan. Tutup aplikasi lain lalu coba lagi.'); } }
}
async function layarMaster(asal, o, file) { // o: objek yang diatur (proyek, atau setelan sementara untuk file)
  const GESER = [['mkuat', 'Kekuatan', 0, 1, .05], ['low', 'Bas', -6, 6, .5], ['mid', 'Tengah', -6, 6, .5], ['high', 'Treble', -6, 6, .5]];
  const nilai = k => k === 'mkuat' ? o.mkuat ?? 1 : o.meq?.[k] || 0, tulis = (k, v) => k === 'mkuat' ? persen(v) : `${v > 0 ? '+' : ''}${v} dB`;
  K.bukaLembar('Mastering', `${panelPutar}<div class="banding" role="group" aria-label="Bandingkan"><button data-ab="asli" aria-pressed="false">Asli</button><button data-ab="hasil" aria-pressed="true">Hasil mastering</button></div><p class="kecil" id="ms-ukur" role="status"></p>
    <div class="pilihan rapat">${Object.entries(MASTERING).filter(([k]) => k !== 'acuan' && (!file || k !== 'mati')).map(([k, m]) => `<button data-ms="${k}"><span>${m.nama}<br><span class="kecil">${m.ket}</span></span></button>`).join('')}<button data-acuan><span>${MASTERING.acuan.nama}<br><span class="kecil">${MASTERING.acuan.ket}</span></span></button></div>
    <div class="efek">${GESER.map(([k, n, a, b, s]) => `<label>${n} <output>${tulis(k, nilai(k))}</output><input type="range" id="ms-${k}" data-gs="${k}" min="${a}" max="${b}" step="${s}" value="${nilai(k)}"></label>`).join('')}</div>
    <div class="kaki">${file ? `<button class="tb" id="ms-studio">Buka di studio</button><button class="tb" id="ms-wav">${ik('unduh')}WAV</button><button class="tb utama" id="ms-mp3">${ik('unduh')}MP3</button>` : '<button class="tb utama" data-tutup>Selesai</button>'}</div>`);
  const p = pemutar({ asli: asal, hasil: asal }); let sisi = 'hasil', no = 0, tunda, hasil = null; pasangPutar(p);
  const dengar = s => { sisi = s; p.vol('asli', s === 'asli' ? 1 : 0); p.vol('hasil', s === 'hasil' ? 1 : 0); $$('[data-ab]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ab === s)); }; dengar(sisi);
  const kunci = () => $$('#ms-mp3,#ms-wav,#ms-studio', K.lembar).forEach(b => b.disabled = !hasil);
  const olah = async () => {
    const n = ++no, uk = $('#ms-ukur'); hasil = null; kunci(); $$('[data-ms]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ms === (o.master || 'mati'))); $('[data-acuan]').setAttribute('aria-pressed', o.master === 'acuan'); $$('[data-gs]', K.lembar).forEach(i => i.disabled = !MASTERING[o.master]?.target); uk.textContent = 'Memproses…';
    try {
      const h = await masterkan(asal, o); if (n !== no || !uk.isConnected) return; hasil = h; p.ganti('hasil', h.buf); kunci(); const s = v => v.toFixed(1).replace('.', ',').replace('-', '−');
      uk.textContent = h.lufs == null ? 'Tanpa mastering, sama dengan aslinya.' : `Kerasnya ${s(h.lufs)} LUFS, puncak ${s(h.puncak)} dB. YouTube dan Spotify memutar di sekitar −14.`;
    } catch { if (n === no && uk.isConnected) uk.textContent = 'Gagal diproses. Tutup aplikasi lain lalu coba lagi.'; }
  };
  saatTutup(() => { no++; clearTimeout(tunda); p.tutup(); }); const ubah = () => { if (!file) K.catatUbah({ papan: false, panel: false }); };
  $$('[data-ab]', K.lembar).forEach(b => b.onclick = () => dengar(b.dataset.ab)); $$('[data-ms]', K.lembar).forEach(b => b.onclick = () => { o.master = b.dataset.ms; ubah(); dengar('hasil'); olah(); });
  $('[data-acuan]').onclick = () => pilihFile(async f => {
    p.berhenti(); const uk = $('#ms-ukur'); uk.textContent = 'Mendengarkan lagu acuan…'; const n = ++no;
    try {
      const b = await buka44(f), dua = b => [b.getChannelData(0).slice(), b.getChannelData(Math.min(1, b.numberOfChannels - 1)).slice(), b.sampleRate], x = tiru(await suruh('warna', ...dua(asal)), await suruh('warna', ...dua(b))); if (n !== no || !uk.isConnected) return;
      Object.assign(o, { master: 'acuan', mkuat: 1, meq: x.meq, mtarget: x.mtarget }); $$('[data-gs]', K.lembar).forEach(i => { i.value = nilai(i.dataset.gs); $('output', i.parentNode).textContent = tulis(i.dataset.gs, +i.value); }); ubah(); dengar('hasil'); olah();
    } catch { if (n === no && uk.isConnected) uk.textContent = 'Lagu acuan itu tidak bisa dibuka. Coba MP3 atau WAV.'; }
  });
  $$('[data-gs]', K.lembar).forEach(i => { const k = i.dataset.gs; i.oninput = () => { if (k === 'mkuat') o.mkuat = +i.value; else o.meq = { ...EQ0, ...o.meq, [k]: +i.value }; $('output', i.parentNode).textContent = tulis(k, +i.value); clearTimeout(tunda); tunda = setTimeout(olah, 350); }; i.onchange = ubah; });
  if (file) {
    $('#ms-mp3').onclick = e => hasil && unduhBuf(hasil.buf, file + ' (master)', 'mp3', e.currentTarget); $('#ms-wav').onclick = e => hasil && unduhBuf(hasil.buf, file + ' (master)', 'wav', e.currentTarget);
    $('#ms-studio').onclick = async () => { const b = hasil?.buf; if (!b) return; K.lembar.close(); await K.taruhLagu(file, [['Lagu', b]]); };
  }
  await olah();
}

// ---------- pisah vokal ----------
const PESAN = { model: 'Modelnya belum bisa diunduh. Periksa internetmu lalu coba lagi.', proses: 'Lagu ini gagal dipisah. Biasanya karena memori perangkat penuh: tutup aplikasi lain, pilih bagian yang lebih sedikit, atau potong lagunya dulu.' };
const BAGIAN = { vokal: ['Vokal', 'mik'], musik: ['Musik', 'loop'], drum: ['Drum', 'drum'], bas: ['Bas', 'gitar'], gitar: ['Gitar', 'gitar'], piano: ['Piano', 'synth'], lain: ['Lainnya', 'loop'] }, URUT = Object.keys(BAGIAN);
const PILIH = [[2, '2 bagian', 'Vokal dan musik', '43 MB', 'Paling cepat', 10], [4, '4 bagian', 'Vokal, drum, bas, lainnya', '83 MB', 'Cepat', 8], [6, '6 bagian', 'Vokal, drum, bas, gitar, piano, lainnya', '118 MB', 'Paling teliti. Lama, sebaiknya di laptop', 6]];
let jumlah = 2;
function layarPisah(mulai, tombol) {
  X.berhenti(); saatTutup(() => {}); const ket = () => { const p = PILIH.find(p => p[0] === jumlah); $('#ps-ket').textContent = `Pertama kali, aplikasi mengunduh modelnya ${p[3]}. Maksimal ${p[5]} menit.`; $$('[data-j]', K.lembar).forEach(b => b.setAttribute('aria-pressed', +b.dataset.j === jumlah)); };
  K.bukaLembar('Pisah lagu', `<p>Pecah lagu jadi beberapa track. Cocok untuk karaoke, cover, atau remix.</p><div class="pilihan satu">${PILIH.map(([n, a, b, , c]) => `<button data-j="${n}">${ik('pisah')}<span>${a}: ${b}<br><span class="kecil">${c}</span></span></button>`).join('')}</div><p class="kecil" id="ps-ket"></p><p class="kecil">Lagunya diproses di perangkatmu dan tidak dikirim ke mana pun. Pakai lagu milikmu atau yang sudah diizinkan pemiliknya.</p><div class="kaki"><button class="tb utama" id="al-file">${tombol}</button></div>`);
  $$('[data-j]', K.lembar).forEach(b => b.onclick = () => { jumlah = +b.dataset.j; ket(); }); ket(); $('#al-file').onclick = mulai;
}
export const pisahFile = () => layarPisah(() => pilihFile(f => kerjakan(() => buka44(f), tanpaAkhiran(f.name))), `${ik('impor')}Pilih lagu`);
export function pisahKlip(c) { const b = X.audioBuf.get(c.buf); if (!b) return K.kabar('Rekaman ini tidak ditemukan.'); layarPisah(() => kerjakan(() => ke44(b, c.off, c.dur), c.name || 'Audio', c), 'Pisahkan klip ini'); }
async function kerjakan(ambil, nama, klip) {
  const maks = PILIH.find(p => p[0] === jumlah)[5], lapor = kemajuan('Pisah lagu', 'Membuka lagu…'); let w, layar, batal = false; const lepas = () => { w?.terminate(); layar?.release?.().catch(() => {}); }; saatTutup(() => { batal = true; lepas(); });
  const gagal = t => { if (batal) return; K.lembar.close(); K.kabar(t); };
  let b; try { b = await ambil(); } catch { return gagal('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); }
  if (batal) return; if (b.duration > maks * 60) return gagal(`Untuk ${jumlah} bagian, lagunya maksimal ${maks} menit. Potong dulu, atau pilih bagian yang lebih sedikit.`);
  navigator.wakeLock?.request('screen').then(l => batal ? l.release() : layar = l).catch(() => {});
  const L = b.getChannelData(0).slice(), R = b.getChannelData(Math.min(1, b.numberOfChannels - 1)).slice(); lapor('Menyiapkan…'); let t0;
  try { w = new Worker(new URL('./pisah-kerja.js', import.meta.url), { type: 'module' }); } catch { return gagal('Browser ini belum mendukung pemisah lagu. Coba Chrome atau Safari terbaru.'); }
  w.onerror = () => gagal(PESAN.proses);
  w.onmessage = ({ data: d }) => {
    if (batal) return; if (d.unduh != null) return lapor(d.unduh < 1 ? `Mengunduh model, hanya sekali: ${persen(d.unduh)}` : 'Menyiapkan model…', d.unduh < 1 ? d.unduh : null); if (d.gagal) { console.error('Pisah lagu:', d.ket); return gagal(PESAN[d.gagal]); }
    if (d.maju != null) { t0 ??= performance.now(); const s = d.maju > .03 ? Math.round((performance.now() - t0) / 1000 / d.maju * (1 - d.maju)) : 0; return lapor(`Memisahkan: ${persen(d.maju)}${s > 90 ? `, kira-kira ${Math.round(s / 60)} menit lagi` : s > 3 ? `, kira-kira ${s} detik lagi` : ''}`, d.maju); }
    const isi = d.bagian.sort((a, b) => URUT.indexOf(a[0]) - URUT.indexOf(b[0])).map(([k, x]) => { const h = X.siap().createBuffer(2, x[0].length, SR); x.forEach((y, i) => h.copyToChannel(y, i)); return [k, h]; }); saatTutup(() => {}); lepas(); hasilPisah(isi, nama, klip);
  };
  w.postMessage({ L, R, jumlah }, [L.buffer, R.buffer]);
}
function hasilPisah(S, nama, klip) {
  const studio = K.proyek();
  K.bukaLembar('Lagu sudah terpisah', `${panelPutar}<div class="lapis">${S.map(([k]) => `<div><b>${ik(BAGIAN[k][1])}${BAGIAN[k][0]}</b><input type="range" id="lp-${k}" data-v="${k}" min="0" max="1.5" step=".01" value="1" aria-label="Volume ${BAGIAN[k][0]}"><div><button class="tb" data-solo="${k}" aria-pressed="false">Solo</button><button class="tb" data-dl="${k}" data-f="mp3">${ik('unduh')}MP3</button><button class="tb" data-dl="${k}" data-f="wav">${ik('unduh')}WAV</button></div></div>`).join('')}</div>
    <div class="kaki"><button class="tb utama" id="ps-studio">${studio ? 'Masukkan ke lagu' : 'Buka di studio'}</button></div>`);
  const p = pemutar(Object.fromEntries(S)); let solo = null; pasangPutar(p); saatTutup(() => p.tutup());
  const terap = () => S.forEach(([k]) => { p.vol(k, solo && solo !== k ? 0 : +$('#lp-' + k).value); $(`[data-solo="${k}"]`).setAttribute('aria-pressed', solo === k); });
  $$('[data-v]', K.lembar).forEach(i => i.oninput = terap); $$('[data-solo]', K.lembar).forEach(b => b.onclick = () => { solo = solo === b.dataset.solo ? null : b.dataset.solo; terap(); });
  $$('[data-dl]', K.lembar).forEach(b => b.onclick = () => { const s = S.find(x => x[0] === b.dataset.dl); unduhBuf(s[1], `${nama} (${BAGIAN[s[0]][0].toLowerCase()})`, b.dataset.f, b); });
  $('#ps-studio').onclick = async e => { e.currentTarget.disabled = true; K.lembar.close(); await K.taruhLagu(nama, S.map(([k, b]) => [BAGIAN[k][0], b]), klip); };
}

// ---------- tempo dan nada satu klip ----------
export function tempoKlip(c, terap) {
  X.berhenti(); saatTutup(() => {}); const P = K.proyek(), b = X.audioBuf.get(c.awal || c.asli || c.buf); if (!b) return K.kabar('Rekaman ini tidak ditemukan.'); const lajuLama = c.laju || 1;
  K.bukaLembar('Tempo dan nada klip', `<div class="efek"><label>Kecepatan <output></output><input type="range" id="tk-laju" min="50" max="200" step="1" value="${Math.round(lajuLama * 100)}"></label><label>Geser nada <output></output><input type="range" id="tk-semi" min="-12" max="12" step="1" value="${c.semi || 0}"></label></div><p class="kecil" id="tk-ket"></p>
    <h3>Samakan dengan tempo lagu (${P.bpm} BPM)</h3><div class="bid"><label>Tempo asli rekaman<input type="number" id="tk-bpm" min="40" max="240" step=".5" inputmode="decimal" placeholder="Contoh: 120"></label><button class="tb" id="tk-cari" style="align-self:end">${ik('cari')}Cari otomatis</button></div>
    <div class="kaki"><button class="tb" id="tk-asli">Kembalikan ke asli</button><button class="tb utama" id="tk-ok">Terapkan</button></div>`);
  const l = $('#tk-laju'), s = $('#tk-semi'), tulis = () => { $('output', l.parentNode).textContent = l.value + '%'; $('output', s.parentNode).textContent = (s.value > 0 ? '+' : '') + s.value; $('#tk-ket').textContent = `Panjang klip jadi ${K.lama(c.dur * lajuLama / (l.value / 100))}. Paling bagus antara 80% dan 125%.`; }; l.oninput = s.oninput = tulis; tulis();
  const samakan = v => { if (v >= 40 && v <= 240) { l.value = Math.round(P.bpm / v * 100); tulis(); } }; $('#tk-bpm').oninput = e => samakan(+e.target.value);
  $('#tk-cari').onclick = async e => { const t = e.currentTarget; t.disabled = true; const v = await suruh('tempo', b.getChannelData(0).slice(), b.sampleRate).catch(() => null); if (!t.isConnected) return; t.disabled = false; if (!v) return K.kabar('Temponya tidak terdeteksi. Rekaman tanpa ketukan yang jelas perlu diisi sendiri.'); $('#tk-bpm').value = v; samakan(v); K.kabar(`Kira-kira ${v} BPM. Kalau terasa dua kali lebih cepat atau lambat, ubah sendiri.`); };
  const kirim = async (laju, semi) => { K.lembar.close(); await terap(laju, semi); }; $('#tk-ok').onclick = () => { const p = +$('#tk-bpm').value; kirim(p >= 40 && Math.round(P.bpm / p * 100) === +l.value ? P.bpm / p : l.value / 100, +s.value); }; $('#tk-asli').onclick = () => kirim(1, 0);
}
