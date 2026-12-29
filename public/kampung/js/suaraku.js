// Suara tokoh: setiap orang berbicara dengan tinggi, kecepatan, dan warna suaranya sendiri. Memakai suara Indonesia milik HP atau komputer; bila tidak ada, gumaman buatan.
import { suara, volume, gumam, bangunkanSuara } from './suara.js';
const KUNCI = 'kampung-indonesia-bicara', tts = window.speechSynthesis; let nyala = localStorage[KUNCI] !== 'mati', daftar = [];
const muat = () => { const l = tts?.getVoices?.() || []; daftar = l.filter(v => /^(id|in)([-_]|$)/i.test(v.lang)); if (!daftar.length) daftar = l.filter(v => /^ms([-_]|$)/i.test(v.lang)); }; muat(); tts?.addEventListener?.('voiceschanged', muat);
/* iPhone dan iPad baru mau berbicara setelah speak() pertama dipanggil dari sentuhan, dan daftar suaranya sering datang terlambat tanpa pemberitahuan */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let terbuka = false, gagal = 0, pernah = false;
function buka() { bangunkanSuara(); if (!daftar.length) muat(); if (terbuka || !tts || !nyala) return; terbuka = true; if (kini?.x) return; try { const x = new SpeechSynthesisUtterance(' '); x.lang = 'id-ID'; x.volume = 0; x.rate = 2; tts.speak(x); } catch { } }
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, buka, { capture: true, passive: true });
const acak = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), PRIA = /ardi|andika|male\b|pria|-idd|-idc/i, WANITA = /gadis|damayanti|female|wanita|-ida|-idb|-idf/i;
/* sifat suara yang tetap untuk satu orang; nada: pilihan pemain 0-4 atau -1 */
export function sifatSuara(q) {
  const a = acak(q.kunci), b = acak(q.kunci + 'laju'), c = acak(q.kunci + 'warna'), g = q.nada > 0 ? [0, -.34, -.18, .22, .42][q.nada] : 0;
  const nada = q.bayi ? 1.95 : q.balita ? 1.75 + a * .2 : q.anak ? 1.5 + a * .35 : q.cewek ? 1.08 + a * .34 : .58 + a * .36;
  const ub = q.tua ? -.1 : q.remaja ? .12 : 0; return { nada: jepit(nada + g + ub, .3, 2), laju: jepit((q.anak ? 1.06 : q.tua ? .74 : .9) + b * .22, .7, 1.4), f0: jepit((q.bayi ? 420 : q.anak ? 275 + a * 60 : q.cewek ? 180 + a * 65 : 88 + a * 52) * (1 + g * .7), 65, 520), warna: (q.anak || q.bayi ? 1.32 : q.cewek ? 1.14 : .92) + c * .14, pilih: c };
}
function suaraTts(q, s) { if (!tts || !terbuka || gagal > 3) return null; if (!daftar.length) { muat(); if (!daftar.length) return IOS && !tts.getVoices().length ? { lang: 'id-ID', name: '' } : null; } const l = daftar.filter(v => (q.cewek || q.anak ? WANITA : PRIA).test(v.name)); return (l.length ? l : daftar)[s.pilih * (l.length || daftar.length) | 0]; }
const bersih = t => String(t).replace(/\bRp\s?([\d.]+)/g, (_, n) => n.replace(/\./g, '') + ' rupiah').replace(/[^\p{L}\p{N}\s.,!?%'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
export const lamaBicara = t => .5 + String(t).length * .068;
const terakhir = new WeakMap(); let antre = [], kini = null, tunggu = 0;
function selesai(u) { if (kini?.u === u) { if (kini.q.o) kini.q.o.ngomong = 0; kini = null; } }
/* suara HP tidak kunjung mulai: kalimat yang sama diucapkan dengan suara buatan supaya tokoh tidak pernah bisu */
function gantiGumam() { const { q } = kini; gagal += pernah ? .5 : 1; terbuka = false; tts.cancel(); kini = null; ucapkan(q, true); }
function ucapkan(q, paksa) {
  const s = sifatSuara(q), t = bersih(q.teks), u = {}; if (!t) return; const v = !paksa && !q.bayi && !bicaraku.gumamSaja && suaraTts(q, s), lm = lamaBicara(t); kini = { u, q, habis: lm * 2.2 + 2 }; if (q.o) q.o.ngomong = lm / s.laju;
  if (v) { const x = new SpeechSynthesisUtterance(t); if (v.name) x.voice = v; x.lang = v.lang; x.pitch = s.nada; x.rate = s.laju; x.volume = q.keras * volume.orang; x.onstart = () => { u.mulai = 1; pernah = true; gagal = 0; if (q.o) q.o.ngomong = 30; }; x.onend = x.onerror = () => selesai(u); kini.x = x; kini.sejak = performance.now(); if (tts.paused) tts.resume(); tts.speak(x); bicaraku.riwayat.push({ t, n: x.pitch, l: x.rate, v: v.name, k: q.kunci }); }
  else { const l = gumam(t, s, q.keras * .9); kini.habis = l + .1; if (q.o) q.o.ngomong = l; bicaraku.riwayat.push({ t, n: s.f0, l: s.laju, v: '', k: q.kunci }); }
  if (bicaraku.riwayat.length > 30) bicaraku.riwayat.shift();
}
/* gumamSaja: selama merekam video dipakai suara buatan, sebab suara dari HP tidak bisa ikut terekam; sunyi: pemain mengisi suaranya sendiri */
export const bicaraku = { riwayat: [], gumamSaja: false, sunyi: false, get nyala() { return nyala; }, coba(q) { this.diam(); terbuka = false; buka(); setTimeout(() => ucapkan({ keras: 1, ref: {}, ...q }), 260); }, atur(v) { nyala = v; localStorage[KUNCI] = v ? 'nyala' : 'mati'; if (!v) this.diam(); }, diam() { antre = []; tts?.cancel?.(); if (kini?.q.o) kini.q.o.ngomong = 0; kini = null; },
  /* l: tokoh yang sedang punya ucapan: { ref, kata, kunci, cewek, anak, bayi, nada, jarak, o, aku } */
  tik(dt, l) {
    const hidup = nyala && volume.orang > 0 && suara.aktif && !document.hidden; if (!hidup && kini) this.diam();
    for (const q of l) { if (!q.kata || q.kata[1] <= 0 || terakhir.get(q.ref) === q.kata) continue; terakhir.set(q.ref, q.kata); const teks = q.kata[0]; if (!teks) continue; if (q.o) q.o.ngomong = Math.min(q.kata[1], lamaBicara(teks));
      if (!hidup || q.jarak > 14 || bicaraku.sunyi) continue; const e = { ...q, teks, keras: jepit(1.05 - q.jarak / 15, .12, 1), umur: 0 }; antre = antre.filter(a => a.ref !== q.ref); if (kini && kini.q.ref === q.ref) { if (kini.x) { tts?.cancel?.(); tunggu = .25; } kini = null; } if (antre.length < 3 && (!antre.length && !kini || q.jarak < 7)) antre.push(e); }
    if (kini?.x && !kini.u.mulai && performance.now() - kini.sejak > 1600) gantiGumam();
    if (kini) { if ((kini.habis -= dt) < 0) { if (kini.x) tts?.cancel?.(); selesai(kini.u); } } tunggu -= dt; for (const a of antre) a.umur += dt; antre = antre.filter(a => a.umur < 9);
    if (!kini && antre.length && tunggu <= 0) { ucapkan(antre.shift()); tunggu = .12; }
  } };
