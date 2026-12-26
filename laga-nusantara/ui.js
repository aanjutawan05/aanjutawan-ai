// Laga Nusantara: menu, tombol, toko, suara, dan putaran permainan.
{
  const { create, HEROES, ITEMS, MAP, ULT } = window.Laga, $ = i => document.getElementById(i), ids = Object.keys(HEROES), TAU = Math.PI * 2;
  const store = { get(k, d) { try { return localStorage.getItem('laga-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('laga-' + k, v); } catch { } } };
  const fail = m => { $('fail').textContent = m; $('fail').hidden = false; };

  /* ---------- ikon ---------- */
  const IC = {
    quake: '<path d="M9 2h6v7H9zM11 9h2v5h-2z"/><path class="ln" d="M3 19l4-3 3 3 2-4 3 4 3-3 3 3"/>', charge: '<path d="M3 6l8 6-8 6zM11 6l10 6-10 6z"/>', oath: '<path d="M12 1l2.6 7H22l-6 4.600 2.300 7.400L12 15.600 5.700 20 8 12.600 2 8h7.400z"/>',
    slash: '<path d="M3 21C14 19 20 13 21 2c-4 8-9 12-18 14z"/>', horse: '<path d="M5 22c0-7 2-9 2-13L5 7l5-5 2 2c5 1 7 6 7 12v6h-5c1-5-1-7-4-8l-1 8z"/>', fire: '<path d="M12 1c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 2.500-7 2 1 2.500 2.500 2.500 4C12 9 12.500 5 12 1z"/>',
    wave: '<path d="M2 20c0-10 5-16 12-16 4 0 7 3 8 6-3-2-8-1-8 3 0 4 4 7 8 7z"/>', cannon: '<circle cx="10" cy="14" r="7"/><path class="ln" d="M15 8l3-3M19 7l2 1M17 2v2M20 3l1-1"/>', tsunami: '<path d="M1 21C1 9 7 2 14 2c5 0 8 3 9 7-4-3-9-1-9 3 0 5 5 9 9 9z"/><path class="ln" d="M4 9L2 6M8 5L7 2"/>',
    dagger: '<path d="M21 2l-9 13-3-3zM8 13l3 3-2 2-3-3zM5 17l2 2-3 3-2-2z"/>', fan: '<path d="M12 22L2 8l5-2zM12 22L9 4l3-3 3 3zM12 22L17 6l5 2z"/>', blink: '<path d="M12 4C6 4 2 12 2 12s4 8 10 8 10-8 10-8-4-8-10-8zm0 12a4 4 0 110-8 4 4 0 010 8z"/>',
    bullet: '<path d="M2 9h11c5 0 8 2 9 3-1 1-4 3-9 3H2z"/><path class="ln" d="M2 5h8M2 19h8"/>', rooster: '<path d="M4 20c0-9 3-12 8-12V4l2 2 2-3 1 3 3 0-1 3 3 2-4 1c0 5-3 8-9 8z"/>', barrage: '<path d="M4 2h3v8L5.500 13 4 10zM11 4h3v9l-1.500 3-1.500-3zM18 2h3v8l-1.500 3-1.500-3z"/><path class="ln" d="M3 20h18"/>',
    parang: '<path d="M22 3c-1 7-6 11-12 13l-2-2C12 11 16 6 17 2zM7 15l2 2-5 5-2-2z"/>', shield: '<path d="M8 2h8c1 3 1 5 0 10s0 7 0 10H8c0-3 1-5 0-10S7 5 8 2z"/>', leap: '<path d="M12 2l7 8h-4v5H9v-5H5zM3 18h18v3H3z"/>',
    sword: '<path d="M21 2l-2 6-9 9-3-3 9-9zM5 13l6 6-2 2-2.500-2.500L4 21l-1-1 2.500-2.500L3 15z"/>', plus: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', home: '<path d="M12 2l10 9h-3v10h-5v-6h-4v6H5V11H2z"/>', boot: '<path d="M7 2h7v10l7 4v4H5V9z"/>', gem: '<path d="M6 3h12l4 6-10 12L2 9z"/>', beads: '<path class="ln" d="M4 4c0 16 16 16 16 0"/><circle cx="12" cy="18" r="4"/>', robe: '<path d="M8 2l4 3 4-3 6 5-3 4-2-1v12H7V10l-2 1-3-4z"/>', crown: '<path d="M2 6l5 5 5-8 5 8 5-5-2 14H4z"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const SK = { gajahmada: ['quake', 'charge', 'oath'], diponegoro: ['slash', 'horse', 'fire'], malahayati: ['wave', 'cannon', 'tsunami'], cutnyakdien: ['dagger', 'fan', 'blink'], hasanuddin: ['bullet', 'rooster', 'barrage'], pattimura: ['parang', 'shield', 'leap'] };
  const IT = { keris: 'dagger', busur: 'bullet', mustika: 'gem', perisai: 'shield', sepatu: 'boot', kalung: 'beads', jubah: 'robe', mahkota: 'crown' };

  /* ---------- suara: gamelan pelog buatan sendiri ---------- */
  const snd = (() => {
    let A, out, timer, step = 0, on = store.get('sound', '1') === '1'; const pelog = [261, 281, 312, 369, 391, 417, 466, 523];
    const tone = (f, d, v, type = 'sine', to, at = 0) => { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
    const metal = (f, d, v, at) => { tone(f, d, v, 'sine', 0, at); tone(f * 2.76, d * .5, v * .35, 'sine', 0, at); tone(f * 1.005, d, v * .5, 'sine', 0, at); };
    const noise = (d, v, f = 900) => { const n = A.sampleRate * d | 0, b = A.createBuffer(1, n, A.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(out); s.start(); };
    const FX = {
      hit: () => noise(.07, .16, 1800), swing: () => noise(.09, .1, 2600), cast: () => { tone(320, .2, .12, 'triangle', 760); noise(.18, .14, 1500); }, boom: () => { tone(120, .4, .35, 'sine', 40); noise(.35, .35, 700); }, kill: () => [3, 5, 7].forEach((n, i) => metal(pelog[n] * 2, .7, .14, i * .09)),
      bad: () => [4, 2, 0].forEach((n, i) => metal(pelog[n], .7, .16, i * .13)), level: () => [0, 2, 4, 7].forEach((n, i) => metal(pelog[n] * 2, .5, .1, i * .06)), gold: () => tone(1500, .08, .05, 'sine', 2100), gong: () => { metal(98, 3, .4); metal(147, 2, .15); }, buy: () => { metal(900, .3, .1); metal(1200, .3, .1, .07); }, heal: () => [2, 4, 6].forEach((n, i) => tone(pelog[n] * 2, .3, .08, 'sine', 0, i * .05)), alarm: () => { tone(700, .12, .12, 'square', 500); }
    }, last = {};
    const music = () => { const mel = [0, 2, 3, 4, 3, 2, 4, 6, 7, 6, 4, 3, 4, 2, 3, 0], n = step++ % 64; if (n % 2 === 0) metal(pelog[mel[(n / 2 + (n > 31 ? 5 : 0)) % 16]], .8, .03); if (Math.random() < .55) metal(pelog[mel[n % 16]] * 2, .35, .013); if (n % 16 === 0) metal(98, 2.4, .08); };
    return { play(k) { if (!A || !on) return; const t = performance.now(); if (t - (last[k] || 0) < 55) return; last[k] = t; FX[k]?.(); },
      start() { try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = .8; out.connect(A.destination); } A.resume(); } catch { } clearInterval(timer); timer = setInterval(() => { if (A && on && G && !paused) music(); }, 270); },
      stop() { clearInterval(timer); }, toggle() { on = !on; store.set('sound', on ? '1' : '0'); return on; }, get on() { return on; } };
  })();

  /* ---------- keadaan ---------- */
  let V, G = null, paused = false, hero = HEROES[store.get('hero', '')] ? store.get('hero') : 'gajahmada', level = +store.get('level', 1), touch = matchMedia('(pointer:coarse)').matches, aiming = null, mouse = null, mouseHold = false;
  const keys = {}, stick = { id: null, x: 0, y: 0 };
  document.body.classList.toggle('keys', !touch); const setTouch = t => { if (t !== touch) { touch = t; document.body.classList.toggle('keys', !t); } };

  /* ---------- menu ---------- */
  const radio = (box, list, cur, pick) => { box.innerHTML = list.map(([v, h, l]) => `<button role="radio" data-v="${v}" aria-checked="${v == cur}" ${l ? `aria-label="${l}"` : ''}>${h}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const o of box.children) o.setAttribute('aria-checked', o === b); pick(b.dataset.v); }; };
  const showHero = id => { hero = id; store.set('hero', id); const d = HEROES[id]; V.show(id); $('info').innerHTML = `<h2>${d.name}</h2><p>${d.role}, tingkat kesulitan ${d.diff.toLowerCase()}</p><p>${d.bio}</p><ul>${d.skills.map((s, i) => `<li>${svg(SK[id][i])}<span><b>${s.name}</b>${s.desc}</span></li>`).join('')}</ul>`; };

  function start() {
    const rest = ids.filter(i => i !== hero).sort(() => Math.random() - .5), front = ['gajahmada', 'pattimura', 'diponegoro'];
    // kedua tim selalu punya petarung garis depan
    const mate = front.includes(hero) ? null : rest.find(i => front.includes(i)), a = [hero, ...(mate ? [mate] : [])]; for (const i of rest) if (a.length < 3 && !a.includes(i) && (a.length < 2 || a.filter(x => front.includes(x)).length < 2 || !front.includes(i))) a.push(i);
    G = create({ teams: [a, ids.filter(i => !a.includes(i)).sort(() => Math.random() - .5)], level }); V.begin(G); paused = false; aiming = null; lastHud = {};
    document.body.classList.remove('menu'); for (const i of ['end', 'pause', 'shop']) $(i).hidden = true; $('say').innerHTML = '';
    $('atk').innerHTML = svg(hero === 'hasanuddin' ? 'bullet' : hero === 'malahayati' ? 'gem' : 'sword') + '<kbd>Spasi</kbd>'; $('healB').innerHTML = svg('plus') + '<em></em><kbd>F</kbd>'; $('homeB').innerHTML = svg('home') + '<kbd>B</kbd>';
    [0, 1, 2].forEach(i => { $('s' + i).innerHTML = svg(SK[hero][i]) + `<em></em><kbd>${'QER'[i]}</kbd>`; $('s' + i).setAttribute('aria-label', HEROES[hero].skills[i].name); });
    snd.start(); snd.play('gong'); say('Hancurkan inti musuh', 'Runtuhkan dua candi penjaga di jalurnya lebih dulu'); tips();
  }
  let tipT = []; const tips = () => { tipT.forEach(clearTimeout); const show = s => { $('tip').textContent = s; }; if (store.get('played', '')) { show(''); return; } store.set('played', '1');
    const l = touch ? ['Geser jempol kiri untuk bergerak. Tahan tombol merah untuk menyerang.', 'Ketuk jurus untuk bidikan otomatis, atau tahan lalu geser untuk mengarahkan.', 'Ikuti pasukanmu ke jalur. Candi musuh sangat sakit kalau kamu maju sendirian.', 'Ketuk tombol emas untuk membeli pusaka yang disarankan.'] : ['Gerak dengan WASD. Tahan Spasi atau klik kiri untuk menyerang.', 'Jurus: tahan Q, E, atau R, arahkan dengan mouse, lalu lepas.', 'Ikuti pasukanmu ke jalur. Candi musuh sangat sakit kalau kamu maju sendirian.', 'Tekan T untuk membeli pusaka yang disarankan, P untuk membuka toko.'];
    tipT = [...l.map((s, i) => setTimeout(show, 2500 + i * 6500, s)), setTimeout(show, 2500 + l.length * 6500, '')]; };
  const toMenu = () => { G = null; snd.stop(); tipT.forEach(clearTimeout); $('tip').textContent = ''; for (const i of ['end', 'pause', 'shop']) $(i).hidden = true; document.body.classList.add('menu'); showHero(hero); };
  const setPause = p => { if (!G || G.over) return; paused = p; $('pause').hidden = !p; $('soundB').textContent = snd.on ? 'Matikan suara' : 'Nyalakan suara'; $('keys').textContent = touch ? '' : 'WASD gerak, Spasi serang, Q E R jurus, F pulihkan, B kembali ke markas, T beli saran, P toko, Esc jeda.'; };

  /* ---------- pengumuman ---------- */
  let sayQ = [], sayBusy = false; const say = (t, sub = '', c = '') => { sayQ.push([t, sub, c]); if (sayQ.length > 3) sayQ.shift(); if (!sayBusy) next(); };
  const next = () => { const s = sayQ.shift(); if (!s) { sayBusy = false; $('say').innerHTML = ''; return; } sayBusy = true; $('say').innerHTML = `<div style="color:${s[2] || '#fff8ea'}">${s[0]}<small>${s[1]}</small></div>`; setTimeout(next, sayQ.length ? 1100 : 2100); };
  const BLUE = '#9ccfff', RED = '#ffa595', nm = u => u.def ? u.def.name : { turret: 'Candi', core: 'Inti', minion: 'Prajurit', monster: u.kind === 'naga' ? 'Naga Rawa' : 'Babi hutan' }[u.type];
  function onEvent(e) {
    V.event(e); const me = G.me, near = u => u && Math.hypot(u.x - me.x, u.z - me.z) < 18;
    if (e.k === 'hit' && (e.src === me || e.u === me)) snd.play('hit'); if (e.k === 'swing' && e.u === me) snd.play('swing'); if (e.k === 'cast' && near(e.u)) snd.play('cast'); if (e.k === 'zone' && near(e.z) && !e.z.dur) snd.play('boom');
    if (e.k === 'level' && e.u === me) { snd.play('level'); if (me.level === ULT) say('Jurus pamungkas terbuka', me.def.skills[2].name, '#ffd95e'); } if (e.k === 'gold' && e.v > 20) snd.play('gold'); if (e.k === 'buy' && e.u === me) snd.play('buy'); if (e.k === 'heal' && e.u === me) snd.play('heal'); if (e.k === 'locked') { snd.play('alarm'); }
    if (e.k === 'kill') { const good = e.u.team === 1; snd.play(good ? 'kill' : 'bad'); const multi = ['', '', 'Dua tumbang beruntun', 'Tiga tumbang beruntun', 'Empat tumbang beruntun', 'Tak terbendung'][Math.min(5, e.multi)];
      say(e.u === me ? 'Kamu tumbang' : multi || (e.first ? 'Tumbang pertama' : e.by === me ? 'Kamu menumbangkan ' + nm(e.u) : nm(e.u) + ' tumbang'), `${nm(e.by)} mengalahkan ${nm(e.u)}`, good ? BLUE : RED); }
    if (e.k === 'turret') { snd.play('boom'); say(e.team ? 'Candi kita runtuh' : 'Candi musuh runtuh', '', e.team ? RED : BLUE); } if (e.k === 'nagaUp') say('Naga Rawa muncul di sungai', 'Kalahkan untuk memperkuat tim selama 60 detik', '#8ff0c4'); if (e.k === 'naga') say(e.team ? 'Musuh mengalahkan Naga Rawa' : 'Tim kita mengalahkan Naga Rawa', 'Serangan dan jurus +20% selama 60 detik', e.team ? RED : BLUE);
    if (e.k === 'over') setTimeout(finish, 1800, G);
  }
  function finish(g) {
    if (g !== G) return; const win = g.over.win === 0; snd.play(win ? 'kill' : 'bad'); snd.play('gong'); $('shop').hidden = true; $('end').hidden = false; $('end').className = 'sheet' + (win ? ' win' : ''); $('endT').textContent = win ? 'Menang!' : 'Kalah'; const w = +store.get('win', 0) + win, n = +store.get('n', 0) + 1; store.set('win', w); store.set('n', n);
    $('endP').textContent = `Lama laga ${mmss(g.t)}. Rekormu ${w} kali menang dari ${n} laga.`;
    $('table').innerHTML = `<table><tr><th>Pahlawan</th><th>Lv</th><th>K/D/A</th><th>Emas</th><th>Luka</th></tr>${[...g.heroes].map(h => `<tr class="${h === g.me ? 'me' : h.team ? 'b' : 'a'}"><td>${h.def.name}</td><td>${h.level}</td><td>${h.k}/${h.d}/${h.a}</td><td>${rb(h.total)}</td><td>${rb(h.dealt)}</td></tr>`).join('')}</table>`;
  }
  const rb = n => (n / 1000).toFixed(1).replace('.', ',') + 'rb';
  const mmss = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;

  /* ---------- toko ---------- */
  const drawShop = () => { const m = G.me; $('gold2').textContent = `${m.gold | 0} emas`; $('own').textContent = m.items.length ? `Dibawa ${m.items.length} dari 6: ${m.items.map(i => ITEMS[i].name).join(', ')}` : 'Belum membawa pusaka. Bisa membawa sampai 6.'; $('items').innerHTML = Object.entries(ITEMS).map(([k, i]) => `<button data-i="${k}" ${m.gold < i.cost || m.items.length > 5 ? 'disabled' : ''}>${svg(IT[k])}<b>${i.name} <i>${i.cost}</i></b><span>${i.desc}</span></button>`).join(''); };
  const openShop = o => { if (!G || G.over) return; $('shop').hidden = !o; if (o) drawShop(); };
  $('items').onclick = e => { const b = e.target.closest('button'); if (b && G.buy(G.me, b.dataset.i)) drawShop(); };
  const quickBuy = () => { const n = G && G.nextItem(G.me); if (n) G.buy(G.me, n); };

  /* ---------- tombol di layar ---------- */
  let lastHud = {}; const set = (k, v, f) => { if (lastHud[k] !== v) { lastHud[k] = v; f(v); } };
  function hud() {
    const m = G.me; set('k0', G.kills[0], v => $('k0').textContent = v); set('k1', G.kills[1], v => $('k1').textContent = v); set('clock', mmss(G.t), v => $('clock').textContent = v); set('kda', `${m.k}/${m.d}/${m.a}`, v => $('kda').textContent = v); set('gold', m.gold | 0, v => { $('gold').textContent = v; if (!$('shop').hidden && v % 10 === 0) drawShop(); });
    const n = G.nextItem(m), ok = n && m.gold >= ITEMS[n].cost; set('quick', ok ? n : '', v => { $('quick').hidden = !v; if (v) $('quick').textContent = 'Beli ' + ITEMS[v].name; });
    for (let i = 0; i < 3; i++) { const b = $('s' + i), cd = Math.max(0, m.cds[i]), full = m.def.skills[i].cd * (1 - m.cdr), lock = i === 2 && m.level < ULT; b.style.setProperty('--cd', (cd / full).toFixed(3)); set('cd' + i, lock ? 'Lv4' : cd > 0 ? Math.ceil(cd) : '', v => { b.querySelector('em').textContent = v; b.classList.toggle('lock', lock); if (v === '') { b.classList.add('rdy'); setTimeout(() => b.classList.remove('rdy'), 400); } }); }
    $('healB').style.setProperty('--cd', Math.max(0, m.spell / 45).toFixed(3)); set('heal', m.spell > 0 ? Math.ceil(m.spell) : '', v => $('healB').querySelector('em').textContent = v);
    set('dead', m.dead ? Math.ceil(m.respawn) : 0, v => { $('dead').hidden = !v; $('deadT').textContent = `Bangkit lagi dalam ${v} detik`; }); set('rc', m.recall > 0, v => $('recall').hidden = !v); if (m.recall) $('recall').lastElementChild.style.transform = `scaleX(${Math.min(1, m.recall / 4.5)})`;
  }
  const mc = $('mini').getContext('2d'); function mini() {
    const c = mc, k = 300 / 140, X = x => (x + 70) * k, Z = z => (z + 27.5) * k; c.fillStyle = '#4c8a3f'; c.fillRect(0, 0, 300, 118); c.fillStyle = '#dcb877'; c.fillRect(X(-54), Z(-6), 108 * k, 12 * k); c.fillStyle = '#3fb8b4'; c.fillRect(X(-3), 0, 6 * k, 118); c.fillStyle = '#2f6b33'; for (const b of MAP.bushes) { c.beginPath(); c.arc(X(b.x), Z(b.z), 5, 0, TAU); c.fill(); }
    for (const u of G.units) { if (u.dead || !G.seen(u, 0)) continue; c.fillStyle = u === G.me ? '#7dff6b' : window.LagaTeam[u.team]; const x = X(u.x), z = Z(u.z); if (u.type === 'turret' || u.type === 'core') { const s = u.type === 'core' ? 9 : 6; c.fillRect(x - s, z - s, s * 2, s * 2); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(x - s, z - s, s * 2, s * 2); } else { c.beginPath(); c.arc(x, z, u.type === 'hero' ? 7.500 : u.kind === 'naga' ? 7 : 3, 0, TAU); c.fill(); if (u.type === 'hero') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); } } }
  }

  /* ---------- kendali ---------- */
  const c2 = $('c2');
  const moveStick = e => { const r = 56, dx = e.clientX - stick.cx, dy = e.clientY - stick.cy, d = Math.hypot(dx, dy), m = Math.min(1, r / (d || 1)); stick.x = d > 9 ? dx / d : 0; stick.y = d > 9 ? dy / d : 0; $('stick').firstElementChild.style.transform = `translate(${dx * m}px,${dy * m}px)`; };
  const endStick = () => { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; $('stick').style.cssText = ''; };
  c2.addEventListener('pointerdown', e => {
    if (!G) return; if (e.pointerType === 'mouse') { setTouch(false); if (e.button === 0) mouseHold = true; return; } setTouch(true); if (stick.id !== null || e.clientX > innerWidth * .55) return;
    stick.id = e.pointerId; try { c2.setPointerCapture(e.pointerId); } catch { } stick.cx = e.clientX; stick.cy = e.clientY; const s = $('stick'), w = s.offsetWidth / 2; s.style.cssText = `left:${e.clientX - w}px;top:${e.clientY - w}px;bottom:auto`;
  });
  c2.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c2.addEventListener(t, e => { if (e.pointerId === stick.id) endStick(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }); addEventListener('pointerup', e => { if (e.pointerType === 'mouse') mouseHold = false; }); c2.addEventListener('contextmenu', e => e.preventDefault());
  let atkHold = false; const atk = $('atk'); atk.addEventListener('pointerdown', e => { try { atk.setPointerCapture(e.pointerId); } catch { } atkHold = true; atk.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) atk.addEventListener(t, () => { atkHold = false; atk.classList.remove('on'); });
  [0, 1, 2].forEach(i => { const b = $('s' + i); let p = null;
    b.addEventListener('pointerdown', e => { if (!G || G.me.dead || !G.ready(G.me, i)) return; try { b.setPointerCapture(e.pointerId); } catch { } p = e.pointerId; const r = b.getBoundingClientRect(); aiming = { i, cx: r.left + r.width / 2, cy: r.top + r.height / 2, far: false }; });
    b.addEventListener('pointermove', e => { if (p !== e.pointerId || !aiming) return; const dx = e.clientX - aiming.cx, dy = e.clientY - aiming.cy, d = Math.hypot(dx, dy); if (d > 16) aiming.far = true; aiming.jx = dx / (d || 1); aiming.jy = dy / (d || 1); aiming.f = Math.min(1, d / 80); $('cancel').classList.toggle('on', aiming.far); const r = $('cancel').getBoundingClientRect(); aiming.cancel = aiming.far && e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12; $('cancel').classList.toggle('hot', !!aiming.cancel); });
    const up = (e, no) => { if (p !== e.pointerId) return; p = null; $('cancel').className = ''; const a = aiming; aiming = null; if (!a || no || a.cancel || !G || paused) return; const v = aimVec(a); v ? G.cast(G.me, i, ...v) : G.cast(G.me, i); }; b.addEventListener('pointerup', e => up(e)); b.addEventListener('pointercancel', e => up(e, true)); });
  function aimVec(a) {
    const s = G.me.def.skills[a.i];
    if (a.mouse) { const p = mouse && V.pickGround(...mouse); if (!p) return null; const x = p.x - G.me.x, z = p.z - G.me.z, d = Math.hypot(x, z) || 1; return [x / d, z / d, Math.min(d, s.range)]; }
    if (!a.far) return null; const [x, z] = V.toWorld(a.jx, a.jy); return [x, z, a.f * s.range];
  }
  $('healB').onclick = () => G && G.healSpell(G.me); $('homeB').onclick = () => G && G.startRecall(G.me); $('shopB').onclick = () => openShop(true); $('shopX').onclick = () => openShop(false); $('shop').onclick = e => { if (e.target === $('shop')) openShop(false); }; $('quick').onclick = quickBuy;
  $('pauseB').onclick = () => setPause(true); $('resume').onclick = () => setPause(false); $('soundB').onclick = () => { snd.toggle(); setPause(true); }; $('quit').onclick = toMenu; $('toMenu').onclick = toMenu; $('again').onclick = start; $('start').onclick = start;
  $('fullB').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } } catch { } };
  addEventListener('keydown', e => {
    if (!G || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (e.key === ' ' || k.startsWith('arrow')) e.preventDefault(); if (e.repeat) return; setTouch(false); keys[k] = true;
    if (k === 'escape') { if (!$('shop').hidden) openShop(false); else setPause(!paused); } if (paused || G.over) return; if (k === ' ') document.activeElement?.blur();
    const i = 'qer'.indexOf(k); if (i >= 0 && G.ready(G.me, i)) aiming = { i, mouse: true, key: k }; if (k === 'f') G.healSpell(G.me); if (k === 'b') G.startRecall(G.me); if (k === 't') quickBuy(); if (k === 'p') openShop($('shop').hidden);
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (aiming?.key === k) { const a = aiming; aiming = null; if (G && !paused) { const v = aimVec(a); v ? G.cast(G.me, a.i, ...v) : G.cast(G.me, a.i); } } });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseHold = atkHold = false; aiming = null; endStick(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });

  /* ---------- putaran utama ---------- */
  let last = 0, slow = 0, frames = 0, acc = 0;
  function loop(ms) {
    const dt = Math.min(.05, (ms - last) / 1000 || 0), raw = (ms - last) / 1000; last = ms;
    if (!G) { V.stage(dt, ms / 1000); return; }
    if (!paused) {
      const m = G.me, jx = stick.x || (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), jy = stick.y || (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); [m.ix, m.iz] = jx || jy ? V.toWorld(jx, jy) : [0, 0]; m.hold = atkHold || mouseHold || !!keys[' '];
      const n = dt > .026 ? 2 : 1; for (let i = 0; i < n; i++) G.step(dt / n); for (const e of G.ev) onEvent(e); G.ev.length = 0;
      if (aiming) { const s = m.def.skills[aiming.i], v = aimVec(aiming) || (() => { const [x, z, d] = G.autoAim(m, s), l = Math.hypot(x, z) || 1; return [x / l, z / l, Math.min(d, s.range)]; })(); V.aim({ h: m, s, x: v[0], z: v[1], d: v[2], cancel: aiming.cancel }); } else V.aim(null);
      V.frame(dt, ms / 1000); hud(); if (frames % 6 === 0) mini();
      // turunkan mutu gambar bila perangkat keberatan
      if (raw < .5) { acc += raw; if (++frames % 90 === 0) { slow = acc / 90 > 1 / 38 ? slow + 1 : 0; acc = 0; if (slow > 1) { V.slow(); slow = 0; } } }
    }
  }
  const boot = async () => {
    if (!window.THREE) return fail('Mesin 3D gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.');
    try { V = window.LagaView($('c3'), c2); } catch (e) { console.error(e); return fail('Perangkat ini tidak bisa menampilkan 3D (WebGL). Coba buka di Chrome atau Safari terbaru.'); }
    V.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    radio($('cards'), ids.map(i => [i, `<img alt="" src="${V.portrait(i)}">`, HEROES[i].name]), hero, showHero); radio($('levels'), [[0, 'Mudah'], [1, 'Sedang'], [2, 'Sulit']], level, v => { level = +v; store.set('level', v); });
    V.resize(); showHero(hero); new ResizeObserver(() => V.resize()).observe($('app')); V.R.setAnimationLoop(loop); $('start').disabled = false; $('start').textContent = 'Mulai laga';
    window.laga = { get game() { return G; }, view: V }; // untuk uji otomatis
  };
  boot();
}
