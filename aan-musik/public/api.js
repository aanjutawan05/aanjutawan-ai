// Jembatan ke server. Tanpa server (hosting statis, pratinjau) data sosial disimpan di perangkat ini saja.
import { dbBaru, kenali, lengkapi, proses, tambahUser, Gagal } from './logika.js';
import * as D from './simpan.js';
export const A = { lokal: false, aku: null };
let db; const url = new Map();
const simpanDb = () => D.simpanUmum('sosial', db);

async function kirim(metode, jalur, isi, mentah) {
  let r;
  try { r = await fetch('api/' + jalur, { method: metode, credentials: 'same-origin', headers: { 'X-Aan': '1', ...(isi && !mentah ? { 'Content-Type': 'application/json' } : {}) }, body: isi && !mentah ? JSON.stringify(isi) : isi }); } catch { throw new Gagal(0, 'Tidak ada sambungan internet.'); }
  if (!r.headers.get('content-type')?.includes('json')) throw new Gagal(-1, 'Server tidak menjawab dengan benar.');
  const d = await r.json(); if (!r.ok) throw new Gagal(r.status, d.pesan || 'Gagal.'); return d;
}
export async function mulai() {
  if (!window.claude) try { A.aku = (await kirim('GET', 'aku')).aku; ingat(true); return; } catch (e) { if (e.status !== -1 && punyaServer()) return; }
  A.lokal = true; db = await D.ambilUmum('sosial'); db = db ? lengkapi(db) : dbBaru(); segarAku();
}
const punyaServer = () => { try { return localStorage.getItem('aan-musik:server') === '1'; } catch { return false; } };
const ingat = v => { try { localStorage.setItem('aan-musik:server', v ? '1' : ''); } catch { /* tidak apa-apa */ } };
const akuLokal = () => db.users.find(u => u.id === db.aku);
function segarAku() { A.aku = proses(db, akuLokal(), 'GET', 'aku').aku; }

export async function minta(metode, jalur, isi) {
  if (!A.lokal) return kirim(metode, jalur, isi);
  const [j, q] = jalur.split('?'), d = structuredClone(proses(db, akuLokal(), metode, j, Object.fromEntries(new URLSearchParams(q)), isi));
  if (d.hapus) for (const id of d.hapus) { delete db.berkas[id]; await D.hapusUmum('b:' + id); }
  if (metode !== 'GET' || j === 'notif') { await simpanDb(); segarAku(); } return d;
}
export async function segarkanAku() { if (A.lokal) segarAku(); else A.aku = (await kirim('GET', 'aku')).aku; }
export async function masuk(daftar, nama, sandi) {
  if (A.lokal) { db.aku = tambahUser(db, nama).id; await simpanDb(); segarAku(); } else A.aku = (await kirim('POST', daftar ? 'daftar' : 'masuk', { nama, sandi })).aku;
}
export async function keluar() { await kirim('POST', 'keluar'); A.aku = null; }
export async function unggah(blob) {
  if (!A.lokal) return (await kirim('POST', 'unggah', blob, true)).id;
  const jenis = kenali(new Uint8Array(await blob.slice(0, 32).arrayBuffer())), id = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  await D.simpanUmum('b:' + id, blob); db.berkas[id] = { u: db.aku, jenis, n: blob.size, t: Date.now() }; await simpanDb(); return id;
}
export async function alamat(id) {
  if (!A.lokal) return 'berkas/' + encodeURIComponent(id);
  if (!url.has(id)) { const b = await D.ambilUmum('b:' + id); if (!b) throw new Gagal(404, 'File tidak ditemukan.'); url.set(id, URL.createObjectURL(b)); } return url.get(id);
}
export const teksBerkas = async id => { if (A.lokal) return (await D.ambilUmum('b:' + id)).text(); const r = await fetch(await alamat(id)); if (!r.ok) throw new Gagal(r.status, 'Proyeknya tidak bisa diunduh.'); return r.text(); };
