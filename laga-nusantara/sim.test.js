// Jalankan: node --test laga-nusantara/
const test = require('node:test'), assert = require('node:assert');
const { create, HEROES, MAP } = require('./sim.js');
const ids = Object.keys(HEROES), shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const play = (level = 1, max = 1800) => {
  const o = shuffle(ids), S = create({ teams: [o.slice(0, 3), o.slice(3)], level }); S.me.bot = true;
  while (!S.over && S.t < max) { S.step(1 / 20); S.ev.length = 0; for (const u of S.units) assert(Number.isFinite(u.x + u.z + u.hp), u.type + ' ' + u.kind); }
  return S;
};
test('pertandingan bot selesai dan tidak ada angka rusak', () => {
  const runs = Array.from({ length: 4 }, () => play());
  for (const S of runs) assert(S.over, 'tidak selesai dalam 30 menit');
  if (process.env.LOG) { const w = {}; for (const S of runs) { console.log((S.t / 60).toFixed(1), 'menit', S.over.win, S.kills.join('-'), 'lv', S.heroes.map(h => h.level).join()); S.heroes.forEach(h => { const r = w[h.kind] ||= [0, 0, 0, 0]; r[0]++; r[1] += h.team === S.over.win; r[2] += h.k; r[3] += h.d; }); } console.table(w); }
});
for (const id of ids) test('semua jurus jalan: ' + id, () => {
  const o = ids.filter(i => i !== id), S = create({ teams: [[id, o[0], o[1]], o.slice(2)], level: 1 }), me = S.me, foe = S.heroes[3];
  S.heroes.forEach(h => { if (h !== me) h.bot = false; if (h !== me && h !== foe) h.z = 20; });
  me.level = 4;
  for (let i = 0; i < 3; i++) {
    me.x = 0; me.z = 0; foe.x = 2.2; foe.z = 0; foe.hp = foe.maxHp; foe.stunT = 0;
    const hp = foe.hp; assert(S.cast(me, i, 1, 0, 2.2), 'jurus ' + i + ' gagal'); assert(!S.cast(me, i, 1, 0), 'jeda jurus tidak berlaku');
    for (let k = 0; k < 45; k++) S.step(1 / 30);
    if (!['Salawaku', 'Langkah Ayam Jantan'].includes(me.def.skills[i].name)) assert(foe.hp < hp - 20, me.def.skills[i].name + ' tidak melukai');
  }
});
test('inti tidak bisa diserang sebelum turret hancur', () => {
  const S = create({ teams: [ids.slice(0, 3), ids.slice(3)] }), core = S.units.find(u => u.type === 'core' && u.team === 1);
  assert.equal(S.dmg(S.me, core, 9999, 'attack'), 0); assert.equal(core.hp, core.maxHp);
});
test('sembunyi di semak', () => {
  const S = create({ teams: [ids.slice(0, 3), ids.slice(3)] }), f = S.heroes[3], b = MAP.bushes[0]; f.x = b.x; f.z = b.z; f.bush = 0;
  assert(!S.seen(f, 0)); S.me.x = b.x + 1; S.me.z = b.z; S.me.bush = 0; assert(S.seen(f, 0));
});
