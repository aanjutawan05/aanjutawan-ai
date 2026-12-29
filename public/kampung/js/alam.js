// Alam asli satu petak desa: tutupan lahan dari citra satelit, sungai dan kolam dari peta, tinggi tanah, dan bukit di cakrawala.
// Data dari server (kampung-alam.js). Bila belum ada, desa memakai alam perkiraan menurut provinsinya.
import * as T from '../vendor/three.js';
import { rangkai } from './bahan.js';
import { SEL, TG, PETA_S } from './denah.js';
const NS = 46, NJ = 30, SJ = 60, bagi = (s, h) => { let n = 0; for (const c of s) if (h.includes(c)) n++; return n / s.length; };
/* warna tanah tiap tutupan lahan, dan seberapa banyak tanahnya terlihat */
const TANAH = { 1: ['#54843f', .22], 2: ['#7c9a50', .2], 3: ['#8bb556', .1], 4: ['#92b253', .28], 5: ['#8fab66', .3], 6: ['#b39a6c', .8], 7: ['#e8eef2', 0], 8: ['#7a6d4c', .7], 9: ['#6d8c4c', .45], 0: ['#6f6b48', .75], a: ['#6f9a48', .3], b: ['#f0dba6', .9] };
const KERING = { 1: '#7d8a48', 2: '#b0a45c', 3: '#ccb768', 4: '#bfae62', 5: '#b8a86c' };
export const NAMA_LAHAN = { 1: 'hutan atau kebun pohon', 2: 'semak', 3: 'padang rumput', 4: 'sawah atau ladang', 5: 'permukiman', 6: 'tanah terbuka', 7: 'es', 8: 'perairan', 9: 'rawa', 0: 'hutan bakau', a: 'perkebunan', b: 'pantai' };
/* jenis pohon yang tumbuh di tiap tutupan lahan, menurut provinsi, ketinggian, dan jarak laut */
export const jenisPohon = (kp, mdpl, ls, kering) => h => { const tinggiG = mdpl > 900, sawit = ['11', '12', '14', '15', '16', '17', '18', '19', '61', '62', '63', '64', '65', '76'].includes(kp) && mdpl < 500; if (h === '0') return ['bakau']; if (h === 'a') return sawit ? ['sawit'] : tinggiG ? ['rindang', 'pisang'] : ['rindang', 'kelapa']; if (h === 'b') return ['kelapa']; if (h === '9') return kp[0] === '9' ? ['sagu'] : ['rindang', 'bambu']; if (h === '5') return tinggiG ? ['rindang', 'pinus', 'pisang'] : ls < 3000 ? ['kelapa', 'rindang', 'pisang'] : ['rindang', 'pisang', 'kelapa', 'rindang']; if (h === '1') return tinggiG ? ['pinus', 'pinus', 'rindang', 'bambu'] : kering ? ['lontar', 'rindang', 'rindang'] : ls < 1200 ? ['kelapa', 'rindang', 'rindang'] : ['rindang', 'rindang', 'rindang', 'bambu', 'pisang']; if (kering) return ['lontar', 'rindang']; return tinggiG ? ['pinus', 'rindang', 'pisang'] : ['rindang', 'pisang', 'kelapa', 'bambu']; };
/* pasang alam asli pada desa l. dari = arah datangnya bila l adalah desa sebelah */
export function terapkanAlam(l, m, dari) {
  if (!m?.l || l.medan) return l; const kp = l.kp, nusra = kp === '53' || kp === '52', dekat = m.l, luas = m.j, darat = 1 - bagi(dekat, '8') || 1, b = h => bagi(dekat, h) / darat;
  const kelas = (x, z) => { const i = Math.round(x / 10 + (NS - 1) / 2), j = Math.round((z - TG) / 10 + (NS - 1) / 2); return dekat[Math.max(0, Math.min(NS - 1, j)) * NS + Math.max(0, Math.min(NS - 1, i))]; };
  const sel = (x, z) => [Math.max(0, Math.min(NJ - 1.001, x / SJ + (NJ - 1) / 2)), Math.max(0, Math.min(NJ - 1.001, (z - TG) / SJ + (NJ - 1) / 2))], jauh = (x, z) => { const [i, j] = sel(x, z); return luas[Math.round(j) * NJ + Math.round(i)]; }, tinggi = (x, z) => { const [x0, z0] = sel(x, z), i = Math.floor(x0), j = Math.floor(z0), a = x0 - i, c = z0 - j, t = m.t; return (t[j * NJ + i] * (1 - a) + t[j * NJ + i + 1] * a) * (1 - c) + (t[(j + 1) * NJ + i] * (1 - a) + t[(j + 1) * NJ + i + 1] * a) * c; };
  // desa pesisir hanya bila lautnya memang dekat
  if (!l.bg && dari !== 'u') l.pesisir = l.pesisir ? m.ls < 2500 : m.ls < 500;
  const kering = nusra && b('1') < .6; l.alam = l.pesisir ? 'pesisir' : b('5') > .6 && bagi(luas, '5') > .45 ? 'kota' : m.h > 700 ? 'pegunungan' : kering && b('236') > .2 ? 'sabana' : b('109a') > .45 ? 'sungai' : 'persawahan';
  const pohonLahan = jenisPohon(kp, m.h, m.ls, kering);
  const warna = {}; for (const h in TANAH) { const c = new T.Color(kering && KERING[h] || TANAH[h][0]); if (m.h > 900 && '1235'.includes(h)) c.lerp(new T.Color('#4c8a44'), .3); warna[h] = [c, TANAH[h][1]]; }
  const urut = Object.keys(NAMA_LAHAN).map(h => [bagi(dekat, h), h]).sort((a, c) => c[0] - a[0]).filter(q => q[0] > .08).slice(0, 3);
  l.medan = { m, kelas, jauh, tinggi, warna, kering, pohonLahan, rapat: { 1: .95, 2: .16, 3: .05, 4: .025, 5: .2, 6: .02, 7: 0, 8: 0, 9: .3, 0: 1, a: .9, b: .06 }, mdpl: m.h, ket: urut.map(q => NAMA_LAHAN[q[1]]).join(', '), airSungai: m.h > 600 ? '#3d7470' : '#5f6a48', air: airAsli(m) };
  return l;
}
/* titik (x, z) di petak termasuk air? sungai lebar, kolam, danau, dan laut */
function airAsli(m) {
  const w = 200, G = w * 2 + 1, a = new Uint8Array(G * G); let ada = 0; const isi = (x, z) => { if (z <= PETA_S + 1 && x >= -w && x <= w && z >= -w) { const k = (z + w) * G + x + w; if (!a[k]) { a[k] = 1; ada++; } } };
  for (const g of m.a || []) { let z0 = 1e9, z1 = -1e9; for (const r of g) for (let i = 1; i < r.length; i += 2) { z0 = Math.min(z0, r[i] + TG); z1 = Math.max(z1, r[i] + TG); } for (let z = Math.max(-w, Math.ceil(z0)); z <= Math.min(PETA_S + 1, z1); z++) { const p = []; for (const r of g) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const p1 = r[i + 1] + TG, p2 = r[j + 1] + TG; if (p1 > z !== p2 > z) p.push(r[i] + (z - p1) / (p2 - p1) * (r[j] - r[i])); } p.sort((q, e) => q - e); for (let k = 0; k + 1 < p.length; k += 2) for (let x = Math.max(-w, Math.ceil(p[k])); x <= Math.min(w, p[k + 1]); x++) isi(x, z); } }
  const parit = []; for (const [h, t] of m.g || []) { const p = []; for (let i = 0; i < t.length; i += 2) p.push([t[i], t[i + 1] + TG]); if (h < 3) { parit.push([h, p]); continue; } for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(l)); for (let e = 0; e <= n; e++) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * e / n, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * e / n; if (Math.abs(x) > w + 9 || Math.abs(z) > w + 9) continue; for (let c = -h | 0; c <= h; c++) for (let d = -h | 0; d <= h; d++) if (c * c + d * d <= h * h) isi(Math.round(x + c), Math.round(z + d)); } } }
  // perairan yang terlihat dari satelit tetapi belum digambar di peta, tepinya dibulatkan
  if (m.l.includes('8')) { const s = (i, j) => m.l[Math.max(0, Math.min(NS - 1, j)) * NS + Math.max(0, Math.min(NS - 1, i))] === '8' ? 1 : 0; for (let z = -w; z <= PETA_S + 1; z++) for (let x = -w; x <= w; x++) { const X = x / 10 + (NS - 1) / 2, Z = (z - TG) / 10 + (NS - 1) / 2, i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j; if ((s(i, j) * (1 - u) + s(i + 1, j) * u) * (1 - v) + (s(i, j + 1) * (1 - u) + s(i + 1, j + 1) * u) * v > .5) isi(x, z); } }
  return { a, G, ada, parit };
}
/* bukit dan gunung asli di cakrawala: sudut pandangnya sama dengan yang terlihat dari desa itu */
export function cakrawala(l) {
  const { m, tinggi } = l.medan, R = 640, n = 240, P = [], C = [], I = [], dekat = new T.Color(l.medan.kering ? '#9a9258' : '#567f52'), jauh = new T.Color('#9db3c4'), k = new T.Color(); let ada = 0;
  const sudut = i => { const a = i / n * Math.PI * 2, f = i / n * 120, p = Math.floor(f) % 120, q = (p + 1) % 120, t = f - Math.floor(f); let u = (m.u[p] * (1 - t) + m.u[q] * t) / 1000, km = m.uk[p] * (1 - t) + m.uk[q] * t; for (const d of [480, 620, 760]) { const v = (tinggi(Math.sin(a) * d, -Math.cos(a) * d + TG) - 2) / d; if (v > u) { u = v; km = .7; } } return [a, u, km]; };
  for (let i = 0; i <= n; i++) { const [a, u, km] = sudut(i % n), s = Math.sin(a), c = -Math.cos(a), y = u * R; if (y > 6) ada++; for (const [f, r] of [[-1, 0], [.35, .1], [.7, .3], [1, .5]]) { const h = f < 0 ? -10 : y * f, e = R - 60 + r * 120; P.push(s * e, h, c * e); k.copy(dekat).lerp(jauh, Math.min(.92, .12 + km / 22)).offsetHSL(0, 0, (f < 0 ? -.03 : f * .035) + Math.sin(i * 2.3 + f * 7) * .008); C.push(k.r, k.g, k.b); } }
  if (!ada) return null; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const h = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })); h.frustumCulled = false; return h;
}
export const tinggiUfuk = (l, arah) => { const f = ((arah / (Math.PI * 2) * 120) % 120 + 120) % 120; return l.medan.m.u[Math.round(f) % 120] / 1000 * 640; };
/* kotak-kotak penghalang supaya pemain tidak berjalan di air */
export function kotakAir(ada) { const s = 2, n = 200, pakai = new Uint8Array(n * n), h = [], w = (i, j) => i < n && j < n && !pakai[j * n + i] && ada(i * s - 199, j * s - 199); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!w(i, j)) continue; let a = 1; while (w(i + a, j)) a++; let b = 1; for (; ; b++) { let k = 0; while (k < a && w(i + k, j + b)) k++; if (k < a) break; } for (let q = 0; q < b; q++) for (let p = 0; p < a; p++) pakai[(j + q) * n + i + p] = 1; h.push({ x: i * s - 200 + a * s / 2, z: j * s - 200 + b * s / 2, hw: a * s / 2, hd: b * s / 2, h: -1, air: 1 }); } return h; }
