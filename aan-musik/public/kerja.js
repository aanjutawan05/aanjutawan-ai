// Hitungan berat (autotune, tebak nada dasar, penyelesaian mastering), biasanya dijalankan sebagai worker.
import { gayakan, tebakKunci } from './nada.js';
import { tebakTempo, ubahTempo } from './regang.js';
import { selesaikan } from './master.js';
import { bersihkan, cariAkor, jadiNot, ukur, warna } from './telinga.js';
import { buatEfek } from './aset.js';
export const KERJA = { nada: gayakan, kunci: tebakKunci, master: selesaikan, regang: ubahTempo, tempo: tebakTempo, bersih: bersihkan, akor: cariAkor, not: jadiNot, ukur, warna, efek: buatEfek };
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = ({ data: { no, kerja, isi } }) => {
  try { postMessage({ no, h: KERJA[kerja](...isi) }); } catch (e) { postMessage({ no, gagal: String(e) }); }
};
