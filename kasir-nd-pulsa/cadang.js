// Salinan harian ke Google Drive milik owner. Owner memasang skrip kecil di script.google.com (isinya dari skrip() di bawah),
// lalu menempel alamatnya di Pengaturan. Tidak ada kata sandi Google yang disimpan di sini.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { db, DATA_DIR, setelan, tanggal, jalan } from './db.js';

export const ALAMAT = /^https:\/\/script\.google\.com\/(?:a\/)?macros\/(?:[\w.-]+\/)?s\/[\w-]+\/exec$/;
const simpan = (k, v) => jalan('INSERT INTO setelan (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v);
const status = () => JSON.parse(setelan().cadang_status || '{}');
const kode = () => { let k = setelan().cadang_kode; if (!k) simpan('cadang_kode', k = crypto.randomBytes(24).toString('hex')); return k; };
// berhasil & gagal: waktu terakhir (ms). pesan: sebab gagal terakhir
export const keadaan = () => ({ url: setelan().cadang_url || '', ...status() });

let jalanKini = null, cek = 0;
export const kirim = () => jalanKini ||= unggah().finally(() => { jalanKini = null; });
async function unggah() {
  const f = path.join(DATA_DIR, `kirim-${crypto.randomUUID()}.db`), tgl = tanggal(), s = status();
  try {
    let isi; try { db.prepare('VACUUM INTO ?').run(f); isi = zlib.gzipSync(fs.readFileSync(f)).toString('base64'); } finally { fs.rmSync(f, { force: true }); }
    if (isi.length > 45e6) throw new Error('Data sudah terlalu besar untuk dikirim lewat Google. Unduh cadangan secara manual.');
    let r; try { r = await fetch(setelan().cadang_url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ kode: kode(), nama: `kasir-${tgl}.db.gz`, isi }), signal: AbortSignal.timeout(120e3) }); }
    catch { throw new Error('Google tidak bisa dihubungi.'); }
    const d = await r.json().catch(() => null);
    if (!d) throw new Error('Google menolak. Pastikan aksesnya "Siapa saja" (Anyone) saat menerapkan skrip.');
    if (!d.ok) throw new Error(String(d.pesan || 'Google menolak cadangannya.').slice(0, 200));
    simpan('cadang_status', JSON.stringify({ berhasil: Date.now(), tgl }));
  } catch (e) { console.error('Cadangan ke Google gagal:', e.message); simpan('cadang_status', JSON.stringify({ ...s, gagal: Date.now(), pesan: e.message })); }
}
// sekali sehari; bila gagal dicoba lagi tiap jam
export function bilaPerlu() {
  const n = Date.now(); if (n - cek < 60e3) return; cek = n;
  const s = status(); if (setelan().cadang_url && s.tgl !== tanggal() && n - (s.gagal || 0) > 3600e3) kirim();
}

export const skrip = () => `// Penerima cadangan Kasir ND PULSA. Jangan bagikan kode ini.
const KODE = '${kode()}';
const FOLDER = 'Cadangan Kasir ND PULSA';
function doPost(e) {
  const jawab = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.kode !== KODE) return jawab({ ok: false, pesan: 'Kode di skrip Google tidak cocok. Salin ulang skripnya.' });
    if (!/^kasir-[0-9-]+[.]db[.]gz$/.test(d.nama)) return jawab({ ok: false, pesan: 'Nama file tidak dikenal.' });
    const cari = DriveApp.getFoldersByName(FOLDER), folder = cari.hasNext() ? cari.next() : DriveApp.createFolder(FOLDER);
    const baru = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.isi), 'application/gzip', d.nama));
    const semua = [], f = folder.getFiles();
    while (f.hasNext()) { const x = f.next(); if (/^kasir-.*[.]db[.]gz$/.test(x.getName()) && x.getId() !== baru.getId()) semua.push(x); }
    const lama = semua.filter(x => x.getName() !== d.nama).sort((a, b) => a.getName() < b.getName() ? 1 : -1);
    semua.filter(x => x.getName() === d.nama).concat(lama.slice(29)).forEach(x => x.setTrashed(true)); // simpan 30 hari
    return jawab({ ok: true });
  } catch (err) { return jawab({ ok: false, pesan: 'Google Drive: ' + err.message }); }
}
function izinkan() { DriveApp.getRootFolder(); } // dijalankan sekali untuk memberi izin
`;
