// Mesin audio: kanal per track, penjadwalan, perekaman, dan ekspor.
import { bufBalik, fade, kerasKlip } from './klip.js';
import { bunyiDrum, bunyiNada, bunyiSampel } from './suara.js';
import { FX_TAMBAHAN, TAMBAHAN } from './efek.js';
import { MASTERING, aturan, masterkan, rantai } from './master.js';
export { MASTERING };

export const audioBuf = new Map(); // id → AudioBuffer
export const FX0 = { low: 0, mid: 0, high: 0, comp: 0, drive: 0, telp: 0, delay: 0, reverb: 0, ...FX_TAMBAHAN };
export const detikPerKetuk = p => 60 / p.bpm;
export const panjangKlip = (p, c) => c.buf ? c.dur / detikPerKetuk(p) : c.len;
export const akhirLagu = p => Math.max(0, ...p.tracks.flatMap(t => t.clips.map(c => c.start + panjangKlip(p, c))));

export function bunyiPad(ctx, keluar, tr, baris, t) {
  if (tr.inst !== 'sampler') return bunyiDrum(ctx, keluar, tr.inst, baris, t);
  const b = audioBuf.get(tr.pads?.[baris]?.buf); return b ? bunyiSampel(ctx, keluar, b, t) : null;
}
export const puncakBuf = b => { let m = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const x of b.getChannelData(c)) m = Math.max(m, Math.abs(x)); return m; };

// ---------- penjadwalan: dipakai langsung maupun saat ekspor ----------
const E = 1e-6;
// Mainkan rentang ketukan [b0,b1) mulai waktu t0. lompat: posisi baru, jadi klip yang sudah berjalan ikut dimulai dari tengah.
export function jadwal(ctx, kanal, p, b0, b1, t0, lompat, batas, catat) {
  const spb = detikPerKetuk(p), kapan = b => t0 + (b - b0) * spb;
  for (const tr of p.tracks) {
    const keluar = kanal(tr); if (!keluar) continue;
    for (const c of tr.clips) {
      const s = c.start, e = s + panjangKlip(p, c);
      if (c.buf) {
        const buf = audioBuf.get(c.buf); if (!buf) continue;
        if (!(s >= b0 - E && s < b1 - E) && !(lompat && s < b0 && e > b0 + E)) continue;
        const dari = Math.max(s, b0), t = kapan(dari), off = (c.balik ? Math.max(0, buf.duration - c.off - c.dur) : c.off) + (dari - s) * spb, dur = (Math.min(e, batas) - dari) * spb;
        if (dur < .005) continue;
        const src = ctx.createBufferSource(), g = ctx.createGain(), awal = (dari - s) * spb, [fi, fo] = fade(c), G = x => kerasKlip(c, x);
        src.buffer = c.balik ? bufBalik(ctx, buf) : buf; src.connect(g).connect(keluar);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(G(awal + .004), t + .004);
        for (const x of [fi, c.dur - fo]) if ((fi || fo) && x > awal + .004 && x < awal + dur - .006) g.gain.linearRampToValueAtTime(G(x), t + x - awal);
        const ujung = Math.max(.004, dur - .006); if (fi || fo) g.gain.linearRampToValueAtTime(G(awal + ujung), t + ujung); else g.gain.setValueAtTime(G(awal + ujung), t + ujung); g.gain.linearRampToValueAtTime(0, t + dur);
        src.start(t, off, dur);
        catat?.({ g, sumber: [src], habis: t + dur });
        continue;
      }
      const w0 = Math.max(b0, s), w1 = Math.min(b1, e); if (w1 - w0 < E) continue;
      const asal = s - (c.off || 0), pl = c.pl;
      for (let k = Math.floor((w0 - asal) / pl); asal + k * pl < w1; k++) {
        const dasar = asal + k * pl;
        if (c.hits) {
          for (const baris in c.hits) {
            for (const st of c.hits[baris]) {
              const x = dasar + st * .25;
              if (st * .25 < pl - E && x >= w0 - E && x < w1 - E) { const v = bunyiPad(ctx, keluar, tr, baris, kapan(x)); if (v) catat?.(v); }
            }
          }
        } else for (const nt of c.notes) {
          const x = dasar + nt.t;
          if (nt.t < pl - E && x >= w0 - E && x < w1 - E) {
            const v = bunyiNada(ctx, keluar, tr.inst, nt.n, kapan(x), Math.min(nt.d, e - x) * spb * .97, nt.v ?? .8);
            catat?.(v);
          }
        }
      }
    }
  }
}

// ---------- kanal dan efek ----------
const kurvaDrive = k => { const n = 1025, c = new Float32Array(n), a = 1 + k * 24, nrm = Math.tanh(a); for (let i = 0; i < n; i++) c[i] = Math.tanh((i / 512 - 1) * a) / nrm / a ** .5; return c; }; // makin pecah, tetap sekeras aslinya

export function buatMaster(ctx, bpm) {
  const masuk = ctx.createGain(), lim = ctx.createDynamicsCompressor(), an = ctx.createAnalyser();
  lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12;
  masuk.gain.value = .8; an.fftSize = 1024;
  const mt = rantai(ctx), mG = ctx.createGain(); masuk.connect(mt.masuk); mt.keluar.connect(mG).connect(lim).connect(an).connect(ctx.destination);
  const rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.75 - t * .6); d[i] = i < 600 ? 0 : lp * (1 - t) ** 3; }
  }
  rev.buffer = ir; rev.connect(masuk);
  const del = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
  fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 3800;
  del.connect(lp).connect(masuk); lp.connect(fb).connect(del);
  const m = { masuk, rev, del, an, bpm, tempo(b) { m.bpm = b; del.delayTime.value = Math.min(1.9, 60 / b * .75); } };
  m.master = p => { const x = aturan(p); mt.atur(x); mG.gain.value = x ? 1.2 * 10 ** ((x.target + 14) / 28) / (1 + x.comp * .5) : 1; }; // perkiraan saat memutar; ekspor mengukur kerasnya sungguhan
  m.mentah = () => { masuk.disconnect(); masuk.connect(ctx.destination); }; // tanpa rantai akhir, untuk dimaster terpisah
  m.tempo(bpm); return m;
}

export function buatKanal(ctx, m) {
  const f = (type, freq, Q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (Q) b.Q.value = Q; return b; };
  const k = {
    in: ctx.createGain(), telpHp: f('highpass', 10, .7), telpLp: f('lowpass', 20000, .7), low: f('lowshelf', 180), mid: f('peaking', 1400, .8), high: f('highshelf', 5200),
    ws: ctx.createWaveShaper(), comp: ctx.createDynamicsCompressor(), vol: ctx.createGain(), hidup: ctx.createGain(), pan: ctx.createStereoPanner(), sd: ctx.createGain(), sr: ctx.createGain(), an: ctx.createAnalyser(),
  };
  k.an.fftSize = 512;
  k.in.connect(k.telpHp).connect(k.telpLp).connect(k.low).connect(k.mid).connect(k.high); k.ws.connect(k.comp); k.vol.connect(k.hidup).connect(k.pan);
  // Efek tambahan disisipkan di tiga celah hanya ketika dipakai
  const pasang = new Map(), celah = [[k.telpLp, k.low, ['gate']], [k.high, k.ws, ['deess', 'lofi', 'wah']], [k.comp, k.vol, ['chorus', 'phaser', 'trem', 'lebar']]]; let susun = '';
  k.high.connect(k.ws); k.comp.connect(k.vol);
  const rangkai = x => {
    const kini = Object.keys(TAMBAHAN).filter(n => x[n] > 0).join(); if (kini === susun) return; susun = kini;
    for (const [n, e] of pasang) if (!x[n]) { e.henti?.forEach(o => o.stop()); e.keluar.disconnect(); pasang.delete(n); }
    for (const [dari, ke, nama] of celah) {
      dari.disconnect(); let ujung = dari;
      for (const n of nama) if (x[n]) { if (!pasang.has(n)) pasang.set(n, TAMBAHAN[n](ctx)); const e = pasang.get(n); e.keluar.disconnect(); ujung.connect(e.masuk); ujung = e.keluar; }
      ujung.connect(ke);
    }
  };
  k.pan.connect(m.masuk); k.pan.connect(k.an); k.pan.connect(k.sd).connect(m.del); k.pan.connect(k.sr).connect(m.rev);
  let drive = -1, dulu = new Set();
  const J = { vol: [k.vol.gain, v => v ** 2 * 1.5], pan: [k.pan.pan, v => v], reverb: [k.sr.gain, v => v * .9], delay: [k.sd.gain, v => v * .7], filter: [k.telpLp.frequency, v => 200 * 100 ** v], low: [k.low.gain, v => v], high: [k.high.gain, v => v] };
  // Jadwalkan perubahan otomatis untuk ketukan [b0,b1), mulai waktu t0
  k.jadwalOto = (tr, spb, b0, b1, t0, lompat) => {
    for (const n in tr.auto) {
      const T = tr.auto[n], [a, f] = J[n]; if (!T.length) continue; if (lompat) { a.cancelScheduledValues(t0); a.setValueAtTime(f(nilaiOto(T, b0)), t0); }
      const q = Math.max(1, Math.ceil((b1 - b0) * spb / .1)); for (let i = 1; i <= q; i++) { const b = b0 + (b1 - b0) * i / q; a.linearRampToValueAtTime(f(nilaiOto(T, b)), t0 + (b - b0) * spb); }
    }
  };
  k.atur = (tr, dengar, langsung) => {
    const x = { ...FX0, ...tr.fx }, t = ctx.currentTime, pasangNilai = (a, v) => langsung ? a.setValueAtTime(v, 0) : a.setTargetAtTime(v, t, .015), set = (a, v) => {
      const n = Object.keys(J).find(n => J[n][0] === a), T = n && tr.auto?.[n]?.length && tr.auto[n]; if (T && M.main && !langsung) { dulu.add(n); return; }
      if (n && dulu.has(n)) { a.cancelScheduledValues(t); if (!T) dulu.delete(n); } pasangNilai(a, T ? J[n][1](nilaiOto(T, langsung ? 0 : M.posisi)) : v);
    };
    rangkai(x); for (const [n, e] of pasang) { e.atur(x[n], set); e.tempo?.(m.bpm); }
    set(k.telpHp.frequency, x.telp ? 200 + x.telp * 400 : 10); set(k.telpLp.frequency, x.telp ? 9000 - x.telp * 6200 : 20000);
    set(k.low.gain, x.low); set(k.mid.gain, x.mid); set(k.high.gain, x.high);
    set(k.comp.threshold, x.comp ? -8 - x.comp * 28 : 0); set(k.comp.ratio, x.comp ? 2 + x.comp * 4 : 1);
    if (drive !== x.drive) { drive = x.drive; k.ws.curve = drive ? kurvaDrive(drive) : null; }
    set(k.hidup.gain, dengar ? 1 : 0); set(k.vol.gain, tr.vol ** 2 * 1.5); set(k.pan.pan, tr.pan || 0);
    set(k.sd.gain, x.delay * .7); set(k.sr.gain, x.reverb * .9);
  };
  k.putus = () => { for (const e of pasang.values()) e.henti?.forEach(o => o.stop()); k.pan.disconnect(); k.sd.disconnect(); k.sr.disconnect(); };
  return k;
}
// Nilai garis otomatis di ketukan b. titik: [[ketukan, nilai], …] urut
export function nilaiOto(T, b) {
  if (b <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (b < T[i][0]) { const [a, u] = T[i - 1], [c, v] = T[i]; return u + (v - u) * (b - a) / (c - a || 1); } return T.at(-1)[1];
}
export const OTO = { vol: ['Volume', 0, 1], pan: ['Kiri kanan', -1, 1], reverb: ['Gema ruang', 0, 1], delay: ['Echo', 0, 1], filter: ['Filter', 0, 1], low: ['Bas', -15, 15], high: ['Treble', -15, 15] };
export const terdengar = (p, tr) => !tr.mute && (!p.tracks.some(t => t.solo) || tr.solo);

export function level(an) {
  const d = an._d ||= new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
  let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); return m;
}

// ---------- pemutar langsung ----------
export const M = { ctx: null, master: null, kanal: new Map(), main: false, posisi: 0, loop: null, metro: false, proyek: null, saatHabis: null, rekam: null };
let hidup = new Set(), kursor, ruas = [], jam;

export function siap() {
  if (!M.ctx) {
    M.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    M.master = buatMaster(M.ctx, M.proyek?.bpm || 100);
    sesi('playback');
  }
  if (M.ctx.state !== 'running') M.ctx.resume();
  terapkan();
  return M.ctx;
}
const sesi = tipe => { try { if (navigator.audioSession) navigator.audioSession.type = tipe; } catch { /* tidak didukung */ } };

export function terapkan() {
  if (!M.ctx || !M.proyek) return;
  M.master.tempo(M.proyek.bpm); M.master.master(M.proyek);
  const ada = new Set(M.proyek.tracks.map(t => t.id));
  for (const [id, k] of M.kanal) if (!ada.has(id)) { k.putus(); M.kanal.delete(id); }
  for (const t of M.proyek.tracks) {
    if (!M.kanal.has(t.id)) M.kanal.set(t.id, buatKanal(M.ctx, M.master));
    M.kanal.get(t.id).atur(t, terdengar(M.proyek, t));
  }
}
export const kanalTrack = tr => { siap(); return M.kanal.get(tr.id)?.in; };

function catat(v) { hidup.add(v); }
function bungkam() {
  const t = M.ctx.currentTime;
  for (const v of hidup) {
    try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .008); for (const s of v.sumber) s.stop(t + .06); } catch { /* sudah berhenti */ }
  }
  hidup.clear();
}
function klik(t, kuat) {
  const o = M.ctx.createOscillator(), g = M.ctx.createGain();
  o.frequency.value = kuat ? 1760 : 1180; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
  o.connect(g).connect(M.master.masuk); o.start(t); o.stop(t + .06);
  catat({ g, sumber: [o], habis: t + .06 });
}

function detak() {
  if (!M.main) return;
  const p = M.proyek, spb = detikPerKetuk(p), now = M.ctx.currentTime;
  for (const v of hidup) if (v.habis < now) { v.g.disconnect(); hidup.delete(v); }
  const depan = now + (document.hidden ? 1.6 : .28);
  while (kursor.t < depan) {
    const lp = !M.rekam && M.loop && kursor.b < M.loop[1] - E ? M.loop : null;
    const b1 = Math.min(kursor.b + .12 / spb, lp ? lp[1] : Infinity);
    jadwal(M.ctx, tr => M.rekam?.senyap === tr.id ? null : M.kanal.get(tr.id)?.in, p, kursor.b, b1, kursor.t, kursor.lompat, lp ? lp[1] : Infinity, catat);
    for (const tr of p.tracks) if (tr.auto) M.kanal.get(tr.id)?.jadwalOto(tr, spb, kursor.b, b1, kursor.t, kursor.lompat);
    if (M.metro) for (let b = Math.ceil(kursor.b - E); b < b1 - E; b++) klik(kursor.t + (b - kursor.b) * spb, b % 4 === 0);
    kursor = { t: kursor.t + (b1 - kursor.b) * spb, b: b1, lompat: false };
    if (lp && b1 >= lp[1] - E) { kursor.b = lp[0]; kursor.lompat = true; ruas.push({ t: kursor.t, b: kursor.b }); }
  }
  while (ruas.length > 1 && ruas[1].t <= now) ruas.shift();
  M.posisi = posisiKini();
  if (!M.rekam && !M.loop && M.posisi > akhirLagu(p) + 1 && ruas[0].b <= akhirLagu(p)) { berhenti(); M.posisi = 0; M.saatHabis?.(); }
}
export function posisiKini() {
  if (!M.main) return M.posisi;
  const t = M.ctx.currentTime, r = ruas[0];
  return r.b + (t - r.t) / detikPerKetuk(M.proyek); // negatif relatif saat hitungan masuk
}
function mulaiDari(b, t) { kursor = { t, b, lompat: true }; ruas = [{ t, b }]; }

export function putar(hitungan = 0) {
  siap(); if (M.main) return;
  const spb = detikPerKetuk(M.proyek), t0 = M.ctx.currentTime + .08;
  for (let i = 0; i < hitungan; i++) klik(t0 + i * spb, i % 4 === 0);
  mulaiDari(M.posisi, t0 + hitungan * spb); M.main = true;
  jam = setInterval(detak, 40); detak();
  return t0 + hitungan * spb;
}
export function berhenti() {
  if (!M.main) return;
  M.posisi = Math.max(0, posisiKini()); M.main = false; clearInterval(jam); bungkam(); terapkan();
}
export function lompat(b) { M.posisi = Math.max(0, b); if (M.main && !M.rekam) { bungkam(); mulaiDari(M.posisi, M.ctx.currentTime + .03); } }
// Dipanggil setelah klip diubah supaya suara mengikuti saat lagu sedang diputar
export function segarkan() { terapkan(); if (M.main && !M.rekam) lompat(posisiKini()); }

// Coba dengar satu klip loop tanpa memasukkannya ke lagu
let coba;
export function cobaLoop(track) {
  hentikanCoba(); siap();
  const k = buatKanal(M.ctx, M.master); k.atur(track, true, true);
  const v = new Set(), len = track.clips[0].len;
  jadwal(M.ctx, () => k.in, { bpm: M.proyek.bpm, tracks: [track] }, 0, len, M.ctx.currentTime + .05, true, len, x => v.add(x));
  coba = { k, v }; return len * detikPerKetuk(M.proyek);
}
export function cobaBuf(buf) {
  hentikanCoba(); siap(); const s = M.ctx.createBufferSource(), g = M.ctx.createGain(); s.buffer = buf; g.gain.value = .8; s.connect(g).connect(M.master.masuk); s.start(); coba = { k: { putus() { g.disconnect(); } }, v: new Set([{ sumber: [s] }]) };
}
export function hentikanCoba() {
  if (!coba) return;
  for (const x of coba.v) for (const s of x.sumber) try { s.stop(); } catch { /* sudah berhenti */ }
  coba.k.putus(); coba = null;
}

// ---------- rekam mikrofon ----------
let mik;
export async function bukaMik() {
  if (mik?.aliran.active) return mik;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mik'), { name: 'NotSupportedError' });
  siap(); sesi('play-and-record');
  let aliran;
  try {
    aliran = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { sesi('playback'); throw e; }
  const ctx = siap(), src = ctx.createMediaStreamSource(aliran), an = ctx.createAnalyser(), monitor = ctx.createGain();
  an.fftSize = 1024; monitor.gain.value = 0; src.connect(an); src.connect(monitor);
  mik = { aliran, src, an, monitor, node: null, potong: null };
  const terima = (data, frame) => { if (mik?.potong) { mik.potong.mulai ??= frame; mik.potong.isi.push(data); mik.potong.n += data.length; } };
  try {
    await ctx.audioWorklet.addModule(new URL('./rekam.js', import.meta.url));
    mik.node = new AudioWorkletNode(ctx, 'rekam', { numberOfInputs: 1, numberOfOutputs: 1 });
    mik.node.port.onmessage = e => terima(e.data.d, e.data.f);
  } catch { // browser lama
    mik.node = ctx.createScriptProcessor(2048, 1, 1);
    mik.node.onaudioprocess = e => terima(e.inputBuffer.getChannelData(0).slice(), Math.round((e.playbackTime - 2048 / ctx.sampleRate) * ctx.sampleRate));
  }
  src.connect(mik.node); mik.node.connect(ctx.destination); // keluarannya senyap, hanya agar node tetap diproses
  return mik;
}
export function tutupMik() {
  if (!mik) return;
  mik.aliran.getTracks().forEach(t => t.stop()); mik.src.disconnect(); mik.monitor.disconnect(); mik.node?.disconnect(); mik = null; sesi('playback');
}
export function sampelMik() { if (!mik) return null; const a = mik.an; if (a.fftSize !== 4096) a.fftSize = 4096; const d = new Float32Array(4096); a.getFloatTimeDomainData(d); return d; }
export const levelMik = () => mik ? level(mik.an) : 0;
export function mulaiPotong(tr, dengarSendiri) {
  mik.potong = { isi: [], n: 0 };
  mik.monitor.disconnect(); mik.monitor.gain.value = dengarSendiri ? 1 : 0; if (dengarSendiri) mik.monitor.connect(M.kanal.get(tr.id).in);
}
// Kembalikan rekaman beserta letak detik ketika lagu benar-benar dimulai (t0), sudah dikoreksi latensi
export function selesaiPotong(t0, koreksiMs) {
  const p = mik?.potong; if (!p) return null;
  mik.potong = null; mik.monitor.disconnect();
  if (!p.n) return null;
  const d = new Float32Array(p.n); let i = 0; for (const c of p.isi) { d.set(c, i); i += c.length; }
  const buf = M.ctx.createBuffer(1, d.length, M.ctx.sampleRate); buf.copyToChannel(d, 0);
  const lat = (M.ctx.outputLatency || M.ctx.baseLatency || 0) + (mik.aliran.getAudioTracks()[0]?.getSettings().latency || 0) + koreksiMs / 1000;
  return { buf, off: Math.max(0, t0 + lat - p.mulai / M.ctx.sampleRate) };
}
export const latensiKeluar = () => M.ctx?.outputLatency || 0;

// ---------- ekspor ----------
export const render = async p => (await masterkan(await renderMentah(p), p)).buf;
// Campuran sebelum mastering. Tanpa mastering, penjaga puncak bawaan tetap dipakai.
export async function renderMentah(p) {
  const spb = detikPerKetuk(p), akhir = akhirLagu(p), ekor = p.tracks.some(t => t.fx?.reverb || t.fx?.delay || t.auto?.reverb?.length || t.auto?.delay?.length) ? 2.5 : .6;
  const sr = 44100, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new O(2, Math.ceil((akhir * spb + ekor) * sr), sr);
  const m = buatMaster(ctx, p.bpm), k = new Map(), oto = []; p.master && p.master !== 'mati' ? m.mentah() : m.master(null);
  for (const t of p.tracks) { const c = buatKanal(ctx, m); c.atur(t, true, true); if (terdengar(p, t)) { k.set(t.id, c.in); if (t.auto) oto.push([c, t]); } }
  // Dijadwalkan per 2 detik lagu supaya hanya nada yang sedang berbunyi yang dihitung; jauh lebih cepat
  const hidup = new Set(), potong = 2 / spb, isi = b => {
    for (const v of hidup) if (v.habis < ctx.currentTime) { v.g.disconnect(); hidup.delete(v); }
    if (b < akhir) for (const [c, t] of oto) c.jadwalOto(t, spb, b, Math.min(akhir, b + potong), b * spb, b === 0);
    if (b < akhir) jadwal(ctx, t => k.get(t.id), p, b, Math.min(akhir, b + potong), b * spb, b === 0, akhir, v => hidup.add(v));
  };
  if (!ctx.suspend || /Firefox/.test(navigator.userAgent)) { for (const [c, t] of oto) c.jadwalOto(t, spb, 0, akhir, 0, true); jadwal(ctx, t => k.get(t.id), p, 0, akhir, 0, true, akhir); return ctx.startRendering(); }
  isi(0);
  for (let i = 1; i * potong < akhir + potong && i * 2 - .1 < ctx.length / sr - .05; i++) ctx.suspend(i * 2 - .1).then(() => { isi(i * potong); ctx.resume(); });
  return ctx.startRendering();
}
export function wav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, a = new ArrayBuffer(44 + n * ch * 2), v = new DataView(a), s = [...Array(ch)].map((_, i) => buf.getChannelData(i));
  const teks = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  teks(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); teks(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); teks(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const puncak = puncakBuf(buf), g = puncak > .98 ? .98 / puncak : 1;
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, Math.round(s[c][i] * g * 32767), true);
  return new Blob([a], { type: 'audio/wav' });
}
