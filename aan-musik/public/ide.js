// Pembuat ide lagu. Menyusun akor, bas, drum, dan melodi dengan aturan musik dan angka acak, langsung di perangkat.
import { AKOR, LOOP, TANGGA, WARNA, buatProyek, buatTrack, derajat, klipNada, loop } from './pola.js';
export const GENRE_IDE = {
  pop: { nama: 'Pop', bpm: [98, 122], drum: ['Pop lurus'], bas: ['Bas nada dasar', 'Bas berjalan'], akor: ['Akor piano', 'Genjrengan gitar'], hias: ['String megah', 'Arpeggio', 'Petikan gitar'], solo: ['piano', 'lead', 'epiano'] },
  balada: { nama: 'Balada', bpm: [66, 84], drum: ['Balada pelan'], bas: ['Bas nada dasar'], akor: ['Akor piano', 'Petikan gitar'], hias: ['String megah', 'Pad lembut'], solo: ['piano', 'suling', 'string'] },
  koplo: { nama: 'Dangdut koplo', bpm: [122, 140], drum: ['Koplo'], bas: ['Bas nada dasar', 'Bas 808'], akor: ['Organ dangdut'], hias: ['Genjrengan gitar', 'Bonang gamelan'], solo: ['suling', 'organ', 'lead'] },
  dangdut: { nama: 'Dangdut klasik', bpm: [84, 104], drum: ['Dangdut klasik'], bas: ['Bas nada dasar', 'Bas berjalan'], akor: ['Organ dangdut', 'Genjrengan gitar'], hias: ['String megah'], solo: ['suling'] },
  trap: { nama: 'Hip-hop', bpm: [130, 150], drum: ['Trap', 'Drill'], bas: ['Bas 808'], akor: ['Pad lembut', 'Akor sedih'], hias: ['Arpeggio', 'Bonang gamelan'], solo: ['epiano', 'suling', 'gamelan'] },
  lofi: { nama: 'Lo-fi', bpm: [72, 88], drum: ['Lo-fi santai', 'Boom bap'], bas: ['Bas nada dasar', 'Bas berjalan'], akor: ['Akor sedih', 'Petikan gitar'], hias: ['Pad lembut'], solo: ['epiano', 'suling', 'piano'] },
  house: { nama: 'Elektronik', bpm: [118, 128], drum: ['House'], bas: ['Bas nada dasar'], akor: ['Akor piano', 'Pad lembut'], hias: ['Arpeggio'], solo: ['lead', 'epiano'] },
  rock: { nama: 'Rock', bpm: [112, 144], drum: ['Rock'], bas: ['Bas nada dasar'], akor: ['Genjrengan gitar'], hias: ['String megah', 'Organ dangdut'], solo: ['lead', 'organ'] },
  reggae: { nama: 'Reggae', bpm: [76, 92], drum: ['Reggae'], bas: ['Bas berjalan', 'Bas nada dasar'], akor: ['Organ dangdut'], hias: ['Genjrengan gitar'], solo: ['organ', 'lead'] },
  tradisi: { nama: 'Tradisional', bpm: [74, 96], drum: ['Jaipong', 'Dangdut klasik'], bas: ['Bas nada dasar'], akor: ['Bonang gamelan', 'Petikan gitar'], hias: ['Pad lembut', 'String megah'], solo: ['suling', 'gamelan'] },
};
export const SUASANA = {
  ceria: { nama: 'Ceria', scale: 'mayor', prog: ['I V vi IV', 'I IV V IV', 'I vi IV V'], cepat: .75 }, sedih: { nama: 'Sedih', scale: 'minor', prog: ['i VI III VII', 'i iv VI v', 'i VII VI v'], cepat: .15 },
  santai: { nama: 'Santai', scale: 'mayor', prog: ['I vi IV V', 'ii V I', 'I iii IV V'], cepat: .3 }, semangat: { nama: 'Semangat', scale: 'minor', prog: ['i VI III VII', 'i VII VI VII', 'i iv VII III'], cepat: 1 },
};
const acakDari = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const DEPAN = ['Senja', 'Hujan', 'Lampu', 'Angin', 'Ombak', 'Jejak', 'Langit', 'Kereta', 'Surat', 'Kopi', 'Bintang', 'Jalan'], BELAKANG = ['malam ini', 'terakhir', 'di kota', 'pulang', 'untukmu', 'bulan Juni', 'di pantai', 'pagi hari', 'yang hilang', 'tanpa nama'];
const RITME = [[[0, 1], [1, .5], [1.5, 1.5], [3, 1]], [[0, .5], [.5, .5], [1, 1], [2.5, .5], [3, 1]], [[0, 1.5], [1.5, .5], [2, 2]], [[.5, .5], [1, .5], [1.5, 1], [2.5, .5], [3, .75]], [[0, .75], [.75, .75], [1.5, .5], [2, 1], [3, .5], [3.5, .5]]];

export function buatIde(genre, suasana, benih = Math.floor(Math.random() * 2 ** 31)) {
  const g = GENRE_IDE[genre], s = SUASANA[suasana], r = acakDari(benih), pilih = a => a[Math.floor(r() * a.length)], prog = pilih(s.prog), akor = AKOR[prog];
  const p = buatProyek(`${pilih(DEPAN)} ${pilih(BELAKANG)}`, { bpm: Math.round(g.bpm[0] + (g.bpm[1] - g.bpm[0]) * Math.min(1, Math.max(0, s.cepat + (r() - .5) * .4))), key: Math.floor(r() * 12), scale: s.scale });
  // Intro 4 bar, verse 8, reff 8, penutup 4
  const [V, R, T, Z] = [4, 12, 20, 24], tambah = (nama, bagian, o = {}) => p.tracks.push(buatTrack(LOOP.find(l => l.nama === nama).type, LOOP.find(l => l.nama === nama).inst, { color: WARNA[p.tracks.length % 8], clips: bagian.map(([a, z]) => loop(p, nama, a, z - a, prog)), ...o }));
  const drum = pilih(g.drum), a1 = pilih(g.akor), hias = pilih(g.hias.filter(h => h !== a1));
  // Drum: satu bar isian di ujung verse dan reff
  tambah(drum, [[V, R - 1], [R, T - 1]]); const D = p.tracks[0]; for (const b of [R - 1, T - 1]) { const c = loop(p, drum, b, 1, prog), isi = pilih([[8, 10, 12, 13, 14, 15], [12, 13, 14, 15], [6, 8, 11, 14, 15]]); c.pl = 4; for (const k in c.hits) c.hits[k] = c.hits[k].filter(x => x < 16 && (x < isi[0] || k === 'kick')); c.hits.snare = [...new Set([...(c.hits.snare || []), ...isi.filter((_, i) => i % 2 === 0)])].sort((x, y) => x - y); c.hits.tom = [...new Set([...(c.hits.tom || []), ...isi.filter((_, i) => i % 2)])].sort((x, y) => x - y); D.clips.push(c); }
  tambah(pilih(g.bas), [[V, T]]); tambah(a1, [[0, Z]], { fx: { ...D.fx, reverb: .2 } }); tambah(hias, r() < .5 ? [[0, V], [R, Z]] : [[R, Z]], { fx: { ...D.fx, reverb: .35 } });
  // Melodi: satu motif diulang dengan variasi, jatuh di nada akor pada ketukan kuat
  const melodi = (naik, ritme) => {
    const arah = Array.from({ length: 6 }, () => pilih([-2, -1, -1, 1, 1, 2])), nada = []; let x = naik;
    akor.forEach((d, b) => {
      const R = b === 3 ? [[0, 1], [1, 3]] : b === 2 ? ritme[1] : ritme[0];
      R.forEach(([t, l], i) => { x += b === 1 && i > 2 ? -arah[i % 6] : arah[i % 6]; if (x > naik + 5) x -= 3; if (x < naik - 3) x += 3; if (t % 2 === 0 || l >= 1.5) { const kelas = [d, d + 2, d + 4].map(k => ((k % 7) + 7) % 7); for (const g of [0, 1, -1, 2, -2]) if (kelas.includes((((x + g) % 7) + 7) % 7)) { x += g; break; } } nada.push({ t: b * 4 + t, d: l * .92, n: derajat(p, x, 60), v: t % 2 ? .62 : .75 }); });
    }); return nada;
  };
  const solo = pilih(g.solo), A = melodi(2, [pilih(RITME), pilih(RITME)]), B = melodi(6, [pilih(RITME), pilih(RITME)]), klip = (n, a, z) => { const c = klipNada(a * 4, 4, n.map(x => ({ ...x, t: Math.round(x.t * 1000) / 1000, d: Math.round(x.d * 1000) / 1000 }))); c.len = (z - a) * 4; return c; };
  p.tracks.push(buatTrack('synth', solo, { name: 'Melodi', color: WARNA[p.tracks.length % 8], clips: [klip(A, V, R), klip(B, R, T)], fx: { ...D.fx, reverb: .3, delay: .15 } }));
  [.8, .75, .62, .5, .62].forEach((v, i) => p.tracks[i].vol = v); p.tracks[3].pan = .25; p.tracks[2].auto = { vol: [[T * 4, .62], [Z * 4, .15]] };
  p.prog = prog; return p;
}
export const kelasTangga = p => TANGGA[p.scale].map(x => (x + p.key) % 12);
