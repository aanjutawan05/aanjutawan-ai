// Data awal. Modal dan harga hanyalah CONTOH; pemilik wajib menyesuaikannya di menu Produk.
export const AKUN = [
  ['Kas Laci', 'kas'], ['Saldo Server Pulsa', 'server'], ['Rekening Bank', 'bank'], ['E-Wallet / QRIS', 'ewallet'],
];
const P = [];
const d = (kategori, operator, daftar) => daftar.forEach(([nama, modal, harga]) => P.push({ nama, kategori, operator, tipe: 'digital', modal, harga, akun: 1 }));
const pulsa = (op, selisih) => d('pulsa', op, [5, 10, 20, 25, 50, 100].map(n => [`${op} ${n}.000`, n * 1000 + selisih, n * 1000 + 2000]));
pulsa('Telkomsel', 350); pulsa('Indosat', 600); pulsa('XL', 700); pulsa('Axis', 700); pulsa('Tri', 300); pulsa('Smartfren', 250); pulsa('by.U', 400);
d('data', 'Telkomsel', [['Telkomsel Data 3 GB 7 hari', 21000, 25000], ['Telkomsel Data 10 GB 30 hari', 58000, 65000]]);
d('data', 'Indosat', [['Indosat Data 5 GB 7 hari', 19000, 23000], ['Indosat Data 14 GB 28 hari', 49000, 55000]]);
d('data', 'XL', [['XL Data 5 GB 7 hari', 20000, 24000], ['XL Data 12 GB 28 hari', 52000, 58000]]);
d('data', 'Axis', [['Axis Data 5 GB 7 hari', 17000, 20000], ['Axis Data 12 GB 28 hari', 43000, 48000]]);
d('data', 'Tri', [['Tri Data 6 GB 7 hari', 17000, 20000], ['Tri Data 15 GB 28 hari', 45000, 50000]]);
d('data', 'Smartfren', [['Smartfren Data 6 GB 7 hari', 17000, 20000], ['Smartfren Data 15 GB 28 hari', 44000, 50000]]);
d('pln', 'PLN', [20, 50, 100, 200, 500].map(n => [`Token PLN ${n}.000`, n * 1000 + 100, n * 1000 + 2500]));
for (const w of ['DANA', 'GoPay', 'OVO', 'ShopeePay']) d('ewallet', w, [20, 50, 100].map(n => [`${w} ${n}.000`, n * 1000 + 500, n * 1000 + 2500]));
d('game', 'Mobile Legends', [['Mobile Legends 86 Diamond', 20000, 23000], ['Mobile Legends 172 Diamond', 40000, 45000]]);
d('game', 'Free Fire', [['Free Fire 70 Diamond', 9000, 11000], ['Free Fire 140 Diamond', 18000, 21000]]);
P.push({ nama: 'Transfer Bank', kategori: 'jasa', operator: '', tipe: 'jasa', modal: 0, harga: 5000, akun: 2 });
P.push({ nama: 'Top Up E-Wallet nominal bebas', kategori: 'jasa', operator: '', tipe: 'jasa', modal: 1000, harga: 3000, akun: 3 });
P.push({ nama: 'Tarik Tunai', kategori: 'jasa', operator: '', tipe: 'tarik', modal: 0, harga: 5000, akun: 2 });
const f = (kategori, operator, daftar) => daftar.forEach(([nama, modal, harga]) => P.push({ nama, kategori, operator, tipe: 'fisik', modal, harga, stok_min: 3 }));
f('perdana', 'Telkomsel', [['Perdana Telkomsel', 12000, 20000]]);
f('perdana', 'Tri', [['Perdana Tri', 8000, 15000]]);
f('aksesoris', '', [['Kabel Data Type-C', 9000, 20000], ['Kabel Data Micro USB', 7000, 15000], ['Charger 20W', 35000, 60000], ['Headset', 12000, 25000], ['Tempered Glass', 4000, 15000], ['Softcase Bening', 5000, 15000]]);
export const PRODUK = P;
