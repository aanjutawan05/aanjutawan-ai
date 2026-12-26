// Laga Nusantara: semua yang terlihat di arena 3D. Model dibuat dari bentuk dasar, tanpa berkas gambar.
(root => {
  'use strict';
  const T = root.THREE, PI = Math.PI, TAU = PI * 2, MAP = root.Laga.MAP;
  const rnd = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
  const TEAM = ['#2f8fff', '#f0452f', '#e9b44c'];
  let seed = 7; const srnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };

  /* ---------- perakit model: banyak bentuk jadi satu mesh berwarna ---------- */
  const G = {
    box: (x, y, z) => new T.BoxGeometry(x, y, z), ball: (r, d = 1) => new T.IcosahedronGeometry(r, d), cyl: (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n),
    cone: (r, h, n = 8) => new T.ConeGeometry(r, h, n), tor: (r, t, a = TAU, n = 12) => new T.TorusGeometry(r, t, 5, n, a), rock: r => new T.DodecahedronGeometry(r, 0)
  };
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v1 = new T.Vector3(), v2 = new T.Vector3();
  const P = (g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m4.compose(v1.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), v2.set(sx, sy, sz)));
    const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  };
  const merge = list => {
    const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new T.BufferGeometry();
    for (const k of ['position', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); }
    out.computeVertexNormals(); return out;
  };
  const mat = () => new T.MeshLambertMaterial({ vertexColors: true });
  const shared = mat(), cache = {};
  const geo = (key, make) => cache[key] ||= merge(make());
  const mesh = (g, m = shared, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; return o; };

  /* ---------- pahlawan ---------- */
  const gold = '#e8b93f', dark = '#2a211d', hairC = '#1d1a1c';
  const face = (skin, o = {}) => [
    P(G.ball(.52, 2), skin, 0, 2.2, 0, 0, 0, 0, 1, 1.02, .96), P(G.box(.1, .15, .05), '#1b1413', .19, 2.22, .485), P(G.box(.1, .15, .05), '#1b1413', -.19, 2.22, .485),
    P(G.box(.19, .05, .05), hairC, .2, 2.37, .47, 0, 0, o.stern ? .28 : .05), P(G.box(.19, .05, .05), hairC, -.2, 2.37, .47, 0, 0, o.stern ? -.28 : -.05),
    P(G.box(.1, .09, .08), skin, 0, 2.12, .52),
    ...(o.must ? [P(G.box(.2, .06, .05), hairC, .1, 2.02, .49, 0, 0, -.22), P(G.box(.2, .06, .05), hairC, -.1, 2.02, .49, 0, 0, .22)] : [P(G.box(.15, .04, .04), '#8c3a30', 0, 1.98, .48)])
  ];
  const leg = (c, shoe = dark, w = .17) => [P(G.cyl(w, w * .85, .62), c, 0, -.3, 0), P(G.box(w * 2, .16, .46), shoe, 0, -.64, .07)];
  const arm = (sl, skin, w = .14) => [P(G.cyl(w * 1.2, w, .4), sl, 0, -.16, 0), P(G.cyl(w * .85, w * .8, .34), skin, 0, -.48, 0), P(G.ball(w * 1.1), skin, 0, -.7, 0)];
  // senjata digenggam di (0,-.7,0) dan mengarah ke depan (+z)
  const keris = (x = 0) => [P(G.cyl(.05, .06, .24), '#6b3f1d', x, -.7, .02, PI / 2), P(G.box(.24, .06, .07), gold, x, -.7, .15), ...[0, 1, 2, 3, 4].map(i => P(G.box(.12 - i * .014, .035, .2), '#dfe6ea', x + (i % 2 ? .035 : -.035), -.7, .27 + i * .17))];
  const HERO = {
    gajahmada: { scale: 1.14, skin: '#a9683c', legs: ['#5a2f1c', '#c9962f', .2], sleeve: '#a9683c', arm: .19,
      body: s => [P(G.cyl(.55, .46, .82), s, 0, 1.24, 0), P(G.cyl(.5, .56, .4), '#7a2c1d', 0, .82, 0), P(G.tor(.5, .08), gold, 0, 1, 0, PI / 2), P(G.box(.34, .5, .08), gold, 0, .76, .5), P(G.tor(.36, .08), gold, 0, 1.6, 0, PI / 2.2),
        P(G.box(.5, .1, .1), gold, .02, 1.36, .5, 0, 0, .5), ...[1, -1].map(k => P(G.ball(.24), gold, k * .62, 1.55, 0, 0, 0, 0, 1.1, .7, 1)), P(G.cone(.62, 1.15, 6), '#8f2318', 0, 1.08, -.4, .28, 0, 0, 1, 1, .35),
        ...face(s, { stern: 1 }), P(G.ball(.55, 2), hairC, 0, 2.3, -.07), P(G.ball(.26), hairC, 0, 2.86, -.12), P(G.tor(.24, .06), gold, 0, 2.76, -.1, PI / 2), P(G.tor(.53, .05), gold, 0, 2.45, 0, PI / 2), P(G.cone(.12, .26, 4), gold, 0, 2.6, .5)],
      R: s => [...arm(s, s, .19), P(G.tor(.2, .05), gold, 0, -.5, 0, PI / 2), P(G.cyl(.06, .07, 1.5), '#5b3a1e', 0, -.7, .5, PI / 2), P(G.ball(.36), '#8c8f94', 0, -.7, 1.3), ...[0, 1, 2, 3, 4, 5].map(i => P(G.cone(.09, .24, 5), gold, Math.cos(i * PI / 3) * .38, -.7 + Math.sin(i * PI / 3) * .38, 1.3, 0, 0, i * PI / 3 - PI / 2)), P(G.cone(.12, .3, 5), gold, 0, -.7, 1.74, PI / 2)],
      L: s => [...arm(s, s, .19), P(G.tor(.2, .05), gold, 0, -.5, 0, PI / 2)] },
    diponegoro: { scale: 1.03, skin: '#b87b4c', legs: ['#f2eee2', '#5b3a1e'], sleeve: '#f6f2e6',
      body: s => [P(G.cyl(.38, .44, .8), '#f6f2e6', 0, 1.26, 0), P(G.cyl(.44, .62, .75), '#efe9d8', 0, .66, 0), P(G.box(.12, 1.1, .05), '#d9cfb4', 0, .98, .47, -.14), P(G.tor(.44, .09), '#2e6b46', 0, .98, 0, PI / 2), P(G.box(.72, .16, .12), '#2e6b46', 0, 1.35, .4, 0, 0, .75), P(G.cone(.6, 1.3, 6), '#e3dcc6', 0, .95, -.32, .22, 0, 0, 1, 1, .35),
        ...face(s, { must: 1, stern: 1 }), P(G.ball(.55, 2), '#fbf8ef', 0, 2.44, -.03, 0, 0, 0, 1.06, .72, 1.06), P(G.tor(.5, .11), '#ffffff', 0, 2.44, 0, PI / 2 - .12), P(G.box(.22, .6, .08), '#f1ecdd', .15, 2.05, -.54, .1), P(G.ball(.08), '#2e6b46', 0, 2.52, .58)],
      R: s => [...arm('#f6f2e6', s), ...keris()], L: s => arm('#f6f2e6', s) },
    malahayati: { scale: 1, skin: '#c58a5c', legs: ['#1c4754', '#3a2a22'], sleeve: '#12707c',
      body: s => [P(G.cyl(.34, .4, .78), '#12707c', 0, 1.25, 0), P(G.cyl(.4, .66, .72), '#0d5560', 0, .66, 0), P(G.tor(.4, .08), gold, 0, .97, 0, PI / 2), P(G.tor(.63, .05), gold, 0, .34, 0, PI / 2), P(G.box(.66, .12, .12), gold, 0, 1.3, .36, 0, 0, -.7), ...[1, -1].map(k => P(G.ball(.17), gold, k * .45, 1.56, 0, 0, 0, 0, 1.2, .6, 1)), P(G.cone(.58, 1.25, 6), '#c8402f', 0, 1, -.34, .24, 0, 0, 1, 1, .35),
        ...face(s), P(G.ball(.58, 2), '#c8402f', 0, 2.28, -.1, 0, 0, 0, 1.02, 1.04, 1), P(G.cyl(.36, .5, .5), '#c8402f', 0, 1.72, -.1), P(G.tor(.54, .07), gold, 0, 2.52, .02, PI / 2 - .2), P(G.cone(.14, .42, 5), gold, 0, 2.86, .4, -.15), ...[1, -1].map(k => P(G.cone(.09, .26, 5), gold, k * .24, 2.76, .36, -.15, 0, -k * .3))],
      R: s => [...arm('#12707c', s), P(G.cyl(.045, .05, 1.9), '#6b3f1d', 0, -.6, .12, .12), P(G.tor(.2, .05), gold, 0, .48, .26), P(G.ball(.17, 1), '#7fe9f5', 0, .48, .26)], L: s => arm('#12707c', s) },
    cutnyakdien: { scale: .98, skin: '#c08656', legs: ['#2a2430', '#241a18'], sleeve: '#3b2147',
      body: s => [P(G.cyl(.33, .38, .78), '#3b2147', 0, 1.25, 0), P(G.cyl(.4, .56, .46), '#a5264a', 0, .8, 0), P(G.tor(.4, .08), gold, 0, 1, 0, PI / 2), P(G.box(.1, .7, .05), gold, 0, 1.28, .37), P(G.box(.2, .5, .06), '#d23b5f', .26, .72, .5, -.1, 0, .1), P(G.box(.68, .2, .14), '#d23b5f', 0, 1.4, .3, 0, 0, .65), P(G.box(.26, 1, .08), '#d23b5f', -.24, 1.1, -.42, .3),
        ...face(s), P(G.ball(.55, 2), hairC, 0, 2.29, -.08, 0, 0, 0, 1.03, 1.02, 1), P(G.ball(.3, 1), hairC, .1, 2.72, -.32), P(G.cyl(.03, .03, .8), gold, .1, 2.76, -.32, 0, 0, 1.2), P(G.ball(.07), gold, .48, 2.9, -.32), ...[1, -1].map(k => P(G.ball(.07), gold, k * .52, 2.04, .06))],
      R: s => [...arm('#3b2147', s), ...keris()], L: s => [...arm('#3b2147', s), ...keris()] },
    hasanuddin: { scale: 1.04, skin: '#ad7145', legs: ['#7d1f1f', '#2b1d17'], sleeve: '#a32a24',
      body: s => [P(G.cyl(.4, .4, .82), '#a32a24', 0, 1.25, 0), P(G.cyl(.43, .56, .46), '#1f5b45', 0, .8, 0), P(G.tor(.43, .09), gold, 0, 1, 0, PI / 2), P(G.box(.12, .74, .05), gold, 0, 1.3, .4), P(G.box(.6, .1, .1), '#4d2f18', 0, 1.3, .36, 0, 0, -.7), ...[1, -1].map(k => P(G.ball(.18), gold, k * .5, 1.57, 0, 0, 0, 0, 1.1, .6, 1)), P(G.cone(.58, 1.25, 6), '#1f5b45', 0, 1, -.36, .24, 0, 0, 1, 1, .35),
        ...face(s, { must: 1 }), P(G.ball(.54, 2), hairC, 0, 2.26, -.09), P(G.cyl(.5, .54, .3), '#a32a24', 0, 2.58, 0), P(G.tor(.52, .06), gold, 0, 2.46, 0, PI / 2), P(G.cone(.34, .8, 4), '#c8362c', -.06, 2.95, .02, 0, PI / 4, .22, 1, 1, .5), P(G.ball(.1), gold, 0, 2.6, .5)],
      R: s => [...arm('#a32a24', s), P(G.box(.12, .22, .6), '#6b3f1d', 0, -.72, -.08, .12), P(G.box(.1, .12, .9), '#7d4c25', 0, -.66, .55), P(G.cyl(.05, .06, 1.5), '#59616b', 0, -.58, .75, PI / 2), P(G.tor(.07, .03), gold, 0, -.58, 1.48)], L: s => arm('#a32a24', s) },
    pattimura: { scale: 1.08, skin: '#7d4b2d', legs: ['#e7dfcb', '#2b1d17', .18], sleeve: '#b3201f', arm: .17,
      body: s => [P(G.cyl(.47, .42, .84), '#b3201f', 0, 1.25, 0), P(G.box(.3, .8, .06), '#f1ead8', 0, 1.27, .42), ...[0, 1, 2].map(i => P(G.ball(.05), gold, 0, 1.05 + i * .22, .47)), P(G.cyl(.44, .5, .3), '#b3201f', 0, .82, 0), P(G.tor(.45, .08), dark, 0, .98, 0, PI / 2), ...[1, -1].map(k => P(G.box(.34, .1, .36), gold, k * .52, 1.64, 0, 0, 0, -k * .2)),
        ...face(s, { must: 1, stern: 1 }), P(G.ball(.6, 1), hairC, 0, 2.36, -.12), ...[...Array(9)].map((_, i) => P(G.ball(.22), hairC, Math.cos(i * .75) * .42, 2.5 + Math.sin(i * 1.7) * .16, -.2 + Math.sin(i * .75) * .28)), P(G.tor(.54, .08), '#d8322b', 0, 2.48, 0, PI / 2), P(G.box(.12, .5, .06), '#d8322b', .3, 2.24, -.56, .2, 0, .3)],
      R: s => [...arm('#b3201f', s, .17), P(G.cyl(.06, .07, .34), '#4d2f18', 0, -.72, 0, PI / 2), P(G.box(.05, .2, 1.1), '#dfe6ea', 0, -.7, .7), P(G.box(.05, .3, .34), '#dfe6ea', 0, -.66, 1.18, .35)],
      L: s => [...arm('#b3201f', s, .17), P(G.box(.16, 1.1, .52), '#3a2418', .2, -.6, .16), P(G.box(.05, .84, .1), '#f1ead8', .3, -.6, .16), ...[-1, 0, 1].map(k => P(G.box(.05, .08, .4), '#f1ead8', .3, -.6 + k * .32, .16)), P(G.box(.18, .14, .62), gold, .2, -.02, .16)] }
  };
  function heroModel(id) {
    const d = HERO[id], m = mat(), g = new T.Group(), rig = new T.Group(); g.add(rig); rig.scale.setScalar(d.scale);
    const part = (k, make, x, y) => { const p = new T.Group(); p.position.set(x, y, 0); p.add(mesh(geo(id + k, make), m)); rig.add(p); return p; };
    const w = d.arm ? .66 : .52;
    g.userData = { rig, m, body: part('b', () => d.body(d.skin), 0, 0), lR: part('l', () => leg(...d.legs), .2, .72), lL: part('l', () => leg(...d.legs), -.2, .72), aR: part('R', () => d.R(d.skin), -w, 1.52), aL: part('L', () => d.L(d.skin), w, 1.52) };
    return g;
  }

  /* ---------- pasukan dan monster ---------- */
  function minionModel(kind, team) {
    const c = TEAM[team], c2 = team ? '#7f1d14' : '#174f94', sk = '#a8703f';
    const g = geo(kind + team, () => kind === 'meriam' ? [
      P(G.box(.9, .3, 1.3), '#6b3f1d', 0, .5, 0), ...[1, -1].flatMap(k => [P(G.cyl(.42, .42, .16, 10), '#4a2b15', k * .56, .42, -.1, 0, 0, PI / 2), P(G.cyl(.14, .14, .2, 6), gold, k * .58, .42, -.1, 0, 0, PI / 2)]), P(G.cyl(.24, .32, 1.5), '#4b5259', 0, .92, .3, PI / 2 - .2), P(G.tor(.27, .07), gold, 0, 1.05, 1), P(G.box(.94, .12, .5), c, 0, .7, -.45), P(G.cyl(.03, .03, 1.3), dark, 0, 1.3, -.6), P(G.box(.03, .4, .6), c, 0, 1.75, -.9)
    ] : [
      P(G.box(.16, .34, .2), c2, .13, .17, 0), P(G.box(.16, .34, .2), c2, -.13, .17, 0), P(G.cyl(.26, .3, .5), c, 0, .58, 0), P(G.tor(.28, .05), gold, 0, .42, 0, PI / 2), P(G.ball(.3, 1), sk, 0, 1.06, 0), P(G.box(.06, .09, .04), dark, .1, 1.08, .29), P(G.box(.06, .09, .04), dark, -.1, 1.08, .29),
      ...(kind === 'parit' ? [P(G.cone(.46, .3, 9), '#d9b36b', 0, 1.34, 0), P(G.cyl(.03, .03, 1.3), '#6b3f1d', -.34, .75, .3, PI / 2 - .25), P(G.cone(.07, .26, 4), '#dfe6ea', -.34, .93, 1, PI / 2 - .25), P(G.cyl(.3, .3, .07, 10), c2, .36, .66, .16, PI / 2, 0, -.3), P(G.ball(.08), gold, .38, .66, .22)] : [P(G.cone(.31, .4, 7), c2, 0, 1.36, 0), P(G.tor(.44, .035, PI), '#6b3f1d', -.3, .72, .26, 0, PI / 2, -PI / 2), P(G.cyl(.1, .1, .5), '#6b3f1d', .1, .75, -.28, .2, 0, .3)])
    ]);
    const o = new T.Group(), m = mat(), b = mesh(g, m); o.add(b); o.scale.setScalar(1.12); o.userData = { m, bob: b }; return o;
  }
  function monsterModel(kind) {
    const m = mat(), o = new T.Group(); let b;
    if (kind === 'babi') b = mesh(geo('babi', () => [P(G.ball(.8, 1), '#5e4636', 0, .95, -.15, 0, 0, 0, .9, .85, 1.35), P(G.ball(.5, 1), '#6d5240', 0, .95, .95), P(G.cyl(.2, .26, .34), '#b98a72', 0, .85, 1.42, PI / 2), ...[1, -1].flatMap(k => [P(G.cone(.09, .5, 5), '#f4efdf', k * .3, .98, 1.36, .5, 0, k * -.5), P(G.cone(.16, .3, 4), '#4a3528', k * .3, 1.42, .8), P(G.box(.09, .1, .05), '#ffcf3d', k * .22, 1.12, 1.38), P(G.cyl(.15, .12, .6), '#4a3528', k * .4, .3, .5), P(G.cyl(.15, .12, .6), '#4a3528', k * .4, .3, -.7)]), ...[0, 1, 2, 3, 4].map(i => P(G.cone(.12, .4, 4), '#2c201a', 0, 1.65 - Math.abs(i - 2) * .06, .5 - i * .34))]), m);
    else b = mesh(geo('naga', () => {
      const l = []; for (let i = 0; i < 26; i++) { const a = i * .42, r = 1.75 - i * .035, y = .4 + Math.max(0, i - 11) * .2; l.push(P(G.ball(.52 - Math.abs(i - 14) * .008, 1), i % 2 ? '#1f8a62' : '#27a273', Math.cos(a) * r * (i > 18 ? 1 - (i - 18) * .13 : 1), y, Math.sin(a) * r * (i > 18 ? 1 - (i - 18) * .13 : 1)), P(G.cone(.14, .42, 4), gold, Math.cos(a) * r * (i > 18 ? 1 - (i - 18) * .13 : 1), y + .56, Math.sin(a) * r * (i > 18 ? 1 - (i - 18) * .13 : 1))); }
      l.push(P(G.ball(.8, 1), '#27a273', 0, 3.7, .5, 0, 0, 0, .95, .8, 1.15), P(G.box(.8, .3, .9), '#1f8a62', 0, 3.45, 1.2, .1), P(G.box(.7, .12, .8), '#b3261f', 0, 3.24, 1.15, .2), P(G.cone(.5, .8, 6), gold, 0, 4.6, .2), P(G.tor(.55, .1), gold, 0, 4.25, .25, PI / 2));
      for (const k of [1, -1]) l.push(P(G.ball(.15), '#ffdf4a', k * .42, 3.95, 1.1), P(G.cone(.1, .4, 4), '#fff', k * .28, 3.2, 1.55, PI), P(G.cone(.2, .9, 5), gold, k * .75, 4.2, 0, -.5, 0, -k * .8)); return l;
    }), m);
    o.add(b); o.userData = { m, bob: b }; return o;
  }

  /* ---------- candi ---------- */
  const st = ['#7d7a78', '#8f8b87', '#6c6968', '#9d9892'];
  const tiers = (n, w, h, y = 0, x = 0, dx = 1) => [...Array(n)].flatMap((_, i) => { const s = w * (1 - i / (n + .6)); return [P(G.box(s * dx, h * .62, s), st[i % 2], x, y + i * h + h * .31, 0), P(G.box(s * 1.16 * dx, h * .2, s * 1.16), st[2 + i % 2], x, y + i * h + h * .72, 0), P(G.box(s * 1.02 * dx, h * .18, s * 1.02), st[1], x, y + i * h + h * .91, 0)]; });
  function towerModel(u) {
    const core = u.type === 'core', c = TEAM[u.team], g = new T.Group(), k = core ? 1.6 : 1, m = mat();
    const b = mesh(geo((core ? 'core' : 'tower') + u.team, () => [
      P(G.cyl(2.1 * k, 2.3 * k, .4, 8), st[2], 0, .2, 0), P(G.cyl(1.85 * k, 1.95 * k, .3, 8), st[3], 0, .55, 0), ...tiers(core ? 5 : 4, 2.5 * k, 1.02 * (core ? 1.15 : 1), .65),
      ...[0, 1, 2, 3].flatMap(i => { const a = i * PI / 2, X = Math.sin(a) * 1.27 * k, Z = Math.cos(a) * 1.27 * k; return [P(G.box(.72 * k, .95, .12), '#2c2726', X, 1.2, Z, 0, a), P(G.box(.5 * k, .8, .14), c, X, 1.16, Z, 0, a), P(G.cone(.3 * k, .4, 4), gold, X, 1.9, Z, 0, a + PI / 4)]; }),
      ...[1, -1].flatMap(a => [1, -1].map(d => P(G.cone(.2 * k, .8, 5), st[3], a * 1.3 * k, 1.1, d * 1.3 * k))), P(G.tor(.52 * k, .12), gold, 0, core ? 6.6 : 4.85, 0, PI / 2)
    ]), m); b.receiveShadow = true;
    const cr = mesh(new T.OctahedronGeometry(.62 * k), new T.MeshBasicMaterial({ color: c })); cr.scale.y = 1.6; cr.position.y = core ? 8.1 : 5.9;
    g.add(b, cr); g.userData = { m, body: b, crystal: cr, cy: cr.position.y }; return g;
  }
  const gate = () => geo('gate', () => [1, -1].flatMap(k => [...Array(6)].flatMap((_, i) => { const w = 2.6 - i * .4; return [P(G.box(w, 1.05, 1.9 - i * .2), i % 2 ? '#a5552f' : '#b5613a', k * (1.5 + w / 2), .5 + i * 1.05, 0), P(G.box(w + .22, .2, 2.1 - i * .2), st[3], k * (1.6 + w / 2), 1 + i * 1.05, 0)]; })));

  /* ---------- tanah: dilukis di kanvas ---------- */
  function kawung(c, x, y, s, a, b) { c.fillStyle = a; for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate(PI / 4 + i * PI / 2); c.beginPath(); c.ellipse(0, -s * .32, s * .15, s * .27, 0, 0, TAU); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(0, -s * .32, s * .04, 0, TAU); c.fill(); c.fillStyle = a; c.restore(); } }
  function groundTexture() {
    const W = 2048, H = 832, k = W / 160, c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d'), X = x => (x + 80) * k, Z = z => (z + 32.5) * k;
    c.fillStyle = '#5f9c3f'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { c.globalAlpha = .16; c.fillStyle = ['#86bb4c', '#3f7f38', '#a4c65a', '#4c8c3c'][i % 4]; c.beginPath(); c.ellipse(srnd(0, W), srnd(0, H), srnd(6, 34), srnd(4, 16), srnd(0, PI), 0, TAU); c.fill(); }
    // rimba di sisi jalur
    c.globalAlpha = .5; c.fillStyle = '#35713a'; for (const z of [-18, 18]) for (let x = -44; x <= 44; x += 3) { c.beginPath(); c.arc(X(x), Z(z + srnd(-1.5, 1.5)), srnd(4, 7) * k, 0, TAU); c.fill(); }
    // jalur
    const path = (col, w, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let x = -54; x <= 54; x += 3) c.lineTo(X(x), Z(Math.sin(x * .16) * .5)); c.stroke(); };
    path('#b98d52', 14.4, .55); path('#dcb877', 12.6, 1); path('#e8c98d', 9.5, .7);
    c.globalAlpha = .5; for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? '#c9a263' : '#f0d8a4'; c.beginPath(); c.ellipse(X(srnd(-50, 50)), Z(srnd(-5.8, 5.8)), srnd(3, 12), srnd(2, 6), srnd(0, 3), 0, TAU); c.fill(); }
    for (const s of [-1, 1]) { c.globalAlpha = .75; c.strokeStyle = '#d3a866'; c.lineWidth = 3.4 * k; c.beginPath(); c.moveTo(X(s * 48), Z(0)); c.quadraticCurveTo(X(s * 34), Z(24), X(4), Z(17)); c.moveTo(X(s * 48), Z(0)); c.quadraticCurveTo(X(s * 34), Z(-24), X(4), Z(-17)); c.stroke(); }
    // sungai
    const river = (col, w, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); for (let z = -34; z <= 34; z += 2) c.lineTo(X(Math.sin(z * .2) * 1.4), Z(z)); c.stroke(); };
    river('#e8d9a0', 8.6, .9); river('#3fb8b4', 6.6, 1); river('#7ddccf', 3.2, .5);
    c.globalAlpha = 1; c.fillStyle = '#6e5232'; c.fillRect(X(-5.2), Z(-6), 10.4 * k, 12 * k); for (let i = 0; i < 12; i++) { c.fillStyle = ['#a97c48', '#b98a52', '#9c7040'][i % 3]; c.fillRect(X(-5.1), Z(-5.9 + i * .985), 10.2 * k, .86 * k); } c.fillStyle = '#7d5a33'; for (const s of [-1, 1]) c.fillRect(X(-5.5), Z(s * 6 - .3), 11 * k, .6 * k);
    // pelataran markas bermotif kawung
    for (const s of [-1, 1]) {
      c.fillStyle = '#8d867b'; c.beginPath(); c.arc(X(s * 56), Z(0), 13.5 * k, 0, TAU); c.fill(); c.fillStyle = '#c2b8a6'; c.beginPath(); c.arc(X(s * 56), Z(0), 12.6 * k, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(X(s * 56), Z(0), 12 * k, 0, TAU); c.clip(); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) kawung(c, X(s * 56) + i * 26, Z(0) + j * 26, 27, '#a89a82', '#efe5d0'); c.restore();
      c.strokeStyle = TEAM[s < 0 ? 0 : 1]; c.lineWidth = 7; c.beginPath(); c.arc(X(s * 60), Z(0), 5.4 * k, 0, TAU); c.stroke(); c.globalAlpha = .25; c.fillStyle = c.strokeStyle; c.fill(); c.globalAlpha = 1;
    }
    // bibir pantai
    c.strokeStyle = '#efdca6'; c.lineWidth = 5.4 * k; c.strokeRect(0, 0, W, H);
    const t = new T.CanvasTexture(c.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---------- pohon dan batu ---------- */
  const palm = () => geo('palm', () => [...[0, 1, 2, 3, 4].map(i => P(G.cyl(.2 - i * .02, .24 - i * .02, 1.05, 6), i % 2 ? '#8a6540' : '#7a5836', i * i * .05, .5 + i, 0, 0, 0, -i * .07)), ...[...Array(8)].flatMap((_, i) => { const a = i * PI / 4, c = i % 2 ? '#3f9142' : '#56a94a', X = Math.cos(a), Z = Math.sin(a); return [P(G.box(1.5, .07, .5), c, .85 + X * .7, 5.25, Z * .7, 0, -a, .15), P(G.box(1.3, .06, .36), c, .85 + X * 1.9, 5, Z * 1.9, 0, -a, -.5)]; }), P(G.ball(.2), '#6b4a24', 1.05, 4.95, .2), P(G.ball(.2), '#6b4a24', .7, 4.92, -.2)]);
  const banyan = () => geo('tree', () => [P(G.cyl(.35, .6, 2.2, 7), '#6a4a30', 0, 1.1, 0), P(G.ball(1.7, 1), '#357a3a', 0, 3.4, 0, 0, 0, 0, 1.1, .8, 1.1), P(G.ball(1.2, 1), '#4a9444', .9, 3.9, .5), P(G.ball(1.1, 1), '#3f873d', -.9, 3.7, -.4), P(G.ball(.8, 1), '#63aa4c', .1, 4.6, .1)]);
  const bush = () => geo('bush', () => [...Array(16)].map((_, i) => { const a = i * 2.4, r = .35 + i * .13; return P(G.cone(.34, srnd(1.5, 2.2), 4), ['#4fa03e', '#6fbb48', '#3d8a38'][i % 3], Math.cos(a) * r, .8, Math.sin(a) * r, Math.sin(a) * .22, i, -Math.cos(a) * .22); }));
  function scatter(scene, g, list, cast = true) {
    const m = new T.InstancedMesh(g, shared, list.length), o = new T.Object3D(); m.castShadow = cast; m.receiveShadow = true;
    list.forEach(([x, z, s = 1, y = 0], i) => { o.position.set(x, y, z); o.rotation.y = srnd(0, TAU); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); scene.add(m); return m;
  }
  const light = (scene, shadow) => {
    scene.add(new T.HemisphereLight('#dff4ff', '#6d8a4a', 1.7)); const s = new T.DirectionalLight('#fff0cf', 2.5); s.position.set(-16, 30, 14); scene.add(s, s.target);
    if (shadow) { s.castShadow = true; s.shadow.mapSize.set(1536, 1536); const c = s.shadow.camera; c.left = c.bottom = -27; c.right = c.top = 27; c.near = 1; c.far = 80; s.shadow.bias = -.0012; s.shadow.normalBias = .04; } return s;
  };

  /* ---------- penampil ---------- */
  function View(canvas, overlay) {
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    const V = { R, ratio: Math.min(devicePixelRatio || 1, 2) }, o2 = overlay.getContext('2d'); let W = 1, H = 1;
    const cam = new T.PerspectiveCamera(38, 1, 1, 220), look = new T.Vector3(-55, 0, 0); let yaw = .5, shake = 0;

    /* arena */
    const arena = new T.Scene(); arena.background = new T.Color('#2f9fae'); arena.fog = new T.Fog('#4fb3bb', 60, 130); const sun = light(arena, true);
    const ground = new T.Mesh(new T.PlaneGeometry(160, 65), new T.MeshLambertMaterial({ map: groundTexture() })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; arena.add(ground);
    const foam = new T.Mesh(new T.PlaneGeometry(164, 69), new T.MeshBasicMaterial({ color: '#bdeee6' })); foam.rotation.x = -PI / 2; foam.position.y = -.12; arena.add(foam);
    scatter(arena, geo('rock', () => [P(G.rock(1.75), '#85837c', 0, .8, 0, .3, .5, 0, 1, .9, 1), P(G.rock(1), '#9a978e', .9, .5, .7), P(G.ball(1.2, 1), '#5d9443', -.1, 1.75, -.1, 0, 0, 0, 1, .4, 1)]), MAP.obstacles.map(b => [b.x, b.z, srnd(.92, 1.15)]));
    V.bush = scatter(arena, bush(), MAP.bushes.map(b => [b.x, b.z, 1.12]), false);
    const tr = [], pl = []; for (let x = -74; x <= 74; x += 4.6) for (const s of [-1, 1]) if (Math.abs(x) > 5) { (srnd() < .55 ? tr : pl).push([x + srnd(-1, 1), s * srnd(26, 28.5), srnd(.8, 1.15)]); } for (let z = -22; z <= 22; z += 4.5) for (const s of [-1, 1]) pl.push([s * srnd(72, 76), z, srnd(.85, 1.2)]);
    scatter(arena, palm(), pl); scatter(arena, banyan(), tr);
    for (const s of [-1, 1]) { const g = mesh(gate()); g.position.set(s * 69, 0, 0); g.rotation.y = PI / 2; arena.add(g); }

    /* panggung pemilihan */
    const stage = new T.Scene(); stage.background = new T.Color('#f2a65a'); stage.fog = new T.Fog('#f2a65a', 16, 46); const sl = light(stage, true); sl.position.set(-8, 14, 12); const sc = sl.shadow.camera; sc.left = sc.bottom = -9; sc.right = sc.top = 9; sc.updateProjectionMatrix();
    { const f = new T.Mesh(new T.CircleGeometry(60, 40), new T.MeshLambertMaterial({ color: '#7f9a48' })); f.rotation.x = -PI / 2; f.receiveShadow = true; stage.add(f);
      const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }).getContext('2d'); c.fillStyle = '#b9a88c'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) kawung(c, i * 64, j * 64, 66, '#8f7a5c', '#f3e6cb');
      const t = new T.CanvasTexture(c.canvas); t.colorSpace = T.SRGBColorSpace; const d = new T.Mesh(new T.CylinderGeometry(3, 3.3, .5, 32), [new T.MeshLambertMaterial({ color: '#7d6a52' }), new T.MeshLambertMaterial({ map: t }), shared]); d.position.y = -.05; d.receiveShadow = true; stage.add(d);
      const g = mesh(gate()); g.position.set(0, 0, -7); g.scale.setScalar(1.15); stage.add(g); const sunD = new T.Mesh(new T.CircleGeometry(5.4, 40), new T.MeshBasicMaterial({ color: '#fff0b8', fog: false })); sunD.position.set(0, 6, -40); stage.add(sunD);
      scatter(stage, palm(), [[-7.5, -5, 1.1], [8, -6, 1.2], [-11, -10, 1.3], [12, -11, 1.4], [6.5, -10, 1], [-15, -4, 1.2], [16, -4, 1.2]]); scatter(stage, banyan(), [[-14, -15, 1.8], [15, -17, 2], [-5, -19, 1.7], [6, -20, 1.7], [-22, -16, 2], [24, -16, 2]]); }
    let shown = null; V.show = id => { if (shown) stage.remove(shown); shown = heroModel(id); shown.position.y = .2; stage.add(shown); shown.userData.born = performance.now(); };

    V.portrait = id => {
      const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 20), h = heroModel(id), k = HERO[id].scale; light(s); s.add(h); c.position.set(1.1, 2.6 * k, 4.6); c.lookAt(0, 2.12 * k, 0);
      R.setPixelRatio(1); R.setSize(160, 160, false); R.setClearColor('#000', 0); R.render(s, c); const u = canvas.toDataURL('image/png'); h.userData.m.dispose(); return u;
    };
    V.resize = () => {
      W = canvas.parentElement.clientWidth || 1; H = canvas.parentElement.clientHeight || 1; R.setPixelRatio(V.ratio); R.setSize(W, H, false); const d = Math.min(devicePixelRatio || 1, 2); overlay.width = W * d; overlay.height = H * d; o2.setTransform(d, 0, 0, d, 0, 0);
      cam.aspect = W / H; const p = W / H; yaw = p > 1.15 ? .42 : PI / 4; V.wide = p > 1.15; cam.fov = p > 1.15 ? 34 : Math.min(56, 34 / Math.pow(p, .55)); cam.updateProjectionMatrix();
    };
    V.toWorld = (x, y) => [Math.cos(yaw) * x - Math.sin(yaw) * y, Math.sin(yaw) * x + Math.cos(yaw) * y];
    const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hitP = new T.Vector3(), nd = new T.Vector2();
    V.pickGround = (x, y) => { ray.setFromCamera(nd.set(x / W * 2 - 1, 1 - y / H * 2), cam); return ray.ray.intersectPlane(plane, hitP); };

    /* efek */
    const N = 420, bits = new T.InstancedMesh(new T.OctahedronGeometry(.16), new T.MeshBasicMaterial(), N), pb = [...Array(N)].map(() => ({ t: 1, l: 1 })), O = new T.Object3D(), col = new T.Color(); let pi = 0; bits.frustumCulled = false; arena.add(bits); for (let i = 0; i < N; i++) bits.setColorAt(i, col.set('#fff'));
    const bit = (x, y, z, c, o = {}) => { const i = pi++ % N; Object.assign(pb[i], { x, y, z, vx: 0, vy: 0, vz: 0, g: 9, s: 1, t: 0, l: .6, ...o }); bits.setColorAt(i, col.set(c)); bits.instanceColor.needsUpdate = true; };
    const burst = (x, y, z, c, n, sp = 5, o = {}) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; bit(x, y, z, Array.isArray(c) ? c[i % c.length] : c, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.3, 1) * sp, l: rnd(.35, .75), s: rnd(.6, 1.6), ...o }); } };
    const ringG = new T.RingGeometry(.86, 1, 40).rotateX(-PI / 2), thinG = new T.RingGeometry(.965, 1, 56).rotateX(-PI / 2), discG = new T.CircleGeometry(1, 40).rotateX(-PI / 2), barG = new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(.5, 0, 0);
    const flat = (g, c, a) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false })); m.renderOrder = 2; return m; };
    let fxs = []; const ring = (x, z, r, c, l = .45, from = .2, g = ringG, a = .9) => { const m = flat(g, c, a); m.position.set(x, .09, z); arena.add(m); fxs.push({ m, t: 0, l, up: k => { m.scale.setScalar(Math.max(.01, r * lerp(from, 1, 1 - (1 - k) ** 3))); m.material.opacity = a * (1 - k); } }); };
    const texts = []; const text = (u, s, c, big) => texts.push({ x: u.x + rnd(-.5, .5), z: u.z, y: 2.9, s, c, t: 0, big });

    /* panduan bidikan */
    const aimBar = flat(barG, '#bff4ff', .42), aimDisc = flat(discG, '#bff4ff', .38), aimRing = flat(thinG, '#e6fbff', .55), rangeRing = flat(thinG, '#ffffff', .4), tgtRing = flat(ringG, '#ff5b3d', .95); for (const m of [aimBar, aimDisc, aimRing, rangeRing, tgtRing]) { m.visible = false; m.position.y = .12; arena.add(m); }
    V.aim = a => {
      aimBar.visible = aimDisc.visible = aimRing.visible = false; if (!a) return; const { h, s, x, z, d } = a, red = a.cancel; for (const m of [aimBar, aimDisc, aimRing]) m.material.color.set(red ? '#ff6b57' : '#bff4ff');
      aimRing.visible = true; aimRing.position.set(h.x, .12, h.z); aimRing.scale.setScalar(Math.max(s.range, 1.5));
      if (s.aim === 'dir') { aimBar.visible = true; aimBar.position.set(h.x, .12, h.z); aimBar.rotation.y = -Math.atan2(z, x); aimBar.scale.set(s.range, 1, s.width); }
      else if (s.aim === 'point') { aimDisc.visible = true; aimDisc.position.set(h.x + x * d, .12, h.z + z * d); aimDisc.scale.setScalar(s.radius); }
      else if (s.aim === 'self' && s.range) { aimDisc.visible = true; aimDisc.position.set(h.x, .12, h.z); aimDisc.scale.setScalar(s.range); }
    };

    /* peluru */
    const glow = c => new T.MeshBasicMaterial({ color: c }), see = (c, a) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, side: T.DoubleSide, forceSinglePass: true, depthWrite: false });
    const waveG = new T.CylinderGeometry(1, 1, 1, 14, 1, true, -.9, 1.8), slashG = new T.RingGeometry(.62, 1, 20, 1, -1.1, 2.2).rotateX(-PI / 2), blade = geo('blade', () => [P(G.cyl(.06, .07, .3), '#4d2f18', 0, 0, -.35, PI / 2), P(G.box(.06, .2, .8), '#eef4f7', 0, 0, .15)]);
    const M = { shot: glow('#ffe08a'), orb: glow('#7ff0ff'), bolt0: glow('#7cc0ff'), bolt1: glow('#ff8a66'), arrow: glow('#fff3cf'), bullet: glow('#ffd34d'), wave: see('#5fe0ee', .75), slash: see('#fff4c2', .9) }, ballG = new T.IcosahedronGeometry(.24, 1);
    const shotMesh = p => {
      const l = p.look, g = new T.Group(); let m;
      if (l === 'wave' || l === 'tsunami') { const big = l === 'tsunami'; m = new T.Mesh(waveG, M.wave); m.scale.set(p.w * 1.2, big ? 3 : 1.5, p.w * 1.2); m.position.set(-p.w * .75, big ? 1.3 : .7, 0); m.rotation.y = PI / 2; const f = new T.Mesh(waveG, glow('#e9fffd')); f.scale.set(p.w * 1.24, .22, p.w * 1.24); f.position.set(-p.w * .75, big ? 2.8 : 1.45, 0); f.rotation.y = PI / 2; g.add(f); }
      else if (l === 'slash') { m = new T.Mesh(slashG, M.slash); m.scale.setScalar(p.w * 1.25); m.position.set(-p.w * .6, .9, 0); }
      else if (l === 'dagger' || l === 'parang') { m = new T.Mesh(blade, shared); m.scale.setScalar(l === 'parang' ? 1.8 : 1.1); m.rotation.y = PI / 2; m.position.y = 1.1; g.userData.spin = l === 'parang' ? m : null; }
      else { m = new T.Mesh(ballG, M[l === 'bolt' ? 'bolt' + p.team : l] || M.shot); m.position.y = l === 'bolt' ? 1.2 : 1.35; const s = { bolt: 1.7, bullet: 1, arrow: .5, orb: 1.1, shot: .7 }[l] || 1; m.scale.set(s * (l === 'orb' || l === 'bolt' ? 1 : 3.2), s, s); }
      g.add(m); return g;
    };

    /* ---------- pertandingan ---------- */
    let S = null, objs = new Map(), shots = new Map(), zs = new Map();
    V.begin = s => { for (const m of [objs, shots, zs]) { for (const o of m.values()) arena.remove(o); m.clear(); } for (const f of fxs) arena.remove(f.m); fxs = []; texts.length = 0; S = s; look.set(s.me.x, 0, s.me.z); };
    const tint = { shot: '#ffe08a' };
    V.event = ev => {
      const u = ev.u;
      switch (ev.k) {
        case 'hit': { const o = objs.get(u.id); if (o) o.userData.flash = .1; const mine = ev.src === S.me, me = u === S.me; if ((mine || me) && ev.v > 0) text(u, ev.v, me ? '#ff8574' : ev.how === 'skill' ? '#ffd84d' : '#fff', ev.how === 'skill'); if (me && ev.v > u.maxHp * .08) shake = Math.max(shake, .25); if (mine || me || ev.src.type === 'hero') burst(u.x, 1.2, u.z, ['#fff', '#ffe08a'], 3, 3.5, { s: .7, l: .25 }); break; }
        case 'swing': { const o = objs.get(u.id); if (o) o.userData.swing = 1; break; }
        case 'cast': { const o = objs.get(u.id); if (o) o.userData.swing = 1.4; ring(u.x, u.z, 1.8, TEAM[u.team], .35); break; }
        case 'die': if (u.type !== 'hero') burst(u.x, 1, u.z, u.type === 'minion' ? ['#fff', TEAM[u.team]] : u.type === 'monster' ? ['#5e4636', gold] : [...st, TEAM[u.team]], u.type === 'minion' ? 7 : 40, u.type === 'minion' ? 4 : 9); if (u.type === 'turret' || u.type === 'core') { shake = 1; ring(u.x, u.z, 8, '#fff2c0', .8); burst(u.x, 4, u.z, st, 40, 8, { s: 3, l: 1.2 }); } break;
        case 'kill': burst(u.x, 1.4, u.z, [TEAM[u.team], '#fff'], 24, 6); ring(u.x, u.z, 3, TEAM[u.team], .6); break;
        case 'level': ring(u.x, u.z, 2.4, gold, .7); if (u === S.me) { text(u, 'Naik level', '#ffe27a', true); } for (let i = 0; i < 12; i++) bit(u.x + rnd(-1, 1), .2, u.z + rnd(-1, 1), '#ffe27a', { vy: rnd(3, 6), g: 2, l: .8 }); break;
        case 'heal': for (let i = 0; i < 12; i++) bit(u.x + rnd(-.9, .9), .4, u.z + rnd(-.9, .9), '#8dff8a', { vy: rnd(2, 4), g: 0, l: .8 }); break;
        case 'blink': ring(ev.x, ev.z, 2, '#e8c6ff', .4); burst(ev.x, 1.2, ev.z, ['#d9a7ff', '#fff'], 14, 5); break;
        case 'gold': if (ev.v > 20) texts.push({ x: S.me.x + 1, z: S.me.z, y: 3.6, s: '+' + ev.v, c: '#ffcf3f', t: 0 }); break;
        case 'zone': { const z = ev.z, l = z.look;
          if (l === 'quake') { ring(z.x, z.z, z.r, '#ffdf9a', .5); burst(z.x, .3, z.z, ['#b98d52', '#8d867b', '#e8c98d'], 26, 7, { s: 1.6 }); shake = Math.max(shake, .35); }
          if (l === 'palapa') { ring(z.x, z.z, z.r, gold, .8); ring(z.x, z.z, z.r * .7, '#fff', .6); ring(z.x, z.z, z.r, gold, .7, .6, discG, .5); burst(z.x, 1, z.z, [gold, '#fff'], 36, 10); shake = .6; }
          if (l === 'cannon') { ring(z.x, z.z, z.r, '#ff9f43', .5, .3, discG); ring(z.x, z.z, z.r * 1.15, '#fff', .4); burst(z.x, .5, z.z, ['#ffd34d', '#ff7a2e', '#5a5550'], 30, 8, { s: 1.8 }); shake = Math.max(shake, .4); }
          if (l === 'fire') for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), r = z.r * Math.sqrt(Math.random()); bit(z.x + Math.cos(a) * r, .2, z.z + Math.sin(a) * r, ['#ff7a2e', '#ffd34d', '#ff4a2b'][i % 3], { vy: rnd(3, 6), g: 0, s: rnd(1, 2.2), l: .55 }); }
          if (l === 'barrage') for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), r = z.r * Math.sqrt(Math.random()); bit(z.x + Math.cos(a) * r, 7, z.z + Math.sin(a) * r, '#ffd34d', { vy: -24, g: 0, s: 1.6, l: .29 }); if (i < 4) ring(z.x + Math.cos(a) * r, z.z + Math.sin(a) * r, .8, '#ffb347', .3); }
        } break;
      }
    };
    const pose = (o, u, dt, now) => {
      const d = o.userData; d.swing = Math.max(0, (d.swing || 0) - dt * 4.2); d.walk = (d.walk || 0) + (u.moving ? dt * 11 : 0); const w = u.moving ? Math.sin(d.walk) * .75 : 0, s = Math.sin(Math.min(1, d.swing) * PI), b = Math.sin(now * 2.4 + (u.id || 0)) * .03;
      if (d.rig) {
        d.lR.rotation.x = w; d.lL.rotation.x = -w; d.aL.rotation.x = -w * .6 + (u.kind === 'cutnyakdien' ? -s * 1.5 : 0) - (u.shieldV > 0 && u.kind === 'pattimura' ? 1.1 : 0); d.aR.rotation.x = u.kind === 'hasanuddin' ? -s * .25 : w * .5 - s * 1.7 - .12; d.aR.rotation.z = -.12; d.aL.rotation.z = .12;
        d.body.rotation.y = s * .35; d.body.scale.y = 1 + b; d.rig.position.y = Math.abs(w) * .12; d.rig.rotation.x = u.dash ? .4 : u.moving ? .1 : 0;
      } else if (d.bob) { d.bob.position.y = Math.abs(w) * .16; d.bob.rotation.z = w * .1; d.bob.rotation.x = s * .35; }
    };
    const tmp = new T.Vector3(), proj = (x, y, z) => { tmp.set(x, y, z).project(cam); return tmp.z < 1 ? [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H] : null; };
    const bar = (x, y, w, h, f, c, sh = 0) => { o2.fillStyle = 'rgba(12,18,16,.82)'; o2.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3); const tot = Math.max(1, f + sh); o2.fillStyle = c; o2.fillRect(x - w / 2, y, w * f / tot, h); if (sh) { o2.fillStyle = '#eef4f7'; o2.fillRect(x - w / 2 + w * f / tot, y, w * sh / tot, h); } };

    V.frame = (dt, now) => {
      for (let i = 0; i < N; i++) { const p = pb[i]; if (p.t < p.l) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(.06, p.y + p.vy * dt); p.z += p.vz * dt; O.position.set(p.x, p.y, p.z); O.rotation.set(p.t * 5, i, 0); O.scale.setScalar(p.s * Math.max(0, 1 - p.t / p.l)); } else O.scale.setScalar(0); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); } bits.instanceMatrix.needsUpdate = true;
      fxs = fxs.filter(f => { f.t += dt; if (f.t >= f.l) { arena.remove(f.m); f.m.material.dispose(); return false; } f.up(f.t / f.l); return true; });
      const live = new Set();
      for (const u of S.units) {
        live.add(u.id); let o = objs.get(u.id);
        if (!o) { o = u.type === 'hero' ? heroModel(u.kind) : u.type === 'minion' ? minionModel(u.kind, u.team) : u.type === 'monster' ? monsterModel(u.kind) : towerModel(u); o.position.set(u.x, 0, u.z); arena.add(o); objs.set(u.id, o);
          if (u.type === 'hero') { const r = flat(ringG, u === S.me ? '#7dff6b' : TEAM[u.team], .85); r.position.y = .07; r.scale.setScalar(1.15); o.add(r); o.userData.ring = r; const c = new T.Mesh(new T.IcosahedronGeometry(1.7, 1), new T.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .28, depthWrite: false })); c.position.y = 1.4; c.visible = false; o.add(c); o.userData.dome = c; } }
        const d = o.userData, seen = S.seen(u, 0);
        if (d.crystal) { d.crystal.rotation.y = now; d.crystal.position.y = d.cy + Math.sin(now * 2) * .12; d.crystal.material.color.set(S.locked(u) ? '#8a96a0' : TEAM[u.team]); }
        else {
          o.position.x = u.x; o.position.z = u.z; let a = PI / 2 - u.face - o.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); o.rotation.y += a * Math.min(1, dt * 14); pose(o, u, dt, now);
          if (u.type === 'hero') {
            d.fall = lerp(d.fall || 0, u.dead ? 1 : 0, Math.min(1, dt * (u.dead ? 7 : 20))); d.rig.rotation.x -= d.fall * 1.5; o.visible = seen && !(u.dead && d.fall > .995); d.ring.visible = !u.dead; d.dome.visible = u.shieldV > 0 && !u.dead; const hid = u.bush >= 0 && !u.dead; if (d.hid !== hid) { d.hid = hid; d.m.transparent = hid; d.m.opacity = hid ? .55 : 1; d.m.needsUpdate = true; }
            o.position.y = u.dash?.leap ? Math.min(3, u.dash.left * 1.2) : 0;
            if (seen && !u.dead) { if (u.dash && Math.random() < .8) bit(u.x, rnd(.3, 1.6), u.z, u.dash.look === 'horse' ? '#e8c98d' : '#fff', { g: 1, l: .35, s: 1.6 }); if (u.recall && Math.random() < .5) { const r = rnd(0, TAU); bit(u.x + Math.cos(r) * 1.2, .1, u.z + Math.sin(r) * 1.2, '#8fd2ff', { vy: 5, g: 0, l: .6 }); } if (u.buffT > 0 && Math.random() < .12) bit(u.x + rnd(-.6, .6), .3, u.z + rnd(-.6, .6), '#53e3a6', { vy: 2.5, g: 0, l: .7 }); if (u.rageT > 0 && Math.random() < .3) bit(u.x + rnd(-.6, .6), 1, u.z + rnd(-.6, .6), '#ff7a2e', { vy: 3, g: 0, l: .4 }); }
          }
        }
        if (d.flash > 0) { d.flash -= dt; d.m.emissive.set(d.flash > 0 ? '#7a5a4a' : '#000'); }
      }
      for (const [id, o] of objs) if (!live.has(id)) {
        const d = o.userData; if (d.crystal) { if (!d.gone) { d.gone = true; d.crystal.visible = false; d.body.scale.y = .2; } continue; }
        d.out = (d.out || 0) + dt * 3; o.scale.setScalar(Math.max(.01, 1.1 * (1 - d.out))); if (d.out >= 1) { arena.remove(o); d.m.dispose(); objs.delete(id); }
      }
      const ps = new Set(); for (const p of S.projs) { ps.add(p.id); let o = shots.get(p.id); if (!o) { o = shotMesh(p); arena.add(o); shots.set(p.id, o); } o.position.set(p.x, p.target || p.look === 'bolt' ? (p.src.type === 'turret' || p.src.type === 'core') ? Math.max(0, 4 * Math.min(1, Math.hypot(p.x - p.target.x, p.z - p.target.z) / 8)) : 0 : 0, p.z); o.rotation.y = -Math.atan2(p.dz || 0, p.dx || 0); if (o.userData.spin) o.userData.spin.rotation.x += dt * 22; if ((p.look === 'wave' || p.look === 'tsunami') && Math.random() < .7) bit(p.x + rnd(-p.w, p.w) * .6, .5, p.z + rnd(-p.w, p.w) * .6, '#dffcff', { vy: 3, l: .5 }); }
      for (const [id, o] of shots) if (!ps.has(id)) { arena.remove(o); shots.delete(id); }
      const zl = new Set(); for (const z of S.zones) { zl.add(z.id); let o = zs.get(z.id); if (!o) { o = new T.Group(); const c = z.team ? '#ff5b3d' : '#4fc3ff'; const a = flat(discG, z.look === 'fire' ? '#ff7a2e' : c, .25), b = flat(thinG, c, .9); a.scale.setScalar(z.r); b.scale.setScalar(z.r); o.add(a, b); arena.add(o); zs.set(z.id, o); if (z.look === 'cannon') { const m = new T.Mesh(ballG, glow('#3a3a3f')); m.scale.setScalar(3); o.add(m); o.userData.ball = m; } } o.position.set(z.x, .1, z.z); if (o.userData.ball) o.userData.ball.position.y = Math.max(0, (z.delay - z.age) * 24); }
      for (const [id, o] of zs) if (!zl.has(id)) { arena.remove(o); zs.delete(id); }

      /* kamera */
      const me = S.me, k = Math.min(1, dt * 7); look.x = lerp(look.x, me.x, k); look.z = lerp(look.z, me.z, k); shake = Math.max(0, shake - dt * 2.2); const D = V.wide ? 39 : 41, sh = V.calm ? 0 : shake * .5;
      cam.clearViewOffset(); cam.position.set(look.x - Math.sin(yaw) * D * .62 + rnd(-sh, sh), D * .79 + rnd(-sh, sh), look.z + Math.cos(yaw) * D * .62); cam.lookAt(look.x, 0, look.z); sun.position.set(look.x - 16, 30, look.z + 14); sun.target.position.set(look.x, 0, look.z);
      const t = me.tgt; tgtRing.visible = !!(t && !t.dead); if (t) { tgtRing.position.set(t.x, .1, t.z); tgtRing.scale.setScalar(t.r + .45); } rangeRing.visible = !me.dead; rangeRing.position.set(me.x, .08, me.z); rangeRing.scale.setScalar(me.range + .4); aimRing.position.x = aimBar.position.x = me.x; aimRing.position.z = aimBar.position.z = me.z;
      R.render(arena, cam);

      /* bar darah, nama, angka */
      o2.clearRect(0, 0, W, H); o2.textAlign = 'center'; o2.textBaseline = 'middle';
      for (const u of S.units) {
        if (u.dead || !S.seen(u, 0)) continue; const hero = u.type === 'hero', bld = u.type === 'turret' || u.type === 'core'; if (u.type === 'minion' && u.hp >= u.maxHp) continue;
        const p = proj(u.x, hero ? 3.7 : u.type === 'core' ? 9.8 : bld ? 7.3 : u.kind === 'naga' ? 5.6 : 2.2, u.z); if (!p || p[0] < -60 || p[0] > W + 60 || p[1] < -30 || p[1] > H + 30) continue; const [x, y] = p, f = u.hp / u.maxHp, c = u === me ? '#6fe04e' : TEAM[u.team];
        if (hero) { const w = 66; bar(x + 7, y, w, 8, f, c, u.shieldV / u.maxHp); o2.fillStyle = 'rgba(12,18,16,.5)'; for (let i = 500; i < u.maxHp; i += 500) o2.fillRect(x + 7 - w / 2 + w * i / u.maxHp, y, 1, 8); o2.fillStyle = '#101b18'; o2.beginPath(); o2.arc(x - w / 2, y + 4, 9.5, 0, TAU); o2.fill(); o2.lineWidth = 2; o2.strokeStyle = c; o2.stroke(); o2.fillStyle = '#fff'; o2.font = '800 11px Nunito, sans-serif'; o2.fillText(u.level, x - w / 2, y + 4.5); o2.font = '800 12px Nunito, sans-serif'; o2.lineWidth = 3; o2.strokeStyle = 'rgba(10,18,16,.85)'; const s = u.stunT > 0 ? 'Pusing' : u.def.name; o2.strokeText(s, x + 7, y - 9); o2.fillStyle = u.stunT > 0 ? '#ffe27a' : '#fff'; o2.fillText(s, x + 7, y - 9); }
        else bar(x, y, bld || u.kind === 'naga' ? 84 : 34, bld ? 8 : 4, f, S.locked(u) ? '#8a96a0' : c);
      }
      for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.t += dt; if (t.t > .85) { texts.splice(i, 1); continue; } const p = proj(t.x, t.y + t.t * 2, t.z); if (!p) continue; o2.globalAlpha = Math.min(1, (1 - t.t / .85) * 2); o2.font = `${t.big ? 22 : 16}px "Lilita One", sans-serif`; o2.lineWidth = 4; o2.strokeStyle = 'rgba(20,16,12,.8)'; o2.strokeText(t.s, ...p); o2.fillStyle = t.c; o2.fillText(t.s, ...p); o2.globalAlpha = 1; }
    };
    V.stage = (dt, now) => {
      o2.clearRect(0, 0, W, H); if (shown) { const a = (performance.now() - shown.userData.born) / 1000; pose(shown, { moving: false, kind: '' }, dt, now); shown.rotation.y = .25 + Math.sin(now * .5) * .35 + Math.max(0, 1 - a * 2.2) ** 2 * 4; if (a % 4 < dt) shown.userData.swing = 1; }
      const w = V.wide; cam.position.set(0, 2.3, w ? 9.4 : 12.4); cam.lookAt(0, w ? 1.75 : 1.8, 0); cam.setViewOffset(W, H, w ? -W * .2 : 0, w ? 0 : H * .25, W, H); R.render(stage, cam);
    };
    V.slow = () => { if (V.ratio > 1) V.ratio = Math.max(1, V.ratio - .5); else if (sun.castShadow) sun.castShadow = false; else return false; V.resize(); return true; };
    V.resize(); return V;
  }
  root.LagaView = View; root.LagaTeam = TEAM;
})(window);
