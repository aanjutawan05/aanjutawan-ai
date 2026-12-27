// Hitungan berat (autotune, tebak nada dasar, penyelesaian mastering), biasanya dijalankan sebagai worker.
import { gayakan, tebakKunci } from './nada.js';
import { selesaikan } from './master.js';
export const KERJA = { nada: gayakan, kunci: tebakKunci, master: selesaikan };
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = ({ data: { no, kerja, isi } }) => {
  try { postMessage({ no, h: KERJA[kerja](...isi) }); } catch (e) { postMessage({ no, gagal: String(e) }); }
};
