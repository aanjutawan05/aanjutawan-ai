import test from 'node:test';
import assert from 'node:assert/strict';
import { ALAT, BARIS, KIT } from '../public/suara.js';
import { AKOR, BAWAAN, LOOP, PAKET, TANGGA, buatProyek } from '../public/pola.js';
import { DRUM_BARU, EFEK_SUARA, KELOMPOK_ALAT, buatEfek } from '../public/aset.js';
import { dbBaru, lengkapi } from '../public/logika.js';
import { PRESET } from '../public/efek.js';
test('loop: nama unik, alat dikenal, pola pas satu bar, nada di tangga nada lagu', () => {
  assert.equal(new Set(LOOP.map(l => l.nama)).size, LOOP.length); assert.ok(LOOP.length > 100, LOOP.length);
  for (const [n, , pola] of DRUM_BARU) { const p = Object.values(pola).map(s => s.replace(/ /g, '').length); assert.ok(p.every(x => x === p[0] && x % 16 === 0), n + ' ' + p); }
  for (const l of LOOP) { assert.ok((l.type === 'drum' ? KIT : ALAT)[l.inst], l.nama); if (l.type === 'synth') for (const scale of ['mayor', 'minor']) for (const key of [0, 7, 11]) for (const prog of Object.keys(AKOR)) { const p = buatProyek('x', { key, scale }), c = l.buat(p, 0, prog); for (const n of c.notes) { assert.ok(TANGGA[scale].includes((n.n - key + 120) % 12), `${l.nama} ${n.n} ${scale} ${key} ${prog}`); assert.ok(n.n >= 24 && n.n <= 108 && n.t >= 0 && n.t < 16 && n.d > 0, `${l.nama} ${n.n}`); if (l.inst.startsWith('bass')) assert.ok(n.n <= 62, `${l.nama} ${n.n}`); } } }
});
test('paket, lagu bawaan, kit, dan kelompok lengkap', () => {
  for (const p of PAKET) { assert.equal(p.isi.length, 8, p.nama); assert.ok(AKOR[p.prog]); for (const n of p.isi) assert.ok(LOOP.some(l => l.nama === n), `${p.nama}: ${n}`); } for (const k in BAWAAN) assert.ok(BAWAAN[k]().tracks.length > 2, k);
  for (const k in KIT) if (k !== 'sampler') { assert.equal(KIT[k].baris.length, 8); for (const b of BARIS) assert.ok(KIT[k].isi[b], k + b); } assert.deepEqual(Object.values(KELOMPOK_ALAT).flat().sort(), Object.keys(ALAT).sort()); { const n = PRESET.flatMap(p => p[1].map(x => x[0])); assert.ok(n.length >= 50); assert.equal(new Set(n).size, n.length); }
});
test('efek suara: terdengar, tidak pecah, tanpa nilai rusak', () => { for (const k in EFEK_SUARA) { const y = buatEfek(k); let m = 0, e = 0; for (const v of y) { assert.ok(Number.isFinite(v), k); m = Math.max(m, Math.abs(v)); e += v * v; } assert.ok(m <= .71 && m > .3, `${k} ${m}`); assert.ok(Math.sqrt(e / y.length) > .008, `${k} pelan ${Math.sqrt(e / y.length)}`); } });
test('lagu bawaan baru masuk ke data lama sekali saja, yang dihapus tidak kembali', () => { const d = dbBaru(), n = d.posts.length; d.posts = d.posts.slice(0, 5).filter(p => p.id !== 'bawaan-trap'); delete d.bawaan; lengkapi(d); assert.equal(d.posts.length, n - 1); d.posts = d.posts.filter(p => p.id !== 'bawaan-disko'); lengkapi(d); assert.equal(d.posts.length, n - 2); });
