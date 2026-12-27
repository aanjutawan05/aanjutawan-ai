// Suara asli dan musik daerah. Rekaman ada di ../suara; lagunya disusun sendiri di sini, tidak menyalin lagu siapa pun.
export const SUMBER = [
  ['Azan', 'Aaqib Azeez, diunggah Atcovi (Wikimedia Commons)', 'CC0', 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3'],
  ['Gamelan', 'Gamelan Naga Mas, direkam J. Simon van der Walt', 'CC0', 'https://archive.org/details/sohgamelanbalunganpelog'],
  ['Angklung', 'Freddie I. Hofman', 'Domain publik', 'https://archive.org/details/angklung_Sdo1'],
  ['Ayam jantan di Ubud', 'Ben Carey, dipotong dan disaring', 'CC BY-SA 3.0', 'https://archive.org/details/aporee_28516_32857'],
  ['Malam di Gianyar', 'Martin Lauer', 'Domain publik', 'https://archive.org/details/aporee_66838_77315'],
  ['Hujan di Seminyak', 'Jeff Ong', 'Domain publik', 'https://archive.org/details/aporee_68718_79710'],
  ['Tokek di Makassar', 'ini.itu', 'Domain publik', 'https://archive.org/details/aporee_13785_16091'],
];
/* letak tiap bunyi di berkasnya: [mulai, lama] dalam detik */
const ALAT = { tokek0: [.1, .74], tokek1: [.96, .68], angklung0: [1.76, .81], angklung1: [2.69, .92], angklung2: [3.73, .73], angklung3: [4.58, .91], angklung4: [5.61, .99], demung0: [6.72, 2.2], demung1: [9.04, 2.2], demung2: [11.36, 2.2], demung3: [13.68, 2.2], demung4: [16, 2.2], saron0: [18.32, 1.3], saron1: [19.74, 1.3], saron2: [21.16, 1.3], saron3: [22.58, 1.3], saron4: [24, 1.3], slenthem0: [25.42, 3.2], slenthem1: [28.74, 3.2], slenthem2: [32.06, 3.2] }, AYAM = [[.1, 1.68], [1.9, 1.5], [3.52, 1.6]];
/* alat musik tiap daerah: [melodi, iringan, ketukan per detik] */
const GAYA = { jawa: ['demung', 'saron', 1.5], bali: ['saron', 'saron', 3.4], sunda: ['angklung', 'angklung', 2.4], minang: ['talempong', 'gendang', 3.2], melayu: ['petik', 'gendang', 2.8], batak: ['talempong', 'gendang', 3.4], dayak: ['petik', 'tifa', 2.2], bugis: ['petik', 'gendang', 2.4], timur: ['talempong', 'tifa', 3], papua: ['petik', 'tifa', 3.2] }, KHUSUS = { 53: ['sasando', 'petik', 2.4], 71: ['kolintang', 'kolintang', 3] };

export function buatMusik(ac, keluar) {
  const berkas = {}, putar = {}, dawai = new Map(), hemat = navigator.connection?.saveData; let azanS = null, azanG = null, azanF = null, lagu = null, langkah = 0, tNada = 0, jeda = 3, tAyam = 6, tTokek = 20;
  const muat = n => berkas[n] ||= { p: hemat ? Promise.reject(new Error('hemat')) : fetch(new URL(`../suara/${n}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(d => new Promise((y, t) => ac.decodeAudioData(d, y, t))).then(b => { berkas[n].b = b; }).catch(() => { berkas[n].gagal = 1; }) }, isi = n => muat(n).b;
  const main = (buf, kapan, v, mulai = 0, lama, laju = 1) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = laju; g.gain.value = v; s.connect(g).connect(keluar); s.start(kapan, mulai, lama); return s; };
  // ---------- alat yang dibentuk sendiri ----------
  /* dawai yang dipetik: gelombang dibiarkan meredup lewat penyaring rata-rata */
  function senar(f, redup) { const k = f.toFixed(1) + redup; if (dawai.has(k)) return dawai.get(k); const R = ac.sampleRate, n = R * 1.8 | 0, p = Math.max(2, Math.round(R / f)), b = ac.createBuffer(1, n, R), d = b.getChannelData(0); let a = 0; for (let i = 0; i < p; i++) { a = a * .45 + (Math.random() * 2 - 1) * .55; d[i] = a; } for (let i = p + 1; i < n; i++) d[i] = (d[i - p] + d[i - p - 1]) * .5 * redup; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= .8 / m * Math.min(1, (n - i) / (R * .3)); if (dawai.size > 40) dawai.clear(); dawai.set(k, b); return b; }
  const batang = (f, t, l, v, q) => { for (const [r, a, e] of q) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + l * e); o.connect(g).connect(keluar); o.start(t); o.stop(t + l * e + .03); } };
  const kulit = (t, f, l, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + l); o.connect(g).connect(keluar); o.start(t); o.stop(t + l + .03); };
  /* i = urutan nada, boleh lewat dari lima: naik satu oktaf */
  function pukul(alat, i, t, v, tangga) {
    const o = Math.floor(i / 5), k = (i % 5 + 5) % 5, q = ALAT[alat + k]; if (q) { const b = isi('alat'); if (b) main(b, t, v * 1.5, q[0], q[1], 2 ** o); return; }
    const f = 262 * 2 ** (tangga[k] / 12 + o); if (alat === 'petik') main(senar(f, .996), t, v * 1.6); else if (alat === 'sasando') main(senar(f * 2, .998), t, v * 1.5); else if (alat === 'kolintang') batang(f, t, .55, v * 1.4, [[1, 1, 1], [3.9, .3, .25]]); else batang(f * 1.5, t, 1, v, [[1, 1, 1], [2.02, .5, .6], [2.98, .28, .4], [4.1, .14, .2]]);
  }
  // ---------- lagu ----------
  /* tiap desa punya lagunya sendiri: bait A A B A dari benih kode desanya */
  function susun(l) { let s = [...l.kode].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); const r = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296, bait = () => { let n = 2 + r() * 3 | 0; return Array.from({ length: 16 }, (_, i) => { n = Math.max(0, Math.min(7, n + Math.round(r() * 4 - 2))); return i % 4 === 3 && r() < .5 || i % 2 && r() < .22 ? -1 : n; }); }, a = bait(), b = bait(); a[15] = 0; b[15] = 1; const [m, ir, v] = KHUSUS[l.kp] || GAYA[l.budaya.nama] || GAYA.melayu; return { k: l.kode, n: [...a, ...a, ...b, ...a], m, ir, v }; }
  function ketuk(i, t, tangga, v) {
    const { n, m, ir } = lagu, x = n[i], b = i % 16; if (x >= 0) pukul(m, x, t, v, tangga);
    if (ir === 'gendang' || ir === 'tifa') { const p = ir === 'tifa' ? 'D.tD.t.D.ttD.t.' : 'D..tD.t.D..tDtt.'; if (p[b] === 'D') kulit(t, ir === 'tifa' ? 95 : 78, .32, v * 1.5); else if (p[b] === 't') kulit(t, ir === 'tifa' ? 230 : 190, .1, v * .7); return; }
    const d = 1 / lagu.v, y = n[i + 1 & 63] >= 0 ? n[i + 1 & 63] : Math.max(0, x); if (m === 'demung') { for (const j of [0, .5]) pukul('saron', (j ? y : Math.max(0, x)) % 5, t + j * d, v * .42, tangga); if (b % 8 === 7) pukulGong(b === 15 ? 0 : 1, t, v * (b === 15 ? 1.5 : .9)); }
    else if (m === 'saron') { pukul('saron', (Math.max(0, x) + 2) % 5, t + d / 2, v * .5, tangga); if (b % 4 === 3) pukul('demung', Math.max(0, x) % 5, t, v * .8, tangga); if (b === 15) pukulGong(0, t, v * 1.5); }
    else if (m === 'angklung') { if (b % 4 === 0) { pukul('angklung', Math.max(0, x) % 5, t, v * .5, tangga); pukulGong(b ? 1 : 0, t, v * .5); } if (x >= 0) for (const j of [.33, .66]) pukul(m, x, t + j * d, v * .45, tangga); }
    else if (b % 4 === 0) { pukul(ir, 0, t, v * .7, tangga.map(q => q - 12)); pukul(ir, 2, t + d, v * .5, tangga.map(q => q - 12)); }
  }
  const pukulGong = (i, t, v) => { const b = isi('alat'), q = ALAT['slenthem' + i]; if (b) main(b, t, v, q[0], q[1], i ? 1 : .5); };
  // ---------- suasana ----------
  function lingkar(n, v) { let q = putar[n]; if (!v && !q) return; if (v && !q) { const b = isi(n); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = Math.min(b.duration, 26.03); g.gain.value = 0; s.connect(g).connect(keluar); s.start(0, Math.random() * 20); q = putar[n] = { s, g, v: 0 }; } if (q.v !== v) { q.v = v; q.g.gain.setTargetAtTime(v, ac.currentTime, 1.2); } }
  /* e: {l: desa, tangga, jam, malam, hujan, sepi, dalam} */
  function tik(dt, e) {
    const t = ac.currentTime, r = e.dalam ? .35 : 1; lingkar('malam', e.malam && !e.hujan ? .55 * r : 0); lingkar('hujan', e.hujan ? .8 * r : 0);
    if (e.jam > 4.3 && e.jam < 7.5 && !e.hujan && (tAyam -= dt) < 0) { tAyam = 9 + Math.random() * 22; const b = isi('ayam'), q = AYAM[Math.random() * 3 | 0]; if (b) main(b, t, (.05 + Math.random() * .16) * r, q[0], q[1], .94 + Math.random() * .12); else tAyam = 1.5; }
    if (e.malam && !e.hujan && (tTokek -= dt) < 0) { tTokek = 45 + Math.random() * 60; const b = isi('alat'); if (b) { const q = ALAT['tokek' + (Math.random() * 2 | 0)], n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) main(b, t + i * 1.15, .09 * r, q[0], q[1]); } }
    if (e.sepi || azanS) { lagu = null; jeda = 6; return; } if (lagu?.k !== e.l.kode) { if (lagu) jeda = Math.max(jeda, 2); lagu = susun(e.l); langkah = 0; }
    if (jeda > 0) { jeda -= dt; tNada = t + .1; if (jeda < 2) muat('alat'); return; } if (ALAT[lagu.m + '0'] && !isi('alat') && !berkas.alat.gagal) return; if (berkas.alat?.gagal && ALAT[lagu.m + '0']) { lagu.m = 'talempong'; lagu.ir = 'gendang'; }
    if (tNada < t - .3) tNada = t + .05; while (tNada < t + .25) { ketuk(langkah, tNada, e.tangga, (e.malam ? .05 : .075) * r); tNada += 1 / lagu.v; if (++langkah >= 64) { langkah = 0; jeda = 22 + Math.random() * 25; break; } }
  }
  // ---------- azan ----------
  function azan(v) { if (azanS) return; muat('azan').p.then(() => { const b = berkas.azan.b; delete berkas.azan; if (!b || azanS || ac.state !== 'running') return; azanS = ac.createBufferSource(); azanG = ac.createGain(); azanF = ac.createBiquadFilter(); azanF.type = 'lowpass'; azanF.frequency.value = 5000; azanG.gain.value = v; azanS.buffer = b; azanS.connect(azanF).connect(azanG).connect(keluar); azanS.onended = () => { azanS = null; }; azanS.start(); }); }
  /* makin jauh dari masjid makin pelan; di dalam bangunan suaranya teredam */
  const jarakAzan = (v, dalam) => { if (!azanS) return; const t = ac.currentTime; azanG.gain.setTargetAtTime(v, t, .3); azanF.frequency.setTargetAtTime(dalam ? 900 : 5000, t, .3); };
  return { tik, azan, jarakAzan, henti() { try { azanS?.stop(); } catch { } }, ada: n => !!berkas[n]?.b, keadaan: () => ({ azan: !!azanS, lagu: lagu && { m: lagu.m, k: lagu.k, n: lagu.n }, langkah, jeda, putar: Object.fromEntries(Object.entries(putar).map(([k, q]) => [k, q.v])), berkas: Object.fromEntries(Object.entries(berkas).map(([k, q]) => [k, q.b ? q.b.duration : q.gagal ? 'gagal' : 'muat'])) }), lewati() { jeda = 0; tAyam = tTokek = 0; } };
}
