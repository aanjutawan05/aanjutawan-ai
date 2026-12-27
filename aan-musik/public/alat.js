// Lembar Mastering dan Pisah vokal. Bisa dipakai di dalam studio maupun langsung untuk file lagu dari luar.
import * as X from './mesin.js';
import * as D from './simpan.js';
import { MASTERING, EQ0, masterkan } from './master.js';
import { mp3 } from './mp3.js';

let K, $, $$, ik, esc; export const mulai = k => { K = k; ({ $, $$, ik, esc } = k); };
const SR = 44100, O = () => window.OfflineAudioContext || window.webkitOfflineAudioContext, persen = v => Math.round(v * 100) + '%';
const buka44 = async f => new (O())(2, 1, SR).decodeAudioData(await f.arrayBuffer()), tanpaAkhiran = n => n.replace(/\.\w+$/, '').slice(0, 40);
async function ke44(buf, dari = 0, lama = buf.duration) { const c = new (O())(2, Math.max(1, Math.round(lama * SR)), SR), s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.start(0, dari, lama); return c.startRendering(); }
function pilihFile(cb) { const i = $('#pilih-alat'); i.onchange = () => { const f = i.files[0]; i.value = ''; if (f) cb(f); }; i.click(); }

// Pemutar beberapa lapis yang selalu sejajar, untuk membandingkan atau mencampur
function pemutar(lapis, saatUsai) {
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
const panelPutar = '<div class="putar"><button class="ib" id="al-main" aria-label="Putar"></button><input type="range" id="al-pos" min="0" max="1000" value="0" aria-label="Posisi lagu"><span class="kecil" id="al-waktu"></span></div>';
function pasangPutar(p) {
  let geser = false; const pos = $('#al-pos'), tb = $('#al-main'); let ikon;
  tb.onclick = () => p.main ? p.berhenti() : p.putar(); pos.oninput = () => geser = true; pos.onchange = () => { p.ke(pos.value / 1000 * p.dur()); geser = false; };
  (function gerak() { if (!pos.isConnected || !K.lembar.open) return; if (ikon !== p.main) { ikon = p.main; tb.innerHTML = ik(ikon ? 'jeda' : 'main'); tb.setAttribute('aria-label', ikon ? 'Jeda' : 'Putar'); } if (!geser) pos.value = p.posisi() / p.dur() * 1000; $('#al-waktu').textContent = `${K.lama(p.posisi())} / ${K.lama(p.dur())}`; requestAnimationFrame(gerak); })();
}
// Jalankan sekali saat lembar ditutup atau isinya diganti
let bersih; function saatTutup(f) { bersih?.(); bersih = () => { bersih = null; f(); }; }
export const pasangTutup = () => K.lembar.addEventListener('close', () => bersih?.());
const kemajuan = (judul, ket) => { K.bukaLembar(judul, `<p id="al-ket" role="status">${ket}</p><progress id="al-maju" max="1" aria-label="Kemajuan"></progress><div class="kaki"><button class="tb" data-tutup>Batal</button></div>`); return (t, v) => { if ($('#al-ket')) { $('#al-ket').textContent = t; if (v == null) $('#al-maju').removeAttribute('value'); else $('#al-maju').value = v; } }; };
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
    <div class="pilihan rapat">${Object.entries(MASTERING).filter(([k]) => !file || k !== 'mati').map(([k, m]) => `<button data-ms="${k}"><span>${m.nama}<br><span class="kecil">${m.ket}</span></span></button>`).join('')}</div>
    <div class="efek">${GESER.map(([k, n, a, b, s]) => `<label>${n} <output>${tulis(k, nilai(k))}</output><input type="range" id="ms-${k}" data-gs="${k}" min="${a}" max="${b}" step="${s}" value="${nilai(k)}"></label>`).join('')}</div>
    <div class="kaki">${file ? `<button class="tb" id="ms-studio">Buka di studio</button><button class="tb" id="ms-wav">${ik('unduh')}WAV</button><button class="tb utama" id="ms-mp3">${ik('unduh')}MP3</button>` : '<button class="tb utama" data-tutup>Selesai</button>'}</div>`);
  const p = pemutar({ asli: asal, hasil: asal }); let sisi = 'hasil', no = 0, tunda, hasil = null; pasangPutar(p);
  const dengar = s => { sisi = s; p.vol('asli', s === 'asli' ? 1 : 0); p.vol('hasil', s === 'hasil' ? 1 : 0); $$('[data-ab]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ab === s)); }; dengar(sisi);
  const kunci = () => $$('#ms-mp3,#ms-wav,#ms-studio', K.lembar).forEach(b => b.disabled = !hasil);
  const olah = async () => {
    const n = ++no, uk = $('#ms-ukur'); hasil = null; kunci(); $$('[data-ms]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ms === (o.master || 'mati'))); $$('[data-gs]', K.lembar).forEach(i => i.disabled = !MASTERING[o.master]?.target); uk.textContent = 'Memproses…';
    try {
      const h = await masterkan(asal, o); if (n !== no || !uk.isConnected) return; hasil = h; p.ganti('hasil', h.buf); kunci(); const s = v => v.toFixed(1).replace('.', ',').replace('-', '−');
      uk.textContent = h.lufs == null ? 'Tanpa mastering, sama dengan aslinya.' : `Kerasnya ${s(h.lufs)} LUFS, puncak ${s(h.puncak)} dB. YouTube dan Spotify memutar di sekitar −14.`;
    } catch { if (n === no && uk.isConnected) uk.textContent = 'Gagal diproses. Tutup aplikasi lain lalu coba lagi.'; }
  };
  saatTutup(() => { no++; clearTimeout(tunda); p.tutup(); }); const ubah = () => { if (!file) K.catatUbah({ papan: false, panel: false }); };
  $$('[data-ab]', K.lembar).forEach(b => b.onclick = () => dengar(b.dataset.ab)); $$('[data-ms]', K.lembar).forEach(b => b.onclick = () => { o.master = b.dataset.ms; ubah(); dengar('hasil'); olah(); });
  $$('[data-gs]', K.lembar).forEach(i => { const k = i.dataset.gs; i.oninput = () => { if (k === 'mkuat') o.mkuat = +i.value; else o.meq = { ...EQ0, ...o.meq, [k]: +i.value }; $('output', i.parentNode).textContent = tulis(k, +i.value); clearTimeout(tunda); tunda = setTimeout(olah, 350); }; i.onchange = ubah; });
  if (file) {
    $('#ms-mp3').onclick = e => hasil && unduhBuf(hasil.buf, file + ' (master)', 'mp3', e.currentTarget); $('#ms-wav').onclick = e => hasil && unduhBuf(hasil.buf, file + ' (master)', 'wav', e.currentTarget);
    $('#ms-studio').onclick = async () => { const b = hasil?.buf; if (!b) return; K.lembar.close(); await K.taruhLagu(file, [['Lagu', b]]); };
  }
  await olah();
}

// ---------- pisah vokal ----------
const MAKS = 600, PESAN = { model: 'Modelnya belum bisa diunduh. Periksa internetmu lalu coba lagi.', proses: 'Lagu ini gagal dipisah. Biasanya karena memori HP penuh: tutup aplikasi lain, atau potong lagunya dulu.' };
export function pisahFile() {
  X.berhenti(); saatTutup(() => {});
  K.bukaLembar('Pisah vokal', `<p>Pisahkan suara penyanyi dari musiknya. Cocok untuk karaoke, cover, atau remix.</p><p class="kecil">Lagunya diproses di perangkatmu dan tidak dikirim ke mana pun. Pertama kali, aplikasi mengunduh modelnya sekitar 43 MB. Maksimal ${MAKS / 60} menit. Pakai lagu milikmu atau yang sudah diizinkan pemiliknya.</p><div class="kaki"><button class="tb utama" id="al-file">${ik('impor')}Pilih lagu</button></div>`);
  $('#al-file').onclick = () => pilihFile(f => kerjakan(() => buka44(f), tanpaAkhiran(f.name)));
}
export const pisahKlip = c => { X.berhenti(); const b = X.audioBuf.get(c.buf); if (!b) return K.kabar('Rekaman ini tidak ditemukan.'); return kerjakan(() => ke44(b, c.off, c.dur), c.name || 'Audio', c); };
async function kerjakan(ambil, nama, klip) {
  const lapor = kemajuan('Pisah vokal', 'Membuka lagu…'); let w, layar, batal = false; saatTutup(() => { batal = true; w?.terminate(); layar?.release?.().catch(() => {}); });
  const gagal = t => { if (batal) return; K.lembar.close(); K.kabar(t); };
  let b; try { b = await ambil(); } catch { return gagal('Format audio ini tidak bisa dibuka browser. Coba MP3 atau WAV.'); }
  if (batal) return; if (b.duration > MAKS) return gagal(`Lagu ini lebih dari ${MAKS / 60} menit. Potong dulu, lalu coba lagi.`);
  navigator.wakeLock?.request('screen').then(l => batal ? l.release() : layar = l).catch(() => {});
  const L = b.getChannelData(0).slice(), R = b.getChannelData(Math.min(1, b.numberOfChannels - 1)).slice(); lapor('Menyiapkan…'); let t0;
  try { w = new Worker(new URL('./pisah-kerja.js', import.meta.url), { type: 'module' }); } catch { return gagal('Browser ini belum mendukung pemisah vokal. Coba Chrome atau Safari terbaru.'); }
  w.onerror = () => gagal(PESAN.proses);
  w.onmessage = ({ data: d }) => {
    if (batal) return; if (d.unduh != null) return lapor(`Mengunduh model, hanya sekali: ${persen(d.unduh)}`, d.unduh); if (d.gagal) { console.error('Pisah vokal:', d.ket); return gagal(PESAN[d.gagal]); }
    if (d.maju != null) { t0 ??= performance.now(); const s = d.maju > .05 ? Math.round((performance.now() - t0) / 1000 / d.maju * (1 - d.maju)) : 0; return lapor(`Memisahkan vokal: ${persen(d.maju)}${s > 3 ? `, kira-kira ${s} detik lagi` : ''}`, d.maju); }
    const buf = k => { const h = X.siap().createBuffer(2, k[0].length, SR); k.forEach((x, i) => h.copyToChannel(x, i)); return h; }; const v = buf(d.vokal), m = buf(d.musik); saatTutup(() => {}); w.terminate(); layar?.release?.().catch(() => {}); hasilPisah(v, m, nama, klip);
  };
  w.postMessage({ L, R }, [L.buffer, R.buffer]);
}
function hasilPisah(v, m, nama, klip) {
  const S = [['vokal', 'Vokal', v, 'mik'], ['musik', 'Musik', m, 'loop']], studio = K.proyek();
  K.bukaLembar('Vokal sudah terpisah', `${panelPutar}<div class="lapis">${S.map(([k, n, , i]) => `<div><b>${ik(i)}${n}</b><input type="range" id="lp-${k}" data-v="${k}" min="0" max="1.5" step=".01" value="1" aria-label="Volume ${n}"><div><button class="tb" data-solo="${k}" aria-pressed="false">Solo</button><button class="tb" data-dl="${k}" data-j="mp3">${ik('unduh')}MP3</button><button class="tb" data-dl="${k}" data-j="wav">${ik('unduh')}WAV</button></div></div>`).join('')}</div>
    <div class="kaki"><button class="tb utama" id="ps-studio">${studio ? 'Masukkan ke lagu' : 'Buka di studio'}</button></div>`);
  const p = pemutar({ vokal: v, musik: m }); let solo = null; pasangPutar(p); saatTutup(() => p.tutup());
  const terap = () => S.forEach(([k]) => { p.vol(k, solo && solo !== k ? 0 : +$('#lp-' + k).value); $(`[data-solo="${k}"]`).setAttribute('aria-pressed', solo === k); });
  $$('[data-v]', K.lembar).forEach(i => i.oninput = terap); $$('[data-solo]', K.lembar).forEach(b => b.onclick = () => { solo = solo === b.dataset.solo ? null : b.dataset.solo; terap(); });
  $$('[data-dl]', K.lembar).forEach(b => b.onclick = () => { const s = S.find(x => x[0] === b.dataset.dl); unduhBuf(s[2], `${nama} (${s[1].toLowerCase()})`, b.dataset.j, b); });
  $('#ps-studio').onclick = async e => { e.currentTarget.disabled = true; K.lembar.close(); await K.taruhLagu(nama, S.map(s => [s[1], s[2]]), klip); };
}
