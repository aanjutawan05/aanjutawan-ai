// Penyimpanan di perangkat (IndexedDB). Kalau tidak tersedia, lagu hanya bertahan selama halaman terbuka.
import { audioBuf } from './mesin.js';
let db, memori = false;
const M = { proyek: new Map(), audio: new Map(), umum: new Map() };

export async function buka() {
  try {
    db = await new Promise((ok, no) => {
      const r = indexedDB.open('aan-musik', 2);
      r.onupgradeneeded = () => { for (const t of ['proyek', 'audio', 'umum']) if (!r.result.objectStoreNames.contains(t)) r.result.createObjectStore(t, { keyPath: 'id' }); };
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('terkunci'));
    });
    navigator.storage?.persist?.().catch(() => {});
  } catch { memori = true; }
  return !memori;
}
const minta = (toko, mode, f) => new Promise((ok, no) => {
  const tx = db.transaction(toko, mode), r = f(tx.objectStore(toko));
  tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
});
const taruh = (toko, v) => memori ? void M[toko].set(v.id, structuredClone(v)) : minta(toko, 'readwrite', s => s.put(v));
const ambil = (toko, id) => memori ? structuredClone(M[toko].get(id)) : minta(toko, 'readonly', s => s.get(id));
const buang = (toko, id) => memori ? void M[toko].delete(id) : minta(toko, 'readwrite', s => s.delete(id));

export const simpanProyek = p => taruh('proyek', p);
export const ambilProyek = id => ambil('proyek', id);
export const hapusProyek = id => buang('proyek', id);
export const simpanUmum = (id, isi) => taruh('umum', { id, isi });
export const ambilUmum = async id => (await ambil('umum', id))?.isi;
export const hapusUmum = id => buang('umum', id);
export const semuaProyek = async () => (memori ? [...M.proyek.values()] : await minta('proyek', 'readonly', s => s.getAll())).sort((a, b) => b.ubah - a.ubah);

export function keInt16(buf) {
  return [...Array(Math.min(2, buf.numberOfChannels))].map((_, c) => Int16Array.from(buf.getChannelData(c), x => Math.max(-1, Math.min(1, x)) * 32767));
}
export function dariInt16(ctx, sr, kanal) {
  const b = ctx.createBuffer(kanal.length, kanal[0].length, sr);
  kanal.forEach((k, i) => b.copyToChannel(Float32Array.from(k, x => x / 32767), i)); return b;
}
export async function simpanAudio(buf, pakaiId) {
  const id = pakaiId || 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  audioBuf.set(id, buf); await taruh('audio', { id, sr: buf.sampleRate, kanal: keInt16(buf) }); return id;
}
export const idAudio = p => new Set(p.tracks.flatMap(t => [...t.clips.flatMap(c => [c.buf, c.asli, c.awal]), ...Object.values(t.pads || {}).map(x => x.buf)]).filter(Boolean));
// Versi lama lagu, disimpan otomatis tiap keluar dari studio
export const ambilRevisi = async id => await ambilUmum('rev:' + id) || [];
export async function tambahRevisi(p, isi) { const r = await ambilRevisi(p.id); if (r[0]?.isi === isi) return; r.unshift({ w: Date.now(), isi }); await simpanUmum('rev:' + p.id, r.slice(0, 15)); }
export async function muatAudio(ctx, p) {
  let hilang = 0;
  for (const id of idAudio(p)) {
    if (audioBuf.has(id)) continue;
    const a = await ambil('audio', id); if (a) audioBuf.set(id, dariInt16(ctx, a.sr, a.kanal)); else hilang++;
  }
  return hilang;
}
// Buang rekaman yang tidak dipakai lagu mana pun, minimal berumur sehari (mungkin masih dipakai "Urungkan" di tab lain)
export async function bersihkan() {
  if (memori) return;
  const pakai = new Set();
  for (const p of await semuaProyek()) { for (const i of idAudio(p)) pakai.add(i); for (const r of await ambilRevisi(p.id)) for (const i of idAudio(JSON.parse(r.isi))) pakai.add(i); }
  for (const id of await minta('audio', 'readonly', s => s.getAllKeys())) if (!pakai.has(id) && Date.now() - parseInt(id.slice(1, -4), 36) > 864e5) await buang('audio', id);
}

// ---------- file .aan untuk cadangan atau dikirim ke teman ----------
const b64 = a => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
export function bungkus(p) {
  const audio = {};
  for (const id of idAudio(p)) { const b = audioBuf.get(id); if (b) audio[id] = { sr: b.sampleRate, kanal: keInt16(b).map(b64) }; }
  return new Blob([JSON.stringify({ jenis: 'aan-musik', versi: 1, proyek: { ...p, kolab: undefined }, audio })], { type: 'application/json' });
}
export async function bukaBungkus(teks, ctx, rapikan) {
  const d = JSON.parse(teks); if (d.jenis !== 'aan-musik') throw new Error('bukan file Aan Musik');
  const peta = {};
  for (const [id, a] of Object.entries(d.audio || {})) {
    const kanal = a.kanal.map(s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer));
    peta[id] = await simpanAudio(dariInt16(ctx, a.sr, kanal));
  }
  for (const t of d.proyek.tracks) for (const c of t.clips) { if (c.buf) c.buf = peta[c.buf]; if (c.asli) c.asli = peta[c.asli]; if (c.awal) c.awal = peta[c.awal]; }
  for (const t of d.proyek.tracks) for (const x of Object.values(t.pads || {})) x.buf = peta[x.buf];
  return rapikan(d.proyek);
}
