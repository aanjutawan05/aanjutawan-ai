/* Gaya Wayang Kulit untuk Aanjutawan Ai studio.
 * Bagian carve (alat ukir kulit) dan gl (kompositor kelir WebGL2) diadaptasi dari kode Lemo-Opuscar:
 *   Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab. MIT License:
 *   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 *   documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 *   rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 *   persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and
 *   this permission notice shall be included in all copies or substantial portions of the Software.
 *   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 *   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 *   COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 *   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 * Boneka, latar, gunungan dan sutradara adegan: kode asli Aanjutawan Ai. */
(function () {
'use strict';
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Piyingxi (皮影, shadow puppet) "hide carving" (刻皮) tools: each piece of donkey hide = one pre-rendered transmittance texture (colour = colour of the light let through; cut-outs = transparent; ink lines = near black)
// Drawn onto the transmittance canvas with multiply, so overlapping pieces of hide naturally come out darker. Coordinate unit = 1 px on the 1920×1080 screen (camera at 1×).
const SS = 3;                 // texture pixels per unit (still sharp in a 2.8× close-up)
const DYE = {
  red: '#b8211a', crim: '#8e1813', orange: '#d9541c', yellow: '#dc9d1e', gold: '#c98a26',
  green: '#236e3a', jade: '#2f8a5c', teal: '#22647e', blue: '#2a5690', hide: '#e2bd80', hide2: '#cf9f5e',
  ink: '#1a100a', brown: '#6b3a1c', white: '#f4ead2', skin: '#efcf98'
};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; }

// Smooth closed path (quadratic curves through the midpoints)
function smooth(g, pts, closed = true) {
  const n = pts.length; if (n < 2) return;
  if (!closed) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    g.lineTo(pts[n - 1][0], pts[n - 1][1]); return;
  }
  const m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  const s = m(0); g.moveTo(s[0], s[1]);
  for (let i = 1; i <= n; i++) { const p = pts[i % n], q = m(i); g.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  g.closePath();
}
// Closed polyline (sharp corners, for jagged, knife-cut-looking edges)
function poly(g, pts, closed = true) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (closed) g.closePath(); }

// One piece of hide: box = [x0,y0,x1,y1] (units, relative to the pivot), draw(g) draws in unit coordinates, pivot at the origin
function piece(box, draw, opt = {}) {
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, K = opt.ss || SS;
  const [c, g] = canvas(w * K, h * K);
  g.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g);
  if (opt.tex !== false) hideTexture(c, g, opt.seed || 0);
  return { c, x0, y0, w, h };
}
// Donkey-hide texture: mottled density of the translucent hide + fibres + uneven hand dyeing; after multiplying it in, the original alpha restores the cut-outs
let HIDE = null;
function hideCanvas() {
  if (HIDE) return HIDE;
  const N = 512, [c, g] = canvas(N, N), id = g.createImageData(N, N), d = id.data;
  const h = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const w = (a, b) => h(((a % 64) + 64) % 64, ((b % 64) + 64) % 64);   // 64-cell period → tileable
    return (w(i, j) * (1 - u) + w(i + 1, j) * u) * (1 - v) + (w(i, j + 1) * (1 - u) + w(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const f = vn(x / 64, y / 64) * .5 + vn(x / 32, y / 32) * .3 + vn(x / 8, y / 8) * .2;
    const sp = h(x, y) > .985 ? .8 : 1;
    const v = (.8 + .22 * f) * sp, i = (y * N + x) * 4;
    d[i] = Math.min(255, v * 255); d[i + 1] = Math.min(255, v * 250); d[i + 2] = Math.min(255, v * 238); d[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  g.globalAlpha = .1; g.strokeStyle = '#6a4a2a'; g.lineWidth = .8;
  for (let k = 0; k < 900; k++) { const x = h(k, 1) * N, y = h(k, 2) * N, a = h(k, 3) * 6.28, l = 6 + h(k, 4) * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  HIDE = c; return c;
}
function hideTexture(c, g, seed) {
  const [m, mg] = canvas(c.width, c.height); mg.drawImage(c, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const pat = g.createPattern(hideCanvas(), 'repeat'); pat.setTransform(new DOMMatrix([1, 0, 0, 1, (seed * 137) % 512, (seed * 71) % 512]));
  g.globalCompositeOperation = 'multiply'; g.fillStyle = pat; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
  g.restore();
}
function drawPiece(g, p) { g.drawImage(p.c, p.x0, p.y0, p.w, p.h); }

// —— Basic hide-carving operations ——
function fill(g, col, pathFn, rule = 'evenodd') { g.beginPath(); pathFn(g); g.fillStyle = col; g.fill(rule); }
function cut(g, pathFn, rule = 'evenodd') {       // Cut out: destination-out; set opaque black first (the alpha of fillStyle decides how much is removed)
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.strokeStyle = '#000';
  g.beginPath(); pathFn(g); g.fill(rule); g.restore();
}
function cutLine(g, w, pathFn) {  // carve one thin slit
  g.save(); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pathFn(g); g.stroke(); g.restore();
}
function ink(g, w, pathFn, col = DYE.ink) { g.beginPath(); pathFn(g); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
// Clip the current content to inside pathFn (for atop drawing)
function within(g, pathFn, fn) { g.save(); g.beginPath(); pathFn(g); g.clip('evenodd'); fn(); g.restore(); }

// —— Pattern library (all used inside the caller's clip region) ——
// Fish-scale armour: rows of small crescent slits
function scales(g, x0, y0, x1, y1, r = 7, w = 1.3) {
  let row = 0;
  for (let y = y0; y < y1 + r; y += r * 1.05, row++) {
    for (let x = x0 - r + (row % 2) * r; x < x1 + r; x += r * 2) {
      cutLine(g, w, q => { q.arc(x, y, r * .9, .15 * Math.PI, .85 * Math.PI); });
    }
  }
}
// Cloud-head scroll: spiral slit + teardrop hole
function cloud(g, x, y, r, rot = 0, w = 1.4, flip = 1) {
  cutLine(g, w, q => {
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * Math.PI * 2.2, rr = r * (1 - i / 40 * .78);
      const px = x + Math.cos(rot + a * flip) * rr, py = y + Math.sin(rot + a * flip) * rr;
      if (i === 0) q.moveTo(px, py); else q.lineTo(px, py);
    }
  });
  cut(g, q => { q.arc(x + Math.cos(rot + Math.PI * 2.2 * flip) * r * .2, y + Math.sin(rot + Math.PI * 2.2 * flip) * r * .2, r * .16, 0, Math.PI * 2); });
}
// String of beads: a row of small round holes
function beads(g, pts, r) { cut(g, q => { for (const [x, y] of pts) { q.moveTo(x + r, y); q.arc(x, y, r, 0, Math.PI * 2); } }); }
function beadLine(g, x0, y0, x1, y1, r, gap) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(L / gap)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  beads(g, pts, r);
}
// Plum blossom: five small round holes as petals
function plum(g, x, y, r) { const pts = []; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } beads(g, pts, r * .62); }
// Water ripples: a row of parallel arc slits
function waves(g, x0, y0, x1, y1, r = 8, w = 1.3) {
  for (let y = y0, row = 0; y < y1; y += r * .9, row++)
    for (let x = x0 + (row % 2) * r; x < x1 + r; x += r * 2)
      cutLine(g, w, q => { q.arc(x, y, r, 1.1 * Math.PI, 1.9 * Math.PI); });
}
// Fret pattern (回纹, square meander)
function meander(g, x0, y, x1, s = 6, w = 1.2) {
  cutLine(g, w, q => {
    q.moveTo(x0, y);
    for (let x = x0; x < x1 - s * 2; x += s * 2) { q.lineTo(x, y - s); q.lineTo(x + s * 1.4, y - s); q.lineTo(x + s * 1.4, y - s * .3); q.lineTo(x + s * .7, y - s * .3); q.lineTo(x + s * .7, y); q.lineTo(x + s * 2, y); }
  });
}
// Rivet (joint pin): small dark ring + light-coloured thread knot (drawn on the transmittance canvas, world coordinates)
function rivet(g, x, y, r = 3.4) {
  g.save(); g.globalCompositeOperation = 'multiply';
  g.beginPath(); g.arc(x, y, r * .74, 0, Math.PI * 2); g.strokeStyle = '#2e1c10'; g.lineWidth = r * .52; g.stroke();
  g.beginPath(); g.arc(x, y, r * .48, 0, Math.PI * 2); g.fillStyle = '#b58a5e'; g.fill();
  g.restore();
}

// —— Dense cut-out patterns (large areas let light through, leaving only thin strips of hide) ——
// Open fish scales: each scale carved as one thick crescent hole
function scalesOpen(g, x0, y0, x1, y1, r = 7) {
  cut(g, q => {
    let row = 0;
    for (let y = y0; y < y1 + r; y += r * .95, row++)
      for (let x = x0 - r + (row % 2) * r; x < x1 + r; x += r * 2) {
        q.moveTo(x + Math.cos(.08 * Math.PI) * r * .86, y + Math.sin(.08 * Math.PI) * r * .86);
        q.arc(x, y, r * .86, .08 * Math.PI, .92 * Math.PI);
        q.arc(x, y - r * .18, r * .5, .88 * Math.PI, .12 * Math.PI, true); q.closePath();
      }
  }, 'nonzero');
}
// Diamond lattice (brocade pattern, 锦纹)
function lattice(g, x0, y0, x1, y1, s = 10, w = 2.2) {
  cut(g, q => {
    let row = 0;
    for (let y = y0; y < y1 + s; y += s / 2, row++)
      for (let x = x0 + (row % 2) * s / 2; x < x1 + s; x += s) {
        const h = s / 2 - w; q.moveTo(x, y - h * .9); q.lineTo(x + h, y); q.lineTo(x, y + h * .9); q.lineTo(x - h, y); q.closePath();
      }
  }, 'nonzero');
}
// Ancient-coin pattern: a square of hide left inside a round hole
function coin(g, x, y, r) { cut(g, q => { q.arc(x, y, r, 0, Math.PI * 2); q.rect(x - r * .38, y - r * .38, r * .76, r * .76); }, 'evenodd'); }
// Thick stripes (rock strata / mountain pattern): carve wide slits along the curves fn(x)+k*gap
function strata(g, x0, x1, fn, n, gap, w) {
  for (let k = 1; k <= n; k++) cutLine(g, w, q => { for (let x = x0; x <= x1; x += 8) { const y = fn(x) + k * gap; if (x === x0) q.moveTo(x, y); else q.lineTo(x, y); } });
}

// Flame tongue (traditional flame pattern): wide root, swelling belly, tip curling to one side into a small hook. Local coordinates: root at (0,0), grows toward -y, height h, width w, dir=±1 curl direction
function flameTongue(q, h, w, dir = 1) {
  const d = dir;
  q.moveTo(-w / 2, 0);
  q.bezierCurveTo(-w * .75, -h * .3, -w * .25 * d - w * .1, -h * .55, w * .15 * d, -h * .82);
  q.bezierCurveTo(w * .3 * d, -h * .95, w * .55 * d, -h * 1.02, w * .62 * d, -h * .9);      // hook tip
  q.bezierCurveTo(w * .52 * d, -h * .93, w * .38 * d, -h * .88, w * .36 * d, -h * .76);
  q.bezierCurveTo(w * .55, -h * .5, w * .62, -h * .22, w / 2, 0);
  q.closePath();
}
// Tapered crack: carve a slit along a polyline, wide in the middle and pointed at both ends
function cutTaper(g, pts, w) {
  if (pts.length < 2) return;
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const k = Math.sin(Math.PI * (i / (n - 1))) * .9 + .1, ww = w * k / 2;
    L.push([pts[i][0] - dy / l * ww, pts[i][1] + dx / l * ww]); R.push([pts[i][0] + dy / l * ww, pts[i][1] - dx / l * ww]);
  }
  cut(g, q => { q.moveTo(...L[0]); for (const p of L) q.lineTo(...p); for (let i = n - 1; i >= 0; i--) q.lineTo(...R[i]); q.closePath(); }, 'nonzero');
}

// Piyingxi (皮影, Chinese shadow puppet) screen compositing (WebGL2): image = tonemap( light field × donkey-hide transmittance × cloth weave ) + foreground layer + glow
// Inputs: tr (transmittance, white = fully transparent), front (premultiplied RGBA foreground: stage frame, audience, backstage scenes, subtitles), optional lmap (light map, r×6 = brightness)
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0,1); }`;
const SCREEN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D tr, front, lmap; uniform vec2 res; uniform vec3 cam; uniform vec4 rect;
uniform vec4 lamps[10]; uniform float sigB, sigC, amb, expo, haze, time, useMap, cloth, fade, frontOnly, mir;
uniform vec3 lcol, hotcol, fadeCol;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.0; for (int i=0;i<4;i++){ s += a*vn(p); p *= 2.03; a *= .5; } return s; }
void main(){
  vec2 px = vec2(uv.x, 1.0-uv.y) * res;                 // viewport pixels (y down)
  vec2 s = cam.xy + (px - res*.5) / cam.z * vec2(mir, 1.0);   // screen coordinates (mir = -1: seen from behind the screen)
  vec4 F = texture(front, uv);
  if (frontOnly > .5) { o = vec4(mix(F.rgb, fadeCol, fade), 1); return; }
  // Heat haze: distortion drifting upward
  vec2 hz = vec2(vn(s*.018 + vec2(0.0, time*2.6)) - .5, vn(s*.021 + vec2(5.0, time*3.1)) - .5) * haze;
  vec3 T = texture(tr, uv + hz / res * cam.z).rgb * (1.0 - fade * 0.0);
  // Light field
  vec3 L;
  if (useMap > .5) { L = texture(lmap, uv).rgb * 6.0 * lcol; }
  else {
    float Ls = 0.0, Lh = 0.0, tot = 0.0;
    for (int k=0;k<10;k++){ vec4 lp = lamps[k]; if (lp.z <= 0.0) continue; vec2 d = s - lp.xy; float r2 = dot(d,d);
      Ls += lp.z * exp(-r2/(2.0*sigB*sigB)); Lh += lp.z * lp.w * exp(-r2/(2.0*sigC*sigC)); tot += lp.z; }
    L = (Ls + amb*tot) * lcol + Lh * hotcol;
  }
  // Cloth weave: fine warp and weft + fibre noise + large-scale variation in density
  float th = .5 + .5*sin(s.x*2.6 + vn(s*.35)*2.0) * sin(s.y*2.6 + vn(s.yx*.35)*2.0);
  float cl = 1.0 - cloth*(.05*th + .05*vn(s*1.7) + .09*(fbm(s*.0045) - .5) + .03*(h2(floor(s*1.3)) - .5));
  float ed = smoothstep(0.0, 70.0, s.x-rect.x) * smoothstep(0.0, 70.0, rect.z-s.x) * smoothstep(0.0, 60.0, s.y-rect.y) * smoothstep(0.0, 60.0, rect.w-s.y);
  float inside = step(rect.x, s.x) * step(s.x, rect.z) * step(rect.y, s.y) * step(s.y, rect.w);
  vec3 hdr = L * T * cl * (.62 + .38*ed) * expo;
  vec3 c = 1.0 - exp(-hdr);
  c *= inside;
  c = F.rgb + c * (1.0 - F.a);
  c = mix(c, fadeCol, fade);
  o = vec4(c, 1);
}`;
const DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 px; uniform float thr;
vec3 t(vec2 q){ vec3 c = texture(src,q).rgb; float l = dot(c, vec3(.3,.55,.15)); return c * smoothstep(thr, thr+.2, l); }
void main(){ o = vec4(t(uv)*.25 + (t(uv+px*vec2(1,1)) + t(uv+px*vec2(-1,1)) + t(uv+px*vec2(1,-1)) + t(uv+px*vec2(-1,-1)))*.1875, 1); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 dir;
void main(){ float w[5] = float[](.2270270270, .1945945946, .1216216216, .0540540541, .0162162162);
  vec3 c = texture(src,uv).rgb*w[0]; for(int i=1;i<5;i++){ c += (texture(src,uv+dir*float(i)*1.5).rgb + texture(src,uv-dir*float(i)*1.5).rgb)*w[i]; } o = vec4(c,1); }`;
const COMP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D scene, b1, b2, b3; uniform float bloom, vign, sat, contrast; uniform vec3 bcol, tint;
void main(){
  vec3 c = texture(scene, uv).rgb;
  vec3 B = texture(b1,uv).rgb*.5 + texture(b2,uv).rgb*.7 + texture(b3,uv).rgb*.8;
  c += B * bloom * bcol;
  c = clamp(c, 0.0, 1.0);
  float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
  c = mix(c, c*c*(3.0-2.0*c), contrast);
  c *= tint;
  vec2 d = uv - .5; float vv = vign * smoothstep(.25, .95, dot(d*vec2(1.25, 1.0), d*vec2(1.25, 1.0))*2.2); c *= mix(vec3(1.0), vec3(.7, .47, .25), vv);
  o = vec4(clamp(c, 0.0, 1.0), 1);
}`;
function makeGL(cv) {
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const W = cv.width, H = cv.height;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const P = { screen: prog(SCREEN), down: prog(DOWN), blur: prog(BLUR), comp: prog(COMP) };
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; };
  const fbo = (w, h) => { const t = tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const T = { tr: tex(), front: tex(), lmap: tex() };
  const A = fbo(W, H), D = [fbo(W / 2, H / 2), fbo(W / 4, H / 4), fbo(W / 8, H / 8)], Dt = [fbo(W / 2, H / 2), fbo(W / 4, H / 4), fbo(W / 8, H / 8)];
  const up = (t, c, premul) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  const U = (p, n) => gl.getUniformLocation(p, n);
  const bindT = (p, name, t, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U(p, name), unit); };
  const draw = (f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : W, f ? f.h : H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  // o: {cam:[cx,cy,z], rect, lamps:[[x,y,I,core]..], sigB, sigC, amb, expo, haze, time, lcol, hotcol, cloth, fade, frontOnly, bloom, thr, vign, sat, contrast, bcol, tint}
  function render(tr, front, o, lmap) {
    up(T.tr, tr, false); up(T.front, front, true); if (lmap) up(T.lmap, lmap, false);
    let p = P.screen; gl.useProgram(p);
    bindT(p, 'tr', T.tr, 0); bindT(p, 'front', T.front, 1); bindT(p, 'lmap', T.lmap, 2);
    gl.uniform2f(U(p, 'res'), W, H); gl.uniform3f(U(p, 'cam'), ...(o.cam || [960, 540, 1])); gl.uniform4f(U(p, 'rect'), ...(o.rect || [0, 0, 1920, 1080]));
    const lv = new Float32Array(40); (o.lamps || []).slice(0, 10).forEach((l, i) => lv.set([l[0], l[1], l[2], l[3] ?? 1], i * 4));
    gl.uniform4fv(U(p, 'lamps'), lv);
    const f1 = (n, v) => gl.uniform1f(U(p, n), v);
    f1('sigB', o.sigB ?? 650); f1('sigC', o.sigC ?? 110); f1('amb', o.amb ?? .35); f1('expo', o.expo ?? 2.2); f1('haze', o.haze ?? 0); f1('time', o.time ?? 0);
    f1('mir', o.mir ?? 1); f1('useMap', lmap ? 1 : 0); f1('cloth', o.cloth ?? 1); f1('fade', o.fade ?? 0); f1('frontOnly', o.frontOnly ? 1 : 0);
    gl.uniform3f(U(p, 'lcol'), ...(o.lcol || [1, .77, .46])); gl.uniform3f(U(p, 'hotcol'), ...(o.hotcol || [1, .9, .62])); gl.uniform3f(U(p, 'fadeCol'), ...(o.fadeCol || [0, 0, 0]));
    draw(A);
    // Glow
    let src = A.t;
    for (let i = 0; i < 3; i++) {
      p = P.down; gl.useProgram(p); bindT(p, 'src', src, 0); gl.uniform2f(U(p, 'px'), 1 / D[i].w, 1 / D[i].h); gl.uniform1f(U(p, 'thr'), i === 0 ? (o.thr ?? .72) : 0); draw(D[i]);
      p = P.blur; gl.useProgram(p); bindT(p, 'src', D[i].t, 0); gl.uniform2f(U(p, 'dir'), 1 / D[i].w, 0); draw(Dt[i]);
      bindT(p, 'src', Dt[i].t, 0); gl.uniform2f(U(p, 'dir'), 0, 1 / D[i].h); draw(D[i]);
      src = D[i].t;
    }
    p = P.comp; gl.useProgram(p);
    bindT(p, 'scene', A.t, 0); bindT(p, 'b1', D[0].t, 1); bindT(p, 'b2', D[1].t, 2); bindT(p, 'b3', D[2].t, 3);
    const f2 = (n, v) => gl.uniform1f(U(p, n), v);
    f2('bloom', o.bloom ?? .35); f2('vign', o.vign ?? .35); f2('sat', o.sat ?? 1.05); f2('contrast', o.contrast ?? .12);
    gl.uniform3f(U(p, 'bcol'), ...(o.bcol || [1, .82, .6])); gl.uniform3f(U(p, 'tint'), ...(o.tint || [1, 1, 1]));
    draw(null);
  }
  return { render, gl };
}

// Jointed hide puppets for "Arek-Arek Suroboyo": pemuda (two variants) and the radio orator.
// Profile facing right (+x). Units = cloth px at scale 1. Waist = origin; y down.

// —— matrices (canvas order a,b,c,d,e,f) ——
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const Tm = (x, y) => [1, 0, 0, 1, x, y];
const Rm = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const Sm = (x, y = x) => [x, 0, 0, y, 0, 0];
const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];

const JT = { neck: [6, -150], shF: [12, -134], shB: [-2, -138], hipF: [6, -2], hipB: [-6, -2], chestRod: [4, -112] };
const UA = 70, FA = 66;

// —— head ——
const PROFILE = [[6, 0], [11, -9], [17, -15], [21, -17], [20, -21], [17, -23], [22, -26], [19, -28], [22, -30], [21, -33], [24, -37], [30, -42], [23, -51], [21, -57], [22, -63]];
function head(kind) {
  return piece([-42, -112, 44, 10], g => {
    // neck strip + throat (open face: only thin strips of hide remain)
    const neck = q => poly(q, [[-9, 2], [7, 2], [11, -9], [-6, -16]]);
    fill(g, DYE.skin, neck); ink(g, 1.6, neck);
    // hair / back of head
    const hair = q => smooth(q, [[20, -64], [6, -68], [-14, -68], [-26, -58], [-29, -42], [-25, -27], [-16, -18], [-9, -22], [-9, -36], [-2, -50], [10, -58]]);
    fill(g, DYE.ink, hair);
    within(g, hair, () => { for (let k = 0; k < 6; k++) cutLine(g, .8, q => { q.moveTo(-4 - k * 3.4, -62); q.quadraticCurveTo(-22 - k, -44 + k * 2, -15 - k * 1.2, -22 + k); }); });
    // open face: profile line, cheek strip, ear
    ink(g, 2.4, q => poly(q, PROFILE, false));
    ink(g, 1.3, q => { q.moveTo(-6, -16); q.quadraticCurveTo(4, -12, 17, -16); });
    ink(g, 1.4, q => { q.moveTo(-9, -36); q.bezierCurveTo(-14, -38, -15, -27, -9, -28); });
    // eye + brow (calm, resolute)
    ink(g, 1.6, q => { q.moveTo(19, -48); q.quadraticCurveTo(12, -52, 5, -48.5); q.quadraticCurveTo(12, -46, 19, -48); });
    g.beginPath(); g.arc(13.5, -48.6, 1.9, 0, 7); g.fillStyle = DYE.ink; g.fill();
    fill(g, DYE.ink, q => smooth(q, [[22, -55], [12, -58], [2, -57], [3, -55], [12, -55.5], [21, -53]]));
    ink(g, 1.2, q => { q.moveTo(21, -31); q.lineTo(15, -30.5); });
    ink(g, 1.1, q => { q.moveTo(24.5, -38.5); q.quadraticCurveTo(21, -39, 22, -36); });
    if (kind === 'band') {
      // red-and-white headband with a flying knot
      const band = q => poly(q, [[23, -62], [22, -71], [-27, -66], [-26, -57]]);
      fill(g, DYE.red, band); ink(g, 1.4, band);
      const band2 = q => poly(q, [[22, -71], [21, -77], [-27, -73], [-27, -66]]);
      fill(g, DYE.white, band2); ink(g, 1.4, band2);
      const tail = q => smooth(q, [[-26, -70], [-40, -62], [-42, -50], [-36, -54], [-30, -60]]);
      fill(g, DYE.red, tail); ink(g, 1.3, tail);
      const top = q => smooth(q, [[21, -77], [14, -90], [-4, -96], [-20, -90], [-27, -75]]);
      fill(g, DYE.ink, top); within(g, top, () => { for (let k = 0; k < 5; k++) cutLine(g, .8, q => { q.moveTo(-18 + k * 8, -78); q.quadraticCurveTo(-14 + k * 8, -88, -6 + k * 7, -92); }); });
    } else {
      // peci: black velvet cap, carved band
      const peci = q => poly(q, [[24, -61], [23, -88], [17, -95], [-22, -95], [-28, -88], [-29, -60]]);
      fill(g, DYE.ink, peci);
      within(g, peci, () => {
        cutLine(g, 1.1, q => { q.moveTo(-27, -68); q.lineTo(23, -69); });
        cutLine(g, 1.1, q => { q.moveTo(-27, -90); q.lineTo(20, -90.5); });
        for (let x = -22; x < 20; x += 7) cut(g, q => { q.moveTo(x, -75); q.lineTo(x + 3, -79); q.lineTo(x, -83); q.lineTo(x - 3, -79); q.closePath(); });
      });
    }
  }, { seed: kind === 'band' ? 3 : 4 });
}
// —— torso ——
function torso(shirt, belt, pocket) {
  const body = q => smooth(q, [[-24, 6], [-27, -50], [-30, -112], [-22, -146], [-6, -158], [12, -156], [28, -138], [33, -104], [29, -56], [27, 6]]);
  return piece([-38, -168, 44, 16], g => {
    fill(g, shirt, body);
    within(g, body, () => { lattice(g, -30, -120, 32, -20, 13, 2.4); });
    // placket + bead buttons left as a strip
    ink(g, 1.4, q => { q.moveTo(25, -140); q.lineTo(22, 4); });
    within(g, body, () => beadLine(g, 18, -128, 16, -14, 2.2, 18));
    // collar: two carved flaps
    const col = q => poly(q, [[-4, -158], [14, -156], [24, -138], [10, -144], [2, -132]]);
    fill(g, shirt, col); cut(g, q => q.arc(10, -148, 3, 0, 7)); ink(g, 1.4, col);
    if (pocket) { const pk = q => q.rect(4, -118, 18, 16); ink(g, 1.4, pk); cutLine(g, 1, q => { q.moveTo(6, -108); q.lineTo(20, -108); }); }
    // belt with coin holes
    const bt = q => poly(q, [[-25, -8], [28, -8], [28, 6], [-25, 6]]);
    fill(g, belt, bt); within(g, bt, () => { for (let x = -18; x < 26; x += 11) coin(g, x, -1, 4); }); ink(g, 1.4, bt);
    ink(g, 2.0, body);
  }, { seed: 5 });
}
// —— limbs ——
function upperArm(dye) {
  const sh = q => { q.moveTo(-14, 0); q.arc(0, 0, 14, Math.PI, 0); q.lineTo(10, UA); q.lineTo(-10, UA); q.closePath(); };
  return piece([-16, -16, 16, UA + 6], g => { fill(g, dye, sh); within(g, sh, () => scalesOpen(g, -14, 8, 14, UA - 6, 5.2)); ink(g, 1.6, sh); }, { seed: 6 });
}
function foreArm(dye) {
  const sl = q => { q.moveTo(-11, 0); q.arc(0, 0, 11, Math.PI, 0); q.lineTo(8, FA - 14); q.lineTo(-8, FA - 14); q.closePath(); };
  const hand = q => smooth(q, [[-8, FA - 16], [9, FA - 16], [12, FA - 4], [8, FA + 8], [-2, FA + 12], [-9, FA + 4]]);
  return piece([-14, -13, 15, FA + 16], g => {
    fill(g, dye, sl); within(g, sl, () => { for (let y = 10; y < FA - 18; y += 9) cutLine(g, 1.3, q => { q.moveTo(-6, y); q.quadraticCurveTo(0, y + 3, 6, y); }); }); ink(g, 1.5, sl);
    fill(g, DYE.skin, hand); ink(g, 1.4, hand); ink(g, 1, q => { q.moveTo(-3, FA - 4); q.lineTo(8, FA - 2); q.moveTo(-3, FA + 2); q.lineTo(7, FA + 4); });
  }, { seed: 7 });
}
function leg(dye) {
  const tr = q => poly(q, [[-20, -8], [20, -8], [22, 40], [16, 120], [13, 178], [-11, 178], [-15, 120], [-20, 40]]);
  const foot = q => smooth(q, [[-11, 176], [13, 176], [30, 186], [36, 196], [-12, 198]]);
  return piece([-24, -12, 40, 202], g => {
    fill(g, dye, tr); within(g, tr, () => { lattice(g, -18, 10, 20, 168, 11, 2.2); }); ink(g, 1.7, tr);
    ink(g, 2, q => { q.moveTo(-14, 172); q.lineTo(14, 172); });
    fill(g, DYE.skin, foot); ink(g, 1.5, foot);
  }, { seed: 8 });
}
function bambu() {   // bamboo spear, grip at origin, points along +x
  return piece([-170, -10, 330, 10], g => {
    const sh = q => { q.moveTo(-165, -5); q.lineTo(270, -5); q.lineTo(325, 0); q.lineTo(270, 5); q.lineTo(-165, 5); q.closePath(); };
    fill(g, DYE.yellow, sh); for (let x = -120; x < 260; x += 70) ink(g, 2.2, q => { q.moveTo(x, -5); q.lineTo(x, 5); });
    cutLine(g, 1, q => { q.moveTo(-150, 0); q.lineTo(250, 0); }); ink(g, 1.4, sh);
  }, { seed: 9 });
}
const CAST = {};
function buildCast() {
  if (CAST.ok) return CAST;
  CAST.pemudaA = { head: head('band'), torso: torso(DYE.hide, DYE.red, false), ua: upperArm(DYE.orange), fa: foreArm(DYE.orange), leg: leg(DYE.teal), legB: leg('#1f5568') };
  CAST.pemudaB = { head: head('peci'), torso: torso(DYE.white, DYE.ink, false), ua: upperArm(DYE.green), fa: foreArm(DYE.green), leg: leg(DYE.brown), legB: leg('#55301a') };
  CAST.orator = { head: head('peci'), torso: torso(DYE.gold, DYE.brown, true), ua: upperArm(DYE.red), fa: foreArm(DYE.red), leg: leg(DYE.hide2), legB: leg('#b68a50') };
  CAST.bambu = bambu();
  CAST.ok = true; return CAST;
}
// 2-bone IK in the body frame: shoulder S, target H, bend sign b → [upper angle, fore angle] (0 = pointing down)
function ik(S, H, b) {
  let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy);
  const L = UA + FA - 2; if (d > L) { dx *= L / d; dy *= L / d; d = L; } d = Math.max(d, 20);
  const phi = Math.atan2(dy, dx), c = Math.max(-1, Math.min(1, (UA * UA + d * d - FA * FA) / (2 * UA * d)));
  const a1 = phi + b * Math.acos(c), E = [S[0] + Math.cos(a1) * UA, S[1] + Math.sin(a1) * UA];
  const a2 = Math.atan2(S[1] + dy - E[1], S[0] + dx - E[0]);
  return [a1 - Math.PI / 2, a2 - Math.PI / 2];
}
function put(g, M, p) { g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]); g.drawImage(p.c, p.x0, p.y0, p.w, p.h); }
// pose: {who, x, y, sc, dir, rot, head, legF, legB, hF, hB, bF, bB, spear, spearA, blur, alpha}
function drawPuppet(g, C, p) {
  const K = buildCast(), P = K[p.who];
  const B = mul(C, mul(Tm(p.x, p.y), mul(Sm((p.sc || 1) * (p.dir || 1), p.sc || 1), Rm(p.rot || 0))));
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = p.alpha ?? 1; if (p.blur) g.filter = `blur(${p.blur}px)`;
  const arm = (side, Pua, Pfa) => {
    const S = side === 'F' ? JT.shF : JT.shB, H = side === 'F' ? p.hF : p.hB, [a1, a2] = ik(S, H, side === 'F' ? (p.bF ?? 1) : (p.bB ?? 1));
    const Mu = mul(B, mul(Tm(...S), Rm(a1))); put(g, Mu, Pua);
    const E = ap(mul(Tm(...S), Rm(a1)), 0, UA), Mf = mul(B, mul(Tm(...E), Rm(a2))); put(g, Mf, Pfa);
    return ap(Mf, 0, FA);
  };
  const hB = arm('B', P.ua, P.fa);
  put(g, mul(B, mul(Tm(...JT.hipB), Rm(p.legB || 0))), P.legB);
  put(g, mul(B, mul(Tm(...JT.hipF), Rm(p.legF || 0))), P.leg);
  if (P.skirt) put(g, B, P.skirt);
  put(g, B, P.torso);
  put(g, mul(B, mul(Tm(...JT.neck), Rm(p.head || 0))), P.head);
  if (p.spear) {
    const hb = ap(mul(Sm(1), Tm(0, 0)), ...p.hB);
    const a = p.spearA ?? Math.atan2(p.hF[1] - p.hB[1], p.hF[0] - p.hB[0]);
    put(g, mul(B, mul(Tm(hb[0], hb[1] + 4), Rm(a))), K.bambu);
  }
  const hF = arm('F', P.ua, P.fa);
  g.restore();
  return { rods: [ap(B, ...JT.chestRod), hF, hB], k: Math.hypot(B[0], B[1]) };
}
function drawRods(g, rods, k, len = 900, alpha = .6) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${2.2 * k}px)`; g.globalAlpha = alpha;
  rods.forEach((p, i) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - (90 - i * 40) * k, p[1] + len * k); g.strokeStyle = '#2a1a10'; g.lineWidth = (i ? 2.8 : 4.2) * k; g.stroke(); g.beginPath(); g.arc(p[0], p[1], (i ? 3 : 4) * k, 0, 7); g.fillStyle = '#2a1a10'; g.fill(); });
  g.restore();
}

// Carved scenery for "Arek-Arek Suroboyo" (all original): hotel with tower, flag strips, gunungan, aircraft, leaflets,
// radio microphone, kampung roofline, flames, ruins, plaques. World = the 1080×1920 cloth.


const GROUND = 1830;
// —— ground strip: meander band + coin holes ——
function groundStrip() {
  return piece([0, GROUND - 20, 1080, 1920], g => {
    const s = q => { q.moveTo(0, GROUND); for (let x = 0; x <= 1080; x += 40) q.lineTo(x, GROUND - 6 * Math.sin(x * .013)); q.lineTo(1080, 1920); q.lineTo(0, 1920); q.closePath(); };
    fill(g, DYE.brown, s); within(g, s, () => { meander(g, 10, GROUND + 26, 1070, 8, 2.2); for (let x = 30; x < 1080; x += 52) coin(g, x, GROUND + 62, 11); }); ink(g, 2.2, s);
  }, { ss: 2, seed: 20 });
}
// —— hotel facade + tower (generic colonial hotel, not a copy of any building) ——
function hotel() {
  return piece([20, 740, 1060, GROUND + 4], g => {
    const R = mulberry(4);
    // main block
    const blk = q => poly(q, [[40, 1250], [1040, 1250], [1040, GROUND], [40, GROUND]]);
    fill(g, DYE.hide, blk);
    within(g, blk, () => {
      for (let i = 0; i < 9; i++) { const x = 70 + i * 108; // arcade arches ground floor
        cut(g, q => { q.moveTo(x, GROUND - 10); q.lineTo(x, 1650); q.arc(x + 40, 1650, 40, Math.PI, 0); q.lineTo(x + 80, GROUND - 10); q.closePath(); });
        // upper windows: lattice panes
        const w = q => q.rect(x + 12, 1340, 56, 150);
        within(g, w, () => lattice(g, x + 12, 1340, x + 68, 1490, 12, 2.2)); ink(g, 1.6, w);
        cut(g, q => { q.arc(x + 40, 1325, 9, 0, 7); });
      }
      meander(g, 50, 1560, 1030, 9, 2.4);
      strata(g, 40, 1040, x => 1262, 3, 12, 3);
    });
    ink(g, 2.2, blk);
    // tiled roof eave
    const roof = q => poly(q, [[20, 1262], [1060, 1262], [1000, 1200], [80, 1200]]);
    fill(g, DYE.red, roof); within(g, roof, () => scalesOpen(g, 20, 1200, 1060, 1262, 10)); ink(g, 2, roof);
    // tower
    const tw = q => poly(q, [[400, 1210], [680, 1210], [680, 830], [400, 830]]);
    fill(g, DYE.gold, tw);
    within(g, tw, () => {
      cut(g, q => { q.moveTo(470, 1210); q.lineTo(470, 1080); q.arc(540, 1080, 70, Math.PI, 0); q.lineTo(610, 1210); q.closePath(); });
      cut(g, q => { q.arc(540, 930, 44, 0, 7); q.arc(540, 930, 30, 0, 7); }, 'evenodd');
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cutLine(g, 2, q => { q.moveTo(540 + Math.cos(a) * 12, 930 + Math.sin(a) * 12); q.lineTo(540 + Math.cos(a) * 26, 930 + Math.sin(a) * 26); }); }
      for (let y = 860; y < 1000; y += 26) { cut(g, q => q.rect(415, y, 30, 16)); cut(g, q => q.rect(635, y, 30, 16)); }
      lattice(g, 480, 1000, 600, 1040, 12, 2);
    });
    ink(g, 2.2, tw);
    // parapet on top of the tower
    const par = q => { q.moveTo(380, 830); for (let x = 380; x <= 700; x += 40) { q.lineTo(x, 800); q.lineTo(x + 20, 800); q.lineTo(x + 20, 830); } q.lineTo(700, 830); q.lineTo(700, 845); q.lineTo(380, 845); q.closePath(); };
    fill(g, DYE.red, par); ink(g, 1.8, par);
  }, { ss: 2, seed: 21 });
}
// flag strips (each a separate hide piece so the blue can be torn away)
function strip(col, seed) { return piece([0, 0, 300, 62], g => { const r = q => q.rect(0, 0, 300, 62); fill(g, col, r); within(g, r, () => { for (let x = 14; x < 300; x += 26) cutLine(g, .9, q => { q.moveTo(x, 6); q.lineTo(x, 56); }); }); ink(g, 1.8, r); }, { seed }); }
function gunungan() {
  return piece([-360, -620, 360, 40], g => {
    const out = q => { q.moveTo(-340, 20); q.quadraticCurveTo(-330, -260, -60, -560); q.quadraticCurveTo(0, -620, 60, -560); q.quadraticCurveTo(330, -260, 340, 20); q.closePath(); };
    fill(g, DYE.crim, out);
    within(g, out, () => {
      // tree of life: trunk + branches of carved scrolls
      for (let k = 0; k < 9; k++) { const y = -60 - k * 52, s = 1 - k * .08; cloud(g, -90 * s - 30, y, 34 * s, k, 3.2, 1); cloud(g, 90 * s + 30, y, 34 * s, k + 1, 3.2, -1); }
      cutLine(g, 10, q => { q.moveTo(0, 0); q.lineTo(0, -520); });
      scalesOpen(g, -330, -200, 330, 0, 14);
      for (let k = 0; k < 14; k++) cutLine(g, 2.6, q => { const a = -Math.PI / 2 + (k - 6.5) * .14; q.moveTo(Math.cos(a) * 200, -40 + Math.sin(a) * 200); q.lineTo(Math.cos(a) * 520, -40 + Math.sin(a) * 520); });
    });
    const gate = q => poly(q, [[-90, 20], [90, 20], [90, -90], [0, -150], [-90, -90]]);
    fill(g, DYE.gold, gate); within(g, gate, () => lattice(g, -80, -130, 80, 10, 16, 3)); ink(g, 2.4, gate);
    ink(g, 3, out);
  }, { ss: 1.5, seed: 22 });
}
function plane() {
  return piece([-220, -70, 220, 70], g => {
    const body = q => smooth(q, [[-200, -6], [-120, -18], [120, -16], [196, -4], [200, 6], [120, 16], [-120, 14], [-200, 6]]);
    const wing = q => poly(q, [[-40, -10], [40, -10], [10, -64], [-14, -64]]);
    const wing2 = q => poly(q, [[-30, 10], [36, 10], [6, 60], [-16, 60]]);
    const tail = q => poly(q, [[-200, -4], [-170, -4], [-186, -48], [-204, -48]]);
    fill(g, DYE.ink, wing); fill(g, '#2a2a28', body); fill(g, DYE.ink, wing2); fill(g, DYE.ink, tail);
    within(g, body, () => { for (let x = -100; x < 110; x += 26) cut(g, q => q.arc(x, -4, 4.5, 0, 7)); });
    within(g, wing, () => lattice(g, -40, -64, 40, -12, 12, 2)); within(g, wing2, () => lattice(g, -30, 12, 36, 60, 12, 2));
    ink(g, 1.6, body);
    const prop = q => { q.ellipse(204, 0, 4, 34, 0, 0, 7); }; fill(g, DYE.brown, prop);
  }, { seed: 23 });
}
function leaflet(seed) { return piece([-16, -11, 16, 11], g => { const r = q => q.rect(-15, -10, 30, 20); fill(g, DYE.white, r); for (let y = -5; y < 8; y += 4) ink(g, 1, q => { q.moveTo(-10, y); q.lineTo(10, y); }, '#5a3a20'); ink(g, 1.3, r); }, { seed }); }
function mic() {   // ribbon microphone on a stand (origin = foot)
  return piece([-70, -560, 70, 10], g => {
    const pole = q => q.rect(-5, -440, 10, 440); fill(g, DYE.ink, pole);
    const foot = q => poly(q, [[-60, 0], [60, 0], [30, -24], [-30, -24]]); fill(g, DYE.ink, foot); within(g, foot, () => { coin(g, -24, -10, 7); coin(g, 24, -10, 7); });
    const head = q => smooth(q, [[-34, -470], [-30, -540], [0, -556], [30, -540], [34, -470], [0, -446]]);
    fill(g, DYE.gold, head); within(g, head, () => lattice(g, -34, -556, 34, -446, 10, 2.2)); ink(g, 2.2, head);
    const ring = q => { q.ellipse(0, -500, 44, 62, 0, 0, 7); q.ellipse(0, -500, 37, 55, 0, 0, 7); }; fill(g, DYE.ink, ring);
  }, { seed: 24 });
}
function wallSet() {   // studio wall: carved window + table with a radio set
  return piece([40, 700, 1040, GROUND], g => {
    const win = q => q.rect(560, 760, 380, 460); fill(g, DYE.brown, win);
    within(g, win, () => { cut(g, q => q.rect(580, 780, 340, 420)); }); ink(g, 2.2, win);
    for (let x = 580; x <= 920; x += 85) fill(g, DYE.brown, q => q.rect(x, 780, 6, 420));
    const tab = q => poly(q, [[620, 1500], [1000, 1500], [990, 1530], [630, 1530]]); fill(g, DYE.brown, tab); ink(g, 1.8, tab);
    for (const x of [650, 960]) { const l = q => q.rect(x, 1530, 14, GROUND - 1530); fill(g, DYE.brown, l); }
    const rad = q => q.rect(800, 1380, 170, 120); fill(g, DYE.green, rad);
    within(g, rad, () => { cut(g, q => { q.arc(850, 1440, 34, 0, 7); }); lattice(g, 812, 1392, 960, 1420, 10, 2); coin(g, 925, 1460, 12); coin(g, 925, 1430, 9); }); ink(g, 2, rad);
  }, { ss: 2, seed: 25 });
}
function roofs(seed, burnt) {   // kampung roofline (joglo-like roofs), optionally broken
  return piece([-60, 1080, 1140, GROUND + 4], g => {
    const R = mulberry(seed); let x = -40;
    while (x < 1100) {
      const w = 150 + R() * 120, h = 260 + R() * 200, top = GROUND - h, tall = R() < .25;
      const wall = q => q.rect(x + 12, top + 120, w - 24, h - 120);
      const dye = [DYE.hide, DYE.hide2, DYE.gold][Math.floor(R() * 3)];
      fill(g, dye, wall);
      within(g, wall, () => { const n = Math.floor((w - 40) / 46); for (let i = 0; i < n; i++) { const wx = x + 28 + i * 46; cut(g, q => q.rect(wx, top + 160, 24, 46)); } lattice(g, x + 12, GROUND - 70, x + w - 12, GROUND, 12, 2); });
      if (burnt) { cutTaper(g, [[x + w * .3, top + 130], [x + w * .4, top + 200], [x + w * .35, top + 260]], 10); }
      ink(g, 1.8, wall);
      const roof = burnt
        ? (q => poly(q, [[x, top + 124], [x + w * .3, top + 40], [x + w * .45, top + 70], [x + w * .55, top + 20], [x + w, top + 124]]))
        : (q => poly(q, [[x - 6, top + 124], [x + w * .22, top + 60], [x + w * .36, top + (tall ? -10 : 10)], [x + w * .64, top + (tall ? -10 : 10)], [x + w * .78, top + 60], [x + w + 6, top + 124]]));
      fill(g, DYE.red, roof); within(g, roof, () => scalesOpen(g, x - 6, top - 20, x + w + 6, top + 124, 9)); ink(g, 2, roof);
      x += w + 6 + R() * 20;
    }
  }, { ss: 1.5, seed });
}
function flame(v) {   // carved fire cluster, variant v (swapped at 12 fps)
  return piece([-130, -300, 130, 10], g => {
    const R = mulberry(31 + v * 7);
    const bands = [[DYE.red, 1], [DYE.orange, .74], [DYE.yellow, .46]];
    bands.forEach(([col, s], bi) => {
      for (let k = -2; k <= 2; k++) {
        const h = (200 + R() * 90) * s * (1 - Math.abs(k) * .16), w = 70 * s, dir = (k + v + bi) % 2 ? 1 : -1;
        g.save(); g.translate(k * 44 * s, 0); g.rotate(k * .12 + (R() - .5) * .1);
        fill(g, col, q => flameTongue(q, h, w, dir));
        if (bi === 0) cutTaper(g, [[0, -h * .2], [dir * 6, -h * .45], [0, -h * .62]], 7);
        ink(g, 1.4, q => flameTongue(q, h, w, dir));
        g.restore();
      }
    });
  }, { ss: 1.5, seed: 30 + v });
}
function ruins() {
  return piece([0, 1380, 1080, GROUND + 4], g => {
    const R = mulberry(9);
    const wall = q => { q.moveTo(0, GROUND); let x = 0; q.lineTo(0, 1560); while (x < 1080) { x += 40 + R() * 70; q.lineTo(x, 1420 + R() * 260); } q.lineTo(1080, GROUND); q.closePath(); };
    fill(g, '#9a6a38', wall);
    within(g, wall, () => { for (let i = 0; i < 10; i++) { const x = 40 + i * 104; cut(g, q => { q.moveTo(x, GROUND - 10); q.lineTo(x, 1700); q.arc(x + 34, 1700, 34, Math.PI, 0); q.lineTo(x + 68, GROUND - 10); q.closePath(); }); }
      for (let i = 0; i < 9; i++) cutTaper(g, [[60 + i * 120, 1460 + R() * 60], [80 + i * 120, 1540], [64 + i * 120, 1620]], 9);
      strata(g, 0, 1080, x => 1590, 3, 22, 3); });
    ink(g, 2.2, wall);
  }, { ss: 1.5, seed: 26 });
}
function plaque(w, h, lines, sealText) {
  return piece([-w / 2 - 30, -h / 2 - 30, w / 2 + 30, h / 2 + 30], g => {
    const out = q => { const r = 26; q.moveTo(-w / 2 + r, -h / 2); q.lineTo(w / 2 - r, -h / 2); q.quadraticCurveTo(w / 2 + 14, -h / 2 - 14, w / 2, -h / 2 + r); q.lineTo(w / 2, h / 2 - r); q.quadraticCurveTo(w / 2 + 14, h / 2 + 14, w / 2 - r, h / 2); q.lineTo(-w / 2 + r, h / 2); q.quadraticCurveTo(-w / 2 - 14, h / 2 + 14, -w / 2, h / 2 - r); q.lineTo(-w / 2, -h / 2 + r); q.quadraticCurveTo(-w / 2 - 14, -h / 2 - 14, -w / 2 + r, -h / 2); q.closePath(); };
    fill(g, '#3a1a10', out);
    const band = q => { out(q); q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52); };
    fill(g, DYE.red, band);
    within(g, band, () => { meander(g, -w / 2 + 30, -h / 2 + 20, w / 2 - 30, 5, 1.6); meander(g, -w / 2 + 30, h / 2 - 7, w / 2 - 30, 5, 1.6); for (let y = -h / 2 + 40; y < h / 2 - 30; y += 22) { coin(g, -w / 2 + 13, y, 6); coin(g, w / 2 - 13, y, 6); } });
    for (const [x, y] of [[-w / 2 + 13, -h / 2 + 13], [w / 2 - 13, -h / 2 + 13], [-w / 2 + 13, h / 2 - 13], [w / 2 - 13, h / 2 - 13]]) { fill(g, DYE.green, q => q.arc(x, y, 20, 0, 7)); cloud(g, x, y, 12, 0, 2, 1); ink(g, 2, q => q.arc(x, y, 20, 0, 7)); }
    ink(g, 2.5, out); ink(g, 1.8, q => q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52));
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const L of lines) { g.font = L.font; g.letterSpacing = (L.ls || 0) + 'px'; g.fillText(L.text, 0, L.y); }
    g.restore();
  }, { ss: 2, seed: 27 });
}
let S = null;
function buildSets() {
  if (S) return S;
  S = {
    ground: groundStrip(), hotel: hotel(), red: strip(DYE.red, 40), white: strip(DYE.white, 41), blue: strip(DYE.blue, 42),
    gunungan: gunungan(), plane: plane(), leaf: [0, 1, 2].map(i => leaflet(50 + i)), mic: mic(), wall: wallSet(),
    roofs: roofs(7, false), roofs2: roofs(13, false), ruins: ruins(), flames: [0, 1, 2].map(flame),
    ulti: plaque(860, 420, [
      { text: 'ULTIMATUM', font: '700 108px "Cormorant Garamond"', y: -40, ls: 6 },
      { text: '9 · XI · 1945', font: '700 64px "Cormorant Garamond"', y: 96, ls: 8 }]),
    end: plaque(900, 470, [
      { text: 'HARI', font: '700 92px "Cormorant Garamond"', y: -118, ls: 24 },
      { text: 'PAHLAWAN', font: '700 124px "Cormorant Garamond"', y: -12, ls: 12 },
      { text: '10 November 1945', font: '600 58px "Cormorant Garamond"', y: 116, ls: 4 }])
  };
  return S;
}
// draw a piece with a world matrix (multiply onto the transmission canvas)
function drawP(g, C, p, x = 0, y = 0, sc = 1, rot = 0, o = {}) {
  const c = Math.cos(rot) * sc, s = Math.sin(rot) * sc;
  const M = [C[0] * c, C[1] * c + C[3] * s, -C[0] * s, C[3] * c, C[0] * x + C[4], C[3] * y + C[5]];
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = o.alpha ?? 1; if (o.blur) g.filter = `blur(${o.blur}px)`;
  g.setTransform(...M); g.drawImage(p.c, p.x0, p.y0, p.w, p.h); g.restore();
}
// a waving flag strip, drawn as vertical slices; x0,y0 = hoist corner, len along +x
function drawFlagStrip(g, C, p, x0, y0, t, o = {}) {
  const N = 30, sw = p.w / N, amp = o.amp ?? 16;
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = o.alpha ?? 1; if (o.blur) g.filter = `blur(${o.blur}px)`;
  const sc = o.sc ?? 1;
  for (let i = 0; i < N; i++) {
    const u = i / N, dy = Math.sin(u * 5.2 - t * 6.5) * amp * u, dx = -Math.abs(Math.sin(u * 5.2 - t * 6.5)) * 3 * u;
    const x = x0 + (i * sw + dx) * sc, y = y0 + dy * sc;
    g.setTransform(C[0] * sc, 0, 0, C[3] * sc, C[0] * x + C[4], C[3] * y + C[5]);
    g.drawImage(p.c, (i * sw) * p.c.width / p.w, 0, sw * p.c.width / p.w + 1, p.c.height, 0, p.y0, sw + .6, p.h);
  }
  g.restore();
}

// ===== Wayang Kulit director for the studio: one scene of the user's script as a lamp-lit hide-puppet play =====
const WW = 1080, WH = 1920;
const [trc, tr] = canvas(WW, WH);
const glc = document.createElement('canvas'); glc.width = WW; glc.height = WH;
let GLX = null; try { GLX = makeGL(glc); } catch (e) { GLX = null; }
const clampW = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerpW = (a, b, t) => a + (b - a) * t;
const segW = (t, a, b) => clampW((t - a) / (b - a));
const ssW = t => { t = clampW(t); return t * t * (3 - 2 * t); };
const eoW = t => 1 - Math.pow(1 - clampW(t), 3);
const eioW = t => { t = clampW(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const backW = (t, s = 1.6) => { t = clampW(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
const hashW = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const vnW = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerpW(hashW(i), hashW(i + 1), u); };
const lerpA2 = (a, b, u) => [lerpW(a[0], b[0], u), lerpW(a[1], b[1], u)];

// —— extra pieces for the studio: hills, tree, waves, women and children ——
function hills() {
  return piece([0, 980, 1080, GROUND + 4], g => {
    const back = q => { q.moveTo(0, GROUND); q.lineTo(0, 1300); q.quadraticCurveTo(200, 1020, 380, 1240); q.quadraticCurveTo(560, 1080, 760, 1200); q.quadraticCurveTo(930, 990, 1080, 1260); q.lineTo(1080, GROUND); q.closePath(); };
    fill(g, DYE.jade, back); within(g, back, () => { strata(g, 0, 1080, x => 1180 + Math.sin(x * .01) * 60, 8, 46, 9); for (let k = 0; k < 9; k++) cloud(g, 80 + k * 120, 1120 + (k % 2) * 60, 22, k, 2.4, k % 2 ? 1 : -1); });
    ink(g, 2.2, back);
    const front = q => { q.moveTo(0, GROUND); q.lineTo(0, 1500); q.quadraticCurveTo(300, 1380, 560, 1490); q.quadraticCurveTo(820, 1400, 1080, 1480); q.lineTo(1080, GROUND); q.closePath(); };
    fill(g, DYE.green, front); within(g, front, () => { lattice(g, 0, 1420, 1080, GROUND, 16, 2.6); }); ink(g, 2.2, front);
  }, { ss: 1.5, seed: 60 });
}
function tree() {
  return piece([-260, -760, 260, 10], g => {
    const trunk = q => { q.moveTo(-30, 0); q.quadraticCurveTo(-20, -200, -40, -420); q.lineTo(40, -420); q.quadraticCurveTo(20, -200, 34, 0); q.closePath(); };
    fill(g, DYE.brown, trunk); within(g, trunk, () => { for (let y = -40; y > -400; y -= 34) cutTaper(g, [[-14, y], [0, y - 12], [14, y]], 6); }); ink(g, 2, trunk);
    const can = q => smooth(q, [[-240, -420], [-230, -600], [-120, -740], [40, -750], [190, -660], [250, -480], [160, -380], [-100, -370]]);
    fill(g, DYE.green, can);
    within(g, can, () => { const R = mulberry(5); for (let k = 0; k < 70; k++) { const x = -220 + R() * 440, y = -730 + R() * 340, a = R() * 6.28; cut(g, q => { q.ellipse(x, y, 13, 6, a, 0, 7); }); } });
    ink(g, 2.4, can);
  }, { ss: 1.5, seed: 61 });
}
function waterStrip() {
  return piece([0, GROUND - 170, 1080, GROUND + 6], g => {
    const w = q => { q.moveTo(0, GROUND); q.lineTo(0, GROUND - 150); for (let x = 0; x <= 1080; x += 30) q.lineTo(x, GROUND - 150 + Math.sin(x * .03) * 10); q.lineTo(1080, GROUND); q.closePath(); };
    fill(g, DYE.teal, w); within(g, w, () => waves(g, 0, GROUND - 140, 1080, GROUND, 12, 2.2)); ink(g, 2, w);
  }, { ss: 1.5, seed: 62 });
}
function headWoman(kind) {
  return piece([-46, -118, 44, 10], g => {
    const neck = q => poly(q, [[-9, 2], [7, 2], [11, -9], [-6, -16]]); fill(g, DYE.skin, neck); ink(g, 1.6, neck);
    if (kind === 'hijab') {
      const hj = q => smooth(q, [[24, -60], [20, -82], [4, -96], [-20, -94], [-36, -74], [-40, -40], [-34, -4], [-14, 6], [4, 4], [6, -12], [-8, -18], [-10, -40], [2, -56], [16, -60]]);
      fill(g, DYE.teal, hj); within(g, hj, () => { for (let k = 0; k < 5; k++) cutLine(g, 1.1, q => { q.moveTo(-30 + k * 5, -86 + k * 3); q.quadraticCurveTo(-36 + k * 4, -40, -22 + k * 4, 0); }); beadLine(g, -32, -80, 16, -88, 1.6, 7); }); ink(g, 1.8, hj);
    } else {
      const hair = q => smooth(q, [[20, -62], [4, -70], [-16, -70], [-28, -58], [-30, -40], [-24, -26], [-12, -20], [-8, -34], [-2, -50], [10, -58]]);
      fill(g, DYE.ink, hair); within(g, hair, () => { for (let k = 0; k < 6; k++) cutLine(g, .8, q => { q.moveTo(-4 - k * 3.4, -64); q.quadraticCurveTo(-22 - k, -46, -14 - k, -26); }); });
      const bun = q => q.ellipse(-34, -48, 14, 16, 0, 0, 7); fill(g, DYE.ink, bun); within(g, bun, () => cloud(g, -34, -48, 9, 0, 1.2));
      const pin = q => { q.moveTo(-46, -62); q.lineTo(-18, -36); }; ink(g, 2.4, pin, DYE.gold); g.beginPath(); g.arc(-46, -62, 4, 0, 7); g.fillStyle = DYE.gold; g.fill();
    }
    ink(g, 2.2, q => poly(q, [[6, 0], [11, -9], [16, -14], [19, -16], [18, -20], [16, -22], [20, -25], [18, -27], [21, -29], [20, -32], [22, -36], [27, -41], [21, -50], [20, -56], [21, -62]], false));
    ink(g, 1.5, q => { q.moveTo(18, -47); q.quadraticCurveTo(12, -51, 5, -47.5); q.quadraticCurveTo(12, -45, 18, -47); });
    g.beginPath(); g.arc(13, -47.6, 1.8, 0, 7); g.fillStyle = DYE.ink; g.fill();
    ink(g, 1.6, q => { q.moveTo(20, -53); q.quadraticCurveTo(12, -56, 4, -54); });
    ink(g, 1.4, q => { q.moveTo(20, -30); q.lineTo(15, -29.5); }, DYE.red);
  }, { seed: kind === 'hijab' ? 63 : 64 });
}
function torsoKebaya(dye) {
  const body = q => smooth(q, [[-22, 6], [-24, -50], [-27, -112], [-20, -144], [-6, -154], [10, -152], [24, -134], [30, -100], [26, -56], [24, 6]]);
  return piece([-34, -164, 40, 14], g => {
    fill(g, dye, body); within(g, body, () => { scalesOpen(g, -26, -130, 30, -10, 6); });
    ink(g, 1.4, q => { q.moveTo(-2, -150); q.lineTo(14, -60); q.lineTo(22, 4); });
    within(g, body, () => beadLine(g, 8, -118, 16, -40, 2.4, 16));
    ink(g, 2, body);
  }, { seed: 65 });
}
function skirt(dye) {    // kain: long wrapped cloth with a carved parang pattern
  const s = q => poly(q, [[-24, -6], [26, -6], [30, 80], [30, 180], [36, 194], [-26, 194], [-24, 80]]);
  return piece([-30, -10, 40, 200], g => {
    fill(g, dye, s); within(g, s, () => { for (let k = -6; k < 12; k++) cutTaper(g, [[-30 + k * 16, 200], [-10 + k * 16, 120], [10 + k * 16, 40], [30 + k * 16, -10]], 5); });
    ink(g, 1.8, s); ink(g, 1.6, q => { q.moveTo(20, 0); q.lineTo(24, 190); });
  }, { seed: 66 });
}
function feet() { return piece([-14, 160, 40, 202], g => { const f = q => smooth(q, [[-11, 176], [13, 176], [30, 186], [36, 196], [-12, 198]]); fill(g, DYE.skin, f); ink(g, 1.5, f); }, { seed: 67 }); }
function buildCastW() {
  const K = buildCast();
  if (K.wanita) return K;
  const ft = feet();
  K.wanita = { head: headWoman('sanggul'), torso: torsoKebaya(DYE.red), ua: upperArm(DYE.red), fa: foreArm(DYE.red), leg: ft, legB: ft, skirt: skirt(DYE.brown) };
  K.hijab = { head: headWoman('hijab'), torso: torsoKebaya(DYE.green), ua: upperArm(DYE.green), fa: foreArm(DYE.green), leg: ft, legB: ft, skirt: skirt(DYE.teal) };
  K.nenek = { head: headWoman('sanggul'), torso: torsoKebaya(DYE.gold), ua: upperArm(DYE.gold), fa: foreArm(DYE.gold), leg: ft, legB: ft, skirt: skirt(DYE.brown) };
  return K;
}
let SETW = null;
function setsW() { if (!SETW) { SETW = Object.assign(buildSets(), { hills: hills(), tree: tree(), water: waterStrip() }); buildCastW(); } return SETW; }
// cut-letter plaque for a keyword, cached
const PLQ = new Map();
function wordPlaque(word) {
  const w = String(word || '').toUpperCase().slice(0, 16); if (!w) return null;
  if (PLQ.has(w)) return PLQ.get(w);
  const size = w.length > 11 ? 74 : w.length > 7 ? 96 : 120;
  const p = plaque(Math.min(900, 160 + w.length * size * .62), 230, [{ text: w, font: `700 ${size}px "Cormorant Garamond", "Playfair Display", serif`, y: 4, ls: 6 }]);
  if (PLQ.size > 40) PLQ.clear(); PLQ.set(w, p); return p;
}

// —— what the scene shows, read from its words ——
const SET_KW = [
  ['flag', /bendera|merdeka|kemerdekaan|indonesia|proklamasi|merah putih|17 agustus|nusantara|bangsa|negara/],
  ['fire', /\bapi\b|bakar|terbakar|membara|perang|ledak|serang|tempur|pertempuran|bom|musuh/],
  ['radio', /radio|pidato|berseru|teriak|siaran|mikrofon|mengumumkan|pengumuman|berpidato|ceramah|berkata|bilang/],
  ['plane', /pesawat|terbang|udara|sekutu|langit/],
  ['ruins', /puing|hancur|runtuh|gugur|korban|wafat|meninggal|kehilangan|kenang|sisa/],
  ['water', /\blaut\b|sungai|pantai|perahu|kapal|\bair\b|banjir|danau|pulau/],
  ['town', /kota|gedung|hotel|rumah|kampung|desa|pasar|sekolah|kantor|istana|kerajaan|keraton|jalan/],
];
function setOf(text, i) {
  const low = String(text || '').toLowerCase();
  for (const [k, re] of SET_KW) if (re.test(low)) return k;
  return ['nature', 'town', 'nature', 'water'][i % 4];
}
const ROLE_PUP = { pria: 'pemudaB', wanita: 'wanita', hijab: 'hijab', anak: 'pemudaA', kakek: 'orator', nenek: 'nenek' };
function pupFor(role, k) { return ROLE_PUP[role] || (k ? 'pemudaA' : 'pemudaB'); }

// pose from the scene's action, lt = time in scene, side = +1 faces right
function posePup(who, act, lt, x0, side, speaking, child) {
  const sc = child ? .62 : .9, fem = ['wanita', 'hijab', 'nenek'].includes(who);
  const y = GROUND - (fem ? 190 : 182) * sc;
  const talk = speaking ? Math.sin(lt * 7.5) * 8 : 0;
  let p = { who, sc, dir: side, x: x0, y, head: 0, legF: -.12, legB: .12, hF: [80, -150 + talk], hB: [-6, -40], bF: 1, bB: 1, rot: 0 };
  const u = ssW(segW(lt, .2, .8));
  switch (act) {
    case 'jalan': case 'lari': {
      const sp = act === 'lari' ? 1.6 : 1, ph = lt * (act === 'lari' ? 9 : 5.5), s = Math.sin(ph), dx = Math.min(lt, 2.2) * 90 * sp;
      Object.assign(p, { x: x0 - side * (200 - dx), y: y - Math.abs(Math.cos(ph)) * 6 * sp, legF: .45 * s * sp * .7, legB: -.45 * s * sp * .7, hF: [40 + 30 * s, -90], hB: [-30 * s, -80], rot: .06 * sp });
      break;
    }
    case 'semangat': case 'angkat': case 'lompat': case 'menari': {
      const hop = act === 'lompat' || act === 'menari' ? Math.abs(Math.sin(lt * 5)) * 26 : 0;
      Object.assign(p, { y: y - hop, hF: lerpA2([80, -150], [60, -296], backW(segW(lt, .3, .55))), hB: [20, -60], head: -.18 * u, rot: -.06 * u });
      break;
    }
    case 'sedih': case 'menangis': case 'duduk': case 'tidur': case 'jatuh':
      Object.assign(p, { head: .32 * u, rot: .1 * u, y: y + 12 * u, hF: lerpA2([80, -150], [30, -170], u), hB: [10, -150], legF: -.25, legB: .25 });
      break;
    case 'doa':
      Object.assign(p, { head: .2 * u, hF: [46, -170], hB: [40, -160] });
      break;
    case 'kaget':
      Object.assign(p, { x: x0 - side * 14 * backW(segW(lt, .1, .3)), rot: -.12 * u, head: -.15, hF: [70, -250], hB: [30, -240] });
      break;
    case 'lambai':
      Object.assign(p, { hF: [70 + Math.sin(lt * 9) * 30, -280] });
      break;
    case 'tunjuk':
      Object.assign(p, { hF: [140, -170] });
      break;
    case 'pikir':
      Object.assign(p, { head: -.12, hF: [34, -186] });
      break;
    case 'peluk':
      Object.assign(p, { x: x0 + side * 60 * u, hF: [110, -130], hB: [100, -120] });
      break;
    case 'tertawa':
      Object.assign(p, { y: y - Math.abs(Math.sin(lt * 10)) * 6, head: -.15, hF: [40, -60], hB: [30, -50] });
      break;
  }
  // press-on: the puppet arrives big and blurred, then snaps sharp on the cloth
  const pr = segW(lt, 0, .5); p.sc *= 1 + (1 - eoW(pr)) * .5; p.blur = (1 - eoW(pr)) * 18; p.alpha = Math.min(1, pr * 3 + .2);
  // hand tremor
  p.x += (vnW(lt * 2.1 + x0) - .5) * 3; p.y += (vnW(lt * 2.7 + 9) - .5) * 2.4; p.rot += (vnW(lt * 1.7 + 4) - .5) * .018;
  return p;
}
function drawSet(k, C, lt, i) {
  const S = setsW(), t = lt;
  if (k === 'flag') {
    drawP(tr, C, S.ruins); drawP(tr, C, S.ground);
    tr.save(); tr.globalCompositeOperation = 'multiply'; tr.setTransform(...C); tr.fillStyle = '#2a1a10'; tr.fillRect(806, 520, 9, GROUND - 520); tr.beginPath(); tr.arc(810, 518, 10, 0, 7); tr.fill(); tr.restore();
    drawFlagStrip(tr, C, S.red, 815, 540, t, { sc: .8, amp: 12 }); drawFlagStrip(tr, C, S.white, 815, 540 + 62 * .8, t, { sc: .8, amp: 12 });
  } else if (k === 'fire') {
    const fi = Math.floor(t * 12) % 3, rise = ssW(segW(lt, 0, 1));
    for (const [x, y, s] of [[160, 1260, 1.1], [470, 1220, 1.3], [760, 1250, 1.15], [1010, 1230, 1.25]]) drawP(tr, C, S.flames[(fi + Math.round(x / 100)) % 3], x + (vnW(t * 9 + x) - .5) * 6, y + (1 - rise) * 160, s * (.5 + .5 * rise), (vnW(t * 6 + x) - .5) * .08, { alpha: rise });
    drawP(tr, C, S.roofs, 0, -150); drawP(tr, C, S.ground);
  } else if (k === 'radio') {
    drawP(tr, C, S.wall); drawP(tr, C, S.ground); drawP(tr, C, S.mic, 560, GROUND, .8);
    tr.save(); tr.globalCompositeOperation = 'multiply'; tr.setTransform(...C);
    for (let n = 0; n < 6; n++) { const u = ((lt + n * .45) % 2.4) / 2.4; tr.globalAlpha = (1 - u) * .85; tr.strokeStyle = DYE.teal; tr.lineWidth = 7 * (1 - u) + 2; tr.beginPath(); tr.arc(590, GROUND - 400, 40 + u * 360, -.7, .7); tr.stroke(); }
    tr.restore();
  } else if (k === 'plane') {
    drawP(tr, C, S.hills); drawP(tr, C, S.ground);
    const pu = (lt * .22) % 1.4; drawP(tr, C, S.plane, lerpW(-260, 1340, pu / 1.4), 560 + Math.sin(lt * 1.5) * 12, 1.0, Math.sin(lt * 1.5) * .03);
  } else if (k === 'ruins') {
    drawP(tr, C, S.ruins); drawP(tr, C, S.ground);
  } else if (k === 'water') {
    drawP(tr, C, S.hills, 0, -120); drawP(tr, C, S.water, 0, -(Math.sin(lt * 1.2) * 6)); drawP(tr, C, S.ground);
  } else if (k === 'town') {
    drawP(tr, C, i % 2 ? S.roofs2 : S.roofs, 0, -120); drawP(tr, C, S.ground);
  } else {
    drawP(tr, C, S.hills); drawP(tr, C, S.tree, 900, GROUND - 10, .9, Math.sin(lt * .7) * .01); drawP(tr, C, S.ground);
  }
}
// lamp plan by mood
function lampsW(mood, lt, setK) {
  const fl = k => 1 + .06 * (vnW(lt * 7 + k * 13) - .5) * 2 + .03 * Math.sin(lt * 23 + k);
  const flare = t0 => lt < t0 ? 0 : (lt - t0 < .4 ? lerpW(.05, 1, eoW((lt - t0) / .4)) + .45 * Math.sin((lt - t0) / .4 * Math.PI) : 1);
  const L = [[560, 820, fl(0), 1]];
  if (mood === 'sedih') L[0][2] *= .72;
  if (mood === 'semangat' || mood === 'senang' || setK === 'fire') { L.push([250, 1250, flare(.25) * fl(1), .9]); }
  if (mood === 'semangat' || setK === 'fire') L.push([860, 1300, flare(.5) * fl(2), .9]);
  if (mood === 'kaget') L[0][2] *= 1 + .6 * Math.max(0, 1 - lt / .4);
  if (L.length > 1) { L[0][2] *= .62; for (let k = 1; k < L.length; k++) L[k][2] *= .5; }
  return L;
}
// render one scene into the studio canvas c
window.WAYANG = {
  ok: !!GLX,
  render(c, o) {
    const { text, mood, act, i, lt, word, cast, hero, sp } = o;
    const S = setsW(), setK = setOf(text, i);
    // the cloth's bottom edge sits at y 1770; below it the lacquered stage lip carries the storyteller's placard
    const z = lerpW(1.0, 1.06, eioW(Math.min(1, lt / 6))), cam = [540, 1920 - 810 / z, z];
    const C = [z, 0, 0, z, WW / 2 - cam[0] * z, WH / 2 - cam[1] * z];
    tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = 1; tr.filter = 'none'; tr.fillStyle = '#fff'; tr.fillRect(0, 0, WW, WH);
    drawSet(setK, C, lt, i);
    // keyword plaque on rods (pressed on, held, lifted near the end)
    const pl = wordPlaque(word);
    if (pl) { const inU = eoW(segW(lt, .35, .9)), y = 380; drawP(tr, C, pl, 540, y, (1.9 - .9 * inU) * .9, 0, { blur: (1 - inU) * 26, alpha: Math.min(1, inU * 3) });
      if (inU > .9) drawRods(tr, [[C[0] * 360 + C[4], C[3] * (y + 110) + C[5]], [C[0] * 720 + C[4], C[3] * (y + 110) + C[5]]], z, 300, .5); }
    // puppets
    const roles = cast && cast.length === 2 ? cast.map(x => x.role) : [hero || 'pria'];
    if (roles.length === 2) {
      [0, 1].forEach(k => { const who = pupFor(roles[k], k), side = k ? -1 : 1, x = k ? 760 : 320, speaking = sp === k;
        const p = posePup(who, speaking ? act : 'bicara-diam', lt, x, side, speaking, roles[k] === 'anak');
        if (!speaking) { p.hF = [60, -110]; p.head = .05; }
        const r = drawPuppet(tr, C, p); drawRods(tr, r.rods, r.k, 700); });
    } else {
      const who = pupFor(roles[0], 0), x = setK === 'radio' ? 360 : setK === 'flag' ? 520 : 430;
      const r = drawPuppet(tr, C, posePup(who, act, lt, x, 1, true, roles[0] === 'anak')); drawRods(tr, r.rods, r.k, 700);
    }
    // gunungan wipe covers the cut into every scene after the first
    if (i > 0 && lt < .75) { const u = lt / .75; drawP(tr, [1, 0, 0, 1, 0, 0], S.gunungan, lerpW(WW * .15, -1000, eioW(u)), WH * .5 + 620, 2.9, (u - .5) * .25, { blur: 16, alpha: 1 - ssW(segW(u, .55, 1)) }); }
    const L = lampsW(mood, lt, setK), nEff = Math.max(1, L.reduce((a, l) => a + l[2], 0));
    const [frc2, fr2] = FRONT; fr2.setTransform(1, 0, 0, 1, 0, 0); fr2.clearRect(0, 0, WW, WH);
    { const yl = 1770; fr2.fillStyle = '#2a0d08'; fr2.fillRect(0, yl, WW, WH - yl); fr2.fillStyle = '#5a170d'; fr2.fillRect(0, yl, WW, 26); fr2.strokeStyle = '#8a6430'; fr2.lineWidth = 2.5; fr2.beginPath(); fr2.moveTo(0, yl + 26); fr2.lineTo(WW, yl + 26); fr2.stroke(); const lg = fr2.createLinearGradient(0, yl, 0, yl + 90); lg.addColorStop(0, 'rgba(255,170,90,.32)'); lg.addColorStop(1, 'rgba(255,150,70,0)'); fr2.fillStyle = lg; fr2.fillRect(0, yl, WW, 90); }
    GLX.render(trc, frc2, { cam, rect: [0, 0, 1080, 1920], lamps: L, sigB: 950, sigC: 170, amb: .3, expo: 1.8 / Math.sqrt(nEff), haze: setK === 'fire' ? 2.4 : 0, time: o.t, vign: .45, sat: 1.1, contrast: .15, bloom: .3 + .15 * clampW((nEff - 1) / 2, 0, 1) });
    c.drawImage(glc, 0, 0, WW, WH);
  }
};
const FRONT = canvas(WW, WH);
// storyteller's placard caption (dark lacquer, thin gold line, vermilion seal with a small gunungan)
window.WAYANG.caption = function (g, text, a = 1) {
  if (!text) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
  const font = '600 54px "Cormorant Garamond", "Playfair Display", serif'; g.font = font;
  const tw = Math.min(860, g.measureText(text).width), seal = 50, w = 22 + seal + 22 + tw + 36, h = 84, x = (WW - w) / 2, y = 1902 - h;
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(46,22,14,.94)'); gr.addColorStop(1, 'rgba(22,10,7,.94)');
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(168,129,63,.85)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, h - 12, 3); g.stroke();
  const sx = x + 22, sy = y + (h - seal) / 2; g.fillStyle = '#b3261b'; g.beginPath(); g.roundRect(sx, sy, seal, seal, 4); g.fill();
  g.fillStyle = '#f6dcc0'; g.beginPath(); g.moveTo(sx + seal / 2, sy + 8); g.quadraticCurveTo(sx + seal - 8, sy + 22, sx + seal - 10, sy + seal - 8); g.lineTo(sx + 10, sy + seal - 8); g.quadraticCurveTo(sx + 8, sy + 22, sx + seal / 2, sy + 8); g.fill();
  g.fillStyle = '#b3261b'; g.fillRect(sx + seal / 2 - 1.5, sy + 16, 3, seal - 24);
  g.font = font; g.fillStyle = '#f3e2bf'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, sx + seal + 22, y + h / 2 + 2, 860);
  g.restore();
};

})();
