// Keyboard dan pad MIDI. Pemberitahuan: { nyala: [nada, tekanan], mati: nada, ubah: daftar nama alat }
let akses; export const adaMidi = () => !!navigator.requestMIDIAccess;
const nama = () => [...akses.inputs.values()].filter(i => i.state !== 'disconnected').map(i => i.name || 'Alat MIDI');
export async function sambungMidi(cb) {
  if (akses) return nama(); akses = await navigator.requestMIDIAccess({ sysex: false }); let pedal = false; const tahan = new Set();
  const terima = e => {
    const [s, a, b] = e.data, j = s & 0xf0; if (j === 0x90 && b) { tahan.delete(a); cb.nyala(a, b / 127); } else if (j === 0x80 || j === 0x90) pedal ? tahan.add(a) : cb.mati(a);
    else if (j === 0xb0 && a === 64) { pedal = b >= 64; if (!pedal) { for (const n of tahan) cb.mati(n); tahan.clear(); } } else if (j === 0xb0 && (a === 120 || a === 123)) cb.semuaMati?.();
  };
  const pasang = () => { for (const i of akses.inputs.values()) i.onmidimessage = terima; cb.ubah?.(nama()); }; akses.onstatechange = pasang; pasang(); return nama();
}
export const sudahIzin = async () => { try { return (await navigator.permissions.query({ name: 'midi' })).state === 'granted'; } catch { return false; } };
// Nada pad drum umum (General MIDI) → baris drum
const GM = { 35: 'kick', 36: 'kick', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hat', 44: 'hat', 46: 'open', 41: 'tom', 43: 'tom', 45: 'tom', 47: 'tom', 48: 'tom', 50: 'tom', 49: 'crash', 51: 'crash', 55: 'crash', 57: 'crash', 37: 'perc', 54: 'perc', 56: 'perc', 75: 'perc', 76: 'perc' };
export const padMidi = (n, baris) => GM[n] || baris[((n - 36) % 8 + 8) % 8];
