// Kegiatan bersama satu desa: gotong royong, pemilihan Kepala Desa dan Pak RT, serta pertandingan antardesa.
// Semua hitungan yang menentukan (kerja, suara, hasil tanding) dibuat di server; pemain hanya mengirim keinginannya.
import crypto from 'node:crypto';
import { berkas } from './kampung-warga.js';
const JAM = 36e5, HARI = 24 * JAM, ID = /^[0-9a-f]{12}$/, punya = (o, k) => Object.hasOwn(o, k) ? o[k] : null;
// urutan pembangunan dan banyaknya kerja yang dibutuhkan; harus sama dengan BANGUNAN di public/kampung/js/guyub.js
export const RENCANA = [['ronda', 12], ['taman', 18], ['saung', 24], ['bermain', 30], ['pancuran', 40], ['tugu', 60]];
const KERJA_SEHARI = 12, IURAN_SEHARI = 5, JEDA_KERJA = 7000;
export const JANJI = ['Pasar malam setiap minggu', 'Kampung bersih dan rapi', 'Olahraga untuk semua', 'Bantu warga baru', 'Seni dan budaya hidup lagi', 'Rukun dan gotong royong'];
export const ACARA = ['pasarmalam', 'syukuran', 'lomba'], JATAH = { kades: 6, rt: 3 };
const wib = t => new Date(t + 7 * JAM), hariWib = (t = Date.now()) => Math.floor((t + 7 * JAM) / HARI), bulan = (t = Date.now()) => wib(t).getUTCFullYear() * 12 + wib(t).getUTCMonth(), awalBulan = b => Date.UTC(b / 12 | 0, b % 12, 1) - 7 * JAM, minggu = (t = Date.now()) => Math.floor((t + 7 * JAM - 4 * HARI) / (7 * HARI));

export function bukaGuyub(folder, { larang = () => 0 } = {}) {
  const bg = berkas(folder, 'guyub'), bp = berkas(folder, 'pilih'), bt = berkas(folder, 'tanding'), jeda = new Map();
  // ---------- gotong royong ----------
  const desaG = (o, k) => punya(o.d, k) || { n: 0, j: 0, w: {} };
  const tampilG = (q, i) => { const w = punya(q.w, i), h = hariWib(); return { n: q.n, j: q.j, dari: RENCANA[q.n]?.[1] || 0, w: Object.entries(q.w).filter(([x]) => !larang(x)).sort((a, b) => b[1].j - a[1].j).slice(0, 8).map(([, x]) => [x.n, x.j]), aku: w ? w.j : 0, sisa: KERJA_SEHARI - (w?.h === h ? w.k : 0), iuran: IURAN_SEHARI - (w?.h === h ? w.u : 0) }; };
  function kerja(k, i, nama, jenis) {
    const o = bg.baca(), q = desaG(o, k), t = Date.now(), h = hariWib(); if (q.n >= RENCANA.length) return { error: 'Semua bangunan desa ini sudah selesai.', g: tampilG(q, i) };
    if (jenis === 'kerja' && t - (jeda.get(i) || 0) < JEDA_KERJA) return { error: 'Pelan-pelan, istirahat dulu sebentar.' };
    const w = punya(q.w, i) || { n: nama, j: 0, h, k: 0, u: 0 }; if (w.h !== h) Object.assign(w, { h, k: 0, u: 0 }); if (jenis === 'kerja' ? w.k >= KERJA_SEHARI : w.u >= IURAN_SEHARI) return { error: jenis === 'kerja' ? 'Tenagamu sudah cukup untuk hari ini. Lanjut besok, ya.' : 'Iuranmu sudah cukup untuk hari ini.', g: tampilG(q, i) };
    jeda.set(i, t); if (jeda.size > 5000) for (const [x, y] of jeda) if (t - y > JEDA_KERJA) jeda.delete(x);
    w.n = nama; w.j++; jenis === 'kerja' ? w.k++ : w.u++; q.w[i] = w; q.j++; let jadi = false; if (q.j >= RENCANA[q.n][1]) { q.n++; q.j = 0; jadi = true; } q.t = t;
    const a = Object.entries(q.w); if (a.length > 200) q.w = Object.fromEntries(a.sort((x, y) => y[1].j - x[1].j).slice(0, 200).concat(a.some(([x]) => x === i) ? [[i, w]] : [])); o.d[k] = q; bg.tulis(o); return { ok: true, jadi, g: tampilG(q, i) };
  }
  const warga = (k, i) => (punya(desaG(bg.baca(false), k).w, i)?.j || 0);

  // ---------- pemilihan ----------
  /* suara dihitung sekali, saat bulan berganti; yang terbanyak menjadi Kepala Desa dan yang kedua menjadi Pak atau Bu RT */
  function musim() {
    const o = bp.baca(), b = bulan(); if (o.b === b) return o;
    const j = {}; if (o.b === b - 1) for (const k in o.c) { const s = {}; for (const v of Object.values(o.c[k].s)) s[v.i] = (s[v.i] || 0) + 1; const a = Object.entries(o.c[k].cal).filter(([i]) => s[i] && !larang(i)).sort((x, y) => s[y[0]] - s[x[0]] || x[1].t - y[1].t); if (a.length) j[k] = { kades: { i: a[0][0], n: a[0][1].n, l: a[0][1].l, s: s[a[0][0]] }, rt: a[1] ? { i: a[1][0], n: a[1][1].n, l: a[1][1].l, s: s[a[1][0]] } : null, pakai: { kades: 0, rt: 0 } }; }
    const h = hariWib(); for (const k in o.a) if (o.a[k].h < h - 2) delete o.a[k]; Object.assign(o, { b, c: {}, j }); bp.tulis(o); return o;
  }
  const sah = q => q && !larang(q.i) ? q : null, jabatan = (k, i) => { const j = punya(musim().j, k); return !j || larang(i) ? '' : j.kades?.i === i ? 'kades' : j.rt?.i === i ? 'rt' : ''; };
  const acara = k => { const a = punya(musim().a, k); return a && a.h >= hariWib() - 1 ? { id: a.id, h: a.h, n: a.n } : null; };
  function tampilP(k, i) {
    const o = musim(), c = punya(o.c, k) || { cal: {}, s: {} }, j = punya(o.j, k), s = {}; for (const v of Object.values(c.s)) s[v.i] = (s[v.i] || 0) + 1; const jb = jabatan(k, i), nm = q => sah(q) && { n: q.n, l: q.l, aku: q.i === i || undefined };
    return { kades: nm(j?.kades) || null, rt: nm(j?.rt) || null, jb, sisa: jb ? JATAH[jb] - j.pakai[jb] : 0, acara: acara(k), cal: Object.entries(c.cal).filter(([x]) => !larang(x)).map(([x, q]) => ({ i: x, n: q.n, l: q.l, s: s[x] || 0, aku: x === i || undefined })).sort((x, y) => y.s - x.s), pilihanku: punya(c.s, i)?.i || '', warga: warga(k, i), sampai: awalBulan(o.b + 1) };
  }
  function pemilihan(k, i, nama, a, ip = '') {
    const o = musim(), c = punya(o.c, k) || { cal: {}, s: {} }, salah = error => ({ error }), beres = () => { o.c[k] = c; bp.tulis(o); return { ok: true, p: tampilP(k, i) }; };
    if (a.aksi === 'calon') {
      if (a.batal) { delete c.cal[i]; for (const x in c.s) if (c.s[x].i === i) delete c.s[x]; return beres(); }
      if (warga(k, i) < 3) return salah('Ikut gotong royong di desa ini 3 kali dulu, baru bisa mencalonkan diri.'); if (!Number.isInteger(a.janji) || !JANJI[a.janji]) return salah('Pilih satu janji.'); if (nama === 'Warga') return salah('Namamu belum bisa dipakai untuk mencalonkan diri.');
      if (!punya(c.cal, i) && Object.keys(c.cal).length >= 8) return salah('Calon di desa ini sudah penuh.'); for (const x in o.c) if (x !== k && punya(o.c[x].cal, i)) return salah('Kamu sudah mencalonkan diri di desa lain bulan ini.'); c.cal[i] = { n: nama, l: a.janji, t: punya(c.cal, i)?.t || Date.now() }; return beres();
    }
    if (a.aksi === 'pilih') {
      if (!ID.test(a.ke) || !punya(c.cal, a.ke) || larang(a.ke)) return salah('Calon itu tidak ada.'); if (warga(k, i) < 1) return salah('Ikut gotong royong di desa ini sekali dulu, baru bisa memilih.');
      // satu alamat internet paling banyak 5 suara di satu desa: cukup untuk sekeluarga, sulit untuk memborong suara
      const jejak = crypto.createHash('sha256').update(o.b + k + ip).digest('hex').slice(0, 10); if (!punya(c.s, i) && Object.values(c.s).filter(v => v.p === jejak).length >= 5) return salah('Dari jaringan ini sudah banyak yang memilih.'); if (!punya(c.s, i) && Object.keys(c.s).length >= 2000) return salah('Kotak suara penuh.');
      c.s[i] = { i: a.ke, p: jejak }; return beres();
    }
    if (a.aksi === 'acara') {
      const jb = jabatan(k, i), j = punya(o.j, k), h = hariWib(); if (!jb) return salah('Hanya Kepala Desa dan RT yang bisa menentukan acara.'); if (!ACARA.includes(a.id) || ![0, 1].includes(a.besok)) return salah('Acara tidak dikenal.'); if (j.pakai[jb] >= JATAH[jb]) return salah('Jatah acaramu bulan ini sudah habis.');
      const ada = punya(o.a, k); if (ada && ada.h >= h) return salah(`Sudah ada acara untuk ${ada.h === h ? 'hari ini' : 'besok'}.`); j.pakai[jb]++; o.a[k] = { id: a.id, h: h + a.besok, n: nama }; bp.tulis(o); return { ok: true, p: tampilP(k, i) };
    }
    return salah('Perintah tidak dikenal.');
  }

  // ---------- pertandingan antardesa ----------
  const liga = () => { const o = bt.baca(), m = minggu(); if (o.mg !== m) { const j = urutan(o)[0]; Object.assign(o, { mg: m, juara: o.mg === m - 1 && j ? { k: j[0], p: j[1].p } : null, d: {}, i: {} }); } return o; };
  const urutan = o => Object.entries(o.d).sort((a, b) => b[1].p - a[1].p || b[1].m - a[1].m || a[1].t - b[1].t), LOMBA = ['tambang', 'perahu', 'penalti'];
  const tampilL = (k, i) => { const o = liga(), a = urutan(o), w = punya(o.i, i); return { mg: a.slice(0, 10).map(([x, q]) => ({ k: x, p: q.p, m: q.m, n: q.n })), kita: a.findIndex(([x]) => x === k) + 1, p: punya(o.d, k)?.p || 0, sisa: 3 - (w?.h === hariWib() ? w.n : 0), juara: o.juara, sampai: ((o.mg + 1) * 7 + 4) * HARI - 7 * JAM }; };
  /* lawan diutamakan desa yang juga bertanding minggu ini; bila belum ada, pemain bertanding melawan desa pilihan aplikasi */
  function tanding(k, i, nama, jenis, kawan, cadangan) {
    if (!LOMBA.includes(jenis)) return { error: 'Lomba tidak dikenal.' }; const o = liga(), h = hariWib(), w = punya(o.i, i) || { h, n: 0 }; if (w.h !== h) Object.assign(w, { h, n: 0 }); if (w.n >= 3) return { error: 'Kamu sudah bertanding 3 kali hari ini. Lanjut besok, ya.', l: tampilL(k, i) };
    const lain = Object.entries(o.d).filter(([x]) => x !== k), lawan = lain.length ? lain[crypto.randomInt(lain.length)] : null, kl = lawan ? lawan[0] : cadangan; if (!kl || kl === k) return { error: 'Belum ada desa lawan.' };
    // kekuatan: kawan sedesa yang hadir dan kemenangan sebelumnya membantu, tetapi tidak pernah memastikan hasil
    const kita = punya(o.d, k) || { p: 0, m: 0, n: 0, t: 0, w: [] }, mereka = lawan?.[1], tenaga = (q, plus) => 50 + Math.min(12, (q?.m || 0) * 1.5) + plus, a = tenaga(kita, Math.min(20, kawan * 5) + 6), b = tenaga(mereka, 0), r = () => crypto.randomInt(1000) / 1000;
    let sk; if (jenis === 'penalti') { const tembak = p => Array.from({ length: 5 }, () => +(r() < p)); let x, y; do { x = tembak(.42 + a / 250); y = tembak(.42 + b / 250); } while (x.reduce((s, v) => s + v) === y.reduce((s, v) => s + v)); sk = [x, y]; } else { const m = r() < a / (a + b); sk = [m ? 1 : 0, m ? 0 : 1]; }
    const jml = v => Array.isArray(v) ? v.reduce((s, x) => s + x) : v, menang = jml(sk[0]) > jml(sk[1]); w.n++; o.i[i] = w; kita.n++; kita.p += menang ? 3 : 1; if (menang) kita.m++; kita.t = Date.now(); kita.w = [nama, ...kita.w.filter(x => x !== nama)].slice(0, 5); o.d[k] = kita;
    if (Object.keys(o.i).length > 20000) o.i = { [i]: w }; bt.tulis(o); return { ok: true, menang, sk, lawan: kl, nama: (mereka?.w || []).slice(0, 5), acak: crypto.randomInt(1e6), l: tampilL(k, i) };
  }
  return { gotong: (k, i) => tampilG(desaG(bg.baca(), k), i), kerja, warga, jabatan, acara, pemilihan, tampilP, tanding, liga: tampilL };
}
