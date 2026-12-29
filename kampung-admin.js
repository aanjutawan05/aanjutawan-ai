// Bahan halaman admin untuk game: hitungan pemain per hari dan ringkasan kemajuan tiap akun.
import fs from 'node:fs';
import path from 'node:path';
const tgl = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10); // tanggal menurut WIB
/* pemain berbeda per hari. Kode acak hanya disimpan untuk hari berjalan, sesudahnya tinggal jumlahnya */
export function bukaHarian(folder) {
  const F = path.join(folder, 'kampung-hari.json'); let d = { hari: tgl(), ada: [], jumlah: {} }, kotor = 0; try { const j = JSON.parse(fs.readFileSync(F, 'utf8')); if (j && Array.isArray(j.ada) && j.jumlah) d = j; } catch { /* belum ada */ }
  let ada = new Set(d.ada); const ganti = () => { const h = tgl(); if (d.hari === h) return; d.jumlah[d.hari] = ada.size; d.hari = h; ada = new Set(); kotor = 1; for (const k of Object.keys(d.jumlah).sort().slice(0, -60)) delete d.jumlah[k]; };
  const simpan = () => { ganti(); if (!kotor) return; kotor = 0; try { fs.writeFileSync(F + '.tmp', JSON.stringify({ ...d, ada: [...ada] })); fs.renameSync(F + '.tmp', F); } catch (e) { console.error('Hitungan harian gagal disimpan:', e.message); } };
  setInterval(simpan, 20000).unref();
  return { catat(i) { ganti(); if (!ada.has(i) && ada.size < 200000) { ada.add(i); kotor = 1; } }, isi() { ganti(); return { ...d.jumlah, [d.hari]: ada.size }; } };
}
/* nama kendaraan, rumah, dan kegiatan dibaca dari berkas game supaya selalu cocok dengan versi terbaru */
export function namaGame(js) {
  const baca = f => { try { return fs.readFileSync(path.join(js, f), 'utf8'); } catch { return ''; } }, urai = (t, r) => Object.fromEntries([...t.matchAll(r)].map(m => [m[1], m[2]])), potong = (t, a) => { const i = t.indexOf(a); return i < 0 ? '' : t.slice(i, t.indexOf('\n};', i) + 1 || i + 9000); };
  const g = baca('game.js'), k = g.indexOf('const KERJA = ['), r = baca('rumahku.js'), ri = r.indexOf('export const RUMAH = ['), h = baca('hantu.js'), hi = h.indexOf('export const HANTU = {');
  return {
    kendaraan: urai(potong(baca('kendara.js'), 'export const KENDARA = {'), /^ {2}(\w+): \{ n: '([^']+)'/gm), garap: urai(potong(baca('ladang.js'), 'export const LADANG = {'), /^ {2}(\w+): \{ n: '([^']+)'/gm), seru: urai(potong(baca('seru.js'), 'export const SERU = {'), /^ {2}(\w+): \{ n: '([^']+)'/gm),
    rumah: [...r.slice(ri, r.indexOf('];', ri)).matchAll(/\['([^']+)', \d+, '/g)].map(m => m[1]), kerja: urai(g.slice(k, g.indexOf(']];', k)), /\['(\w+)', '([^']+)', '/g), hantu: urai(h.slice(hi, h.indexOf('\n', hi)), /(\w+): \['([^']+)', \[/g),
  };
}
const angka = v => Number.isFinite(v) ? v : 0, isi = o => o && typeof o === 'object' ? Object.entries(o).filter(([, v]) => v > 0) : [];
/* satu akun: tokoh, tempat tinggal, uang, dan fitur yang sudah dipakai */
export function ringkasAkun(d, N) {
  const s = d?.s; if (!s) return null; const n = (k, id) => (Array.isArray(N[k]) ? N[k][id] : N[k][id]) || String(id);
  return { t: d.t, tokoh: s.nama, desa: s.lokasi, asal: s.rumah, uang: angka(s.uang), rumah: n('rumah', angka(s.lv)), kendaraan: (Array.isArray(s.garasi) ? s.garasi : []).slice(0, 60).map(k => n('kendaraan', k)), kerja: s.kerja?.id ? n('kerja', s.kerja.id) : '',
    seru: isi(s.seru).map(([k, v]) => [n('seru', k), v]), garap: (s.garap && typeof s.garap === 'object' ? Object.entries(s.garap) : []).map(([k, v]) => [n('garap', k), angka(v?.[0])]).filter(q => q[1] > 0), hantu: isi(s.hantu).map(([k, v]) => [n('hantu', k), v]), wisata: Array.isArray(s.wisata) ? s.wisata.length : 0, vlog: angka(s.vlog?.n), pengikut: angka(s.vlog?.p), film: angka(s.film?.n) };
}
export function rekapFitur(A) {
  const L = Object.values(A).filter(Boolean), hitung = f => { const o = new Map(); for (const a of L) for (const k of new Set(f(a))) o.set(k, (o.get(k) || 0) + 1); return [...o].sort((a, b) => b[1] - a[1]).slice(0, 12); };
  return { akun: L.length, petualangan: hitung(a => a.seru.map(q => q[0])), garap: hitung(a => a.garap.map(q => q[0])), kendaraan: hitung(a => a.kendaraan), rumah: hitung(a => [a.rumah]), pekerjaan: hitung(a => a.kerja ? [a.kerja] : []), hantu: hitung(a => a.hantu.map(q => q[0])),
    lain: [['Membuat vlog', L.filter(a => a.vlog).length], ['Membuat film dari cerita', L.filter(a => a.film).length], ['Mengunjungi tempat wisata', L.filter(a => a.wisata).length], ['Bekerja di kebun, sawah, dan usaha warga', L.filter(a => a.garap.length).length], ['Mencoba petualangan', L.filter(a => a.seru.length).length], ['Melihat hantu', L.filter(a => a.hantu.length).length]].filter(q => q[1]).sort((a, b) => b[1] - a[1]) };
}
