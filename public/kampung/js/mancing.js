// Memancing dengan gerakan jari: lempar kail, sentak saat umpan ditelan, lalu ulur dan tarik sampai ikannya mendarat.
/* [nama, harga, berat paling kecil, berat paling besar (kg), tenaga 0-1, seberapa sering] */
export const IKAN = {
  laut: [['Kembung', 11000, .1, .4, .05, 30], ['Tongkol', 16000, .6, 3, .3, 26], ['Cumi', 24000, .3, 1.6, .15, 16], ['Kakap merah', 32000, .8, 6, .45, 14], ['Tenggiri', 45000, 2, 12, .65, 8], ['Tuna', 58000, 8, 60, .85, 5], ['Marlin', 240000, 40, 180, 1, 1]],
  tawar: [['Mujair', 10000, .1, .6, .05, 30], ['Lele', 9000, .2, 1.5, .15, 24], ['Nila', 12000, .2, 1.4, .15, 22], ['Gabus', 21000, .4, 3, .4, 12], ['Patin', 26000, 1, 9, .55, 8], ['Gurame', 38000, .8, 5, .5, 6], ['Toman', 90000, 3, 18, .9, 2]],
};
const KALI = { '': 1, ' besar': 1.6, ' raksasa': 3 }, HARGA = {}; for (const q of [...IKAN.laut, ...IKAN.tawar]) for (const u in KALI) HARGA[q[0] + u] = Math.round(q[1] * KALI[u] / 500) * 500;
export const hargaIkan = HARGA, ikanLaut = n => IKAN.laut.some(q => n.startsWith(q[0])), kg = n => (n < 10 ? n.toFixed(1).replace('.', ',') : String(Math.round(n))) + ' kg';
/* untung 0-1 dari jauhnya lemparan, tangkapan beruntun, serta jam subuh dan senja, saat ikan memang lebih giat makan */
export function pilihIkan(jenis, untung = 0, r = Math.random) {
  const a = IKAN[jenis], w = a.map(q => q[5] * (1 + untung * q[4] * 4)); let n = r() * w.reduce((s, x) => s + x), i = 0; while (i < a.length - 1 && (n -= w[i]) > 0) i++;
  const [nama, , k0, k1, g] = a[i], u = Math.pow(r(), 2.1 - untung * .9), ukur = u > .93 ? ' raksasa' : u > .66 ? ' besar' : ''; return { jenis: nama, nama: nama + ukur, harga: HARGA[nama + ukur], berat: k0 + (k1 - k0) * u, tenaga: Math.min(1.1, g * .8 + u * .3) };
}
/* satu tarik-menarik. tick(dt, tarik 0-1, samping -1..1) mengembalikan '' selama berlangsung, lalu 'dapat', 'putus', atau 'lepas' */
export function lawan(ikan, jauh, r = Math.random) {
  const g = ikan.tenaga, q = { jauh, tegang: .3, lonjak: 0, sisi: r() < .5 ? -1 : 1, lelah: 0, t: 0, kritis: 0, kendur: 0 }; let ganti = 1.2 + r();
  q.tick = (dt, tarik, samping) => {
    q.t += dt; if ((ganti -= dt) < 0) { q.lonjak = q.lonjak ? 0 : 1; ganti = q.lonjak ? .7 + g * .8 + r() * .5 : 1.3 + r() * 1.5 + q.lelah * 1.5; if (r() < .6) q.sisi = -q.sisi; }
    const lawanan = -samping * q.sisi, kuat = g * (1 - q.lelah * .45), mau = q.lonjak ? .3 + kuat * .2 + tarik * (.42 + kuat * .75 - lawanan * .14) : .12 + tarik * (.42 + kuat * .2 - lawanan * .1);
    q.tegang += (mau - q.tegang) * Math.min(1, dt * 3.2); q.jauh += dt * (q.lonjak ? (.25 + kuat * 1.5) * (1 - tarik * .75) - tarik * .5 : .12 - tarik * (1.75 - g * .8 + lawanan * .5)); q.lelah = Math.min(1, q.lelah + dt * (.03 + q.tegang * .05));
    q.kritis = q.tegang > 1 ? q.kritis + dt : Math.max(0, q.kritis - dt); q.kendur = !q.lonjak && q.tegang < .18 ? q.kendur + dt : 0;
    return q.kritis > .55 ? 'putus' : q.kendur > 2.4 || q.jauh > 16 ? 'lepas' : q.jauh < 1.5 ? 'dapat' : '';
  }; return q;
}
/* jari menggerakkan joran langsung: x kiri-kanan, y -1 (joran terjulur ke depan) sampai 1 (joran ditarik ke atas kepala) */
export function buatJari() {
  const J = { id: null, x: 0, y: 0, usap: '', kuat: 0, sudut: 0, laju: 0, diam: 9 }, jejak = []; let lx = 0, ly = 0, puncak = 0; const jepit = v => Math.max(-1, Math.min(1, v));
  J.turun = e => { if (J.id !== null) return; J.id = e.pointerId; lx = e.clientX; ly = e.clientY; jejak.length = 0; jejak.push([e.timeStamp, lx, ly]); J.usap = ''; J.kuat = 0; puncak = J.y; };
  J.geser = e => { if (e.pointerId !== J.id) return; const x = e.clientX, y = e.clientY, t = e.timeStamp, dx = x - lx, dy = y - ly; J.x = jepit(J.x + dx / 105); J.y = jepit(J.y + dy / 125); J.laju += Math.hypot(dx, dy) / 60; puncak = Math.max(puncak, J.y); lx = x; ly = y;
    jejak.push([t, x, y]); while (jejak.length > 2 && t - jejak[0][0] > 170) jejak.shift(); const [t0, x0, y0] = jejak[0], ux = x - x0, uy = y - y0; if (Math.abs(uy) < 34 || Math.abs(uy) < Math.abs(ux) * .7) return;
    if (uy < 0) { if (uy > -48) return; const k = Math.min(1, -uy / Math.max(40, t - t0) / 1.9) * .65 + Math.max(0, puncak) * .35; if (J.usap !== 'atas' || k >= J.kuat) { J.kuat = k; J.sudut = Math.max(-.6, Math.min(.6, Math.atan2(ux, -uy))); } J.usap = 'atas'; } else J.usap = 'bawah'; J.diam = 0; };
  J.lepas = e => { if (e && e.pointerId !== J.id) return; J.id = null; };
  /* laju = seberapa ramai joran digoyang; joran kembali ke depan bila jari diangkat */
  J.tik = dt => { J.diam += dt; J.laju *= Math.exp(-dt * 2.2); if (J.id === null) { const k = Math.exp(-dt * 5); J.x *= k; J.y *= k; } };
  J.bersih = () => { J.id = null; J.x = J.y = J.laju = J.kuat = 0; J.usap = ''; }; J.ambil = u => { if (J.usap !== u) return false; J.usap = ''; return true; }; return J;
}
/* ikan yang terlihat berenang di sekitar umpan. Semua letak dalam (sudut, jarak) dari pemancing */
export function buatKawanan(ambilIkan, r = Math.random) {
  const Q = { a: [] }; const baru = (jauh = 4 + r() * 6) => ({ ikan: ambilIkan(), s: (r() - .5) * 1.1, j: jauh, h: r() * 6.28, v: .25, t: r() * 2, minat: 0, colek: 0, takut: 0 });
  Q.isi = () => { while (Q.a.length < 5) Q.a.push(baru()); Q.a.sort((x, y) => x.ikan.harga - y.ikan.harga).forEach((q, i) => { if (!q.letak) { q.letak = 1; q.j = 3.8 + i * 1.35 + r() * .8; } }); };
  Q.kejut = (s, j, R) => { for (const q of Q.a) { const d = Math.hypot((q.s - s) * j, q.j - j); if (d < R) { q.takut = 1.8; q.minat = 0; q.h = Math.atan2((q.s - s) * j, q.j - j) || r() * 6; } } };
  /* umpan {s, j, goyang}; mengembalikan '' | 'colek' | 'telan' dan mengisi Q.kena */
  Q.tik = (dt, u, lama = 0) => {
    let hasil = '', dekat = null, dd = 99; if (u) for (const q of Q.a) if (q.takut <= 0) { const d = Math.hypot((q.s - u.s) * u.j, q.j - u.j) - q.minat; if (d < dd) { dd = d; dekat = q; } }
    for (const q of Q.a) {
      let mau = null, laju = .28; q.t -= dt; q.takut -= dt; if (q.takut > 0) laju = 2.1; else if (q === dekat && u) { const d = Math.hypot((q.s - u.s) * u.j, q.j - u.j), cocok = 1 - Math.min(1, Math.abs(u.goyang - .55) / 1.6), tertarik = d < 2.3 ? .25 + cocok * .75 - q.ikan.tenaga * .15 : lama > 8 ? .5 : 0; q.minat = Math.max(0, Math.min(1, q.minat + (tertarik > 0 ? tertarik * .42 : -.3) * dt)); if (q.minat > .25) { mau = Math.atan2((u.s - q.s) * u.j, u.j - q.j); laju = Math.min(.8, d * 1.2); }
        if (d < .42 && q.minat > .5) { laju = .05; if ((q.colek += dt) > (q.n || 0) * .85 + .35) { q.n = (q.n || 0) + 1; if (q.n > 1 + (q.ikan.tenaga * 2.2 | 0) + (r() < .4)) { hasil = 'telan'; Q.kena = q; } else hasil = 'colek'; } } } else { q.minat = Math.max(0, q.minat - dt * .4); q.n = q.colek = 0; }
      if (mau === null && q.t < 0) { q.t = 1.2 + r() * 2.5; q.tuju = q.h + (r() - .5) * 2; } const ke = mau ?? q.tuju ?? q.h, beda = ((ke - q.h + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; q.h += beda * Math.min(1, dt * (mau === null ? 1.6 : 5)); q.v += (laju - q.v) * Math.min(1, dt * 4); q.j += Math.cos(q.h) * q.v * dt; q.s += Math.sin(q.h) * q.v * dt / Math.max(2, q.j);
      if (mau === null) { if (q.j < 3.2 || q.j > 10.6) { q.j = Math.max(3.2, Math.min(10.6, q.j)); q.h = q.tuju = Math.PI - q.h; } if (Math.abs(q.s) > .62) { q.s = Math.sign(q.s) * .62; q.h = q.tuju = -q.h; } }
    } return hasil;
  }; return Q;
}
