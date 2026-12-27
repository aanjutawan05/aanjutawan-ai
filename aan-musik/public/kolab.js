// Kolaborasi langsung: proyek yang sama dibuka beberapa orang. Tiap dua detik perubahan ditukar lewat server dan digabung.
import { A, minta } from './api.js';
import { gabung, sama } from './gabung.js';
import { audioBuf, siap } from './mesin.js';
import { rapikan } from './pola.js';
import * as D from './simpan.js';
let K, S = null, jam = 0, jalan = false, tekan = false; // K: proyek(), pilih(), sibuk(), terapkan(h, dasar, dia), hadir(), lepas(pesan), kabar(t), suaraMasuk()
export const kini = () => S, KOSONG = { tracks: [] };
export const mulai = alat => { K = alat; addEventListener('pointerdown', () => tekan = true, true); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => tekan = false, true); };
// Bagian proyek yang dibagi. Solo tetap milik masing-masing
export function bagian(p) { const { master, mkuat, meq, lirik, name, bpm, key, scale, tracks } = rapikan(structuredClone(p), true); for (const t of tracks) delete t.solo; return JSON.parse(JSON.stringify({ master, mkuat, meq, lirik, name, bpm, key, scale, tracks })); }

// ---------- rekaman: selisih antar sampel lalu gzip ----------
const lewat = async (isi, alat) => new Uint8Array(await new Response(new Blob([isi]).stream().pipeThrough(alat)).arrayBuffer());
export async function kemas(sr, kanal) {
  const n = kanal[0].length, d = new Int16Array(n * kanal.length); kanal.forEach((k, c) => { let l = 0; for (let i = 0; i < n; i++) { d[c * n + i] = k[i] - l; l = k[i]; } });
  const padat = typeof CompressionStream !== 'undefined', isi = padat ? await lewat(d, new CompressionStream('gzip')) : new Uint8Array(d.buffer), h = new DataView(new ArrayBuffer(20)); [65, 65, 78, 49].forEach((v, i) => h.setUint8(i, v)); h.setUint32(4, sr, true); h.setUint32(8, kanal.length, true); h.setUint32(12, n, true); h.setUint32(16, +padat, true); return new Blob([h.buffer, isi]);
}
export async function bukaKemas(buf) {
  const h = new DataView(buf), sr = h.getUint32(4, true), c = h.getUint32(8, true), n = h.getUint32(12, true); if (h.getUint32(0) !== 0x41414e31 || sr < 8000 || sr > 192000 || c < 1 || c > 2 || !n || n > 6e7) throw new Error('rekaman rusak');
  let u = new Uint8Array(buf, 20); if (h.getUint32(16, true)) u = await lewat(u, new DecompressionStream('gzip')); if (u.byteLength !== n * c * 2) throw new Error('rekaman rusak'); const d = new Int16Array(u.slice().buffer);
  return { sr, kanal: Array.from({ length: c }, (_, i) => { const k = d.slice(i * n, i * n + n); for (let j = 1; j < n; j++) k[j] += k[j - 1]; return k; }) };
}
const jalurSuara = (id, s) => `api/kolab/${id}/suara/${s}`;
async function kirimSuara(id, s) { const b = audioBuf.get(s); if (!b) return; const r = await fetch(jalurSuara(id, s), { method: 'POST', credentials: 'same-origin', headers: { 'X-Aan': '1' }, body: await kemas(b.sampleRate, D.keInt16(b)) }); if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).pesan || 'Rekaman gagal dikirim.'), { status: r.status }); }
async function ambilSuara(p) {
  if (await D.muatAudio(siap(), p) === 0) return; let baru = 0;
  for (const s of D.idAudio(p)) { if (audioBuf.has(s) || S?.coba.get(s) > Date.now()) continue; S?.coba.set(s, Date.now() + 15e3); const id = p.kolab, r = await fetch(jalurSuara(id, s), { credentials: 'same-origin' }); if (!r.ok) continue; try { const { sr, kanal } = await bukaKemas(await r.arrayBuffer()); await D.simpanAudio(D.dariInt16(siap(), sr, kanal), s); baru++; } catch (e) { console.error(e); } }
  if (baru && K.proyek()?.id === p.id) K.suaraMasuk();
}

// ---------- sinkron ----------
const ingat = () => D.simpanUmum('kolab:' + S.id, { versi: S.versi, dasar: S.dasar });
const aktif = s => S === s && K.proyek()?.kolab === s.id;
async function terima(isi, versi) { const s = S, dia = bagian(isi), aku = bagian(K.proyek()), h = gabung(s.dasar, aku, dia); if (!sama(h, aku)) K.terapkan(h, s.dasar, dia); s.dasar = dia; s.versi = versi; await ingat(); }
async function dorong() {
  const s = S; for (let i = 0; i < 4; i++) {
    if (!aktif(s) || tekan || K.sibuk()) return; const p = K.proyek(), aku = bagian(p); if (sama(aku, s.dasar)) return; const ada = D.idAudio(s.dasar);
    for (const x of D.idAudio(aku)) if (!ada.has(x)) { await kirimSuara(s.id, x); if (!aktif(s)) return; }
    const d = await minta('PUT', 'kolab/' + s.id, { versi: s.versi, isi: aku }); if (!aktif(s)) return; if (!d.bentrok) { s.versi = d.versi; s.dasar = aku; await ingat(); return; } if (tekan || K.sibuk()) return; await terima(d.isi, d.versi);
  }
}
async function putaran() {
  const s = S; if (!s || jalan) return; jalan = true;
  try {
    const d = await minta('GET', `kolab/${s.id}?versi=${s.versi}&di=${encodeURIComponent(K.pilih() || '')}`); if (!aktif(s)) return; s.info = d; if (s.putus) { s.putus = false; K.kabar('Kolaborasi tersambung lagi.'); }
    if (d.isi && !tekan && !K.sibuk()) await terima(d.isi, d.versi); if (!aktif(s)) return; await dorong(); if (!aktif(s)) return; await ambilSuara(K.proyek());
  } catch (e) {
    if (!aktif(s)) return; if (e.status === 404) { await lepas(); K.lepas('Kolaborasi ini sudah berakhir. Proyeknya tetap ada sebagai salinanmu.'); }
    else if (!s.putus) { s.putus = true; if (e.status === undefined) console.error(e); K.kabar(e.status > 0 ? e.message : 'Kolaborasi terputus. Perubahanmu dikirim saat tersambung lagi.'); }
  } finally { jalan = false; if (S) K.hadir(); }
}
export async function sambung(p) {
  putus(); if (!p.kolab || A.lokal) return; const s = S = { id: p.kolab, versi: 0, dasar: KOSONG, info: null, putus: false, coba: new Map() }, d = await D.ambilUmum('kolab:' + p.kolab); if (S !== s) return; if (d) Object.assign(s, d); K.hadir(); putaran(); jam = setInterval(() => document.hidden || putaran(), 2000);
}
export function putus() { clearInterval(jam); S = null; }
export const segera = () => putaran();
export async function lepas() { const id = S?.id; putus(); if (id) await D.hapusUmum('kolab:' + id); }
export async function buat(p) { const isi = bagian(p), { id, versi } = await minta('POST', 'kolab', { isi: { ...isi, tracks: [] } }); await D.simpanUmum('kolab:' + id, { versi, dasar: { ...isi, tracks: [] } }); return id; } // track dan rekaman menyusul lewat sinkron biasa
// Kirim perubahan terakhir sebelum studio ditutup
export async function tuntas() { const s = S; if (!s || s.putus) return; await Promise.race([(async () => { for (let i = 0; jalan && i < 30; i++) await new Promise(r => setTimeout(r, 100)); if (aktif(s)) await dorong().catch(() => {}); })(), new Promise(r => setTimeout(r, 4000))]); }
