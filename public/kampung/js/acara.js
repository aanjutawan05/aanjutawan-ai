// Acara di desa: kapan hajatan, pasar malam, dan hari besar berlangsung, serta kegiatan yang dilakukan pemain di sana.
import * as T from '../vendor/three.js';
import { Pahat } from './bangunan.js';
import { bahan } from './bahan.js';
import { acak } from './data.js';
import { nada, gong, bunyi, azan, jarakAzan, hentiAzan } from './suara.js';
import { hariRaya, waktuSalat } from './hariraya.js';
import { bangunSemarak, bangunKios, tempatKios } from './semarak.js';
import { lahanDesa } from './guyub.js';

const TETAP = ['tani', 'makan', 'baca', 'tepuk', 'duduk'], JML_KIOS = 9, f2 = h => `${String(h | 0).padStart(2, '0')}.${String(h % 1 * 60 | 0).padStart(2, '0')}`;
export function buatAcara(K) {
  const { pos, kabar, rp } = K; let adegan = null, tCek = 0, salatLalu = null, tKembang = 0, kiosD = null, umumkan = '', azanL = null; const uji = {};
  const raya = (h = K.hari(), kp = K.L().kp) => uji.raya ? hariRaya(uji.raya, kp === '51') : hariRaya(h, kp === '51'), undi = (n, m) => acak(K.L().kode + n + K.hari())() * m | 0;
  /* tiap acara diumumkan sekali sehari saja, walau game dibuka lagi atau pindah desa */
  const baru = id => { try { const k = 'kampung-indonesia-acara', a = JSON.parse(localStorage[k] || '{}'), h = K.hari(); if (a.h !== h) { a.h = h; a.i = []; } if (a.i.includes(id)) return false; a.i.push(id); localStorage[k] = JSON.stringify(a); } catch { } return true; };
  /* acara desa ini pada jam sekarang */
  function kini() {
    const j = K.jam(), a = K.acaraDesa?.()?.id, asli = raya(), r = (a === 'lomba' && !['nyepi', 'ogoh', 'merdeka'].includes(asli?.id) ? { id: 'merdeka', nama: 'Lomba warga', ucap: 'Ada panjat pinang dan balap karung di lapangan!', puncak: true } : asli), sepi = asli?.id === 'nyepi', L = K.L(), siang = !sepi && j >= 8 && j < 17, sy = siang && a === 'syukuran';
    return { raya: r, sepi, syukuran: sy, hajatan: sy || (siang && r?.id !== 'ramadan' && (uji.hajatan || undi('hajatan', 4) === 0)) ? 1 + undi('rumah', 97) : 0, pasarmalam: !sepi && j >= 18 && j < 23 && (uji.pasarmalam || a === 'pasarmalam' || undi('pasarmalam', 3) === 0) };
  }
  /* lahan kios dan bangunan desa dihitung sekali, sebelum acara apa pun dipasang, supaya sama untuk semua pemain */
  const lahan = D => { D.kiosT ||= tempatKios(D, JML_KIOS); D.guyubT ||= lahanDesa(D, D.kiosT); return { kios: D.kiosT, desa: D.guyubT }; };
  const kunciA = e => `${e.raya?.id || ''}|${e.hajatan}|${e.pasarmalam ? 1 : 0}${e.syukuran ? 's' : ''}`;
  function cabut(D, nm) { const q = D[nm]; if (!q) return; D[nm] = null; q.buang?.(); q.grup.removeFromParent(); q.grup.traverse(o => { o.geometry?.dispose(); if (o.material?.map && o.material.map.isCanvasTexture) { o.material.map.dispose(); o.material.dispose(); } }); for (const n of ['tempat', 'kolider']) for (const x of q[n]) { const i = D[n].indexOf(x); if (i >= 0) D[n].splice(i, 1); } K.usir(nm); }
  function pasang(D, nm, q) { D[nm] = q; D.grup.add(q.grup); D.tempat.push(...q.tempat); D.kolider.push(...q.kolider); orang(nm, q); K.lupaJalan(); }
  function orang(nm, q) { for (const o of q.orang) K.undang(nm, o); }
  /* dipanggil setiap kali warga disusun ulang dan saat jam acara berganti */
  function susun(paksa) {
    const D = K.D(), e = kini(), k = kunciA(e); for (const d of K.semuaD()) if (d !== D) { cabut(d, 'semarak'); cabut(d, 'kiosku'); cabut(d, 'guyubku'); }
    const Q = lahan(D); if (D.semarak?.k !== k) { cabut(D, 'semarak'); if (e.raya || e.hajatan || e.pasarmalam) { const q = bangunSemarak(D, K.L(), { ...e, pakai: [...Q.kios, ...Q.desa.bangun, Q.desa.tanding].filter(Boolean) }, AKSI); q.k = k; q.pm = e.pasarmalam; pasang(D, 'semarak', q); } } else if (D.semarak && paksa) orang('semarak', D.semarak);
    if (D.kiosku && paksa) orang('kiosku', D.kiosku); if (D.guyubku && paksa) orang('guyubku', D.guyubku); K.lampu(!e.sepi); const u = K.L().kode + k; if (u !== umumkan && !K.beranda()) { umumkan = u; const t = [e.raya?.puncak && baru(e.raya.nama) && (e.raya.ucap.includes(e.raya.nama) ? e.raya.ucap : `${e.raya.nama}. ${e.raya.ucap}`), e.pasarmalam && baru('pasarmalam') && 'Malam ini ada pasar malam di lapangan.', e.hajatan && baru('hajatan') && (e.syukuran ? 'Hari ini syukuran desa. Mampir dan ikut makan!' : 'Ada hajatan di desa ini. Mampir dan ikut makan!')].filter(Boolean); if (t.length) setTimeout(() => kabar(t.join(' '), 'baik'), 6500); }
  }
  /* kios pemain: data datang dari server, jadi dipasang belakangan */
  function kios(kode, isi, punyaku) {
    const D = K.D(); if (K.L().kode !== kode) return; const jejak = JSON.stringify([isi.map(q => [q.no, q.nama, q.b.length]), punyaku]); kiosD = isi; if (D.kiosku?.k === jejak) return; cabut(D, 'kiosku'); lahan(D);
    const q = { k: jejak, grup: new T.Group(), tempat: [], kolider: [], orang: [] }, isiNo = new Set(isi.map(x => x.no)); let kosong = -1; if (!punyaku) for (let i = 0; i < 8 && kosong < 0; i++) if (!isiNo.has(i)) kosong = i;
    for (const x of [...isi, ...(kosong >= 0 ? [{ no: kosong, nama: 'Kios disewakan', b: [], sewa: 1 }] : [])]) { const t = D.kiosT[x.no]; if (!t) continue; bangunKios(q.grup, t, x.nama, x.no, x.b.length); const s = Math.sin(t.a), c = Math.cos(t.a); q.tempat.push({ id: 'acara', nama: x.sewa ? 'Kios disewakan' : `Kios ${x.nama}`, x: t.x + s * 1.9, z: t.z + c * 1.9, bx: t.x, bz: t.z, r: 2.2, warna: '#e07a1f', aksi: () => x.sewa ? K.usaha() : K.belanja(x.i) }); for (const u of [-1, 0, 1]) q.kolider.push({ x: t.x + c * u * 1.05, z: t.z - s * u * 1.05, rr: .85, h: 2.4 }); if (!x.sewa) q.orang.push({ x: t.x - s * .12, z: t.z - c * .12, a: t.a, aksi: 'layani', kerja: `penjaga kios milik ${x.n}` }); }
    pasang(D, 'kiosku', q);
  }

  // ---------- kegiatan ----------
  const main = (teks, pose, dt, f) => { K.lakukanDi(teks, TETAP.includes(pose) ? pose : 'jalan', dt, f); if (!TETAP.includes(pose)) K.gayaku(pose, dt); };
  const mulai = o => { K.siap(); adegan = { t: 0, ...o }; }, henti = () => { const q = adegan; adegan = null; if (q) { q.beres?.(); K.selesai(); } };
  const hadiahHarian = (id, f, lagi) => { if (K.sudah(id)) return kabar(lagi || 'Seru! Hadiahnya hanya sekali sehari.'); K.tandai(id); f(); K.simpan(); };
  const AKSI = {
    orang: K.orang, adat: K.adat,
    sekali(id, teks, pose, dt, o, pesan) { if (K.sudah(id)) return main(teks, pose, dt, () => { K.ubah({ senang: 2 }); kabar('Kamu sudah mendapat bagianmu hari ini.'); }); main(teks, pose, dt, () => { K.tandai(id); K.ubah(o); bunyi.sukses(); kabar(pesan, 'baik'); K.catat('acara'); K.simpan(); }); },
    takjil() { const m = salat().find(x => x[0] === 'Magrib')[1], j = K.jam(); if (j < m - .5 || j > m + 1.5) return kabar(`Takjil dibagikan menjelang magrib. Hari ini magrib pukul ${f2(m)}.`); AKSI.sekali('takjil', 'Berbuka puasa…', 'makan', 3.5, { lapar: 35, senang: 12 }, 'Alhamdulillah. Kolak dan kurmanya manis. Kenyang +35.'); },
    jajan(n, h, o, t) { if (K.bayar(h)) main('Menikmati jajanan…', 'makan', 3, () => { K.ubah(o); K.catat('makan'); kabar(t, 'baik'); }); },
    /* tiga lemparan otomatis; hadiahnya jajanan */
    gelang(h) { if (!K.bayar(h)) return; let n = 0; main('Melempar gelang…', 'lempar', 4.5, () => { K.ubah({ senang: 5 + n * 5 }); if (n) K.beri('Roti', n); kabar(n ? `Masuk ${n} dari 3! Kamu membawa pulang ${n} roti.` : 'Belum ada yang masuk. Coba lagi!', n ? 'baik' : ''); }); for (let i = 0; i < 3; i++) setTimeout(() => { if (Math.random() < .55) { n++; bunyi.sukses(); } else bunyi.gagal(); }, 1300 + i * 1300); },
    panjat(x, z) {
      const r = Math.random, slip = [2.6 + r() * .8, 5.6 + r() * .8]; let y = 0, dapat = 0; K.kendaraanTurun(); mulai({ f(q, dt) {
        const P = K.P(), a = Math.PI * .5 + (y < .3 ? 0 : Math.sin(q.t * .5) * .3); if (!dapat) { const s = slip.some(t => q.t > t && q.t < t + .55); y = Math.max(0, y + (s ? -3.1 : 1.25) * dt); if (s && !q.s) { q.s = 1; bunyi.gagal(); K.ucap('Aduh, licin!', 1.5); } if (!s) q.s = 0; if (y >= 6.1) { dapat = q.t; bunyi.sukses(); K.ucap('Dapat!', 2); } } else if (q.t > dapat + 1.4) y -= 4.2 * dt;
        pos.set(x + Math.sin(a) * .34, Math.max(0, y), z + Math.cos(a) * .34); K.arah(a + Math.PI); P.pose = dapat && q.t < dapat + 1.4 ? 'jalan' : 'panjat'; P.aksi = dapat && q.t < dapat + 1.4 ? 'junjung' : ''; K.laju(1.5); if (dapat && y <= 0) henti();
      }, beres() { K.P().aksi = ''; pos.set(x + 1.2, 0, z); if (dapat) { K.ubah({ senang: 15, energi: -8, bersih: -8 }); hadiahHarian('panjat', () => { K.ubah({ uang: 75000 }); kabar('Kamu sampai di puncak! Hadiahnya Rp75.000.', 'baik'); K.catat('acara'); }); } } });
    },
    karung(x0, x1, z) {
      const g = new T.Group(), kain = ['#c9a878', '#d8b98a', '#b8925f', '#cfae7e'], sarung = i => { const b = new Pahat(); b.putar(0, 0, [[.25, .02], [.34, .1], [.33, .5], [.3, .86], [.27, .88]], 14, kain[i] + ' anyam'); const m = new T.Mesh(b.geo(), bahan); m.castShadow = true; return m; };
      const lawan = [0, 1, 2].map(i => { const w = K.cetak(g, { anak: i === 1 }); w.o.akar.add(sarung(i)); w.o.akar.rotation.y = Math.PI / 2; return { w, x: x0, v: 1.75 + Math.random() * .75, f: i * 1.3, z: z + [0, 1.7, 5.1][i] }; }), aku = { x: x0, v: 1.95 + Math.random() * .6 }, zk = z + 3.4, sr = sarung(3); K.kendaraanTurun(); K.D().grup.add(g); K.P().akar.add(sr); let urut = 1, sampai = 0; for (const t of [0, .6, 1.2]) nada(t < 1.2 ? 520 : 1040, { l: .25, v: .16, t: 'triangle', kapan: t });
      mulai({ f(q, dt) {
        const t = q.t - 1.3, P = K.P(), lompat = (o, f, v) => { const h = Math.abs(Math.sin(t * 5.2 + f)); o.x = Math.min(x1 + 1.2, o.x + (t > 0 ? v * dt * (.4 + h) : 0)); return t > 0 && o.x < x1 + 1.2 ? h * .34 : 0; };
        for (const l of lawan) { const y = lompat(l, l.f, l.v); l.w.o.akar.position.set(l.x, y, l.z); l.w.o.gerak(dt, 0); if (l.x >= x1 && !l.tiba) { l.tiba = 1; if (!sampai) urut++; } } const y = lompat(aku, 0, aku.v); pos.set(aku.x, y, zk); K.arah(Math.PI / 2); P.pose = 'jalan'; K.laju(0); if (aku.x >= x1 && !sampai) { sampai = q.t; P.aksi = 'sorak'; bunyi.sukses(); } if (sampai && q.t > sampai + 1.8) henti();
      }, beres() { sr.removeFromParent(); sr.geometry.dispose(); for (const l of lawan) l.w.o.buang(); g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); K.P().aksi = ''; pos.y = 0; if (sampai) { K.ubah({ senang: 12, energi: -6 }); const h = [0, 100000, 50000, 25000, 10000][urut]; hadiahHarian('karung', () => { K.ubah({ uang: h }); kabar(`Juara ${urut} balap karung! Hadiah ${rp(h)}.`, 'baik'); K.catat('acara'); }, `Juara ${urut} balap karung! Hadiahnya hanya sekali sehari.`); } } });
    },
    bianglala(terendah, posisi, zt, xt) { if (!K.bayar(10000)) return; K.kendaraanTurun(); const i = terendah(); mulai({ turun: 1, lama: 40, f(q) { const p = posisi(i); pos.set(p[0] - .4, p[1] - 1.5, p[2]); K.arah(Math.PI / 2); K.P().pose = 'duduk'; K.laju(0); }, beres() { pos.set(xt, 0, zt); K.ubah({ senang: 18 }); K.catat('acara'); } }); kabar('Naik bianglala. Putar kameramu dan lihat kampung dari atas!'); },
    komidi(putar, x, z) { if (!K.bayar(8000)) return; K.kendaraanTurun(); mulai({ turun: 1, lama: 16, f(q) { const a = putar(); pos.set(x + Math.sin(a) * 2.2, .38 + Math.sin(K.waktu() * 2) * .16, z + Math.cos(a) * 2.2); K.arah(a + Math.PI / 2); K.P().pose = 'naik'; K.laju(0); }, beres() { pos.set(x, 0, z + 4.4); K.ubah({ senang: 14 }); K.catat('acara'); } }); },
  };

  // ---------- jam salat, lonceng, dan kembang api ----------
  const salat = () => { const L = K.L(); return waktuSalat(K.hari(), L.lat, L.lon, K.zona()); };
  const bedug = () => { for (let i = 0; i < 9; i++) { const t = i < 3 ? i * .75 : 2.25 + (i - 3) * .3; nada(92, { l: .55, v: .34, kapan: t, ke: 52 }); nada(210, { l: .08, v: .1, t: 'triangle', kapan: t }); } };
  const keras = m => m ? .75 / (1 + Math.hypot(m.x - pos.x, m.z - pos.z) / 32) : .2;
  function lonceng(D, L, j) {
    const m = D.cari('ibadah'), ib = m?.ib || L.budaya.ibadah; if (raya()?.id === 'nyepi') return; const j0 = salatLalu?.k === L.kode ? salatLalu.j : j; salatLalu = { k: L.kode, j }; if (j <= j0 || j - j0 > .2) return;
    if (ib === 'masjid') { const w = salat().find(([, h]) => h > j0 && h <= j); if (w) { bedug(); /* azan Subuh punya kalimat tambahan yang tidak ada di rekaman ini */ if (w[0] !== 'Subuh') setTimeout(() => { if (K.L() === L) { azanL = L; azan(keras(m)); } }, 5200); kabar(raya()?.id === 'ramadan' && w[0] === 'Magrib' ? `Magrib tiba di ${L.kab}. Selamat berbuka puasa!` : `Waktu ${w[0]} untuk ${L.kab} dan sekitarnya, pukul ${f2(w[1])}.`); } }
    else if (ib === 'gereja' && ((new Date(K.hari() * 864e5).getUTCDay() === 0 && [7.5, 17].some(h => h > j0 && h <= j)) || (raya()?.id === 'natal' && [18, 0].some(h => h > j0 && h <= j)))) { for (let i = 0; i < 6; i++) gong(330 * (i % 2 ? .75 : 1), .16, i * .9); kabar(`Lonceng ${m.nama} berbunyi.`); }
  }
  return {
    uji, azan() { azanL = K.L(); azan(.7); }, kini, raya, lahan, main, mulai, lapak(nm, q) { const D = K.D(); cabut(D, nm); pasang(D, nm, q); }, susun, kios, salat, f2, AKSI, henti, get adegan() { return adegan; }, get kiosDesa() { return kiosD; }, lupaKios() { kiosD = null; },
    /* tiap bingkai; true bila tokoh sedang digerakkan oleh acara */
    gerak(dt) { if (!adegan) return false; adegan.t += dt; adegan.f(adegan, dt); if (adegan?.lama && adegan.t > adegan.lama) henti(); return true; },
    tik(dt, waktu, luar) {
      const D = K.D(); D.semarak?.tik(dt, waktu); D.guyubku?.tik(dt, waktu); if ((tCek -= dt) > 0) return; tCek = 1; if (azanL) { if (azanL !== K.L()) { hentiAzan(); azanL = null; } else jarakAzan(luar ? keras(D.cari('ibadah')) : .22, !luar); } if (!luar) return; if (!adegan && D.semarak?.k !== kunciA(kini()) && (D.semarak || kunciA(kini()) !== '|0|0')) susun(); lonceng(D, K.L(), K.jam());
      if (raya()?.id === 'tahunbaru' && (K.jam() >= 19 || K.jam() < 1.5) && !K.beranda() && ++tKembang > 14) { tKembang = 0; K.kembang(); }
    },
  };
}
