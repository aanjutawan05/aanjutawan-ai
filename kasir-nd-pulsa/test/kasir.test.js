import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'kasir-'));
process.env.PORT = '0'; process.env.KODE_SETUP = 'abc';
const { server } = await import('../server.js');
if (!server.listening) await new Promise(r => server.once('listening', r));
const URL_ = `http://127.0.0.1:${server.address().port}/api`;
const klien = (hal = 'kasir') => {
  let kue = {};
  return async (m, p, b) => {
    const r = await fetch(URL_ + p, { method: m, headers: { 'Content-Type': 'application/json', 'X-Kasir': '1', 'X-Halaman': hal, cookie: Object.entries(kue).map(x => x.join('=')).join('; ') }, body: b && JSON.stringify(b) });
    for (const s of r.headers.getSetCookie()) { const [n, v] = s.split(';')[0].split('='); kue[n] = v; }
    return { kode: r.status, d: await r.json() };
  };
};
const a = klien('owner'), k = klien();
let produk, akun; const P = n => produk.find(p => p.nama === n).id;
const saldo = async () => Object.fromEntries((await a('GET', '/akun')).d.map(x => [x.jenis, x.saldo]));
let n = 0; const jual = (c, o) => c('POST', '/trx', { kunci: 'k' + ++n, metode: 'tunai', bayar: 1e7, ...o });
test.after(() => { server.close(); server.closeAllConnections(); fs.rmSync(process.env.DATA_DIR, { recursive: true }); });

test('pemasangan butuh kode dan hanya sekali', async () => {
  const o = { nama: 'Bos', username: 'bos', sandi: 'rahasia1', contoh: true };
  assert.equal((await a('POST', '/setup', o)).kode, 400);
  assert.equal((await a('POST', '/setup', { ...o, kode: 'abc' })).kode, 200);
  assert.equal((await klien()('POST', '/setup', { ...o, kode: 'abc' })).kode, 409);
  produk = (await a('GET', '/produk')).d; akun = (await a('GET', '/akun')).d;
  for (const x of akun) await a('POST', `/akun/${x.id}/sesuaikan`, { saldo: 1000000 });
});
test('kasir tidak melihat modal dan laba, tidak bisa membuka menu pemilik', async () => {
  await a('POST', '/pengguna', { nama: 'Ani Wati', hp: '+62 812-3456-7890', sandi: 'rahasia2', peran: 'kasir' });
  assert.equal((await k('GET', '/produk')).kode, 401);
  assert.equal((await k('POST', '/masuk', { nama: 'Ani Wati', hp: '081234567890', sandi: 'salah12' })).kode, 401);
  assert.equal((await k('POST', '/masuk', { nama: ' ani  WATI ', hp: '0812 3456 7890', sandi: 'rahasia2' })).kode, 200);
  assert.equal((await k('GET', '/produk')).d[0].modal, undefined);
  for (const u of ['/laporan?dari=2026-01-01&sampai=2026-01-01', '/beranda', '/pengguna', '/karyawan?dari=2026-01-01&sampai=2026-01-01', '/karyawan/1?dari=2026-01-01&sampai=2026-01-01', '/backup', '/akun/1/mutasi']) assert.equal((await k('GET', u)).kode, 403, u);
});
test('pulsa: kas bertambah, saldo server berkurang, kirim ulang tidak dobel', async () => {
  const s0 = await saldo(), b = { kunci: 'sama', metode: 'tunai', bayar: 20000, item: [{ id: P('Telkomsel 10.000'), tujuan: '081234567890', harga: 1 }] };
  const t = await k('POST', '/trx', b); await k('POST', '/trx', b);
  assert.equal(t.d.total, 12000); assert.equal(t.d.kembali, 8000); assert.equal(t.d.laba, undefined);
  const s1 = await saldo(); assert.equal(s1.kas - s0.kas, 12000); assert.equal(s1.server - s0.server, -10350);
  assert.equal((await k('POST', `/trx/${t.d.id}/batal`, { alasan: 'x' })).kode, 403);
  assert.equal((await a('POST', `/trx/${t.d.id}/batal`, { alasan: 'gagal' })).kode, 200);
  assert.deepEqual(await saldo(), s0);
  assert.equal((await a('POST', `/trx/${t.d.id}/batal`, { alasan: 'lagi' })).kode, 400);
});
test('transfer dan tarik tunai', async () => {
  let s0 = await saldo();
  let t = await jual(a, { item: [{ id: P('Transfer Bank'), nominal: 200000, admin: 5000, tujuan: 'BCA 123' }] });
  let s1 = await saldo(); assert.equal(s1.kas - s0.kas, 205000); assert.equal(s1.bank - s0.bank, -200000); assert.equal(t.d.laba, 5000);
  s0 = s1; t = await jual(a, { item: [{ id: P('Tarik Tunai'), nominal: 300000, admin: 5000 }] });
  s1 = await saldo(); assert.equal(s1.kas - s0.kas, -295000); assert.equal(s1.bank - s0.bank, 300000); assert.equal(t.d.laba, 5000);
});
test('stok tidak bisa minus dan modal dihitung rata-rata', async () => {
  const id = P('Headset');
  assert.equal((await jual(a, { item: [{ id, qty: 1 }] })).kode, 400);
  await a('POST', `/produk/${id}/stok`, { jenis: 'masuk', qty: 2, modal: 10000, akun_id: akun[0].id });
  await a('POST', `/produk/${id}/stok`, { jenis: 'masuk', qty: 2, modal: 14000 });
  assert.equal((await jual(a, { item: [{ id, qty: 3 }, { id, qty: 2 }] })).kode, 400);
  const t = await jual(a, { item: [{ id, qty: 3 }], diskon: 5000 });
  assert.equal(t.d.total, 70000); assert.equal(t.d.laba, 34000);
  assert.equal((await a('GET', '/produk')).d.find(p => p.id === id).stok, 1);
});
test('utang: uang muka, cicilan, pelunasan', async () => {
  const s0 = await saldo(), item = [{ id: P('Token PLN 50.000'), tujuan: '12345678901' }];
  assert.equal((await jual(a, { metode: 'utang', bayar: 0, item })).kode, 400);
  const t = await jual(a, { metode: 'utang', bayar: 10000, item, pelanggan: { nama: 'Budi', hp: '0812-1111' } });
  assert.equal(t.d.utang, 42500);
  const p = (await a('GET', '/pelanggan')).d[0];
  assert.equal(p.utang, 42500);
  assert.equal((await a('POST', `/pelanggan/${p.id}/bayar`, { jumlah: 50000, akun_id: akun[0].id })).kode, 400);
  assert.equal((await k('POST', `/pelanggan/${p.id}/bayar`, { jumlah: 42500, akun_id: akun[0].id })).d.sisa, 0);
  assert.equal((await a('POST', `/trx/${t.d.id}/batal`, { alasan: 'x' })).kode, 400);
  assert.equal((await saldo()).kas - s0.kas, 52500);
});
test('masukan tidak wajar ditolak', async () => {
  const item = [{ id: P('Telkomsel 5.000'), tujuan: '0812345678' }];
  for (const o of [{ diskon: -1, item }, { diskon: 1e6, item }, { bayar: 10, item }, { bayar: 1.5, item }, { item: [] }, { item: [{ ...item[0], tujuan: '' }] }, { item: [{ id: P('Tarik Tunai'), nominal: -5, admin: 0 }] }, { metode: 'qris', akun_id: akun[0].id, item }]) assert.equal((await jual(a, o)).kode, 400, JSON.stringify(o));
  assert.equal((await fetch(URL_ + '/keluar', { method: 'POST' })).status, 403);
});
test('tutup kasir dan laporan cocok dengan buku saldo', async () => {
  await a('POST', '/pengeluaran', { kategori: 'Listrik', jumlah: 20000, akun_id: akun[0].id });
  const { kini } = (await a('GET', '/tutup')).d;
  assert.equal(kini.produk.reduce((n, x) => n + x.total, 0) - kini.diskon, kini.metode.reduce((n, x) => n + x.total, 0));
  assert.equal((await a('POST', '/tutup', { fisik: 1, sistem: 0 })).kode, 409);
  assert.equal((await a('POST', '/tutup', { fisik: kini.sistem - 1000, sistem: kini.sistem })).kode, 200);
  assert.equal((await saldo()).kas, kini.sistem - 1000);
  const t = (await a('GET', '/tutup')).d; assert.equal(t.kini.kas.length, 0); assert.equal(t.riwayat[0].selisih, -1000);
  const bk = `/tutup/${t.riwayat[0].id}/buku`, buku = (await a('GET', bk)).d; assert.equal((await k('GET', bk)).kode, 403, 'modal rahasia dari kasir'); assert.equal((await a('GET', bk + '?usaha=dagang')).kode, 404);
  assert.equal(buku.rinci.reduce((n, x) => n + x.total - x.diskon, 0), buku.total); assert.equal(buku.rinci.reduce((n, x) => n + x.untung - x.diskon, 0), buku.laba); assert.ok(buku.rinci.every(x => x.waktu && x.no) && buku.rinci.some(x => x.tujuan));
  assert.equal(buku.modal + buku.admin + buku.barang - buku.diskon, buku.total); assert.equal(buku.total, kini.metode.reduce((n, x) => n + x.total, 0));
  const { tgl } = (await a('GET', '/beranda')).d, l = (await a('GET', `/laporan?dari=${tgl}&sampai=${tgl}`)).d;
  assert.equal(l.ringkas.laba, 5000 + 5000 + 34000 + 2400);
  assert.equal(l.ringkas.bersih, l.ringkas.laba - 21000);
  assert.deepEqual([buku.laba, buku.pengeluaran, buku.selisih, buku.bersih], [l.ringkas.laba, 20000, -1000, l.ringkas.bersih]);
  assert.equal(l.kategori.reduce((x, y) => x + y.laba, 0) - l.ringkas.diskon, l.ringkas.laba);
});
test('info toko tersimpan dan hanya terlihat setelah masuk', async () => {
  const b = { nama: 'ND', kertas: '58', zona: '7', rekening: 'BCA | 123 | Uji', info: 'Tri: aplikasi' };
  assert.equal((await k('PUT', '/setelan', b)).kode, 403);
  assert.equal((await a('PUT', '/setelan', b)).d.rekening, b.rekening);
  assert.equal((await k('GET', '/awal')).d.toko.info, b.info);
  assert.equal((await klien()('GET', '/awal')).d.toko.rekening, undefined);
});
test('tarif admin bertingkat', async () => {
  const b = { nama: 'DANA', kategori: 'ewallet', tipe: 'jasa', modal: 0, harga: 0, akun_id: akun[3].id };
  const { d } = await a('POST', '/produk', { ...b, tarif: '100.000 = 2.000\nRp 200.000 = 3.000\nseterusnya = 5.000' });
  const p = (await k('GET', '/produk')).d.find(x => x.id === d.id);
  assert.deepEqual(p.tarif, [[100000, 2000], [200000, 3000], [null, 5000]]); assert.equal(p.harga, 2000);
  for (const tarif of ['100.000', 'abc = 2', '200 = 1\n100 = 2', 'seterusnya = 1\n100 = 2', '100 = -1', '100 =']) assert.equal((await a('POST', '/produk', { ...b, tarif })).kode, 400, tarif);
});
test('alamat app.js dan app.css berubah mengikuti isinya', async () => {
  const asal = URL_.replace('/api', ''), r = await fetch(asal + '/'), t = await r.text(), v = t.match(/\/app\.(?:js|css)\?v=[0-9a-f]{12}"/g);
  assert.equal(r.headers.get('cache-control'), 'no-cache'); assert.equal(v?.length, 2);
  for (const x of v) assert.equal((await fetch(asal + x.slice(0, -1))).status, 200);
});
test('bayar tagihan pelanggan: saldo server berkurang sebesar tagihan, admin jadi laba', async () => {
  const { d } = await a('POST', '/produk', { nama: 'Kredit Motor Honda (FIF)', kategori: 'tagihan', tipe: 'jasa', modal: 0, harga: 0, akun_id: akun[1].id, tarif: '500.000 = 4.000\nseterusnya = 7.000' }), s0 = await saldo();
  const t = await jual(a, { item: [{ id: d.id, tujuan: '1234567890 a.n. Budi', nominal: 850000, admin: 7000 }] });
  assert.equal(t.d.total, 857000); assert.equal(t.d.laba, 7000); const s1 = await saldo();
  assert.equal(s1.server, s0.server - 850000); assert.equal(s1.kas, s0.kas + 857000);
});
test('halaman owner dan kasir terpisah', async () => {
  const kasir = { nama: 'Ani Wati', hp: '081234567890', sandi: 'rahasia2' }, bos = { username: 'bos', sandi: 'rahasia1' };
  assert.equal((await klien()('POST', '/masuk', { ...kasir, nama: 'Budi' })).kode, 401); assert.equal((await klien()('POST', '/masuk', { ...kasir, hp: '081234567891' })).kode, 401);
  assert.equal((await klien()('POST', '/masuk', bos)).kode, 400, 'username owner tidak berlaku di halaman kasir');
  assert.equal((await klien('owner')('POST', '/masuk', { ...kasir, username: 'Ani Wati' })).kode, 401);
  assert.equal((await a('POST', '/pengguna', { nama: 'Lain', hp: '6281234567890', sandi: 'rahasia3', peran: 'kasir' })).kode, 400, 'nomor HP dobel');
  assert.equal((await a('POST', '/pengguna', { nama: 'Lain', sandi: 'rahasia3', peran: 'kasir' })).kode, 400, 'nomor HP wajib');
  // owner membuka kasir: sesi kasir terpisah dan hanya punya hak kasir
  const url = URL_ + '/masuk', r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Kasir': '1', 'X-Halaman': 'owner' }, body: JSON.stringify(bos) }), owner = r.headers.getSetCookie()[0].split(';')[0];
  const b = await fetch(URL_ + '/buka-kasir', { method: 'POST', headers: { 'X-Kasir': '1', 'X-Halaman': 'owner', cookie: owner } }), sesi = b.headers.getSetCookie()[0].split(';')[0];
  assert.match(owner, /^nd_owner=/); assert.match(sesi, /^nd_sesi=/);
  const buka = async (hal, cookie, p) => (await fetch(URL_ + p, { headers: { 'X-Halaman': hal, cookie } })).status;
  assert.equal(await buka('kasir', sesi, '/produk'), 200); assert.equal(await buka('kasir', sesi, '/beranda'), 403);
  assert.equal(await buka('owner', sesi, '/beranda'), 401); assert.equal(await buka('owner', sesi.replace('nd_sesi', 'nd_owner'), '/beranda'), 401, 'sesi kasir tidak bisa dipakai di halaman owner');
  assert.equal((await fetch(URL_ + '/laporan.csv?h=owner&dari=2026-01-01&sampai=2026-01-01', { headers: { cookie: owner } })).status, 200);
  assert.equal((await k('POST', '/buka-kasir')).kode, 403);
  for (const [p, j] of [['/kasir', 'Kasir ND PULSA'], ['/owner', 'Owner ND PULSA']]) assert.ok((await (await fetch(URL_.replace('/api', p))).text()).includes(`<title>${j}`));
});
test('nomor tujuan, bank, atas nama, dan HP pelanggan tercatat', async () => {
  const x = { id: P('Transfer Bank'), nominal: 100000, admin: 5000, tujuan: '123456789012', bank: 'BRI', penerima: 'Siti Aminah', hp: '+62 813-1111-2222' };
  const t = (await jual(a, { item: [x] })).d, i = (await a('GET', '/trx/' + t.id)).d.item[0];
  assert.deepEqual([i.bank, i.tujuan, i.penerima, i.hp], ['BRI', '123456789012', 'Siti Aminah', '081311112222']);
  for (const q of ['123456789012', 'siti', '081311112222']) assert.ok((await a('GET', `/trx?dari=2020-01-01&sampai=2099-01-01&q=${q}`)).d.data.some(r => r.id === t.id && r.isi.includes('BRI · 123456789012 · Siti Aminah')), q);
  assert.equal((await a('POST', '/trx', { kunci: 'hp-salah', metode: 'tunai', bayar: 105000, item: [{ ...x, hp: '12' }] })).kode, 400);
});
test('owner menghapus karyawan', async () => {
  const o = { nama: 'Rudi', hp: '081200001111', sandi: 'rahasia9', peran: 'kasir' }, id = (await a('POST', '/pengguna', o)).d.id, r = klien();
  assert.equal((await r('POST', '/masuk', o)).kode, 200); const t = (await jual(r, { item: [{ id: P('Telkomsel 5.000'), tujuan: '081234567890' }] })).d;
  assert.equal((await k('DELETE', '/pengguna/' + id)).kode, 403); assert.equal((await a('DELETE', '/pengguna/' + id)).kode, 200);
  assert.equal((await r('GET', '/produk')).kode, 401, 'sesinya langsung berakhir'); assert.equal((await klien()('POST', '/masuk', o)).kode, 401);
  const u = (await a('GET', '/pengguna')).d; assert.ok(!u.some(x => x.id === id)); assert.equal((await a('GET', '/trx/' + t.id)).d.kasir, 'Rudi', 'nama tetap di riwayat');
  const hr = (await a('GET', '/beranda')).d.tgl, rt = `?dari=${hr}&sampai=${hr}`, ky = (await a('GET', '/karyawan' + rt)).d, lp = (await a('GET', '/laporan' + rt)).d.ringkas, rd = ky.find(x => x.id === id);
  assert.equal(ky.reduce((n, x) => n + x.omzet, 0), lp.omzet); assert.equal(ky.reduce((n, x) => n + x.laba, 0), lp.laba); assert.equal(rd.dihapus, 1);
  const dk = (await a('GET', `/karyawan/${id}${rt}`)).d; assert.equal(dk.omzet, rd.omzet); assert.deepEqual(dk.trx.map(x => x.id), [t.id]);
  assert.ok(!(await a('GET', `/karyawan${rt}&usaha=dagang`)).d.some(x => x.id === id), 'karyawan terhapus tanpa transaksi tidak tampil');
  assert.equal((await a('PUT', '/pengguna/' + id, { ...o, aktif: true })).kode, 404); assert.equal((await a('DELETE', '/pengguna/' + u.find(x => x.username === 'bos').id)).kode, 400);
  assert.equal((await a('POST', '/pengguna', o)).kode, 200, 'nomor HP bisa dipakai lagi');
});
test('kategori nomor pelanggan', async () => {
  const id = (await k('POST', '/pelanggan', { nama: 'Depot', jenis: 'pln', nomor: '1234-5678-901' })).d.id, ambil = async () => (await k('GET', '/pelanggan')).d.find(p => p.id === id);
  let p = await ambil(); assert.deepEqual([p.jenis, p.nomor, p.hp], ['pln', '12345678901', '']);
  assert.equal((await k('PUT', '/pelanggan/' + id, { nama: 'Depot', hp: '0812', jenis: 'bank', nomor: '99 88', catatan: 'BRI' })).kode, 200); p = await ambil(); assert.deepEqual([p.jenis, p.nomor, p.catatan], ['bank', '9988', 'BRI']);
  await k('PUT', '/pelanggan/' + id, { nama: 'Depot', jenis: 'bank', nomor: '' }); assert.equal((await ambil()).jenis, '', 'kategori kosong bila nomornya kosong');
  assert.equal((await k('POST', '/pelanggan', { nama: 'X', jenis: 'pin', nomor: '1' })).kode, 400);
});
test('nomor dari transaksi tersimpan otomatis ke data pelanggan', async () => {
  const semuaP = async () => (await a('GET', '/pelanggan')).d, cari = async n => (await semuaP()).filter(p => p.hp === n || p.nomor === n), baru = async (tujuan, x) => (await jual(k, { item: [{ tujuan, ...x }] })).d;
  const pulsa = { id: P('Telkomsel 5.000') }, bank = { id: P('Transfer Bank'), nominal: 50000, admin: 5000 };
  let t = await baru('081299990001', pulsa), p = await cari('081299990001'); assert.equal(t.pelanggan_baru, 1); assert.deepEqual([p.length, p[0].nama, p[0].jenis], [1, 'Belum ada nama', '']);
  t = await baru('081299990001', { ...pulsa, penerima: 'Rina' }); p = await cari('081299990001'); assert.equal(t.pelanggan_baru, 0); assert.deepEqual([p.length, p[0].nama], [1, 'Rina'], 'nama menyusul, tidak dobel');
  await baru('081299990001', { ...pulsa, penerima: 'Nama Lain' }); assert.equal((await cari('081299990001'))[0].nama, 'Rina', 'nama yang sudah ada tidak ditimpa');
  assert.equal((await a('GET', '/pelanggan/' + p[0].id)).d.trx.length, 3, 'riwayat mengikuti nomornya');
  await baru('5544 3322-11', { ...bank, bank: 'BRI', penerima: 'Pak Eko', hp: '081299990002' }); p = await cari('5544332211'); assert.deepEqual([p.length, p[0].nama, p[0].hp, p[0].jenis, p[0].catatan], [1, 'Pak Eko', '081299990002', 'bank', 'BRI']);
  const tarik = { id: P('Tarik Tunai'), nominal: 50000, admin: 5000 };
  await baru('081299990003', { ...tarik, bank: 'DANA', penerima: 'Sari' }); p = await cari('081299990003'); assert.deepEqual([p.length, p[0].nama, p[0].jenis, p[0].nomor, p[0].catatan], [1, 'Sari', 'ewallet', '081299990003', 'DANA']);
  // nomor HP yang sudah ada dilengkapi, bukan dibuat baru
  await a('POST', '/pelanggan', { nama: 'Tono', hp: '+62 812-9999-0004' }); await baru('081299990004', { ...tarik, bank: 'DANA' }); p = (await semuaP()).filter(x => x.nama === 'Tono'); assert.deepEqual([p.length, p[0].jenis, p[0].nomor], [1, 'ewallet', '081299990004']); assert.equal((await cari('081299990004')).length, 1);
  // nama di pembayaran dipakai bila barangnya tidak bernama
  t = (await jual(k, { item: [{ ...pulsa, tujuan: '081299990005' }], pelanggan: { nama: 'Bu Lina' } })).d; p = (await semuaP()).filter(x => x.nama === 'Bu Lina'); assert.deepEqual([p.length, p[0].hp], [1, '081299990005']);
  const n = (await semuaP()).length; await baru('', tarik); assert.equal((await semuaP()).length, n, 'tanpa nomor tidak disimpan');
  // salah nomor lalu dibatalkan
  t = await baru('081299990006', pulsa); await a('POST', `/trx/${t.id}/batal`, { alasan: 'Salah nomor' }); assert.equal((await cari('081299990006')).length, 0);
  t = await baru('081299990007', pulsa); await baru('081299990007', pulsa); await a('POST', `/trx/${t.id}/batal`, { alasan: 'Pulsa gagal' }); assert.equal((await cari('081299990007')).length, 1, 'masih dipakai nota lain');
});
test('top up QRIS: admin bertingkat, nama toko tidak masuk data pelanggan', async () => {
  const ew = akun.find(x => x.jenis === 'ewallet').id, id = (await a('POST', '/produk', { nama: 'Top Up QRIS', kategori: 'qris', tipe: 'jasa', modal: 0, harga: 0, akun_id: ew, tarif: '99.999 = 3.000\n500.000 = 5.000\n800.000 = 7.000\n1.000.000 = 10.000' })).d.id;
  assert.deepEqual((await k('GET', '/produk')).d.find(x => x.id === id).tarif, [[99999, 3000], [500000, 5000], [800000, 7000], [1000000, 10000]]);
  const s0 = await saldo(), n = (await a('GET', '/pelanggan')).d.length, x = { id, nominal: 100000, admin: 5000 };
  let t = (await jual(k, { bayar: 105000, item: [{ ...x, tujuan: 'Warung 1234' }] })).d; assert.deepEqual([t.total, t.pelanggan_baru, t.item[0].tujuan], [105000, 0, 'Warung 1234']);
  const s = await saldo(); assert.deepEqual([s.kas - s0.kas, s.ewallet - s0.ewallet], [105000, -100000]); assert.equal((await a('GET', '/pelanggan')).d.length, n);
  t = (await jual(k, { bayar: 105000, item: [{ ...x, tujuan: '', hp: '081299990088', penerima: 'Wati' }] })).d; assert.equal(t.pelanggan_baru, 1, 'nomor HP pelanggan tetap tersimpan');
});
test('layanan BRI: saldo rekening bergerak, nomor kartu dan kode booking tidak masuk data pelanggan', async () => {
  const bank = akun.find(x => x.jenis === 'bank').id, buat = async (nama, kategori) => (await a('POST', '/produk', { nama, kategori, tipe: 'jasa', modal: 0, harga: 0, akun_id: bank, tarif: '500.000 = 4.000\nseterusnya = 7.000' })).d.id;
  const n = async () => (await a('GET', '/pelanggan')).d.length, n0 = await n(), s0 = await saldo();
  for (const [nama, kat, tujuan] of [['Kartu Kredit', 'tagihan', '4321'], ['Pajak Kendaraan (Samsat)', 'tagihan', 'BM 1234 XY'], ['Tiket Kapal ASDP', 'bri', 'AB12345']]) assert.equal((await jual(k, { bayar: 104000, item: [{ id: await buat(nama, kat), nominal: 100000, admin: 4000, tujuan, penerima: 'Tes' }] })).kode, 200);
  assert.equal(await n(), n0);
  const t = (await jual(k, { bayar: 607000, item: [{ id: await buat('Setor Pinjaman BRI', 'bri'), nominal: 600000, admin: 7000, tujuan: '012345678901', penerima: 'Pak Uji' }] })).d;
  assert.deepEqual([t.total, t.pelanggan_baru], [607000, 1]);
  const s = await saldo(); assert.deepEqual([s.kas - s0.kas, s.bank - s0.bank], [919000, -900000]);
});
test('unduh pelanggan dalam bentuk Excel hanya untuk owner', async () => {
  await a('POST', '/pelanggan', { nama: 'Tes <Excel> & "kutip"', hp: '0812 0000 1111', jenis: 'pln', nomor: '00123456789', catatan: '=1+1' });
  assert.equal((await k('GET', '/pelanggan.xlsx')).kode, 403); assert.equal((await klien()('GET', '/pelanggan.xlsx')).kode, 401);
  const { excel } = await import('../excel.js'), zlib = await import('node:zlib'), b = excel('Uji', [['Nama', 10], ['Utang', 9]], [['0812 <a> & "b"', 1500], ['=1+1', 0]]);
  const n = 'xl/worksheets/sheet1.xml', i = b.indexOf(n), isi = zlib.inflateRawSync(b.subarray(i + n.length, i + n.length + b.readUInt32LE(i - 12))).toString();
  assert.match(isi, /0812 &lt;a&gt; &amp; &quot;b&quot;/); assert.match(isi, /<v>1500<\/v>/); assert.ok(!isi.includes('<f>') && isi.includes('=1+1'), 'rumus tetap jadi teks');
});
test('tembak paket: modal dan admin diisi manual', async () => {
  const id = (await a('POST', '/produk', { nama: 'Tembak Paket', kategori: 'tembak', tipe: 'digital', modal: 0, harga: 0, akun_id: akun.find(x => x.jenis === 'server').id })).d.id, awal = await saldo();
  const x = { id, tujuan: '081234567890', paket: 'XL 10 GB', nominal: 40000, admin: 5000 };
  const t = (await jual(k, { item: [x] })).d, i = t.item[0]; assert.deepEqual([t.total, i.nama, i.tipe, i.nominal, i.harga], [45000, 'Tembak Paket XL 10 GB', 'jasa', 40000, 45000]);
  const o = (await a('GET', '/trx/' + t.id)).d; assert.deepEqual([o.modal, o.laba], [40000, 5000]);
  const s = await saldo(); assert.deepEqual([s.server - awal.server, s.kas - awal.kas], [-40000, 45000]);
  for (const salah of [{ paket: '' }, { tujuan: '12' }, { nominal: 0 }]) assert.equal((await jual(k, { item: [{ ...x, ...salah }] })).kode, 400);
});
test('tarik tunai dengan admin langsung dipotong', async () => {
  const id = P('Tarik Tunai'), p = produk.find(x => x.id === id), x = { id, nominal: 550000, admin: 7000, potong: true }, rek = async () => (await a('GET', '/akun')).d.find(q => q.id === p.akun_id).saldo;
  let s0 = await saldo(), r0 = await rek(); const t = (await jual(k, { bayar: 0, item: [x] })).d;
  assert.deepEqual([t.total, t.potong, t.kembali, t.utang], [7000, 7000, 0, 0]); assert.equal((await a('GET', '/trx/' + t.id)).d.laba, 7000 - (p.modal || 0));
  let s = await saldo(); assert.equal(s.kas - s0.kas, -543000, 'laci keluar 550.000 dikurangi admin'); assert.equal(await rek() - r0, 550000 - (p.modal || 0));
  await a('POST', `/trx/${t.id}/batal`, { alasan: 'tes' }); s = await saldo(); assert.equal(s.kas, s0.kas); assert.equal(await rek(), r0);
  // digabung dengan belanja lain: hanya belanjanya yang ditagih
  const lain = { id: P('Telkomsel 5.000'), tujuan: '081234567890' }, h = produk.find(q => q.id === lain.id).harga; s0 = await saldo();
  const g = (await jual(k, { bayar: h + 1000, item: [x, lain] })).d; assert.deepEqual([g.total, g.kembali], [h + 7000, 1000]); assert.equal((await saldo()).kas - s0.kas, h - 543000);
  assert.equal((await jual(k, { bayar: h - 1, item: [x, lain] })).kode, 400); s0 = await saldo();
  const ew = akun.find(q => q.jenis === 'ewallet'); await jual(k, { metode: 'qris', akun_id: ew.id, item: [x, lain] }); s = await saldo(); assert.deepEqual([s.kas - s0.kas, s.ewallet - s0.ewallet], [-543000, h]);
  const u = (await jual(k, { metode: 'utang', bayar: 0, item: [x, lain], pelanggan: { nama: 'Penarik' } })).d; assert.equal(u.utang, h);
  assert.equal((await jual(k, { bayar: 0, item: [{ ...x, admin: 550000 }] })).kode, 400); assert.equal((await jual(k, { bayar: 0, item: [{ ...x, potong: false }] })).kode, 400, 'tanpa potong, admin tetap ditagih');
});
test('karyawan bisa mengatur stok tanpa mengubah modal atau saldo', async () => {
  const id = P('Headset'), lihat = async () => (await a('GET', '/produk')).d.find(p => p.id === id), p0 = await lihat(), s0 = await saldo();
  let r = await k('POST', `/produk/${id}/stok`, { jenis: 'masuk', qty: 5, modal: 1, akun_id: akun[0].id, ket: 'Titipan' }); assert.equal(r.kode, 200); assert.ok(!JSON.stringify(r.d ?? '').includes('modal'));
  let p = await lihat(); assert.deepEqual([p.stok, p.modal], [p0.stok + 5, p0.modal]); assert.deepEqual(await saldo(), s0);
  assert.equal((await k('POST', `/produk/${id}/stok`, { jenis: 'koreksi', qty: 7 })).kode, 200); assert.equal((await lihat()).stok, 7);
  for (const x of [{ jenis: 'koreksi', qty: -1 }, { jenis: 'masuk', qty: 0 }, { jenis: 'lain', qty: 1 }]) assert.equal((await k('POST', `/produk/${id}/stok`, x)).kode, 400);
  const l = (await a('GET', `/produk/${id}/stok`)).d; assert.deepEqual([l[0].jenis, l[0].stok, l[1].qty, l[1].ket], ['koreksi', 7, 5, 'Titipan']); assert.ok(l[0].oleh);
  assert.equal((await k('PUT', `/produk/${id}`, p0)).kode, 403); assert.ok(!('modal' in (await k('GET', '/produk')).d[0]));
  assert.equal((await klien()('GET', `/produk/${id}/stok`)).kode, 401);
});
test('tutup kasir per shift: modal tinggal di laci, sisanya disetor', async () => {
  const kas = async () => (await a('GET', '/akun')).d.find(x => x.jenis === 'kas').saldo, buka = async () => (await k('GET', '/tutup')).d.kini, tk = (await a('GET', '/awal')).d.toko, hr = (await a('GET', '/beranda')).d.tgl, lap = async () => (await a('GET', `/laporan?dari=${hr}&sampai=${hr}`)).d.ringkas;
  assert.equal(tk.modal_laci, 1000000); assert.deepEqual(tk.shift.map(s => [s.mulai, s.selesai]), [['07:00', '16:00'], ['16:00', '23:00']]); assert.ok(!('akun_setor_konter' in tk));
  let s = (await buka()).sistem; const l0 = await lap(); assert.equal((await k('POST', '/tutup', { fisik: 1250000, setor: 1250001, sistem: s })).kode, 400); assert.equal((await k('POST', '/tutup', { fisik: 1, sistem: s, shift: 'Malam' })).kode, 400);
  const t = (await k('POST', '/tutup', { fisik: 1250000, setor: 250000, sistem: s, shift: 'Shift 1' })).d; assert.deepEqual([t.setor, t.shift, t.selisih], [250000, 'Shift 1', 1250000 - s]);
  assert.equal(await kas(), 1000000); const b = await buka(); assert.deepEqual([b.awal, b.sistem, b.kas], [1000000, 1000000, []], 'shift berikutnya mulai dari modal');
  assert.equal((await lap()).bersih, l0.bersih + t.selisih, 'setoran bukan pengeluaran');
  assert.equal((await a('GET', '/akun')).d.find(x => x.nama === 'Uang Setoran').saldo, 250000); assert.ok(!(await k('GET', '/akun')).d.some(x => x.nama === 'Uang Setoran'), 'karyawan tidak melihat setoran');
  await jual(k, { item: [{ id: P('Telkomsel 5.000'), tujuan: '081234567890' }] }); s = (await buka()).sistem; await k('POST', '/tutup', { fisik: s, setor: s - 1000000, sistem: s, shift: 'Shift 2' });
  assert.equal(await kas(), 1000000); assert.equal((await a('GET', '/akun')).d.filter(x => x.nama === 'Uang Setoran').length, 1);
  const o = { modal: 500000, shift: [{ nama: 'Pagi', mulai: '07:00', selesai: '16:00' }, { nama: '' }] }; assert.equal((await k('PUT', '/shift', o)).kode, 403); assert.equal((await a('PUT', '/shift', { ...o, shift: [{ nama: 'Pagi', mulai: '7', selesai: '16:00' }] })).kode, 400);
  assert.deepEqual((await a('PUT', '/shift', o)).d.shift.length, 1); assert.equal((await a('GET', '/awal?usaha=dagang')).d.toko.modal_laci, 0); assert.equal((await a('PUT', '/shift', { modal: tk.modal_laci, shift: tk.shift })).kode, 200);
});
test('makanan & minuman terpisah penuh dari konter: produk, kas, laporan, utang, dan tutup kasir', async () => {
  const q = (c, m, p, b) => c(m, p + (p.includes('?') ? '&' : '?') + 'usaha=dagang', b), hari = (await a('GET', '/beranda')).d.tgl, lap = `/laporan?dari=${hari}&sampai=${hari}`;
  assert.deepEqual((await q(a, 'GET', '/produk')).d, []);
  const kas = (await q(a, 'GET', '/akun')).d; assert.deepEqual(kas.map(x => [x.jenis, x.saldo]), [['kas', 0], ['ewallet', 0], ['bank', 0]]);
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const isi = { nama: 'Teh Gelas', kategori: 'minuman', harga: 1000, modal: 700, stok: 10, stok_min: 2 };
  assert.equal((await q(k, 'POST', '/produk', isi)).kode, 403); assert.equal((await q(a, 'POST', '/produk', { ...isi, kategori: 'pulsa' })).kode, 400);
  assert.equal((await q(a, 'POST', '/produk', { ...isi, foto: 'data:image/svg+xml;base64,AAAA' })).kode, 400);
  assert.equal((await q(a, 'POST', '/produk', { ...isi, foto: png })).kode, 200);
  let [p] = (await q(k, 'GET', '/produk')).d; assert.equal(p.modal, undefined); assert.match(p.foto, /^\/foto\/\d+$/);
  const f = await fetch(URL_.replace('/api', p.foto)); assert.equal(f.status, 200); assert.equal(f.headers.get('content-type'), 'image/png');
  const s0 = await saldo(), l0 = (await a('GET', lap)).d.ringkas, t0 = (await a('GET', '/tutup')).d.kini, n0 = (await a('GET', `/trx?dari=${hari}&sampai=${hari}`)).d.jumlah;
  assert.equal((await jual(k, { item: [{ id: p.id, qty: 1 }] })).kode, 400, 'barang dagang tidak bisa dijual di konter');
  assert.equal((await q(k, 'POST', '/trx', { kunci: 'd0', metode: 'tunai', bayar: 1e6, item: [{ id: P('Telkomsel 10.000'), tujuan: '081234567890' }] })).kode, 400);
  assert.equal((await q(k, 'POST', '/trx', { kunci: 'd1', metode: 'transfer', akun_id: akun[2].id, item: [{ id: p.id, qty: 1 }] })).kode, 400, 'uang tidak boleh masuk akun konter');
  const t = await q(k, 'POST', '/trx', { kunci: 'd2', metode: 'tunai', bayar: 5000, item: [{ id: p.id, qty: 3 }] }); assert.equal(t.kode, 200); assert.match(t.d.no, /^UD-/); assert.equal(t.d.total, 3000);
  const plg = (await a('POST', '/pelanggan', { nama: 'Pelanggan Dua Usaha' })).d.id, u = async us => (await a('GET', `/pelanggan?usaha=${us}`)).d.find(x => x.id === plg).utang;
  assert.equal((await q(k, 'POST', '/trx', { kunci: 'd3', metode: 'utang', bayar: 0, pelanggan_id: plg, item: [{ id: p.id, qty: 2 }] })).kode, 200);
  assert.deepEqual([await u('konter'), await u('dagang')], [0, 2000]); assert.equal((await a('DELETE', `/pelanggan/${plg}`)).kode, 400);
  assert.equal((await q(a, 'POST', `/pelanggan/${plg}/bayar`, { jumlah: 2000, akun_id: kas[0].id })).kode, 200); assert.equal(await u('dagang'), 0);
  assert.equal((await q(k, 'POST', '/pengeluaran', { kategori: 'Es batu', jumlah: 500 })).kode, 200);
  const l = (await q(a, 'GET', lap)).d.ringkas; assert.deepEqual([l.omzet, l.laba, l.pengeluaran, l.jumlah], [5000, 1500, 500, 2]);
  const x = (await q(k, 'GET', '/tutup')).d; assert.equal(x.kini.sistem, 4500); assert.equal(x.riwayat.length, 0);
  const c = await q(k, 'POST', '/trx', { kunci: 'd4', metode: 'tunai', bayar: 1000, item: [{ id: p.id, qty: 1 }] }); assert.equal((await q(a, 'POST', `/trx/${c.d.id}/batal`, { alasan: 'coba' })).kode, 200);
  const tt = await q(k, 'POST', '/tutup', { fisik: 4400, sistem: 4500 }); assert.equal(tt.kode, 200);
  assert.deepEqual(tt.d.ringkas.produk, [{ nama: 'Teh Gelas', qty: 5, total: 5000 }], 'nota batal tidak ikut, modal tidak terlihat');
  const xx = (await q(k, 'GET', '/tutup')).d; assert.deepEqual(xx.kini.produk, []); assert.deepEqual(xx.riwayat[0].ringkas.produk, tt.d.ringkas.produk);
  assert.equal((await q(a, 'GET', lap)).d.ringkas.selisih, -100);
  assert.deepEqual(await saldo(), s0); assert.deepEqual((await a('GET', lap)).d.ringkas, l0); assert.deepEqual((await a('GET', '/tutup')).d.kini, t0);
  assert.equal((await a('GET', `/trx?dari=${hari}&sampai=${hari}`)).d.jumlah, n0); assert.equal((await q(a, 'GET', '/beranda')).d.hariIni.omzet, 5000);
  assert.equal((await a('PUT', `/produk/${p.id}`, isi)).kode, 404); assert.equal((await a('DELETE', `/produk/${p.id}`)).kode, 404);
  assert.equal((await q(a, 'PUT', `/produk/${p.id}`, { ...isi, harga: 1500 })).kode, 200); assert.equal((await q(a, 'GET', '/produk')).d[0].foto, p.foto);
  assert.equal((await q(a, 'PUT', `/produk/${p.id}`, { ...isi, foto: '' })).kode, 200); assert.equal((await fetch(URL_.replace('/api', p.foto))).status, 404);
  const nama = (await a('GET', '/awal')).d.toko.nama; assert.notEqual((await q(a, 'GET', '/awal')).d.toko.nama, nama);
});
const plgDari = async id => (await a('GET', '/pelanggan')).d.find(p => p.id === id);
test('satu pelanggan banyak nomor: nomor baru masuk ke orangnya, dan ikut terhapus bila notanya batal', async () => {
  const id = (await k('POST', '/pelanggan', { nama: 'Bu Siti', hp: '081277770001', jenis: 'pln', nomor: '14100000001', lain: [{ jenis: 'bank', nomor: '1234-567', catatan: 'BCA' }, { jenis: 'hp', nomor: '+6281277770002' }, { jenis: 'hp', nomor: '081277770001' }, { jenis: 'bank', nomor: '' }] })).d.id;
  assert.deepEqual((await plgDari(id)).lain, [{ jenis: 'bank', nomor: '1234567', catatan: 'BCA' }, { jenis: 'hp', nomor: '081277770002', catatan: '' }], 'nomor yang sama atau kosong tidak disimpan');
  assert.equal((await k('POST', '/pelanggan', { nama: 'X', lain: [{ jenis: 'pin', nomor: '1' }] })).kode, 400);
  const pulsa = { id: P('Telkomsel 10.000') }, tf = { id: P('Transfer Bank'), nominal: 50000, admin: 5000, penerima: 'Bu Siti' }, jml = async () => (await a('GET', '/pelanggan')).d.length, n = await jml();
  await jual(k, { item: [{ ...pulsa, tujuan: '081277770002' }] }); assert.equal(await jml(), n, 'nomor tambahan dikenali');
  const t = (await jual(k, { item: [{ ...tf, tujuan: '998877', bank: 'BRI', plg: id }, { ...pulsa, tujuan: '081277770003', penerima: 'Bu Siti', plg: id }] })).d; assert.equal(t.pelanggan_baru, 0); assert.equal(await jml(), n);
  assert.deepEqual((await plgDari(id)).lain.slice(2), [{ jenis: 'bank', nomor: '998877', catatan: 'BRI' }, { jenis: 'hp', nomor: '081277770003', catatan: '' }]);
  assert.equal((await a('GET', '/pelanggan/' + id)).d.trx.length, 2, 'riwayat mengikuti semua nomornya');
  await jual(k, { item: [{ ...tf, tujuan: '554433', bank: 'BNI', penerima: 'Orang Lain', plg: id }] }); assert.equal(await jml(), n + 1, 'nama berbeda tetap jadi data sendiri');
  await a('POST', `/trx/${t.id}/batal`, { alasan: 'salah' }); assert.equal((await plgDari(id)).lain.length, 2);
  await k('PUT', '/pelanggan/' + id, { nama: 'Bu Siti', hp: '081277770001' }); assert.equal((await plgDari(id)).lain.length, 2, 'tidak dikirim berarti tidak diubah');
  await k('PUT', '/pelanggan/' + id, { nama: 'Bu Siti', hp: '081277770001', lain: [] }); assert.equal((await plgDari(id)).lain.length, 0);
});
test('gabung data dobel: nomor, utang, dan riwayat jadi satu', async () => {
  const buat = async o => (await k('POST', '/pelanggan', { nama: 'Pak Dobel', ...o })).d.id, x = await buat({ hp: '081266660001' }), y = await buat({ hp: '081266660002', jenis: 'pln', nomor: '14200000001' }), z = await buat({ jenis: 'bank', nomor: '7788', catatan: 'BCA', lain: [{ jenis: 'game', nomor: '55', catatan: 'ML' }] });
  const utang = id => jual(k, { metode: 'utang', bayar: 0, pelanggan_id: id, janji: id === x ? '2027-03-01' : '2027-02-01', item: [{ id: P('Telkomsel 10.000'), tujuan: '081266660009', penerima: 'Tujuan Lain' }] });
  await utang(x); await utang(y); assert.equal((await k('POST', '/pelanggan/gabung', { ke: x, dari: [y, z] })).kode, 403); assert.equal((await a('POST', '/pelanggan/gabung', { ke: x, dari: [x] })).kode, 400);
  assert.equal((await a('POST', '/pelanggan/gabung', { ke: x, dari: [y, z, y] })).kode, 200); const p = await plgDari(x);
  assert.deepEqual([p.utang, p.janji, p.jenis, p.nomor, p.lain.map(n => n.nomor)], [24000, '2027-02-01', 'pln', '14200000001', ['081266660002', '7788', '55']]);
  assert.equal(await plgDari(y), undefined); assert.equal(await plgDari(z), undefined);
  assert.equal((await k('POST', `/pelanggan/${x}/bayar`, { jumlah: 24000, akun_id: akun[0].id })).d.sisa, 0); assert.equal((await plgDari(x)).janji, null, 'lunas menghapus janji');
});
test('janji bayar utang', async () => {
  const id = (await k('POST', '/pelanggan', { nama: 'Pengutang' })).d.id, item = [{ id: P('Telkomsel 10.000'), tujuan: '081255550001', penerima: 'Lain' }];
  assert.equal((await k('PUT', `/pelanggan/${id}/janji`, { tgl: '2027-01-05' })).kode, 400, 'tanpa utang');
  assert.equal((await jual(k, { metode: 'utang', bayar: 0, pelanggan_id: id, janji: '2027-13-45', item })).kode, 400);
  const t = (await jual(k, { metode: 'utang', bayar: 0, pelanggan_id: id, janji: '2020-01-05', item })).d;
  let b = (await a('GET', '/beranda')).d.piutang; assert.deepEqual([b[0].id, b[0].janji], [id, '2020-01-05'], 'yang lewat janji paling atas');
  assert.equal((await a('GET', '/pelanggan?usaha=dagang')).d.find(p => p.id === id).janji, null, 'janji terpisah per usaha');
  await k('PUT', `/pelanggan/${id}/janji`, { tgl: '' }); assert.equal((await plgDari(id)).janji, null);
  await k('PUT', `/pelanggan/${id}/janji`, { tgl: '2027-01-05' }); await a('POST', `/trx/${t.id}/batal`, { alasan: 'x' }); assert.equal((await plgDari(id)).janji, null);
});
test('ulangi pembelian: barang terakhir tanpa dobel, tanpa modal', async () => {
  const id = (await k('POST', '/pelanggan', { nama: 'Langganan', hp: '081244440001' })).d.id, x = { id: P('Telkomsel 10.000'), tujuan: '081244440001' };
  await jual(k, { item: [x] }); await jual(k, { item: [x, { id: P('Transfer Bank'), tujuan: '4455', bank: 'BRI', penerima: 'Langganan', plg: id, nominal: 75000, admin: 5000 }] }); await jual(k, { item: [{ ...x, tujuan: '081244449999' }] });
  const l = (await k('GET', `/pelanggan/${id}/ulang`)).d; assert.deepEqual(l.map(i => [i.nama, i.nominal]), [['Transfer Bank', 75000], ['Telkomsel 10.000', 0]]); assert.equal('modal' in l[0], false);
});
test('transaksi saat internet mati: waktu asli dipakai, harga dicek, tidak dobel', async () => {
  const item = [{ id: P('Telkomsel 10.000'), tujuan: '081244440001' }], kirim = o => jual(k, { item, ...o }), jam = 3600e3;
  assert.equal((await kirim({ total_luring: 11000 })).kode, 409); const t = (await kirim({ total_luring: 12000, kunci: 'luring-1' })).d;
  assert.equal((await kirim({ total_luring: 12000, usia: 9 * jam, kunci: 'luring-1' })).d.id, t.id);
  const lama = async u => Math.abs(Math.round((Date.now() - (await kirim({ total_luring: 12000, usia: u })).d.waktu) / jam)); assert.deepEqual([await lama(8 * 24 * jam), await lama(-jam), await lama('x')], [0, 0, 0]);
  const r = (await k('GET', '/tutup')).d.kini.sistem; assert.equal((await k('POST', '/tutup', { fisik: r, sistem: r })).kode, 200); await new Promise(r => setTimeout(r, 5));
  await new Promise(r => setTimeout(r, 400)); const w = (await kirim({ total_luring: 12000, usia: 300 })).d.waktu; assert.ok(Date.now() - w >= 300, 'waktu asli dipakai');
  assert.equal(await lama(2 * jam), 0, 'yang lebih tua dari tutup kasir masuk ke masa sekarang');
  const s = await fetch(URL_.replace('/api', '/luring.js')), isi = await s.text(); assert.match(s.headers.get('content-type'), /javascript/); assert.match(isi, /"inti":\["\/kasir","\/app\.css\?v=\w+","\/app\.js\?v=\w+"\]/);
});
test('cadangan Google Drive: hanya owner, kode rahasia tidak bocor, isinya bisa dipulihkan', async () => {
  const vm = await import('node:vm'), zlib = await import('node:zlib'), { DatabaseSync } = await import('node:sqlite'), asli = globalThis.fetch, URLG = 'https://script.google.com/macros/s/AKtes_1-2/exec';
  assert.equal((await k('GET', '/cadang')).kode, 403); const { skrip } = (await a('GET', '/cadang')).d;
  assert.equal((await a('PUT', '/cadang', { url: 'https://contoh.com/exec' })).kode, 400); assert.equal((await a('POST', '/cadang')).kode, 400);
  // Google Drive tiruan yang menjalankan skrip aslinya
  const berkas = [], folder = { createFile: b => { const f = { ...b, id: Math.random(), getName: () => b.nama, getId: () => f.id, setTrashed: () => berkas.splice(berkas.indexOf(f), 1) }; berkas.push(f); return f; }, getFiles: () => { const l = [...berkas]; return { hasNext: () => l.length > 0, next: () => l.shift() }; } };
  const g = vm.createContext({ ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) }, Utilities: { base64Decode: s => Buffer.from(s, 'base64'), newBlob: (isi, tipe, nama) => ({ isi, nama }) }, DriveApp: { getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => folder } }); vm.runInContext(skrip, g);
  let mati = false; globalThis.fetch = async (u, o) => { if (u !== URLG) return asli(u, o); if (mati) throw new Error('putus'); return new Response(g.doPost({ postData: { contents: o.body } })); };
  try {
    for (let i = 1; i <= 31; i++) folder.createFile({ nama: `kasir-2020-01-${String(i).padStart(2, '0')}.db.gz` });
    let c = (await a('PUT', '/cadang', { url: URLG })).d; assert.ok(c.berhasil); assert.equal(c.skrip, undefined); await a('POST', '/cadang');
    assert.equal(berkas.length, 30); const f = berkas.at(-1), file = path.join(process.env.DATA_DIR, 'pulih.db'); fs.writeFileSync(file, zlib.gunzipSync(f.isi));
    const p = new DatabaseSync(file); assert.ok(p.prepare('SELECT COUNT(*) n FROM trx').get().n > 0); p.close(); fs.rmSync(file);
    const awal = JSON.stringify((await k('GET', '/awal')).d); assert.ok(!/cadang|AKtes/.test(awal)); assert.ok(!JSON.stringify((await a('GET', '/awal')).d).includes('cadang_kode'));
    mati = true; c = (await a('POST', '/cadang')).d; assert.equal(c.pesan, 'Google tidak bisa dihubungi.'); assert.ok(c.gagal >= c.berhasil); assert.equal((await a('GET', '/beranda')).d.cadang.pesan, c.pesan);
    assert.equal(fs.readdirSync(process.env.DATA_DIR).filter(x => /^kirim-/.test(x)).length, 0);
  } finally { globalThis.fetch = asli; await a('PUT', '/cadang', { url: '' }); }
});
