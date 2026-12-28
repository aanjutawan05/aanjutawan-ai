// Bertemu pemain sungguhan. Tanpa server (misalnya dibuka sebagai berkas lepas) game tetap jalan sendirian.
import { orang, kendaraan } from './orang.js'; import { HEMAT } from './bahan.js';
import { KENDARA, tertutup } from './kendara.js';
export const UCAPAN = ['Halo!', 'Selamat pagi!', 'Apa kabar?', 'Ikut aku, yuk!', 'Tunggu sebentar', 'Main bola, yuk!', 'Mancing bareng, yuk!', 'Mendaki, yuk!', 'Bajumu bagus!', 'Terima kasih!', 'Sama-sama', 'Iya', 'Tidak', 'Hati-hati di jalan', 'Hahaha!', 'Maaf, ya', 'Mampir ke rumahku', 'Sampai jumpa!'];
const KUNCI = 'kampung-indonesia-id'; let id; try { id = localStorage.getItem(KUNCI); } catch { } if (!/^[0-9a-f]{32}$/.test(id || '')) { id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem(KUNCI, id); } catch { } }
/* kode ini ikut tersimpan bersama kemajuan, jadi teman dan kios tetap sama di perangkat lain */
export function samakanKode(k) { if (!/^[0-9a-f]{32}$/.test(k || '')) return id; if (k !== id) { id = k; try { localStorage.setItem(KUNCI, id); } catch { } } return id; }
/* kode umum pemain ini; sama dengan yang dihitung server */
export const kodeUmum = async () => daring.i || [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kampung' + id)))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
/* pertanyaan sekali jalan ke server: laporan, teman, kios, peringkat */
export async function tanyaServer(jalur, isi = {}) { let r, j; try { r = await fetch('/api/kampung' + jalur, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...isi, id, n: K.keadaan().n }), signal: AbortSignal.timeout(8000) }); j = await r.json(); } catch { throw Error('Belum tersambung ke server. Coba lagi sebentar.'); } if (!r.ok) throw Object.assign(Error(j.error || 'Gagal. Coba lagi.'), { tolak: r.status < 500 }); return j; }
export const pemain = new Map(); export const daring = { on: 0, status: 'mencari' };
const ketikan = [], titipan = [], terdengar = new Map(); let K, jeda = 0, jalan = false, gagal = 0, surat = null, hadiah = null, nomor = Date.now(), ucap = null, versi = 0;
export function siapkan(k) { K = k; }
const buang = (i, q) => { q.o.buang(); pemain.delete(i); };
export function kosongkan() { for (const [i, q] of pemain) buang(i, q); jeda = 0; versi++; }
export function geser(dx, dz) { for (const q of pemain.values()) { q.x += dx; q.z += dz; } jeda = 0; versi++; }
export const katakan = n => { ucap = [n, ++nomor]; jeda = 0; };
/* pesan yang diketik sendiri; dikirim ulang sampai server mengaku menerima */
export const ketik = t => { ketikan.push([++nomor, t]); if (ketikan.length > 4) ketikan.shift(); jeda = 0; };
/* ajakan untuk satu pemain: [nomor, penerima, jenis, isi]; diulang sampai server mengaku menerima */
export const kirimPesan = (ke, t, v = '') => { titipan.push([++nomor, ke, t, v]); if (titipan.length > 4) titipan.shift(); jeda = 0; }; export const pesanTertunda = () => titipan.length;
/* selesai(true) hanya setelah server memastikan barang masuk ke penerima */
export function kirimBarang(ke, b, selesai) { if (hadiah) return false; hadiah = { ke, b, no: ++nomor, selesai, habis: Date.now() + 15000 }; jeda = 0; return true; }
export function pamit() { if (daring.status === 'nyambung') try { navigator.sendBeacon('/api/kampung/sinkron', new Blob([JSON.stringify({ id, k: K.keadaan().k, pergi: 1 })], { type: 'application/json' })); } catch { } }
export async function ramai() { const r = await fetch('/api/kampung/ramai', { cache: 'no-store' }); if (!r.ok) throw 0; return r.json(); }
async function sinkron() {
  const d = K.keadaan(), v = versi, h = hadiah; jalan = true; const batal = new AbortController(), tm = setTimeout(() => batal.abort(), 7000);
  try { const r = await fetch('/api/kampung/sinkron', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: batal.signal, body: JSON.stringify({ id, ...d, mx: HEMAT ? 12 : undefined, u: ucap, c: ketikan.length ? ketikan : undefined, m: titipan.length ? titipan : undefined, s: surat ?? undefined, h: h ? { ke: h.ke, b: h.b, no: h.no } : undefined }) }); if (r.status === 429) { jeda = 1; return; } if (r.status === 403) { const q = await r.json().catch(() => ({})); if (daring.status !== 'dilarang') K.dilarang(q.larang); daring.status = 'dilarang'; daring.larang = q.larang; for (const [i, q] of pemain) buang(i, q); jeda = 60; return; } if (!r.ok) throw r.status; const j = await r.json(); if (!Array.isArray(j.l)) throw 0;
    gagal = 0; daring.status = K.aktif() ? 'nyambung' : 'mati'; daring.on = j.on; daring.i = j.i; for (const s of j.s || []) if (s.no > (surat ?? 0)) { surat = s.no; (s.t ? K.pesan : K.terima)(s); } surat ??= 0; if (j.c) { while (ketikan[0]?.[0] <= j.c.no) ketikan.shift(); if (j.c.tolak) K.ditolak(j.c.tolak); } while (j.m && titipan[0]?.[0] <= j.m) titipan.shift(); if (h && j.h?.no === h.no) { hadiah = null; h.selesai(j.h.ok); }
    if (v === versi && K.aktif()) terapkan(j.l); jeda = pemain.size ? j.j || .35 : 2;
  } catch (e) { gagal++; daring.status = 'putus'; if (gagal > 2) for (const [i, q] of pemain) buang(i, q); jeda = Math.min(60, 2 * 2 ** gagal); if (h && Date.now() > h.habis) { hadiah = null; h.selesai(false); } } finally { clearTimeout(tm); jalan = false; }
}
function terapkan(l) {
  const ada = new Set(); for (const p of l) { const g = K.geser(p.k); if (!g || K.sembunyi(p.i)) continue; ada.add(p.i); const rupa = JSON.stringify(p.w); let q = pemain.get(p.i);
    if (q && q.rupa !== rupa) { const { x, z, y, a } = q; buang(p.i, q); q = { x, z, y, a }; } if (!q?.o) { q = { x: g[0] + p.x, z: g[1] + p.z, a: p.a, y: 0, ...q, i: p.i, rupa, o: orang(K.rupa(p.w)), kend: null, u: p.u?.[1] }; K.dunia.add(q.o.akar); pemain.set(p.i, q); if (!K.kenal.has(p.i)) { K.kenal.add(p.i); K.datang(p.n); } }
    q.nama = p.n; q.jb = p.jb; q.tx = g[0] + p.x; q.tz = g[1] + p.z; q.ta = p.a; q.lj = p.v; q.jarak = Math.hypot(q.tx - q.x, q.tz - q.z); if (q.jarak > 30) { q.x = q.tx; q.z = q.tz; q.jarak = 0; }
    if ((q.kend?.jenis || '') !== p.g) { if (q.kend) { q.o.akar.remove(q.kend); q.kend.geometry.dispose(); q.kend = null; } if (p.g) { q.kend = kendaraan(p.g, p.w.c); q.kend.jenis = p.g; q.o.akar.add(q.kend); } const K = KENDARA[p.g] || {}; q.o.kayuh = K.kayuh; q.o.naikY = K.naikY; q.o.naikK = K.naikK; q.o.tubuh.visible = !tertutup(p.g); } q.o.pose = p.g && !KENDARA[p.g]?.alat ? 'naik' : p.p; q.ty = p.y; q.o.aksi = p.e || ''; q.o.dudukY = p.d || .45; q.dy = p.d;
    if (p.u && p.u[1] !== q.u) { q.u = p.u[1]; if (UCAPAN[p.u[0]]) q.kata = [UCAPAN[p.u[0]], 5]; } for (const [no, t] of p.c || []) if (no > (terdengar.get(p.i) || 0)) { terdengar.set(p.i, no); q.kata = [t, 4 + t.length * .09]; K.obrolan(p.n, t, p.i); } }
  for (const [i, q] of pemain) if (!ada.has(i)) buang(i, q);
}
let jamLalu = 0;
export function gerakDaring() {
  // jam sungguhan: jadwal tidak ikut melambat saat gambar tersendat
  const kini = performance.now(), dt = Math.min(.5, (kini - jamLalu) / 1000); jamLalu = kini;
  if (!K.aktif()) { if (pemain.size || daring.status === 'nyambung') { pamit(); kosongkan(); } daring.status = 'mati'; daring.on = 0; } else if (!document.hidden && !jalan && (jeda -= dt) <= 0) sinkron();
  for (const q of pemain.values()) { const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), v = Math.min(45, q.jarak / .42), s = Math.min(d, v * dt); if (d > .01) { q.x += dx / d * s; q.z += dz / d * s; } const y = q.ty ?? K.tinggi(q); q.y += (y - q.y) * Math.min(1, dt * 12); q.o.akar.position.set(q.x, q.y, q.z); const da = ((q.ta - q.o.akar.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416; q.o.akar.rotation.y += da * Math.min(1, dt * 9); q.o.gerak(dt, d > .03 ? Math.max(1, Math.min(12, v)) : 0); if (q.kata) q.kata[1] -= dt; }
}
