// Tabrakan: lingkaran {rr}, kotak {hw,hd}, atau denah bersudut banyak {pg} yang mengikuti garis tepi bangunan aslinya.
// Titik denah berurutan [x, z, ...]. hw dan hd pada denah hanya batas luarnya.
export const didalam = (pg, x, z) => { let k = false; for (let i = 0, j = pg.length - 2; i < pg.length; j = i, i += 2) { const a = pg[i + 1], b = pg[j + 1]; if (a > z !== b > z && x < (pg[j] - pg[i]) * (z - a) / (b - a) + pg[i]) k = !k; } return k; };
/* titik terdekat di tepi denah: [jarak, x, z] */
export function tepiDekat(pg, x, z) { let d0 = 1e9, X = x, Z = z; for (let i = 0, j = pg.length - 2; i < pg.length; j = i, i += 2) { const dx = pg[i] - pg[j], dz = pg[i + 1] - pg[j + 1], l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - pg[j]) * dx + (z - pg[j + 1]) * dz) / l)), a = pg[j] + dx * t, b = pg[j + 1] + dz * t, d = (x - a) ** 2 + (z - b) ** 2; if (d < d0) { d0 = d; X = a; Z = b; } } return [Math.sqrt(d0), X, Z]; }
/* apakah titik berjari-jari r menyentuh k */
export function kena(k, x, z, r = 0) { if (k.rr) return Math.hypot(k.x - x, k.z - z) < k.rr + r; if (Math.abs(k.x - x) >= k.hw + r || Math.abs(k.z - z) >= k.hd + r) return false; return !k.pg || didalam(k.pg, x, z) || (r > 0 && tepiDekat(k.pg, x, z)[0] < r); }
/* dorong p keluar dari k; mengembalikan arah dorongan [nx, nz] atau null */
export function dorong(k, p, r) {
  const dx = p.x - k.x, dz = p.z - k.z; if (k.rr) { const d = Math.hypot(dx, dz), m = k.rr + r; if (d >= m || d < .001) return null; p.x = k.x + dx / d * m; p.z = k.z + dz / d * m; return [dx / d, dz / d]; }
  const ox = k.hw + r - Math.abs(dx), oz = k.hd + r - Math.abs(dz); if (ox <= 0 || oz <= 0) return null;
  if (k.pg) { const di = didalam(k.pg, p.x, p.z), [d, x, z] = tepiDekat(k.pg, p.x, p.z); if (!di && d >= r) return null; let nx = p.x - x, nz = p.z - z; const l = Math.hypot(nx, nz); if (l < 1e-4) return null; const s = (di ? -1 : 1) / l; nx *= s; nz *= s; p.x = x + nx * r; p.z = z + nz * r; return [nx, nz]; }
  if (ox < oz) { const s = Math.sign(dx || 1); p.x += s * ox; return [s, 0]; } const s = Math.sign(dz || 1); p.z += s * oz; return [0, s];
}
