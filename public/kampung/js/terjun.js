// Air terjun dan kolamnya: tirai air berserat yang bergerak turun, tepi tipis, dan kolam yang ikut memantulkan langit.
import * as T from '../vendor/three.js';
import { bahanAir, rangkai } from './bahan.js';
const bahan = rangkai(new T.MeshStandardMaterial({ color: '#f2f8fa', roughness: .55, transparent: true, depthWrite: false, side: T.DoubleSide }), 'terjun');
/* P(x, y, z) mengubah letak model menjadi letak dunia; o = {z: kaki tebing, tinggi, lebar, kz: tengah kolam, r: jari-jari kolam} */
export function airTerjun(grup, P, o, skala = 1) {
  const v = [], uv = [], tp = [], ix = []; let n = 0;
  for (const [lb, maju, geser] of [[1, 0, 0], [.62, .5, .35], [.3, .8, -.8]]) { const nx = 10, ny = 26;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = j / ny, u = i / nx * 2 - 1, w = o.lebar / 2 * lb * (.72 + t * .5 + Math.sin(t * 9 + lb * 5) * .05), d = Math.pow(t, .55) * 2.6 + maju * Math.min(1, t * 6), x = u * w + geser * t, y = o.tinggi * (1 - Math.pow(t, 1.25)) + .1; v.push(...P(x + (1 - u * u) * .1, y, o.z + d - u * u * .7)); uv.push(x * skala, (o.tinggi - y) * skala + lb * 37); tp.push(u, t); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = n + j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } n += (nx + 1) * (ny + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aTp', new T.Float32BufferAttribute(tp, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, bahan); m.renderOrder = 3; grup.add(m);
  const kv = [...P(0, .2, o.kz)], ki = [], kn = 40; for (let i = 0; i < kn; i++) { const a = i / kn * 6.2832, r = o.r * (1 + Math.sin(a * 3 + 1) * .05 + Math.sin(a * 5) * .03); kv.push(...P(Math.sin(a) * r, .2, o.kz + Math.cos(a) * r * .95)); ki.push(0, i + 1, (i + 1) % kn + 1); } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(kv, 3)); h.setIndex(ki); h.computeVertexNormals(); const nr = h.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
  const a = new T.Mesh(h, bahanAir('#3d6f66', { transparent: true, opacity: .88, side: T.DoubleSide })); a.receiveShadow = true; grup.add(a); return a;
}
/* kabut air dan asap kawah: gumpalan lembut, bukan bola */
let kabutTeks = null; export function gumpal() {
  if (!kabutTeks) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.45, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); kabutTeks = new T.CanvasTexture(c); }
  const m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshLambertMaterial({ map: kabutTeks, color: '#f4f6f5', transparent: true, opacity: .3, depthWrite: false })); m.renderOrder = 4;
  m.onBeforeRender = (R, S, kam) => { m.quaternion.copy(kam.quaternion); m.updateMatrixWorld(); }; return m;
}
