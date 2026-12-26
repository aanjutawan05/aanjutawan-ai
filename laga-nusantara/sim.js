// Laga Nusantara: aturan permainan. Tidak menyentuh grafis, jadi bisa diuji di Node.
(root => {
  'use strict';
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* ---------- Peta ---------- */
  const MAP = { hx: 66, hz: 23, fountain: 60, core: 50, turretX: [17, 35], obstacles: [], bushes: [] };
  for (const s of [1, -1]) {
    for (const [a, b] of [[8, 17], [25, 42]])
      for (let x = a; x <= b; x += 3) for (const k of [1, -1]) MAP.obstacles.push({ x: x * k, z: s * 10.6, r: 1.7 });
    for (const x of [-12, 12, -30, 30]) MAP.bushes.push({ x, z: s * 7.4, r: 2.7 });
    MAP.bushes.push({ x: 0, z: s * 10.5, r: 2.7 });
  }

  /* ---------- Pahlawan ---------- */
  // dmg skill = base + perLv*level + ratio * (atk atau power)
  const D = (b, l, k, r) => h => b + l * h.level + r * h[k];
  const HEROES = {
    gajahmada: {
      name: 'Gajah Mada', role: 'Tank', diff: 'Mudah', bio: 'Mahapatih Majapahit pada abad ke-14, pengucap Sumpah Palapa.',
      hp: 1450, atk: 54, power: 0, armor: 38, range: 2.4, as: .85, spd: 6, gHp: 190, gAtk: 6, build: ['perisai', 'sepatu', 'jubah', 'kalung', 'keris', 'mahkota'],
      skills: [
        { name: 'Hentak Gada', desc: 'Menghantam tanah di sekeliling, melukai dan memperlambat musuh.', cd: 6, aim: 'self', range: 4.4,
          cast(S, h) { S.zone({ src: h, x: h.x, z: h.z, r: 4.4, dmg: D(90, 20, 'atk', .7)(h), slow: 1.6, look: 'quake' }); } },
        { name: 'Terjang Bhayangkara', desc: 'Menerjang ke depan. Musuh pertama yang kena jadi pusing.', cd: 11, aim: 'dir', range: 8.5, width: 1.5,
          cast(S, h, x, z) { S.dash(h, x, z, 8.5, 22, { dmg: D(90, 22, 'atk', .6)(h), stun: 1.1, stop: true, w: 1.8 }); } },
        { name: 'Sumpah Palapa', desc: 'Ikrar yang mengguncang: perisai tebal, dan semua musuh di sekitar pusing.', cd: 42, aim: 'self', range: 6.5,
          cast(S, h) { S.shield(h, 350 + h.maxHp * .16, 6); S.zone({ src: h, x: h.x, z: h.z, r: 6.5, delay: .35, dmg: D(130, 26, 'atk', .7)(h), stun: 1.4, look: 'palapa' }); } }
      ]
    },
    diponegoro: {
      name: 'Diponegoro', role: 'Petarung', diff: 'Sedang', bio: 'Pangeran Yogyakarta, pemimpin Perang Jawa 1825–1830.',
      hp: 1340, atk: 80, power: 0, armor: 34, range: 2.4, as: 1, spd: 6.3, gHp: 150, gAtk: 9, build: ['keris', 'sepatu', 'kalung', 'perisai', 'busur', 'mahkota'],
      skills: [
        { name: 'Tebasan Keris', desc: 'Gelombang tebasan lebar yang menembus musuh.', cd: 5, aim: 'dir', range: 6.5, width: 3.4,
          cast(S, h, x, z) { S.proj({ src: h, dx: x, dz: z, spd: 26, range: 6.5, w: 1.7, pierce: true, dmg: D(105, 26, 'atk', 1)(h), look: 'slash' }); } },
        { name: 'Derap Kuda', desc: 'Memacu kuda menembus barisan, lalu berlari lebih cepat.', cd: 11, aim: 'dir', range: 9.5, width: 1.6,
          cast(S, h, x, z) { h.hasteT = 2.5; S.dash(h, x, z, 9.5, 21, { dmg: D(85, 20, 'atk', .7)(h), slow: 1, w: 1.8, look: 'horse' }); } },
        { name: 'Perang Jawa', desc: 'Selama 5 detik membakar musuh di sekitar dan memulihkan diri.', cd: 36, aim: 'self', range: 5,
          cast(S, h) { S.zone({ src: h, follow: h, r: 5, dur: 5, tick: .5, dmg: D(38, 10, 'atk', .3)(h), heal: .45, look: 'fire' }); } }
      ]
    },
    malahayati: {
      name: 'Malahayati', role: 'Mage', diff: 'Sedang', bio: 'Laksamana Kesultanan Aceh, pemimpin pasukan Inong Balee.',
      hp: 900, atk: 48, power: 40, armor: 18, range: 7.6, as: .85, spd: 6, gHp: 105, gAtk: 4, gPow: 11, build: ['mustika', 'sepatu', 'jubah', 'mustika', 'mahkota', 'kalung'],
      skills: [
        { name: 'Ombak Aceh', desc: 'Mengirim ombak yang menembus semua musuh di jalurnya.', cd: 4.5, aim: 'dir', range: 11.5, width: 2.4,
          cast(S, h, x, z) { S.proj({ src: h, dx: x, dz: z, spd: 19, range: 11.5, w: 1.3, pierce: true, slow: .8, dmg: D(100, 22, 'power', .65)(h), look: 'wave' }); } },
        { name: 'Meriam Armada', desc: 'Memanggil tembakan meriam kapal. Musuh di area ledakan pusing.', cd: 10, aim: 'point', range: 10, radius: 3,
          cast(S, h, x, z, d) { S.zone({ src: h, x: h.x + x * d, z: h.z + z * d, r: 3, delay: .65, dmg: D(125, 26, 'power', .75)(h), stun: 1, look: 'cannon' }); } },
        { name: 'Gelombang Inong Balee', desc: 'Gelombang raksasa yang menghempas dan memperlambat musuh.', cd: 34, aim: 'dir', range: 18, width: 8,
          cast(S, h, x, z) { S.proj({ src: h, dx: x, dz: z, spd: 16, range: 18, w: 4, pierce: true, slow: 2.2, push: 3.5, dmg: D(210, 40, 'power', 1.1)(h), look: 'tsunami' }); } }
      ]
    },
    cutnyakdien: {
      name: 'Cut Nyak Dien', role: 'Assassin', diff: 'Sulit', bio: 'Pemimpin gerilya rakyat Aceh dalam Perang Aceh.',
      hp: 1360, atk: 95, power: 0, armor: 32, range: 2.4, as: 1.2, spd: 6.7, gHp: 145, gAtk: 11, build: ['keris', 'sepatu', 'keris', 'kalung', 'busur', 'mahkota'],
      skills: [
        { name: 'Kelebat Rencong', desc: 'Melesat menembus musuh sambil menebas.', cd: 6, aim: 'dir', range: 7.5, width: 1.5,
          cast(S, h, x, z) { S.dash(h, x, z, 7.5, 28, { dmg: D(95, 24, 'atk', .9)(h), w: 1.7 }); } },
        { name: 'Kipas Rencong', desc: 'Melempar lima rencong yang menyebar dan memperlambat.', cd: 7, aim: 'dir', range: 7.5, width: 3,
          cast(S, h, x, z) { const a = Math.atan2(z, x); for (let i = -2; i <= 2; i++) S.proj({ src: h, dx: Math.cos(a + i * .16), dz: Math.sin(a + i * .16), spd: 24, range: 7.5, w: .6, slow: 1.2, dmg: D(48, 11, 'atk', .4)(h), look: 'dagger' }); } },
        { name: 'Gerilya', desc: 'Muncul di balik pahlawan musuh dan menyerang. Makin sakit jika darahnya sedikit. Jika menumbangkan, semua jurus siap lagi.', cd: 30, aim: 'target', range: 10,
          ok: (S, h) => !!S.weakHero(h, 10),
          cast(S, h) {
            const t = S.weakHero(h, 10), a = Math.atan2(t.z - h.z, t.x - h.x);
            S.fx('blink', { x: h.x, z: h.z }); h.x = t.x + Math.cos(a) * 1.6; h.z = t.z + Math.sin(a) * 1.6; h.face = a + Math.PI; h.tgt = t;
            S.fx('blink', { x: h.x, z: h.z });
            S.dmg(h, t, D(190, 40, 'atk', 1.1)(h) * (1 + .7 * (1 - t.hp / t.maxHp)), 'skill');
            if (t.dead) h.cds = [0, 0, 0];
          } }
      ]
    },
    hasanuddin: {
      name: 'Sultan Hasanuddin', role: 'Penembak', diff: 'Mudah', bio: 'Sultan Gowa berjuluk Ayam Jantan dari Timur.',
      hp: 970, atk: 80, power: 0, armor: 19, range: 8.4, as: 1.05, spd: 6.1, gHp: 118, gAtk: 11, build: ['busur', 'sepatu', 'keris', 'kalung', 'keris', 'mahkota'],
      skills: [
        { name: 'Peluru Tembus', desc: 'Tembakan jauh yang menembus semua musuh di garis lurus.', cd: 6, aim: 'dir', range: 14, width: 1.2,
          cast(S, h, x, z) { S.proj({ src: h, dx: x, dz: z, spd: 38, range: 14, w: .75, pierce: true, dmg: D(105, 25, 'atk', 1)(h), look: 'bullet' }); } },
        { name: 'Langkah Ayam Jantan', desc: 'Melompat singkat, lalu menembak jauh lebih cepat selama 4 detik.', cd: 11, aim: 'dir', range: 5.5, width: 1.2,
          cast(S, h, x, z) { h.rageT = 4; S.dash(h, x, z, 5.5, 20, { w: 0 }); } },
        { name: 'Benteng Somba Opu', desc: 'Menghujani area dengan peluru dari benteng dan memperlambat musuh.', cd: 34, aim: 'point', range: 12, radius: 4.6,
          cast(S, h, x, z, d) { S.zone({ src: h, x: h.x + x * d, z: h.z + z * d, r: 4.6, delay: .3, dur: 3.6, tick: .4, slow: .6, dmg: D(48, 11, 'atk', .38)(h), look: 'barrage' }); } }
      ]
    },
    pattimura: {
      name: 'Pattimura', role: 'Petarung', diff: 'Mudah', bio: 'Pemimpin perlawanan Maluku 1817 yang merebut Benteng Duurstede.',
      hp: 1420, atk: 82, power: 0, armor: 38, range: 2.5, as: .95, spd: 6.1, gHp: 150, gAtk: 7, build: ['keris', 'sepatu', 'perisai', 'kalung', 'jubah', 'mahkota'],
      skills: [
        { name: 'Lempar Parang', desc: 'Melempar parang. Musuh pertama yang kena sangat melambat.', cd: 7, aim: 'dir', range: 9, width: 1.4,
          cast(S, h, x, z) { S.proj({ src: h, dx: x, dz: z, spd: 23, range: 9, w: .9, slow: 2, dmg: D(140, 30, 'atk', 1)(h), look: 'parang' }); } },
        { name: 'Salawaku', desc: 'Mengangkat perisai salawaku: menahan luka dan bergerak lebih cepat.', cd: 12, aim: 'self', range: 0,
          cast(S, h) { S.shield(h, 150 + 30 * h.level + h.maxHp * .08, 4); h.hasteT = 3; } },
        { name: 'Kapitan Maluku', desc: 'Melompat ke area dan menghantam. Musuh di sekitar pusing.', cd: 34, aim: 'point', range: 10, radius: 4.2,
          cast(S, h, x, z, d) { S.dash(h, x, z, Math.max(d, .5), 19, { w: 0, leap: true, end: () => S.zone({ src: h, x: h.x, z: h.z, r: 4.2, dmg: D(230, 46, 'atk', 1.1)(h), stun: 1.2, look: 'quake' }) }); } }
      ]
    }
  };

  const ITEMS = {
    keris: { name: 'Keris Pusaka', cost: 800, desc: '+45 serangan', atk: 45 },
    busur: { name: 'Mesiu Kilat', cost: 850, desc: '+20 serangan, +35% kecepatan serang', atk: 20, as: .35 },
    mustika: { name: 'Mustika Samudra', cost: 800, desc: '+80 kekuatan jurus', power: 80 },
    perisai: { name: 'Perisai Baja', cost: 750, desc: '+400 darah, +30 pertahanan', hp: 400, armor: 30 },
    sepatu: { name: 'Sepatu Angin', cost: 450, desc: '+1 kecepatan lari', spd: 1 },
    kalung: { name: 'Kalung Naga', cost: 900, desc: '+25 serangan, memulihkan 15% dari luka yang diberikan', atk: 25, vamp: .15 },
    jubah: { name: 'Jubah Sakti', cost: 850, desc: '+300 darah, +30 kekuatan, jeda jurus -20%', hp: 300, power: 30, cdr: .2 },
    mahkota: { name: 'Mahkota Raja', cost: 1600, desc: '+70 serangan, +100 kekuatan, +300 darah', atk: 70, power: 100, hp: 300 }
  };
  const MAXLV = 12, needXp = l => 90 + l * 62, ULT = 4;

  function create(opt) {
    const S = { t: 0, units: [], heroes: [], projs: [], zones: [], ev: [], kills: [0, 0], over: null, wave: 0, waveT: 4, first: false, ids: 0, bot: opt.level ?? 1 };
    S.fx = (k, o) => S.ev.push({ k, ...o });
    const add = u => { Object.assign(u, { id: ++S.ids, dead: false, stunT: 0, slowT: 0, shieldV: 0, shieldT: 0, atkCd: 0, wind: 0, hurtT: 99, mx: 0, mz: 0, tgt: null, vamp: 0 }); u.maxHp = u.hp; u.face ??= u.team ? Math.PI : 0; S.units.push(u); return u; };

    /* bangunan */
    for (const team of [0, 1]) {
      const s = team ? 1 : -1;
      MAP.turretX.forEach((x, i) => add({ type: 'turret', team, x: s * x, z: s * -4.2, r: 1.7, hp: i ? 4400 : 3600, atk: 170 + i * 40, armor: 40, range: 9, as: .9, tier: i, heat: 0 }));
      add({ type: 'core', team, x: s * MAP.core, z: 0, r: 2.8, hp: 6000, atk: 210, armor: 45, range: 8.5, as: .9, tier: 2, heat: 0 });
    }
    /* pahlawan */
    opt.teams.forEach((ids, team) => ids.forEach((id, i) => {
      const d = HEROES[id], s = team ? 1 : -1;
      const h = add({ type: 'hero', team, kind: id, def: d, x: s * (MAP.fountain - 3), z: (i - 1) * 3, r: .8, hp: d.hp, level: 1, xp: 0, gold: 450, total: 450, items: [], cds: [0, 0, 0], k: 0, d: 0, a: 0, dealt: 0, hasteT: 0, rageT: 0, revealT: 0, recall: 0, spell: 0, hits: {}, respawn: 0, slot: i, bot: !(team === 0 && i === 0), think: rnd(0, .3), hold: false, mode: 'jalur' });
      S.heroes.push(h); stats(h); h.hp = h.maxHp;
    }));
    S.me = S.heroes[0];
    const camps = [
      { kind: 'babi', x: -21, z: -16.5, hp: 1100, atk: 55, gold: 130, xp: 110, r: 1.1, every: 60 }, { kind: 'babi', x: 21, z: -16.5, hp: 1100, atk: 55, gold: 130, xp: 110, r: 1.1, every: 60 },
      { kind: 'babi', x: -21, z: 16.5, hp: 1100, atk: 55, gold: 130, xp: 110, r: 1.1, every: 60 }, { kind: 'babi', x: 21, z: 16.5, hp: 1100, atk: 55, gold: 130, xp: 110, r: 1.1, every: 60 },
      { kind: 'naga', x: 0, z: -18, hp: 5200, atk: 150, gold: 260, xp: 260, r: 1.9, every: 130 }
    ].map(c => ({ ...c, at: c.kind === 'naga' ? 75 : 18, u: null }));

    function stats(h) {
      const d = h.def, l = h.level - 1, sum = k => h.items.reduce((s, i) => s + (ITEMS[i][k] || 0), 0), old = h.maxHp;
      h.maxHp = d.hp + d.gHp * l + sum('hp'); if (!h.dead && old) h.hp = clamp(h.hp + h.maxHp - old, 1, h.maxHp);
      h.atk = d.atk + d.gAtk * l + sum('atk'); h.power = d.power + (d.gPow || 0) * l + sum('power'); h.armor = d.armor + 3 * l + sum('armor');
      h.as = d.as * (1 + sum('as') + .025 * l); h.baseSpd = d.spd + Math.min(1.5, sum('spd')); h.range = d.range; h.vamp = sum('vamp'); h.cdr = Math.min(.4, sum('cdr'));
      if (h.buffT > 0) { h.atk *= 1.2; h.power *= 1.2; }
    }
    S.buy = (h, id) => {
      const it = ITEMS[id]; if (!it || h.items.length >= 6 || h.gold < it.cost) return false;
      h.gold -= it.cost; h.items.push(id); stats(h); S.fx('buy', { u: h }); return true;
    };
    S.nextItem = h => { const have = [...h.items]; for (const id of h.def.build) { const i = have.indexOf(id); if (i < 0) return h.items.length < 6 ? id : null; have.splice(i, 1); } return null; };

    /* ---------- dasar tempur ---------- */
    const foe = (a, b) => b.team !== a.team && !b.dead;
    const inBush = u => MAP.bushes.findIndex(b => dist(b, u) < b.r);
    S.seen = (u, team) => {
      if (u.type !== 'hero' || u.team === team || u.bush < 0 || u.bush === undefined || u.revealT > 0) return true;
      return S.units.some(o => o.team === team && !o.dead && o.type !== 'core' && ((o.type === 'hero' && o.bush === u.bush) || dist(o, u) < 3.2));
    };
    const locked = u => (u.type === 'turret' || u.type === 'core') && S.units.some(o => o.team === u.team && !o.dead && o.type === 'turret' && o.tier < u.tier);
    S.locked = locked;
    const canHit = (a, b) => foe(a, b) && !locked(b) && (a.team > 1 || S.seen(b, a.team));
    S.foes = (a, r, f) => S.units.filter(b => canHit(a, b) && dist(a, b) - b.r <= r && (!f || f(b)));
    const nearest = (a, list) => list.reduce((m, b) => !m || dist(a, b) - b.r < dist(a, m) - m.r ? b : m, null);
    S.weakHero = (h, r) => S.foes(h, r, b => b.type === 'hero').sort((a, b) => a.hp - b.hp)[0];

    S.shield = (u, v, t) => { u.shieldV = v; u.shieldT = t; S.fx('shield', { u }); };
    S.dmg = (src, t, v, how) => {
      if (t.dead || S.over || locked(t)) return 0;
      const building = t.type === 'turret' || t.type === 'core';
      if (building) {
        if (how === 'skill') v *= .35;
        if (src.type === 'hero' && !S.units.some(o => o.type === 'minion' && o.team === src.team && !o.dead && dist(o, t) < t.range + 1)) v *= .35;
        if (src.type === 'minion') v *= .8;
        if (S.t < 240) v *= .55; // turret lebih kuat di awal
        if (S.t > 780) v *= 1 + (S.t - 780) / 150; // dan makin rapuh setelah 13 menit, supaya laga pasti selesai
      }
      if (src.type === 'hero' && src.bot && src.team === 1) v *= [.72, 1, 1.12][S.bot];
      v *= 100 / (100 + t.armor);
      if (src.type === 'hero' && t.type === 'minion') v *= 1.15;
      const real = v;
      if (t.shieldV > 0) { const a = Math.min(t.shieldV, v); t.shieldV -= a; v -= a; }
      t.hp -= v; t.hurtT = 0; t.recall = 0;
      if (src.type === 'hero') {
        src.revealT = 1.2;
        if (src.vamp && !building) heal(src, real * src.vamp);
        if (t.type === 'hero') { src.dealt += real; t.hits[src.id] = S.t; src.aggroT = 2.5; }
        if (t.type === 'monster') t.tgt ||= src;
      }
      S.fx('hit', { u: t, src, v: Math.round(real), how });
      if (t.hp <= 0) die(t, src);
      return real;
    };
    const heal = (u, v) => { if (!u.dead) u.hp = Math.min(u.maxHp, u.hp + v); };
    const effect = (t, o) => {
      if (t.dead || t.type === 'turret' || t.type === 'core') return;
      if (o.stun) { t.stunT = Math.max(t.stunT, t.kind === 'naga' ? o.stun * .3 : o.stun); t.recall = 0; t.wind = 0; }
      if (o.slow) t.slowT = Math.max(t.slowT, o.slow);
    };
    S.proj = o => S.projs.push({ x: o.src.x, z: o.src.z, team: o.src.team, id: ++S.ids, went: 0, hit: new Set(), how: 'skill', ...o });
    S.zone = o => { const z = { id: ++S.ids, team: o.src.team, x: o.src.x, z: o.src.z, delay: 0, dur: 0, tick: 1, age: 0, next: 0, ...o }; S.zones.push(z); return z; };
    S.dash = (h, dx, dz, d, spd, o) => { h.dash = { dx, dz, left: d, spd, hit: new Set(), ...o }; h.face = Math.atan2(dz, dx); };

    const xpTo = (h, v) => {
      if (h.level >= MAXLV) return;
      h.xp += v * (1 + .22 * Math.max(0, Math.max(...S.heroes.map(o => o.level)) - h.level)); // yang tertinggal bisa mengejar
      while (h.level < MAXLV && h.xp >= needXp(h.level)) { h.xp -= needXp(h.level); h.level++; stats(h); heal(h, h.maxHp * .12); S.fx('level', { u: h }); }
    };
    const pay = (h, g) => { h.gold += g; h.total += g; if (h === S.me && g > 1) S.fx('gold', { v: Math.round(g) }); };

    function die(u, src) {
      u.dead = true; u.hp = 0; u.dash = null; u.wind = 0; u.shieldV = 0; S.fx('die', { u, src });
      const team = src.team, near = S.heroes.filter(h => h.team === team && !h.dead && dist(h, u) < 15);
      if (u.type === 'minion') {
        const g = u.kind === 'meriam' ? 85 : 42, xp = u.kind === 'meriam' ? 70 : 36;
        if (src.type === 'hero') pay(src, g);
        near.forEach(h => { xpTo(h, xp * (near.length > 1 ? .65 : 1)); if (h !== src) pay(h, g * .35); });
      } else if (u.type === 'monster') {
        u.camp.u = null; u.camp.at = S.t + u.camp.every;
        near.forEach(h => { xpTo(h, u.camp.xp); pay(h, h === src ? u.camp.gold : u.camp.gold * .4); });
        if (u.kind === 'naga') { S.heroes.forEach(h => { if (h.team === team) { h.buffT = 60; stats(h); } }); S.fx('naga', { team, src }); }
        else if (src.type === 'hero') heal(src, src.maxHp * .15);
      } else if (u.type === 'hero') {
        u.d++; u.respawn = 5 + u.level * 1.4 + Math.min(8, S.t / 60); u.recall = 0; u.mx = u.mz = 0;
        let killer = src.type === 'hero' ? src : null;
        if (!killer) { const id = Object.entries(u.hits).filter(([, t]) => S.t - t < 9).sort((a, b) => b[1] - a[1])[0]?.[0]; killer = S.heroes.find(h => h.id == id) || null; }
        S.kills[1 - u.team]++;
        const bounty = Math.max(90, 190 + Math.min(250, (u.spree || 0) * 60) - Math.max(0, (src.level || 1) - u.level) * 25); u.spree = 0;
        if (killer) {
          killer.k++; killer.spree = (killer.spree || 0) + 1; killer.multi = S.t - (killer.lastK ?? -99) < 9 ? killer.multi + 1 : 1; killer.lastK = S.t;
          pay(killer, bounty); xpTo(killer, 50 + u.level * 18);
        }
        S.heroes.forEach(h => { if (h.team !== u.team && h !== killer && (S.t - (u.hits[h.id] ?? -99) < 9)) { h.a++; pay(h, 90); xpTo(h, 45 + u.level * 14); } });
        S.fx('kill', { u, by: killer || src, first: !S.first, multi: killer?.multi || 1, spree: killer?.spree || 0 }); S.first = true; u.hits = {};
      } else if (u.type === 'turret') {
        S.heroes.forEach(h => { if (h.team === team) { pay(h, 160); xpTo(h, 80); } }); S.fx('turret', { u, team });
      } else if (u.type === 'core') { S.over = { win: 1 - u.team }; S.fx('over', S.over); }
    }

    /* ---------- jurus ---------- */
    S.ready = (h, i) => !h.dead && h.stunT <= 0 && !h.dash && h.cds[i] <= 0 && (i < 2 || h.level >= ULT) && !(h.def.skills[i].ok && !h.def.skills[i].ok(S, h));
    S.cast = (h, i, dx, dz, d) => {
      if (S.over || !S.ready(h, i)) return false;
      const s = h.def.skills[i];
      if (dx === undefined) [dx, dz, d] = S.autoAim(h, s);
      const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
      if (s.aim === 'dir' || s.aim === 'point') h.face = Math.atan2(dz, dx);
      h.cds[i] = s.cd * (1 - h.cdr); h.recall = 0; h.revealT = 1.2; h.wind = 0;
      S.fx('cast', { u: h, i }); s.cast(S, h, dx, dz, clamp(d ?? s.range, 0, s.range)); return true;
    };
    S.autoAim = (h, s) => {
      const r = Math.max(s.range, 4) + 1, t = S.weakHero(h, r) || (h.tgt && canHit(h, h.tgt) && h.tgt.type !== 'turret' && h.tgt.type !== 'core' && dist(h, h.tgt) < r ? h.tgt : null) || nearest(h, S.foes(h, r, b => b.type === 'minion' || b.type === 'monster'));
      if (!t) return [Math.cos(h.face), Math.sin(h.face), s.range * .7];
      const lead = s.aim === 'point' ? .3 : dist(h, t) / 26, sp = t.stunT > 0 ? 0 : 5 * lead, m = t.moving ? sp : 0;
      const x = t.x + Math.cos(t.face) * m - h.x, z = t.z + Math.sin(t.face) * m - h.z; return [x, z, Math.hypot(x, z)];
    };
    S.healSpell = h => { if (h.dead || h.spell > 0) return false; h.spell = 45; S.heroes.forEach(o => { if (o.team === h.team && !o.dead && dist(o, h) < 7) { heal(o, o.maxHp * (o === h ? .25 : .12)); o.hasteT = Math.max(o.hasteT, 1.5); S.fx('heal', { u: o }); } }); return true; };
    S.startRecall = h => { if (!h.dead && !h.recall && h.hurtT > 1) h.recall = .001; };

    /* ---------- gerak ---------- */
    function move(u, dx, dz, step) {
      const n = Math.hypot(dx, dz); if (!n) return; u.x += dx / n * step; u.z += dz / n * step;
    }
    function settle(u) {
      const hard = o => { const m = u.r + o.r, dx = u.x - o.x, dz = u.z - o.z, d = Math.hypot(dx, dz); if (d < m) { if (d < .01) { u.z += m; return; } u.x = o.x + dx / d * m; u.z = o.z + dz / d * m; if (Math.abs(dz) < .3) u.z += dz >= 0 ? .06 : -.06; } };
      if (!u.dash?.leap) for (const o of MAP.obstacles) if (Math.abs(o.x - u.x) < 4) hard(o);
      for (const o of S.units) if (!o.dead && (o.type === 'turret' || o.type === 'core')) hard(o);
      u.x = clamp(u.x, -MAP.hx, MAP.hx); u.z = clamp(u.z, -MAP.hz, MAP.hz);
    }
    const speed = u => (u.baseSpd ?? u.spd) * (u.slowT > 0 ? .55 : 1) * (u.hasteT > 0 ? 1.35 : 1);
    function goTo(u, x, z) {
      let dx = x - u.x, dz = z - u.z; const n = Math.hypot(dx, dz); if (n < .3) { u.mx = u.mz = 0; return; }
      dx /= n; dz /= n;
      // belok sedikit bila ada batu atau bangunan tepat di depan
      const all = MAP.obstacles.concat(S.units.filter(o => (o.type === 'turret' || o.type === 'core') && !o.dead));
      for (const o of all) {
        const ox = o.x - u.x, oz = o.z - u.z, f = ox * dx + oz * dz, side = ox * -dz + oz * dx;
        if (f > 0 && f < o.r + u.r + 2 && f < n && Math.abs(side) < o.r + u.r + .1) { const s = side > 0 ? -1 : 1; [dx, dz] = [dx * .35 - dz * s, dz * .35 + dx * s]; break; }
      }
      const m = Math.hypot(dx, dz); u.mx = dx / m; u.mz = dz / m;
    }
    S.goTo = goTo;

    /* ---------- serangan biasa ---------- */
    function tryAttack(u, t, dt) {
      if (!t || !canHit(u, t) || dist(u, t) - t.r > u.range + .15) return false;
      if (!u.dash && !(u.mx || u.mz)) u.face = Math.atan2(t.z - u.z, t.x - u.x);
      if (u.atkCd > 0 || u.stunT > 0 || u.dash) return true;
      u.face = Math.atan2(t.z - u.z, t.x - u.x);
      u.atkCd = 1 / (u.as * (u.rageT > 0 ? 1.7 : 1)); u.wind = .14; u.windT = t; u.recall = 0; S.fx('swing', { u }); return true;
    }
    function strike(u) {
      const t = u.windT; if (!t || t.dead) return; let v = u.atk;
      if (u.kind === 'malahayati') v += u.power * .35;
      if (u.type === 'turret' || u.type === 'core') { v *= 1 + Math.min(4, u.heat) * .35; if (t.type === 'minion') v = t.maxHp * .38 / (100 / (100 + t.armor)); }
      if (u.range > 4) S.proj({ src: u, target: t, spd: u.type === 'hero' ? 24 : 17, range: 40, dmg: v, how: 'attack', look: u.type === 'hero' ? (u.kind === 'malahayati' ? 'orb' : 'shot') : u.type === 'minion' ? 'arrow' : 'bolt' });
      else S.dmg(u, t, v, 'attack');
    }
    S.pick = h => {
      const r = h.range + .1, hero = S.weakHero(h, r); if (hero) return hero;
      const l = S.foes(h, r); if (!l.length) return null;
      const mm = l.filter(b => b.type === 'minion'); if (mm.length) return mm.sort((a, b) => a.hp - b.hp)[0];
      return nearest(h, l);
    };

    /* ---------- otak ---------- */
    function minionAI(u) {
      u.hold = false;
      if (!u.tgt || !canHit(u, u.tgt) || dist(u, u.tgt) > 8.5 || u.reT <= 0) { u.reT = .6; const l = S.foes(u, 7, b => b.team < 2); u.tgt = nearest(u, l.filter(b => b.type !== 'hero')) || nearest(u, l); }
      const t = u.tgt;
      if (t) { if (dist(u, t) - t.r > u.range) goTo(u, t.x, t.z); else u.mx = u.mz = 0; }
      else goTo(u, u.team ? -MAP.core : MAP.core, Math.abs(u.x) > 42 ? 0 : u.lane);
    }
    function monsterAI(u) {
      const c = u.camp, t = u.tgt;
      if (t && (t.dead || dist(t, c) > 9 || !S.seen(t, 9))) u.tgt = null;
      if (u.tgt) { if (dist(u, t) - t.r > u.range) goTo(u, t.x, t.z); else u.mx = u.mz = 0; }
      else { goTo(u, c.x, c.z); if (dist(u, c) < 1) heal(u, u.maxHp * .004); }
    }
    function towerAI(u) {
      const l = S.foes(u, u.range, b => b.team < 2), bully = l.find(b => b.type === 'hero' && b.aggroT > 0 && S.heroes.some(h => h.team === u.team && b.id in h.hits && S.t - h.hits[b.id] < 2 && dist(h, u) < u.range + 3));
      let t = bully || (u.tgt && l.includes(u.tgt) ? u.tgt : null) || nearest(u, l.filter(b => b.type === 'minion')) || nearest(u, l);
      if (t !== u.tgt) { u.heat = 0; if (t === S.me) S.fx('locked', { u }); } u.tgt = t;
    }
    function botAI(h) {
      const s = h.team ? 1 : -1, home = s * MAP.fountain, frac = h.hp / h.maxHp, lvl = h.team ? S.bot : 1;
      const it = S.nextItem(h); if (it) S.buy(h, it);
      const fo = S.foes(h, 13, b => b.type === 'hero'), al = S.heroes.filter(o => o.team === h.team && !o.dead && dist(o, h) < 12);
      const tower = S.units.find(o => (o.type === 'turret' || o.type === 'core') && o.team !== h.team && !o.dead && dist(o, h) < o.range + 2.5);
      const cover = tower && S.units.filter(o => o.type === 'minion' && o.team === h.team && !o.dead && dist(o, tower) < tower.range).length;
      const pow = l => l.reduce((a, o) => a + (o.hp / o.maxHp + .25) * (1 + o.level * .12 + o.items.length * .1), 0);
      const mine = pow(al), theirs = pow(fo);
      h.hold = false; h.tgt = null;
      if (frac < .3 && fo.length && h.spell <= 0 && lvl) S.healSpell(h);
      if (h.mode === 'pulang' ? frac < .85 : frac < (lvl ? .27 : .18)) {
        h.mode = 'pulang'; goTo(h, home, 0);
        if (!fo.length && h.hurtT > 2.5 && Math.abs(h.x - home) > 14) { h.mx = h.mz = 0; S.startRecall(h); }
        if (fo.length && S.ready(h, 1) && Math.random() < .4) { const k = h.def.skills[1]; if (k.aim === 'dir') S.cast(h, 1, s, 0, 9); else S.cast(h, 1); }
        return;
      }
      h.mode = 'jalur'; h.recall = 0;
      if (tower && (!cover || tower.tgt === h) && !(fo[0] && fo.some(f => f.hp < f.maxHp * .15))) { goTo(h, h.x + s * 8, h.z * .5); return; }
      // jurus
      const reach = i => { const k = h.def.skills[i]; return k.aim === 'self' ? (k.range || 5) : k.range; };
      const chance = [.1, .35, .6][lvl];
      if (fo.length && mine >= theirs * .7) for (const i of [2, 0, 1]) if (S.ready(h, i) && Math.random() < chance) {
        const t = S.weakHero(h, reach(i) - .5); if (!t || (i === 2 && t.hp < t.maxHp * .12)) continue;
        if (S.cast(h, i)) return;
      }
      if (!fo.length && S.ready(h, 0) && Math.random() < .25 && S.foes(h, reach(0) - .5, b => b.type !== 'hero' && b.type !== 'turret' && b.type !== 'core').length > 1) { S.cast(h, 0); return; }
      // lawan pahlawan
      const prey = fo.filter(f => !tower || cover > 1 || dist(f, tower) > tower.range).sort((a, b) => a.hp + dist(a, h) * 60 - b.hp - dist(b, h) * 60)[0];
      if (prey && mine >= theirs * (lvl ? .8 : 1) && dist(prey, h) < h.range + 6) {
        h.tgt = prey; const d = dist(prey, h) - prey.r; if (d > h.range) goTo(h, prey.x, prey.z);
        else if (h.range > 4 && d < h.range * .55) goTo(h, h.x * 2 - prey.x, h.z * 2 - prey.z); else h.mx = h.mz = 0;
        return;
      }
      if (fo.length && theirs > mine * 1.25) { goTo(h, h.x + s * 9, h.z * .6); if (dist(nearest(h, fo), h) < h.range) h.tgt = nearest(h, fo); return; }
      // naga dan monster
      const nag = camps[4].u, team = S.heroes.filter(o => o.team === h.team && !o.dead);
      if (nag && !fo.length && team.length === 3 && h.level >= 6 && S.t % 130 > 85 && frac > .6) { h.tgt = dist(h, nag) - nag.r <= h.range ? nag : null; if (!h.tgt) goTo(h, Math.abs(h.x) > 5 && Math.abs(h.z) < 12 ? 0 : nag.x, Math.abs(h.x) > 5 && Math.abs(h.z) < 12 ? -5 : nag.z); else h.mx = h.mz = 0; return; }
      // dorong jalur
      const t = S.pick(h);
      if (t && (t.type !== 'monster' || nag === t)) { h.tgt = t; h.mx = h.mz = 0; return; }
      const front = S.units.filter(o => o.type === 'minion' && o.team === h.team && !o.dead).sort((a, b) => (b.x - a.x) * -s)[0];
      const def = S.units.filter(o => o.type === 'turret' && o.team === h.team && !o.dead).sort((a, b) => a.tier - b.tier)[0];
      const x = front ? front.x + s * (h.range > 4 ? 3 : .5) : def ? def.x : s * MAP.core, z = clamp((front?.lane ?? 0) + (h.slot - 1) * 2.4, -6, 6);
      goTo(h, x, Math.abs(h.z) > 9 && Math.abs(h.x - x) > 3 ? h.z * .3 : z);
    }

    /* ---------- langkah waktu ---------- */
    S.step = dt => {
      if (S.over) return; S.t += dt;
      if ((S.waveT -= dt) <= 0) {
        S.waveT = 24; S.wave++; const g = 1 + S.t / 60 * .16;
        for (const team of [0, 1]) { const s = team ? 1 : -1;
          const list = ['parit', 'parit', 'parit', 'panah']; if (S.wave % 3 === 0) list.push('meriam');
          list.forEach((k, i) => { const far = k !== 'parit', big = k === 'meriam';
            add({ type: 'minion', kind: k, team, x: s * (46 + i * 1.3), z: (i % 3 - 1) * 1.5 + s * -.3, lane: (i % 3 - 1) * 1.5 + s * -.3, r: big ? .75 : .5, hp: (big ? 900 : far ? 300 : 460) * g, atk: (big ? 60 : far ? 32 : 24) * g, armor: big ? 25 : 8, range: far ? 6.2 : 1.3, as: big ? .6 : .9, spd: 3.9, reT: 0 }); }); }
      }
      for (const c of camps) if (!c.u && S.t >= c.at) { const g = 1 + S.t / 60 * .08; c.u = add({ type: 'monster', kind: c.kind, team: 2, camp: c, x: c.x, z: c.z, r: c.r, hp: c.hp * g, atk: c.atk * g, armor: 20, range: c.kind === 'naga' ? 5 : 1.8, as: .8, spd: 4.5, face: c.z > 0 ? -Math.PI / 2 : Math.PI / 2 }); if (c.kind === 'naga') S.fx('nagaUp', {}); }

      for (const u of S.units) {
        if (u.type === 'hero') heroTick(u, dt);
        if (u.dead) continue;
        u.hurtT += dt; u.reT -= dt; if (u.aggroT > 0) u.aggroT -= dt; if (u.atkCd > 0) u.atkCd -= dt; if (u.slowT > 0) u.slowT -= dt; if (u.shieldT > 0 && (u.shieldT -= dt) <= 0) u.shieldV = 0;
        const ox = u.x, oz = u.z;
        if (u.stunT > 0) { u.stunT -= dt; u.moving = false; }
        else {
          if (u.type === 'minion') minionAI(u); else if (u.type === 'monster') monsterAI(u); else if (u.type === 'turret' || u.type === 'core') towerAI(u);
          else if (u.bot && (u.think -= dt) <= 0) { u.think = [.45, .22, .14][u.team ? S.bot : 1]; botAI(u); }
          else if (!u.bot && !u.dash) meTick(u);
          if (u.wind > 0 && (u.wind -= dt) <= 0) { strike(u); if (u.type === 'turret' || u.type === 'core') { if (u.windT?.type === 'hero') u.heat++; else u.heat = 0; } }
          if (u.dash) dashTick(u, dt);
          else if (!u.recall && u.r < 1.95 && u.type !== 'turret' && (u.mx || u.mz)) { move(u, u.mx, u.mz, speed(u) * dt * (u.wind > 0 ? .4 : 1)); if (u.wind <= 0) u.face = Math.atan2(u.mz, u.mx); }
          tryAttack(u, u.tgt, dt);
        }
        if (u.type === 'turret' || u.type === 'core') continue;
        for (const o of S.units) if (o !== u && !o.dead && o.type !== 'turret' && o.type !== 'core' && !u.dash && !o.dash) {
          const dx = u.x - o.x, dz = u.z - o.z, m = (u.r + o.r) * .85; if (dx > m || dx < -m || dz > m || dz < -m) continue;
          const d = Math.hypot(dx, dz) || .01; if (d < m) { const p = (m - d) * .25; u.x += dx / d * p; u.z += (dz || .01) / d * p; }
        }
        settle(u); u.moving = Math.hypot(u.x - ox, u.z - oz) > .4 * dt; if (u.type === 'hero') u.bush = inBush(u);
      }
      for (const p of S.projs) projTick(p, dt); for (const z of S.zones) zoneTick(z, dt);
      S.projs = S.projs.filter(p => !p.done); S.zones = S.zones.filter(z => !z.done); S.units = S.units.filter(u => !u.dead || u.type === 'hero');
    };
    function meTick(h) {
      const lost = h.tgt && (!canHit(h, h.tgt) || dist(h, h.tgt) - h.tgt.r > h.range + 4.5);
      if (lost) h.tgt = null;
      if (h.ix || h.iz) { h.mx = h.ix; h.mz = h.iz; h.recall = 0; h.tgt = h.hold ? S.pick(h) : null; return; }
      h.mx = h.mz = 0; if (!h.hold) { h.tgt = null; return; }
      const hero = S.weakHero(h, h.range); if (hero && h.tgt?.type !== 'hero') h.tgt = hero;
      h.tgt ||= S.pick(h) || nearest(h, S.foes(h, h.range + 4, b => b.type !== 'monster')) || nearest(h, S.foes(h, h.range + 3));
      if (h.tgt && dist(h, h.tgt) - h.tgt.r > h.range) goTo(h, h.tgt.x, h.tgt.z);
    }
    function heroTick(h, dt) {
      const s = h.team ? 1 : -1; pay(h, 2.6 * dt);
      for (let i = 0; i < 3; i++) if (h.cds[i] > 0) h.cds[i] -= dt;
      if (h.spell > 0) h.spell -= dt; if (h.hasteT > 0) h.hasteT -= dt; if (h.rageT > 0) h.rageT -= dt; if (h.revealT > 0) h.revealT -= dt;
      if (h.buffT > 0 && (h.buffT -= dt) <= 0) stats(h);
      if (h.dead) { if ((h.respawn -= dt) <= 0) { h.dead = false; h.hp = h.maxHp; h.x = s * (MAP.fountain - 1); h.z = (h.slot - 1) * 3; h.mode = 'jalur'; h.stunT = h.slowT = 0; h.tgt = null; S.fx('spawn', { u: h }); } return; }
      xpTo(h, 1.6 * dt); heal(h, h.maxHp * (h.hurtT > 5 ? .012 : .003) * dt);
      if (Math.hypot(h.x - s * MAP.fountain, h.z) < 8) heal(h, h.maxHp * .2 * dt);
      if (Math.hypot(h.x + s * MAP.fountain, h.z) < 8) { h.hp -= h.maxHp * .35 * dt; h.hurtT = 0; if (h.hp <= 0) die(h, S.units.find(u => u.type === 'core' && u.team !== h.team)); }
      if (h.recall && !h.dead) { h.recall += dt; if (h.recall > 4.5) { h.recall = 0; S.fx('blink', { x: h.x, z: h.z }); h.x = s * MAP.fountain; h.z = 0; S.fx('blink', { x: h.x, z: h.z }); } }
    }
    function dashTick(u, dt) {
      const d = u.dash, st = Math.min(d.left, d.spd * dt); u.x += d.dx * st; u.z += d.dz * st; d.left -= st;
      if (d.w) for (const t of S.foes(u, d.w)) if (!d.hit.has(t.id)) { d.hit.add(t.id); S.dmg(u, t, d.dmg, 'skill'); effect(t, d); if (d.stop && t.type !== 'minion') d.left = 0; }
      if (d.left <= .001) { u.dash = null; settle(u); d.end?.(); }
    }
    function projTick(p, dt) {
      const st = p.spd * dt;
      if (p.target) {
        const t = p.target; if (t.dead) { p.done = true; return; }
        const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); p.dx = dx / (d || 1); p.dz = dz / (d || 1);
        if (d <= st + t.r * .5) { p.done = true; S.dmg(p.src, t, p.dmg, p.how); return; }
        p.x += p.dx * st; p.z += p.dz * st; return;
      }
      p.x += p.dx * st; p.z += p.dz * st; p.went += st;
      for (const t of S.units) if (!p.done && canHit(p.src, t) && !p.hit.has(t.id)) {
        // gelombang lebar tapi tipis: ukur di sumbu arah terbang
        const rx = t.x - p.x, rz = t.z - p.z, f = Math.abs(rx * p.dx + rz * p.dz), side = Math.abs(rx * -p.dz + rz * p.dx);
        if (f < t.r + Math.min(p.w, 1) + st / 2 && side < p.w + t.r) {
          p.hit.add(t.id); S.dmg(p.src, t, p.dmg, 'skill'); effect(t, p); if (p.push && !t.dead && t.type !== 'turret' && t.type !== 'core' && t.kind !== 'naga') { t.x += p.dx * p.push; t.z += p.dz * p.push; settle(t); }
          if (!p.pierce) p.done = true;
        }
      }
      if (p.went >= p.range) p.done = true;
    }
    function zoneTick(z, dt) {
      if (z.follow) { if (z.follow.dead) { z.done = true; return; } z.x = z.follow.x; z.z = z.follow.z; }
      z.age += dt; if (z.age < z.delay) return;
      if (z.age - z.delay >= z.next) {
        z.next += z.tick; S.fx('zone', { z });
        for (const t of S.units) if (foe(z, t) && dist(t, z) < z.r + t.r * .6) { const v = S.dmg(z.src, t, z.dmg, 'skill'); effect(t, z); if (z.heal) heal(z.src, v * z.heal); }
        if (!z.dur) z.done = true;
      }
      if (z.dur && z.age - z.delay > z.dur) z.done = true;
    }
    return S;
  }
  const api = { create, HEROES, ITEMS, MAP, ULT, MAXLV, needXp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Laga = api;
})(this);
