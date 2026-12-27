// Lembar alat lanjutan: atur klip, bersihkan noise, senandung jadi not, cari akor, mix otomatis, video lagu, musik untuk video.
import * as X from './mesin.js';
import * as D from './simpan.js';
import { suruh } from './tukang.js';
import { fade } from './klip.js';
import { KUNCI, id, buatTrack } from './pola.js';
import { TANGGA } from './nada.js';
import { NAMA_PERAN, hitungVolume, peran, siapkanMix } from './telinga.js';
import { barisLirik } from './lirik.js';
import * as Alat from './alat.js';

let K, $, $$, ik, esc; export const mulai = k => { K = k; ({ $, $$, ik, esc } = k); };
const { saatTutup, pemutar, panelPutar, pasangPutar, kemajuan } = Alat, SR = 44100, koma = v => String(v).replace('.', ',');
const mono = b => { const m = new Float32Array(b.length), J = b.numberOfChannels; for (let i = 0; i < J; i++) { const d = b.getChannelData(i); for (let k = 0; k < m.length; k++) m[k] += d[k] / J; } return m; };
const cari = cid => { const P = K.proyek(); for (const t of P?.tracks || []) for (const c of t.clips) if (c.id === cid) return [t, c]; return []; };
// Bunyi satu klip seperti yang terdengar: potongan dan arah putarnya sudah dipakai
async function isiKlip(c) { const b = X.audioBuf.get(c.buf); if (!b) return null; const h = await Alat.ke44(b, c.off, c.dur); if (c.balik) for (let i = 0; i < h.numberOfChannels; i++) h.getChannelData(i).reverse(); return h; }
const jadiBuf = (kanal, sr) => { const n = X.siap().createBuffer(kanal.length, kanal[0].length, sr); kanal.forEach((d, i) => n.copyToChannel(d, i)); return n; };

// ---------- atur klip ----------
export function aturKlip(t, c) {
  X.berhenti(); saatTutup(() => {}); if (!c.buf) return aturNot(t, c);
  const maks = Math.min(20, Math.max(.5, Math.floor(c.dur * 10) / 10)), G = [['gain', 'Volume', 0, 2, .01, v => Math.round(v * 100) + '%'], ['fi', 'Muncul pelan', 0, maks, .1, v => koma(v.toFixed(1)) + ' dtk'], ['fo', 'Hilang pelan', 0, maks, .1, v => koma(v.toFixed(1)) + ' dtk']], nilai = k => c[k] ?? (k === 'gain' ? 1 : 0);
  K.bukaLembar('Atur klip', `<div class="efek">${G.map(([k, n, a, b, s, f]) => `<label>${n} <output>${f(nilai(k))}</output><input type="range" id="kl-${k}" min="${a}" max="${b}" step="${s}" value="${nilai(k)}"></label>`).join('')}</div>
    <div class="pilihan"><button id="kl-balik" aria-pressed="${!!c.balik}">${ik('ulang')}Putar terbalik</button><button id="kl-bersih">${ik('bersih')}<span>Bersihkan noise<br><span class="kecil">Kipas, AC, desis mik</span></span></button><button id="kl-not">${ik('synth')}<span>Jadikan not<br><span class="kecil">Senandung dimainkan instrumen</span></span></button><button id="kl-akor">${ik('gitar')}<span>Cari akor<br><span class="kecil">Untuk iringan gitar atau piano</span></span></button></div>
    <div class="kaki"><button class="tb utama" data-tutup>Selesai</button></div>`);
  for (const [k, , , , , f] of G) { const i = $('#kl-' + k); i.oninput = () => { c[k] = +i.value; $('output', i.parentNode).textContent = f(+i.value); }; i.onchange = () => { const [a, b] = fade(c); if (k === 'fi') c.fi = a; if (k === 'fo') c.fo = b; K.catatUbah({ panel: false }); }; }
  $('#kl-balik').onclick = e => { c.balik = c.balik ? undefined : true; e.currentTarget.setAttribute('aria-pressed', !!c.balik); K.catatUbah({ panel: false }); };
  $('#kl-bersih').onclick = () => bersihKlip(c); $('#kl-not').onclick = () => senandung(c); $('#kl-akor').onclick = () => akorKlip(c);
}
const LANGKAH = [[1, '1/4'], [.5, '1/8'], [.25, '1/16'], [1 / 3, 'Triplet']]; let kisi = .25, tarikan = 1;
function aturNot(t, c) {
  const nada = !!c.notes, ubah = f => { f(); K.catatUbah(); K.kabar('Pola diubah. Ketuk Urungkan di atas untuk kembali.'); };
  K.bukaLembar('Atur klip', `${nada ? `<h3>Rapikan ketukan</h3><div class="pil bungkus">${LANGKAH.map(([v, n]) => `<button data-q="${v}" aria-pressed="${v === kisi}">${n}</button>`).join('')}</div><div class="efek"><label>Seberapa rapat <output>${Math.round(tarikan * 100)}%</output><input type="range" id="kn-kuat" min=".1" max="1" step=".05" value="${tarikan}"></label></div><div class="pilihan"><button id="kn-rapi">${ik('metro')}Rapikan sekarang</button><button id="kn-alami">${ik('nada')}<span>Buat lebih alami<br><span class="kecil">Waktu dan kerasnya sedikit berbeda</span></span></button></div>
    <h3>Geser nada</h3><div class="pil bungkus">${[[-12, 'Turun 1 oktaf'], [-1, 'Turun 1 langkah'], [1, 'Naik 1 langkah'], [12, 'Naik 1 oktaf']].map(([v, n]) => `<button data-g="${v}">${n}</button>`).join('')}</div><p class="kecil">Satu langkah mengikuti tangga nada lagu, jadi tetap pas dengan akornya.</p>` : ''}
    <h3>Bentuk pola</h3><div class="pilihan"><button data-b="lambat">${ik('tempo')}Dua kali lebih lambat</button><button data-b="cepat">${ik('tempo')}Dua kali lebih cepat</button><button data-b="balik">${ik('ulang')}Mainkan dari belakang</button></div><div class="kaki"><button class="tb utama" data-tutup>Selesai</button></div>`);
  $$('[data-q]', K.lembar).forEach(b => b.onclick = () => { kisi = +b.dataset.q; $$('[data-q]', K.lembar).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  if (nada) {
    $('#kn-kuat').oninput = e => { tarikan = +e.target.value; $('output', e.target.parentNode).textContent = Math.round(tarikan * 100) + '%'; };
    $('#kn-rapi').onclick = () => ubah(() => rapiNot(c, kisi, tarikan)); $('#kn-alami').onclick = () => ubah(() => alami(c)); $$('[data-g]', K.lembar).forEach(b => b.onclick = () => ubah(() => geserNot(c, +b.dataset.g, K.proyek())));
  }
  $$('[data-b]', K.lembar).forEach(b => b.onclick = () => { const h = b.dataset.b; if (h === 'lambat' && c.pl > 32) return K.kabar('Polanya sudah terlalu panjang untuk dilambatkan lagi.'); if (h === 'cepat' && c.pl < 2) return K.kabar('Polanya sudah terlalu pendek untuk dipercepat lagi.'); ubah(() => bentuk(c, h)); });
}
export function rapiNot(c, q, kuat) { for (const n of c.notes) { const t = Math.round(n.t / q) * q; n.t = Math.max(0, Math.min(c.pl - .05, n.t + ((t >= c.pl - 1e-6 ? 0 : t) - n.t) * (t >= c.pl - 1e-6 ? 1 : kuat))); } }
export function alami(c, acak = Math.random) { for (const n of c.notes) { n.t = Math.min(c.pl - .05, Math.max(0, n.t + (acak() - .5) * .05)); n.v = Math.min(1, Math.max(.15, (n.v ?? .8) + (acak() - .5) * .22)); } }
export function geserNot(c, g, { key, scale }) {
  const tg = TANGGA[scale], batas = v => v >= 12 && v <= 120; if (Math.abs(g) === 12) { if (c.notes.every(n => batas(n.n + g))) for (const n of c.notes) n.n += g; return; }
  for (const n of c.notes) { let v = n.n + g; for (let i = 0; i < 3 && !tg.includes((((v - key) % 12) + 12) % 12); i++) v += g; if (batas(v)) n.n = v; }
}
export function bentuk(c, h) {
  if (h === 'balik') { if (c.hits) for (const b in c.hits) c.hits[b] = c.hits[b].filter(s => s < c.pl * 4).map(s => c.pl * 4 - 1 - s).sort((a, b) => a - b); else c.notes = c.notes.filter(n => n.t < c.pl).map(n => ({ ...n, t: Math.max(0, c.pl - n.t - n.d) })); return; }
  const f = h === 'lambat' ? 2 : .5; if (c.len === c.pl) c.len *= f; c.pl *= f; c.off = (c.off || 0) * f % c.pl;
  if (c.hits) for (const b in c.hits) c.hits[b] = [...new Set(c.hits[b].map(s => Math.floor(s * f)))]; else for (const n of c.notes) { n.t *= f; n.d = Math.max(.05, n.d * f); }
}

// ---------- bersihkan noise ----------
function bersihKlip(c0) {
  const b = X.audioBuf.get(c0.buf); if (!b) return K.kabar('Rekaman ini tidak ditemukan.'); let kuat = .6, hasil = null, no = 0, tunda; X.berhenti();
  K.bukaLembar('Bersihkan noise', `${panelPutar}<div class="banding" role="group" aria-label="Bandingkan"><button data-ab="asli" aria-pressed="false">Asli</button><button data-ab="hasil" aria-pressed="true">Hasil</button></div><p class="kecil" id="bn-ket" role="status"></p><div class="efek"><label>Kekuatan <output>60%</output><input type="range" id="bn-kuat" min=".1" max="1" step=".05" value=".6"></label></div><p class="kecil">Paling manjur untuk bunyi yang terus sama, seperti kipas atau desis. Kalau suaranya jadi seperti di dalam air, turunkan kekuatannya.</p><div class="kaki"><button class="tb utama" id="bn-ok" disabled>Pakai hasil ini</button></div>`);
  const contoh = isiKlip(c0); let p = null; const dengar = s => { p?.vol('asli', s === 'asli' ? 1 : 0); p?.vol('hasil', s === 'hasil' ? 1 : 0); $$('[data-ab]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ab === s)); };
  const kanal = b => [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i).slice());
  const olah = async () => {
    const n = ++no; $('#bn-ok').disabled = true; $('#bn-ket').textContent = 'Memproses…';
    try { const a = await contoh, h = jadiBuf(await suruh('bersih', kanal(a), a.sampleRate, kuat), a.sampleRate); if (n !== no || !$('#bn-ok')) return; if (p) p.ganti('hasil', h); else { p = pemutar({ asli: a, hasil: h }); pasangPutar(p); dengar('hasil'); } hasil = h; $('#bn-ok').disabled = false; $('#bn-ket').textContent = 'Siap. Bandingkan asli dan hasilnya.'; } catch { if (n === no && $('#bn-ket')) $('#bn-ket').textContent = 'Rekaman ini gagal diproses.'; }
  };
  saatTutup(() => { no++; clearTimeout(tunda); p?.tutup(); }); $$('[data-ab]', K.lembar).forEach(b => b.onclick = () => dengar(b.dataset.ab)); $('#bn-kuat').oninput = e => { kuat = +e.target.value; $('output', e.target.parentNode).textContent = Math.round(kuat * 100) + '%'; clearTimeout(tunda); tunda = setTimeout(olah, 350); };
  $('#bn-ok').onclick = async e => {
    if (!hasil) return; const P = K.proyek(), ganti = {}; e.currentTarget.disabled = true; K.lembar.close(); K.kabar('Membersihkan rekaman…');
    try { for (const k of new Set([c0.buf, c0.asli, c0.awal].filter(Boolean))) { const s = X.audioBuf.get(k); if (s) ganti[k] = await D.simpanAudio(jadiBuf(await suruh('bersih', kanal(s), s.sampleRate, kuat), s.sampleRate)); } } catch { return K.kabar('Rekaman ini gagal diproses.'); }
    const [, c] = K.proyek() === P ? cari(c0.id) : []; if (!c) return; for (const k of ['buf', 'asli', 'awal']) if (ganti[c[k]]) c[k] = ganti[c[k]]; K.catatUbah(); K.kabar('Noise sudah dibersihkan.');
  }; olah();
}

// ---------- senandung jadi not ----------
// Not dari detik → klip per 8 bar yang bisa diedit. mulai: ketukan awal klip asal
export function notKeKlip(daftar, spb, mulai, q = .25) {
  const potong = 32, awal = Math.floor(mulai / 4) * 4, klip = new Map(); for (const n of daftar) { const t = Math.round((mulai + n.t / spb) / q) * q - awal, k = Math.floor(t / potong), d = Math.max(q, Math.round(n.d / spb / q) * q); if (!klip.has(k)) klip.set(k, []); const isi = klip.get(k), l = isi.at(-1); if (l && l.t + l.d > t - k * potong) l.d = Math.max(.1, t - k * potong - l.t); isi.push({ t: t - k * potong, d: Math.min(d, potong - (t - k * potong)), n: n.n, v: Math.round(n.v * 100) / 100 }); }
  return [...klip].sort((a, b) => a[0] - b[0]).map(([k, notes]) => { const pl = Math.min(potong, Math.max(4, Math.ceil(Math.max(...notes.map(n => n.t + n.d)) / 4) * 4)); return { id: id(), start: awal + k * potong, len: pl, off: 0, pl, notes: notes.filter(n => n.d > .05) }; });
}
async function senandung(c) {
  const lapor = kemajuan('Jadikan not', 'Mendengarkan nadanya…'); let batal = false; saatTutup(() => batal = true); lapor('Mendengarkan nadanya…'); const P = K.proyek();
  try {
    const b = await isiKlip(c), h = b && await suruh('not', mono(b), b.sampleRate); if (batal || K.proyek() !== P) return; K.lembar.close(); if (!h?.length) return K.kabar('Nadanya tidak terdengar jelas. Bersenandunglah satu suara, tanpa musik di belakangnya.');
    const r = h.reduce((s, n) => s + n.n, 0) / h.length, t = buatTrack('synth', r < 45 ? 'bassjari' : 'piano', { name: 'Dari senandung', color: K.warnaBaru(), clips: notKeKlip(h, X.detikPerKetuk(P), c.start) }), [asal] = cari(c.id); P.tracks.splice(asal ? P.tracks.indexOf(asal) + 1 : P.tracks.length, 0, t); K.pilih(t, t.clips[0], 'edit'); K.kabar(`Jadi ${h.length} not. Ganti instrumennya sesukamu, lalu bisukan rekaman aslinya.`);
  } catch { if (!batal) { K.lembar.close(); K.kabar('Rekaman ini gagal diproses.'); } }
}

// ---------- cari akor ----------
export const namaAkor = a => a ? KUNCI[a[0]] + (a[1] ? 'm' : '') : '–';
export function akorKeKlip(akor, ketukan, mulai = 0) { // satu nada panjang per akor yang sama, dipotong tiap 4 bar
  const klip = [], P = 16; for (let i = 0; i < akor.length;) { let j = i + 1; const t = i * ketukan, k = Math.floor(t / P); while (j < akor.length && namaAkor(akor[j]) === namaAkor(akor[i]) && Math.floor(j * ketukan / P) === k) j++; (klip[k] ||= { id: id(), start: mulai + k * P, len: P, off: 0, pl: P, notes: [] }); if (akor[i]) { const [a, m] = akor[i], d = (j - i) * ketukan; for (const x of [0, m ? 3 : 4, 7]) { let n = 48 + a + x; while (n < 55) n += 12; while (n > 67) n -= 12; klip[k].notes.push({ t: t - k * P, d: d - .05, n, v: .7 }); } } i = j; } return klip.filter(k => k?.notes.length);
}
const akorKlip = async c => layarAkor(() => isiKlip(c), c.name || 'Klip', { bpm: K.proyek().bpm, mulai: c.start });
export function akorFile() { Alat.pilihFile(f => layarAkor(() => Alat.buka44(f), f.name.replace(/\.\w+$/, '').slice(0, 40), {})); }
export async function akorLagu() { const P = K.proyek(); X.berhenti(); if (!X.akhirLagu(P)) return K.kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.'); return layarAkor(() => X.renderMentah({ ...P, tracks: P.tracks.filter(t => t.type !== 'drum') }), P.name, { bpm: P.bpm, mulai: 0, lagu: true }); }
async function layarAkor(ambil, nama, { bpm, mulai, lagu }) {
  const lapor = kemajuan('Cari akor', 'Membuka lagu…'); let batal = false, b, H, langkah; X.berhenti(); saatTutup(() => batal = true); lapor('Mendengarkan lagunya…');
  try {
    b = await ambil(); if (!b) throw 0; let m = mono(b);
    if (!bpm) { bpm = await suruh('tempo', m, b.sampleRate) || 100; let p = 0; for (const v of m) p = Math.max(p, Math.abs(v)); const a = Math.max(0, m.findIndex(v => Math.abs(v) > p * .1)) / b.sampleRate; if (a > .05) { b = await Alat.ke44(b, a, b.duration - a); m = mono(b); } }
    langkah = 2 * 60 / bpm; H = await suruh('akor', m, b.sampleRate, langkah); if (batal) return; if (lagu) { H.kunci = K.proyek().key; H.tangga = K.proyek().scale; }
  } catch { if (!batal) { K.lembar.close(); K.kabar('Akornya gagal dicari. Coba file MP3 atau WAV lain.'); } return; }
  const ada = [...new Set(H.akor.filter(Boolean).map(namaAkor))], studio = K.proyek();
  K.bukaLembar('Akor lagu', `${panelPutar}<p><b>Nada dasar ${KUNCI[H.kunci]} ${H.tangga}</b>, ${koma(bpm)} BPM. Akornya: ${ada.join(', ') || 'tidak ditemukan'}.</p><div class="akor" id="ak-isi">${H.akor.map((a, i) => `<button data-ak="${i}" ${i % 2 ? '' : 'class="bar"'}>${i && namaAkor(a) === namaAkor(H.akor[i - 1]) ? '·' : namaAkor(a)}</button>`).join('')}</div><p class="kecil">Tiap kotak dua ketukan. Hasilnya tebakan: akor mayor dan minor saja, dan bisa meleset di lagu yang ramai.</p><div class="kaki"><button class="tb" id="ak-salin">${ik('salin')}Salin</button><button class="tb utama" id="ak-ok" ${ada.length ? '' : 'disabled'}>${studio ? 'Buat track iringan' : 'Buka di studio'}</button></div>`);
  const p = pemutar({ a: b }); pasangPutar(p); saatTutup(() => p.tutup()); const isi = $('#ak-isi'); let lalu = -1; (function ikut() { if (!isi.isConnected || !K.lembar.open) return; const i = Math.min(H.akor.length - 1, Math.floor(p.posisi() / langkah)); if (i !== lalu) { isi.children[lalu]?.classList.remove('kini'); const el = isi.children[lalu = i]; el?.classList.add('kini'); if (p.main && el) isi.scrollTop = el.offsetTop - isi.offsetTop - 60; } requestAnimationFrame(ikut); })();
  isi.onclick = e => { const i = e.target.dataset.ak; if (i != null) p.ke(i * langkah); };
  $('#ak-salin').onclick = async () => { const baris = []; for (let i = 0; i < H.akor.length; i += 8) baris.push(H.akor.slice(i, i + 8).map((a, j) => j % 2 && namaAkor(a) === namaAkor(H.akor[i + j - 1]) ? '' : (j % 2 ? '' : '| ') + namaAkor(a)).filter(Boolean).join(' ') + ' |'); try { await navigator.clipboard.writeText(`${nama}\nNada dasar ${KUNCI[H.kunci]} ${H.tangga}, ${bpm} BPM\n\n${baris.join('\n')}`); K.kabar('Akor disalin.'); } catch { K.kabar('Browser ini tidak mengizinkan salin.'); } };
  $('#ak-ok').onclick = async e => {
    e.currentTarget.disabled = true; K.lembar.close(); if (!studio) { await K.studioBaru({ nama, bpm, key: H.kunci, scale: H.tangga }); await K.taruhLagu(nama, [['Lagu', b]]); } const P = K.proyek(); if (!P) return;
    const t = buatTrack('synth', 'epiano', { name: 'Iringan akor', color: K.warnaBaru(), clips: akorKeKlip(H.akor, 2, studio ? mulai : 0) }); t.vol = .55; P.tracks.push(t); K.pilih(t, t.clips[0], 'main'); K.kabar(lagu || studio ? 'Track iringan sudah dibuat.' : 'Lagu dan akornya sudah masuk.');
  };
}

// ---------- mix otomatis ----------
export async function mixOtomatis() {
  const P = K.proyek(); X.berhenti(); const pakai = P.tracks.filter(t => t.clips.length && !t.mute); if (pakai.length < 2) return K.kabar('Mix otomatis butuh minimal dua track yang berisi dan tidak dibisukan.');
  const lapor = kemajuan('Mix otomatis', 'Mendengarkan tiap track…'); let batal = false; saatTutup(() => batal = true);
  const baru = structuredClone(P.tracks), aktif = baru.filter(t => pakai.some(x => x.id === t.id)), keras = {}; siapkanMix(aktif); let a, b, vol;
  try {
    for (const [i, t] of aktif.entries()) { lapor(`Mendengarkan ${t.name}…`, i / (aktif.length + 2)); if (t.auto?.vol) continue; const h = await X.renderMentah({ ...P, master: 'seimbang', tracks: [{ ...t, solo: false }] }); keras[t.id] = await suruh('ukur', h.getChannelData(0), h.getChannelData(1), h.sampleRate); if (batal) return; }
    vol = hitungVolume(aktif, keras); for (const t of aktif) if (vol[t.id]) t.vol = vol[t.id]; lapor('Menyiapkan perbandingan…', .95); a = await X.render(P); b = await X.render({ ...P, tracks: baru }); if (batal) return;
  } catch { if (!batal) { K.lembar.close(); K.kabar('Lagu ini gagal diproses. Tutup aplikasi lain lalu coba lagi.'); } return; }
  K.bukaLembar('Mix otomatis', `${panelPutar}<div class="banding" role="group" aria-label="Bandingkan"><button data-ab="asli" aria-pressed="false">Sebelum</button><button data-ab="hasil" aria-pressed="true">Sesudah</button></div><table class="tabel"><thead><tr><th>Track</th><th>Dianggap</th><th>Volume</th></tr></thead><tbody>${aktif.map(t => { const l = P.tracks.find(x => x.id === t.id); return `<tr><td>${esc(t.name)}</td><td>${NAMA_PERAN[peran(t)]}</td><td>${t.auto?.vol ? 'Ikut garis otomatis' : `${Math.round(l.vol * 100)}% → ${Math.round(t.vol * 100)}%`}</td></tr>`; }).join('')}</tbody></table><p class="kecil">Volume diseimbangkan, dan EQ, gema, serta posisi kiri-kanan yang masih kosong diisi. Setelan yang sudah kamu buat tidak diubah. Perannya ditebak dari nama track, jadi beri nama seperti “Vokal” atau “Gitar”.</p><div class="kaki"><button class="tb" data-tutup>Batal</button><button class="tb utama" id="mo-ok">Pakai mix ini</button></div>`);
  const p = pemutar({ asli: a, hasil: b }); pasangPutar(p); saatTutup(() => p.tutup()); const dengar = s => { p.vol('asli', s === 'asli' ? 1 : 0); p.vol('hasil', s === 'hasil' ? 1 : 0); $$('[data-ab]', K.lembar).forEach(b => b.setAttribute('aria-pressed', b.dataset.ab === s)); }; dengar('hasil'); $$('[data-ab]', K.lembar).forEach(b => b.onclick = () => dengar(b.dataset.ab));
  $('#mo-ok').onclick = () => { K.lembar.close(); if (K.proyek() !== P) return; for (const t of aktif) { const x = P.tracks.find(x => x.id === t.id); if (x) Object.assign(x, { vol: t.vol, pan: t.pan, fx: t.fx }); } K.catatUbah(); K.kabar('Mix sudah diseimbangkan.'); };
}

// ---------- video ----------
const JENIS_VIDEO = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], jenisVideo = () => window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? JENIS_VIDEO.find(j => MediaRecorder.isTypeSupported(j)) : null;
const KET_JADI = j => j.includes('avc1') ? 'Videonya sudah jadi.' : 'Videonya sudah jadi, tapi formatnya belum tentu bisa dibuka semua HP. Kalau ditolak WhatsApp atau Instagram, ulangi lewat Chrome atau Safari terbaru.';
// Rekam kanvas dan bunyi sekaligus. mulai() dipanggil begitu perekam jalan; hentikan() mengakhiri dan mengembalikan file.
function perekam(kanvas, jenis) {
  const ctx = X.siap(), tuju = ctx.createMediaStreamDestination(), aliran = kanvas.captureStream(30), bagian = [], r = new MediaRecorder(new MediaStream([...aliran.getVideoTracks(), ...tuju.stream.getAudioTracks()]), { mimeType: jenis, videoBitsPerSecond: 6e6, audioBitsPerSecond: 192e3 });
  // Aliran hening: tanpa bunyi yang tersambung, perekam di Chrome tidak pernah mulai
  const hening = ctx.createConstantSource(), nol = ctx.createGain(); nol.gain.value = 0; hening.connect(nol).connect(tuju); hening.start();
  r.ondataavailable = e => { if (e.data.size) bagian.push(e.data); }; const tutup = () => { aliran.getTracks().forEach(t => t.stop()); hening.stop(); nol.disconnect(); };
  return { tuju, mulai: lukis => new Promise((ok, no) => { const im = setInterval(lukis, 40), habis = setTimeout(() => { clearInterval(im); no(new Error('perekam tidak mulai')); }, 8000); r.onstart = () => { clearInterval(im); clearTimeout(habis); ok(); }; r.start(1000); lukis(); }), hentikan: () => new Promise(ok => { r.onstop = () => { tutup(); ok(new Blob(bagian, { type: jenis.split(';')[0] })); }; r.stop(); }), batal() { r.ondataavailable = r.onstop = null; if (r.state !== 'inactive') { r.stop(); tutup(); } } };
}
const muatGambar = async blob => { const u = URL.createObjectURL(blob); try { const g = new Image(); g.src = u; await g.decode(); const c = document.createElement('canvas'), s = Math.min(g.naturalWidth || 720, g.naturalHeight || 720); c.width = c.height = 720; c.getContext('2d').drawImage(g, ((g.naturalWidth || 720) - s) / 2, ((g.naturalHeight || 720) - s) / 2, s, s, 0, 0, 720, 720); return c; } finally { URL.revokeObjectURL(u); } };
const layarHidup = async () => navigator.wakeLock?.request('screen').catch(() => null);
function patah(g, teks, lebar, maks = 3) { const h = []; let b = ''; for (const k of teks.split(/\s+/)) { const x = b ? b + ' ' + k : k; if (b && g.measureText(x).width > lebar) { h.push(b); b = k; } else b = x; } if (b) h.push(b); return h.slice(0, maks); }
const UKURAN = { tegak: [720, 1280, 'Tegak', 'TikTok, Reels, Status'], kotak: [720, 720, 'Kotak', 'Feed Instagram'], lebar: [1280, 720, 'Mendatar', 'YouTube'] };
export async function videoLagu() {
  const P = K.proyek(), jenis = jenisVideo(); X.berhenti(); if (!X.akhirLagu(P)) return K.kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.'); if (!jenis) return K.kabar('Browser ini belum bisa membuat video. Coba Chrome terbaru.');
  const total = X.akhirLagu(P) * X.detikPerKetuk(P), o = { uk: 'tegak', gaya: 'batang', lama: Math.min(30, total), dari: 0, lirik: !!P.lirik?.trim() }; let gambar = await muatGambar(new Blob([K.sampulPolos(P.id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" ')], { type: 'image/svg+xml' })), kecil, jalan = null;
  const samar = () => { kecil = document.createElement('canvas'); kecil.width = kecil.height = 20; kecil.getContext('2d').drawImage(gambar, 0, 0, 20, 20); }; samar();
  const pilih = (k, isi) => `<div class="pil bungkus">${isi.map(([v, n]) => `<button data-o="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${n}</button>`).join('')}</div>`;
  K.bukaLembar('Video lagu', `<div class="vl"><canvas id="vl-kanvas"></canvas><div><button class="tb" id="vl-gambar">${ik('impor')}Ganti gambar</button><h3>Ukuran</h3>${pilih('uk', Object.entries(UKURAN).map(([k, u]) => [k, u[2]]))}<h3>Gerakan</h3>${pilih('gaya', [['batang', 'Batang'], ['garis', 'Gelombang'], ['lingkar', 'Lingkaran']])}<h3>Panjang</h3>${pilih('lama', [15, 30, 60].filter(v => v < total).map(v => [v, v + ' detik']).concat([[total, `Semua (${K.lama(total)})`]]))}<div class="efek"><label>Mulai dari <output>0:00</output><input type="range" id="vl-dari" min="0" max="${Math.floor(total)}" step="1" value="0"></label></div>${P.lirik?.trim() ? `<label class="cek"><input type="checkbox" id="vl-lirik" checked>Tampilkan lirik</label>` : ''}</div></div><p class="kecil" id="vl-ket" role="status">Videonya direkam sambil lagunya jalan. Biarkan halaman ini terbuka sampai selesai.</p><progress id="vl-maju" max="1" value="0" hidden aria-label="Kemajuan"></progress><div class="kaki"><button class="tb utama" id="vl-ok">Buat video</button></div>`);
  const kv = $('#vl-kanvas'), g = kv.getContext('2d'); let an = null, bin = new Uint8Array(1024), baris = [];
  const gambarkan = (d, lagu) => { // d: detik di lagu
    const [W, H] = UKURAN[o.uk]; if (kv.width !== W || kv.height !== H) { kv.width = W; kv.height = H; } const S = Math.max(W, H), mendatar = W > H; g.imageSmoothingEnabled = true; g.drawImage(kecil, (W - S) / 2, (H - S) / 2, S, S); g.fillStyle = '#101013b8'; g.fillRect(0, 0, W, H);
    if (an) an.getByteFrequencyData(bin); const nil = i => an ? (bin[Math.floor(3 + 380 * (i / 48) ** 1.7)] / 255) ** 1.5 : .12 + .5 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .37)), bas = an ? (bin[2] + bin[3] + bin[4]) / 765 : .4, L = o.lirik && baris.length, u = (mendatar ? H * .5 : W * (o.uk === 'kotak' ? .4 : .56)) * (1 + bas * .035), cx = mendatar ? W * .27 : W / 2, cy = mendatar ? H * .42 : o.uk === 'kotak' ? H * .3 : H * .28;
    if (o.gaya === 'lingkar') { g.strokeStyle = '#ffb81c'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2 - Math.PI / 2, r = u / 2 + 14, v = nil(i < 48 ? i : 95 - i) * u * .28 + 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + v), cy + Math.sin(a) * (r + v)); g.stroke(); } }
    g.save(); g.beginPath(); if (o.gaya === 'lingkar') g.arc(cx, cy, u / 2, 0, 7); else if (g.roundRect) g.roundRect(cx - u / 2, cy - u / 2, u, u, 24); else g.rect(cx - u / 2, cy - u / 2, u, u); g.clip(); g.drawImage(gambar, cx - u / 2, cy - u / 2, u, u); g.restore();
    const tx = mendatar ? W * .52 : W / 2, tw = mendatar ? W * .43 : W * .86; g.textAlign = mendatar ? 'left' : 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; let y = mendatar ? H * .24 : cy + u / 2 + (o.uk === 'tegak' ? 96 : 62); g.font = `800 ${o.uk === 'kotak' ? 38 : 50}px system-ui, sans-serif`; for (const b of patah(g, P.name, tw, 2)) { g.fillText(b, tx, y, tw); y += o.uk === 'kotak' ? 42 : 56; } g.font = `500 ${o.uk === 'kotak' ? 24 : 30}px system-ui, sans-serif`; g.fillStyle = '#ffffffb8'; if (K.artis()) g.fillText(K.artis(), tx, y, tw);
    if (L) { let i = -1; baris.forEach((b, j) => { if (b.t <= d) i = j; }); y += o.uk === 'tegak' ? 110 : 62; g.font = `700 ${o.uk === 'kotak' ? 32 : 44}px system-ui, sans-serif`; g.fillStyle = '#ffb81c'; for (const b of patah(g, baris[i]?.isi || '', tw)) { g.fillText(b, tx, y, tw); y += o.uk === 'kotak' ? 38 : 54; } g.font = `500 ${o.uk === 'kotak' ? 24 : 30}px system-ui, sans-serif`; g.fillStyle = '#ffffff8c'; y += 6; for (const b of patah(g, baris[i + 1]?.isi || '', tw, 1)) g.fillText(b, tx, y, tw); }
    const by = H * .9, bt = H * .12, bw = W * .86, bx = W * .07; g.fillStyle = '#ffb81c'; if (o.gaya === 'batang') { const n = 48, l = bw / n; for (let i = 0; i < n; i++) { const v = Math.max(4, nil(i) * bt); g.fillRect(bx + i * l + l * .18, by - v, l * .64, v); } } else if (o.gaya === 'garis') { g.strokeStyle = '#ffb81c'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 96; i++) { const v = nil(Math.abs(48 - i) < 48 ? 47 - Math.abs(48 - i) : 0) * bt * .5 * (i % 2 ? 1 : -1) * Math.sin(Math.PI * i / 96), px = bx + bw * i / 96; i ? g.lineTo(px, by - bt * .35 + v) : g.moveTo(px, by - bt * .35 + v); } g.stroke(); }
    g.fillStyle = '#ffffff40'; g.fillRect(bx, H * .945, bw, 5); g.fillStyle = '#fff'; g.fillRect(bx, H * .945, bw * Math.min(1, lagu), 5);
  };
  const contoh = () => { baris = barisLirik(P.lirik || '', total); if (!jalan) gambarkan(o.dari + 1, .3); }; contoh();
  $$('[data-o]', K.lembar).forEach(b => b.onclick = () => { if (jalan) return; o[b.dataset.o] = b.dataset.o === 'lama' ? +b.dataset.v : b.dataset.v; $$(`[data-o="${b.dataset.o}"]`, K.lembar).forEach(x => x.setAttribute('aria-pressed', x === b)); contoh(); });
  $('#vl-dari').oninput = e => { o.dari = +e.target.value; $('output', e.target.parentNode).textContent = K.lama(o.dari); contoh(); }; if ($('#vl-lirik')) $('#vl-lirik').onchange = e => { o.lirik = e.target.checked; contoh(); };
  $('#vl-gambar').onclick = () => !jalan && Alat.pilihFile(async f => { try { gambar = await muatGambar(f); samar(); contoh(); } catch { K.kabar('Gambar ini tidak bisa dibuka.'); } }, 'image/*');
  saatTutup(() => jalan?.());
  $('#vl-ok').onclick = async e => {
    const tb = e.currentTarget, ket = $('#vl-ket'), pj = $('#vl-maju'); tb.disabled = true; $$('input,.pil button,#vl-gambar', K.lembar).forEach(x => x.disabled = true); let batal = false, src, rek, layar; jalan = () => { batal = true; try { src?.stop(); } catch { /* belum mulai */ } rek?.batal(); layar?.release?.(); };
    const usai = () => { layar?.release?.(); jalan = null; an = null; if (tb.isConnected) { tb.disabled = false; tb.textContent = 'Buat video lagi'; pj.hidden = true; $$('input,.pil button,#vl-gambar', K.lembar).forEach(x => x.disabled = false); contoh(); } };
    try {
      ket.textContent = 'Merender lagunya…'; const b = await X.render(P); if (batal) return; layar = await layarHidup(); const ctx = X.siap(), dari = Math.min(o.dari, Math.max(0, total - 1)), lama = Math.min(o.lama, b.duration - dari); rek = perekam(kv, jenis); an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .78; bin = new Uint8Array(an.frequencyBinCount);
      const G = ctx.createGain(); src = ctx.createBufferSource(); src.buffer = b; src.connect(G); G.connect(an); G.connect(rek.tuju); G.connect(ctx.destination); await rek.mulai(() => gambarkan(dari, 0)); const t0 = ctx.currentTime + .08; G.gain.setValueAtTime(1, t0); if (dari + lama < b.duration - .5) { G.gain.setValueAtTime(1, t0 + Math.max(0, lama - 1.5)); G.gain.linearRampToValueAtTime(0, t0 + lama); } src.start(t0, dari, lama); pj.hidden = false;
      await new Promise(ok => { const im = setInterval(() => { const d = ctx.currentTime - t0; if (batal || d >= lama + .1) { clearInterval(im); return ok(); } gambarkan(dari + Math.max(0, d), d / lama); pj.value = d / lama; ket.textContent = `Merekam video, ${Math.max(0, Math.ceil(lama - d))} detik lagi. Jangan pindah halaman.`; }, 1000 / 30); }); if (batal) return;
      const h = await rek.hentikan(), ek = jenis.startsWith('video/mp4') ? 'mp4' : 'webm'; if (h.size < 2000) throw new Error('kosong'); await K.unduh(h, `${K.namaFile()}.${ek}`); if (ket.isConnected) ket.textContent = KET_JADI(jenis);
    } catch (x) { console.error('Video:', x); if (!batal && ket.isConnected) ket.textContent = 'Videonya gagal dibuat. Tutup aplikasi lain lalu coba lagi.'; rek?.batal(); }
    if (!batal) usai();
  };
}
// Musik untuk video: videomu + lagu ini
export function musikVideo() {
  const P = K.proyek(), jenis = jenisVideo(); X.berhenti(); if (!X.akhirLagu(P)) return K.kabar('Lagu ini masih kosong. Rekam atau tambah loop dulu.'); if (!jenis) return K.kabar('Browser ini belum bisa membuat video. Coba Chrome terbaru.');
  Alat.pilihFile(async f => {
    const u = URL.createObjectURL(f), v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = u; let tutup = () => URL.revokeObjectURL(u);
    try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); }); if (!v.videoWidth) throw 0; } catch { tutup(); return K.kabar('Video ini tidak bisa dibuka browser. Coba MP4.'); }
    const lapor = kemajuan('Musik untuk video', 'Merender lagunya…'); let batal = false, lanjut = false; saatTutup(() => { if (!lanjut) { batal = true; tutup(); } }); lapor('Merender lagunya…'); let b; try { b = await X.render(P); } catch { if (!batal) { K.lembar.close(); K.kabar('Lagu ini gagal dirender.'); } return; } if (batal) return;
    lanjut = true; saatTutup(() => {}); const ctx = X.siap(), asal = ctx.createMediaElementSource(v), gv = ctx.createGain(), gm = ctx.createGain(); asal.connect(gv); gv.gain.value = .3; gm.gain.value = .9; const o = { dari: 0 }; let src = null, rek = null, im, layar;
    K.bukaLembar('Musik untuk video', `<canvas id="mv-kanvas" class="mv"></canvas><div class="efek"><label>Suara asli video <output>30%</output><input type="range" id="mv-v" min="0" max="1.5" step=".05" value=".3"></label><label>Suara lagu <output>90%</output><input type="range" id="mv-m" min="0" max="1.5" step=".05" value=".9"></label><label>Lagu mulai dari <output>0:00</output><input type="range" id="mv-d" min="0" max="${Math.floor(b.duration)}" step="1" value="0"></label></div><p class="kecil" id="mv-ket" role="status">Panjang video ${K.lama(v.duration)}. Hasilnya direkam sambil videonya jalan, dan tidak dikirim ke mana pun.</p><progress id="mv-maju" max="1" value="0" hidden aria-label="Kemajuan"></progress><div class="kaki"><button class="tb" id="mv-coba">${ik('main')}Coba dengar</button><button class="tb utama" id="mv-ok">Buat video</button></div>`);
    const kv = $('#mv-kanvas'), g = kv.getContext('2d'), sk = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)); kv.width = Math.round(v.videoWidth * sk / 2) * 2; kv.height = Math.round(v.videoHeight * sk / 2) * 2; const lukis = () => g.drawImage(v, 0, 0, kv.width, kv.height); lukis(); v.onseeked = lukis;
    const henti = () => { clearInterval(im); v.pause(); v.onended = null; try { src?.stop(); } catch { /* belum mulai */ } src = null; gv.disconnect(); gm.disconnect(); layar?.release?.(); layar = null; }; tutup = () => { henti(); rek?.batal(); rek = null; asal.disconnect(); v.removeAttribute('src'); URL.revokeObjectURL(u); }; saatTutup(() => tutup());
    const jalankan = async (tujuan, usai) => { henti(); for (const t of tujuan) { gv.connect(t); gm.connect(t); } v.currentTime = 0; await v.play(); src = ctx.createBufferSource(); src.buffer = b; src.connect(gm); const pas = v.currentTime + .03; if (o.dari + pas < b.duration) src.start(ctx.currentTime + .03, o.dari + pas); im = setInterval(() => { lukis(); if ($('#mv-maju')) $('#mv-maju').value = v.currentTime / v.duration; }, 1000 / 30); v.onended = () => { henti(); usai?.(); }; };
    const geser = (i, f, t) => { $('#mv-' + i).oninput = e => { const x = +e.target.value; f(x); $('output', e.target.parentNode).textContent = t(x); }; }, persen = x => Math.round(x * 100) + '%'; geser('v', x => gv.gain.value = x, persen); geser('m', x => gm.gain.value = x, persen); geser('d', x => o.dari = x, K.lama);
    const coba = $('#mv-coba'), teks = m => coba.innerHTML = `${ik(m ? 'jeda' : 'main')}${m ? 'Hentikan' : 'Coba dengar'}`; coba.onclick = async () => { if (src) { henti(); teks(false); } else { try { await jalankan([ctx.destination], () => teks(false)); teks(true); } catch { K.kabar('Videonya gagal diputar.'); } } };
    $('#mv-ok').onclick = async e => {
      const tb = e.currentTarget, ket = $('#mv-ket'); tb.disabled = coba.disabled = true; teks(false); $('#mv-maju').hidden = false; ket.textContent = `Merekam selama ${K.lama(v.duration)}. Jangan pindah halaman.`; const pulih = t => { if (!ket.isConnected) return; ket.textContent = t; tb.disabled = coba.disabled = false; $('#mv-maju').hidden = true; };
      try { henti(); const r = rek = perekam(kv, jenis); await r.mulai(lukis); layar = await layarHidup(); await jalankan([r.tuju, ctx.destination], async () => { if (rek !== r) return; const h = await r.hentikan(); rek = null; await K.unduh(h, `${K.namaFile()} video.${jenis.startsWith('video/mp4') ? 'mp4' : 'webm'}`); pulih(KET_JADI(jenis)); }); } catch (x) { console.error('Video:', x); rek?.batal(); rek = null; henti(); pulih('Videonya gagal dibuat.'); }
    };
  }, 'video/*');
}

// ---------- efek suara ----------
const siapEfek = new Map();
export async function bufEfek(k) { if (!siapEfek.has(k)) siapEfek.set(k, jadiBuf([await suruh('efek', k)], SR)); return siapEfek.get(k); }
