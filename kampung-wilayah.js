// Seluruh wilayah desa: petak mana saja yang berisi bangunan, dan titik tiap bangunannya untuk peta besar.
// Petaknya bersambung dengan petak pusat: [kolom, baris], ke timur dan ke selatan, masing-masing 394 x 293 meter.
import { bentuk } from './kampung-ubin.js';
import { letakDesa } from './kampung-peta.js';
export const LANGKAH = [394, 293], BATAS = [12, 16];
const M = 111200, cosd = l => Math.cos(l * Math.PI / 180), rata = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
export const geserPetak = (c, [i, j]) => [c[0] - j * LANGKAH[1] / M, c[1] + i * LANGKAH[0] / M / cosd(c[0])];
const didalam = (g, x, z) => { let d = false; for (const r of g) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; return d; };
export async function susunWilayah(c, d) {
  const ke = p => [(p.lon - c[1]) * M * cosd(c[0]), (c[0] - p.lat) * M], w = await letakDesa(d, d.saudara()), X = (BATAS[0] + .5) * LANGKAH[0], Z = (BATAS[1] + .5) * LANGKAH[1], nm = rata(d.nama); let batas = w.batas?.map(r => r.map(ke)); if (batas && !didalam(batas, 0, 0) && Math.hypot(...ke(w)) > 1500) batas = null;
  // tanpa batas resmi: tiap bangunan ikut titik desa atau dusun bernama yang terdekat, paling jauh 2,5 km
  const desaLain = []; if (!batas) { const x = 5200 / M / cosd(c[0]), z = 5200 / M, lain = new Set(d.saudara().map(rata)); for (const e of await bentuk('divisions', { s: c[0] - z, u: c[0] + z, b: c[1] - x, t: c[1] + x }, n => n === 'division', 11)) { const n = rata(e.p['@name']), p = ke(e.g[0][0]); if (n !== nm && (lain.has(n) || e.p.class === 'village') && Math.hypot(...p) > 350) desaLain.push(p); } }
  const milik = (x, z) => batas ? didalam(batas, x, z) : Math.hypot(x, z) < 2500 && desaLain.every(p => Math.hypot(p[0] - x, p[1] - z) >= Math.hypot(x, z));
  let bx = 2600, bz = 2600; if (batas) { bx = bz = 0; for (const r of batas) for (const p of r) { bx = Math.max(bx, Math.abs(p[0])); bz = Math.max(bz, Math.abs(p[1])); } } bx = Math.min(X, bx); bz = Math.min(Z, bz);
  const lihat = new Set(), t = [], sel = new Map(), antre = [], S = 1300; for (let x = -bx; x < bx; x += S) for (let z = -bz; z < bz; z += S) { let ada = x <= 0 && x + S > 0 && z <= 0 && z + S > 0; for (let p = 0; p <= 8 && !ada; p++) for (let q = 0; q <= 8 && !ada; q++) ada = milik(x + p * S / 8, z + q * S / 8); if (ada) antre.push([x, z]); }
  let putus = 0; await Promise.all(Array.from({ length: 4 }, async () => { for (let k; k = antre.pop();) { const [x, z] = k, la = q => c[0] - q / M, lo = q => c[1] + q / M / cosd(c[0]); let b; try { b = await bentuk('buildings', { s: la(z + S), u: la(z), b: lo(x), t: lo(x + S) }, n => n === 'building'); } catch { putus++; continue; } for (const e of b) { const r = e.g[0]; if (!r || r.length < 3 || lihat.has(e.p.id)) continue; let px = 0, pz = 0; for (const p of r) { const q = ke(p); px += q[0]; pz += q[1]; } px /= r.length; pz /= r.length; if (Math.abs(px) > X || Math.abs(pz) > Z) continue; lihat.add(e.p.id); const i = Math.round(px / LANGKAH[0]), j = Math.round(pz / LANGKAH[1]); if (!milik(px, pz) && (i || j)) continue; const s = i + '_' + j; sel.set(s, (sel.get(s) || 0) + 1); t.push(Math.round(px), Math.round(pz)); } } }));
  if (putus) throw new Error('wilayah belum lengkap'); return { v: 1, t: Date.now(), n: t.length / 2, batas: batas ? 1 : 0, k: [...sel].filter(([s, n]) => n >= 3 || s === '0_0').map(([s, n]) => [...s.split('_').map(Number), n]), b: t };
}
