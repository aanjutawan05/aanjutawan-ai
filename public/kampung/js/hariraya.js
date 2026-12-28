// Penanggalan kampung: hari besar menurut tanggal sungguhan dan waktu salat menurut letak desa.
// Tanggal 2027 memakai SKB 3 Menteri tentang libur nasional 2027; 2028 dan 2029 adalah perkiraan dari bulan baru,
// jadi periksa lagi saat SKB tahun itu terbit. Awal Ramadan ditetapkan sidang isbat, bisa bergeser sehari.
const LAIN = {
  2027: { imlek: '02-06', ramadan: '02-08', nyepi: '03-08', fitri: '03-10', waisak: '05-20', adha: '05-17' },
  2028: { imlek: '01-26', ramadan: '01-28', fitri: '02-27', nyepi: '03-26', adha: '05-05', waisak: '05-09' },
  2029: { ramadan: '01-16', imlek: '02-13', fitri: '02-15', nyepi: '03-15', adha: '04-24', waisak: '05-27' },
};
const HARI = 864e5, urut = (y, s) => Date.UTC(y, +s.slice(0, 2) - 1, +s.slice(3)) / HARI;
export const RAYA = {
  tahunbaru: ['Tahun Baru', 'Selamat tahun baru!'], imlek: ['Tahun Baru Imlek', 'Gong xi fa cai!'], ramadan: ['Bulan Ramadan', 'Selamat berpuasa!'], fitri: ['Lebaran', 'Mohon maaf lahir dan batin, ya!'],
  nyepi: ['Hari Raya Nyepi', 'Rahajeng Nyepi.'], ogoh: ['Malam Pengerupukan', 'Ogoh-ogohnya sudah siap diarak!'], waisak: ['Hari Raya Waisak', 'Selamat Waisak!'], adha: ['Iduladha', 'Selamat Iduladha!'], merdeka: ['Hari Kemerdekaan', 'Merdeka!'], natal: ['Natal', 'Selamat Natal!'],
};
/* n = hari sejak 1 Januari 1970 di zona waktu desa; bali = desa ini di Bali. Mengembalikan { id, nama, ucap } atau null */
export function hariRaya(n, bali = false) {
  const d = new Date(n * HARI), y = d.getUTCFullYear(), b = d.getUTCMonth() + 1, t = d.getUTCDate(), a = LAIN[y] || {}, di = (k, m = 0, s = 0) => { if (!a[k]) return false; const q = n - urut(y, a[k]); return q >= m && q <= s; }, id =
    (b === 12 && t === 31) || (b === 1 && t === 1) ? 'tahunbaru' : di('nyepi') && bali ? 'nyepi' : di('nyepi', -1, -1) && bali ? 'ogoh' : di('fitri', 0, 6) ? 'fitri' : di('imlek', -1, 1) ? 'imlek' : a.fitri && a.ramadan && n >= urut(y, a.ramadan) && n < urut(y, a.fitri) ? 'ramadan' : di('adha', 0, 2) ? 'adha' : di('waisak') ? 'waisak' : b === 8 && t >= 10 && t <= 24 ? 'merdeka' : b === 12 && t >= 24 && t <= 26 ? 'natal' : '';
  /* hiasan boleh terpasang beberapa hari, tetapi ucapannya hanya pada hari utamanya */
  const puncak = id === 'natal' ? t === 25 : id === 'merdeka' ? t === 17 : id === 'fitri' ? di('fitri', 0, 1) : id === 'imlek' || id === 'adha' ? di(id) : id === 'ramadan' ? di('ramadan') : true;
  return id ? { id, nama: RAYA[id][0], ucap: RAYA[id][1], puncak } : null;
}
/* waktu salat dalam jam desimal, kriteria Kemenag: Subuh 20 derajat, Isya 18 derajat, ditambah 2 menit */
export function waktuSalat(n, lat, lon, zona) {
  const R = Math.PI / 180, D = n - 10957.5 - (lon / 360), g = (357.529 + .98560028 * D) * R, q = 280.459 + .98564736 * D, l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R, dek = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / R / 15, eqt = ((q / 15 - ra) % 24 + 36) % 24 - 12, f = lat * R;
  const siang = 12 + zona - lon / 15 - eqt, T = h => Math.acos(Math.max(-1, Math.min(1, (Math.sin(h) - Math.sin(f) * Math.sin(dek)) / (Math.cos(f) * Math.cos(dek))))) / R / 15, m = 2 / 60;
  return [['Subuh', siang - T(-20 * R) + m], ['Zuhur', siang + m], ['Asar', siang + T(Math.atan(1 / (1 + Math.tan(Math.abs(f - dek))))) + m], ['Magrib', siang + T(-.833 * R) + m], ['Isya', siang + T(-18 * R) + m]];
}
