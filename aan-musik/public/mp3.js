// WAV → MP3 di perangkat pengguna, dipotong-potong supaya layar tidak macet.
import { puncakBuf } from './mesin.js';
export async function mp3(buf, kbps = 192, maju = () => {}) {
  const { Mp3Encoder } = await import('./vendor/lamejs.js'), enc = new Mp3Encoder(2, buf.sampleRate, kbps), L = buf.getChannelData(0), R = buf.getChannelData(Math.min(1, buf.numberOfChannels - 1));
  const g = 32767 * (puncakBuf(buf) > .98 ? .98 / puncakBuf(buf) : 1), n = 1152 * 60, isi = [], ke = (d, a) => Int16Array.from(d.subarray(a, a + n), v => Math.max(-32768, Math.min(32767, v * g)));
  for (let i = 0; i < buf.length; i += n) { isi.push(new Uint8Array(enc.encodeBuffer(ke(L, i), ke(R, i)))); maju(i / buf.length); await new Promise(r => setTimeout(r)); }
  isi.push(new Uint8Array(enc.flush())); return new Blob(isi, { type: 'audio/mpeg' });
}
