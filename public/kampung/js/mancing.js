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
/* gerakan jari di layar, dibaca saat memancing saja */
export function buatJari() {
  const J = { id: null, tarik: 0, samping: 0, usap: '', kuat: 0 }; let x0 = 0, y0 = 0, x1 = 0, y1 = 0, t1 = 0, xl = 0, yl = 0;
  J.turun = e => { if (J.id !== null) return; J.id = e.pointerId; x0 = x1 = xl = e.clientX; y0 = y1 = yl = e.clientY; t1 = performance.now(); J.usap = ''; };
  J.geser = e => { if (e.pointerId !== J.id) return; const x = e.clientX, y = e.clientY, t = performance.now(); if (t - t1 > 220) { x1 = xl; y1 = yl; t1 = t; } xl = x; yl = y; const dy = y - y1; if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(x - x1)) { J.usap = dy < 0 ? 'atas' : 'bawah'; J.kuat = Math.min(1, Math.abs(y - y0) / 230); x1 = x; y1 = y; t1 = t; } if (y < y0 - 20) y0 = y + 20; J.tarik = Math.max(0, Math.min(1, (y - y0 - 6) / 95)); J.samping = Math.max(-1, Math.min(1, (x - x0) / 90)); };
  J.lepas = e => { if (e && e.pointerId !== J.id) return; J.id = null; J.tarik = J.samping = 0; };
  J.ambil = u => { if (J.usap !== u) return false; J.usap = ''; return true; }; return J;
}
