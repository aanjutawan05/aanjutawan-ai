// Simpanan pemain. Tamu: hanya di perangkat ini. Sudah masuk: salinan di perangkat ini, lalu dikirim ke akunnya.
const TAMU = 'kampung-indonesia-v1', AKUN = 'kampung-indonesia-akun', ALAT = 'kampung-indonesia-alat', URL_S = '/api/kampung/simpanan';
const ls = { g: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, d: k => { try { localStorage.removeItem(k); } catch { } } };
let alat = ls.g(ALAT); if (!/^[0-9a-f]{16}$/.test(alat || '')) { alat = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); ls.s(ALAT, alat); }
export const akun = { u: '', nama: '', status: 'tamu' }; // status: tamu, aman, tunggu, gagal, beda
let kunci = TAMU, meta = { v: 0, kotor: 0, t: 0 }, terakhir = '', jadwal = 0, jalan = false, dengar = () => {}, saatBeda = () => {};
const ubah = s => { if (akun.status !== s) { akun.status = s; dengar(); } }, metaS = () => ls.s(kunci + '-v', meta);
export const pasang = (f, g) => { dengar = f; saatBeda = g; };
/* pilih(awan, sini) menanyakan pemain bila keduanya berbeda; hasilnya 'awan' atau 'sini' */
export async function awal(pilih) {
  let r = null; try { const q = await fetch(URL_S, { signal: AbortSignal.timeout(6000) }); if (q.ok) r = await q.json(); } catch { }
  const dulu = ls.g(AKUN);
  if (!r) { if (!dulu?.u) return ls.g(TAMU); pakai(dulu); ubah('gagal'); terakhir = ''; nanti(15000); return ls.g(kunci); } // luring: pakai salinan akun terakhir
  if (!r.masuk) { if (dulu?.u) { const k = TAMU + '@' + dulu.u; if (!ls.g(k + '-v')?.kotor) { ls.d(k); ls.d(k + '-v'); } ls.d(AKUN); } return ls.g(TAMU); }
  pakai(r); ls.s(AKUN, { u: r.u, nama: r.nama }); const sini = ls.g(kunci), tamu = ls.g(TAMU); let isi = sini, tanya = false;
  if (sini) { if (r.v === meta.v || r.alat === alat) { if (!r.s && r.v > meta.v) isi = null; } else if (!meta.kotor) isi = r.s; else if (r.s) tanya = true; }
  else if (!r.s) { isi = tamu; if (tamu) { meta.kotor = 1; ls.d(TAMU); } }
  else if (tamu) { isi = tamu; tanya = true; }
  else isi = r.s;
  if (tanya) { const p = await pilih(r, { s: isi, t: meta.t }); if (p === 'awan') { isi = r.s; meta.kotor = 0; } else { meta.kotor = 1; if (!sini) ls.d(TAMU); } }
  meta.v = r.v; if (isi === r.s) meta.kotor = 0; if (isi) ls.s(kunci, isi); else ls.d(kunci); metaS(); terakhir = isi ? JSON.stringify(isi) : '';
  if (meta.kotor && isi) { ubah('tunggu'); nanti(500); } else ubah('aman'); return isi;
}
function pakai(r) { akun.u = r.u; akun.nama = r.nama; kunci = TAMU + '@' + r.u; meta = { v: 0, kotor: 0, t: 0, ...ls.g(kunci + '-v') }; }
function nanti(ms) { if (!jadwal) jadwal = setTimeout(() => { jadwal = 0; kirim(); }, ms); }
export function simpanLokal(S) {
  const j = JSON.stringify(S); try { localStorage.setItem(kunci, j); } catch { } if (!akun.u || j === terakhir) return; terakhir = j; meta.kotor = 1; meta.t = Date.now(); metaS(); if (akun.status === 'beda') return; if (akun.status === 'aman') ubah('tunggu'); nanti(15000);
}
const nomorBaru = () => { meta.n = Math.max((meta.n || 0) + 1, Date.now()); metaS(); return meta.n; }; // selalu naik, walau jam perangkat mundur
const badan = s => JSON.stringify({ u: akun.u, v: meta.v, alat, n: nomorBaru(), s });
async function kirim() {
  if (jalan || !akun.u || !meta.kotor || akun.status === 'beda') return; const isi = ls.g(kunci), j = JSON.stringify(isi); if (!isi) return; jalan = true;
  try {
    const q = await fetch(URL_S, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: badan(isi), signal: AbortSignal.timeout(12000) }), r = await q.json();
    if (q.ok) { meta.v = r.v; meta.kotor = j === terakhir ? 0 : 1; metaS(); ubah(meta.kotor ? 'tunggu' : 'aman'); if (meta.kotor) nanti(15000); }
    else if (q.status === 409 && !r.s) { meta.v = r.v; metaS(); nanti(300); }
    else if (q.status === 409) { ubah('beda'); beda(r, isi); }
    else if (q.status === 401 || q.status === 403) ubah('keluar'); else throw 0;
  } catch { ubah('gagal'); nanti(30000); } finally { jalan = false; }
}
async function beda(r, isi) { const p = await saatBeda(r, { s: isi, t: meta.t }); if (p === 'awan') { ls.s(kunci, r.s); Object.assign(meta, { v: r.v, kotor: 0, t: 0 }); metaS(); location.reload(); } else { meta.v = r.v; meta.kotor = 1; metaS(); ubah('tunggu'); nanti(300); } }
/* saat halaman ditutup atau disembunyikan: titipkan ke browser */
export function lepas() { if (!akun.u || !meta.kotor || akun.status === 'beda') return; const s = ls.g(kunci); if (s) try { fetch(URL_S, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: badan(s) }).catch(() => {}); } catch { } }
/* mulai dari awal: kosongkan juga simpanan di akun */
export async function hapus() { if (akun.u) { const q = await fetch(URL_S, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: badan(null) }); if (!q.ok) throw Error('gagal'); Object.assign(meta, { v: (await q.json()).v, kotor: 0, t: 0 }); metaS(); } ls.d(kunci); }
