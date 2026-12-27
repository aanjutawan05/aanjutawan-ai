// Tampilan kasir ND PULSA (tanpa framework)
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const app = $('#app'), dlg = $('#dlg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ribu = n => Math.abs(n).toLocaleString('id-ID');
const rp = n => (n < 0 ? '−' : '') + 'Rp' + ribu(n || 0);
const angka = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;
const S = { user: null, toko: {}, produk: [], akun: [], pelanggan: [], cart: [], metode: 'tunai', q: '', kat: 'semua', op: '' };
const OWNER = /^\/owner\/?$/.test(location.pathname); // halaman owner dan kasir terpisah, lihat server.js
const bos = () => OWNER;
// dua usaha yang datanya terpisah. dagang = makanan & minuman
const USAHA = { konter: 'Konter', dagang: 'Makanan & Minuman' };
S.us = (() => { try { return localStorage.getItem('nd_usaha') === 'dagang' ? 'dagang' : 'konter'; } catch { return 'konter'; } })();
const dagang = () => S.us === 'dagang', kunciCart = us => us === 'dagang' ? 'nd_cart_dagang' : 'nd_cart';

// ---------- komunikasi ----------
class Putus extends Error {} // server tidak terjangkau: transaksi kasir boleh dicatat dulu di perangkat
async function api(m, p, b, { us = S.us, batas = m === 'GET' ? 20000 : 0 } = {}) {
  let r, d;
  try { r = await fetch('/api' + p, { method: m, headers: { 'X-Kasir': '1', 'X-Halaman': OWNER ? 'owner' : 'kasir', 'X-Usaha': us, ...(b ? { 'Content-Type': 'application/json' } : {}) }, body: b && JSON.stringify(b), signal: batas && AbortSignal.timeout ? AbortSignal.timeout(batas) : undefined }); }
  catch { aturLuring(true); throw new Putus('Tidak tersambung ke server. Periksa internet lalu coba lagi.'); }
  try { d = await r.json(); } catch { aturLuring(true); throw new Putus('Server tidak merespons dengan benar. Coba lagi.'); }
  aturLuring(false);
  if (r.status === 401 && S.user) { S.user = null; dlg.close(); mulai(); }
  if (!r.ok) throw Object.assign(new Error(d.pesan || 'Terjadi kesalahan.'), { kode: r.status });
  return d;
}

// ---------- kasir saat internet mati ----------
// Data toko terakhir disimpan di perangkat supaya kasir tetap terbuka. Transaksinya masuk antrean, lalu dikirim sendiri
// begitu tersambung. Kunci tiap transaksi tetap sama, jadi server tidak mencatatnya dua kali.
const K_ANTREAN = 'nd_antrean', kunciSimpanan = us => 'nd_simpanan_' + us;
const antrean = () => { try { return JSON.parse(localStorage.getItem(K_ANTREAN) || '[]'); } catch { return []; } };
const hapusSimpanan = () => { try { for (const us in USAHA) localStorage.removeItem(kunciSimpanan(us)); } catch {} };
function tulisAntrean(l) {
  const t = JSON.stringify(l);
  try { localStorage.setItem(K_ANTREAN, t); } catch { hapusSimpanan(); try { localStorage.setItem(K_ANTREAN, t); } catch { throw new Error('Internet mati dan memori perangkat penuh, jadi transaksi ini belum tersimpan.'); } }
  statusLuring();
}
const bacaSimpanan = us => { if (OWNER) return null; try { return JSON.parse(localStorage.getItem(kunciSimpanan(us))); } catch { return null; } };
const tulisSimpanan = () => { if (OWNER || !S.user) return; try { localStorage.setItem(kunciSimpanan(S.us), JSON.stringify({ user: S.user, toko: S.toko, produk: S.produk, akun: S.akun, pelanggan: S.pelanggan })); } catch {} };
function aturLuring(v) { if (OWNER || !!S.luring === v) return; S.luring = v; statusLuring(); if (!v) setTimeout(kirimAntrean); }
function statusLuring() {
  const e = $('#luring'); if (!e) return; const l = antrean(), x = l.filter(t => t.salah).length;
  e.hidden = !S.luring && !l.length; e.className = 'luring' + (x ? ' m' : '');
  e.innerHTML = `<span>${S.luring ? '<b>Internet mati.</b> Kasir tetap bisa mencatat transaksi. ' : ''}${x ? `<b>${x} transaksi perlu diperiksa.</b>` : l.length ? `${l.length} transaksi menunggu dikirim.` : ''}</span>${l.length ? '<u>Lihat</u>' : ''}`; e.disabled = !l.length;
}
let sibukAntrean = false;
async function kirimAntrean() {
  if (OWNER || sibukAntrean || !S.user) return; sibukAntrean = true; let n = 0;
  try {
    for (const t of antrean()) {
      if (t.salah) continue; const lain = f => tulisAntrean(antrean().flatMap(x => x.isi.kunci === t.isi.kunci ? f(x) : [x]));
      try { await api('POST', '/trx', { ...t.isi, usia: Date.now() - t.waktu, total_luring: t.total }, { us: t.us, batas: 20000 }); lain(() => []); n++; }
      catch (e) { if (!(e.kode >= 400 && e.kode < 500) || [401, 403, 429].includes(e.kode)) break; lain(x => [{ ...x, salah: e.message }]); }
    }
  } finally { sibukAntrean = false; statusLuring(); }
  if (n) { toast(`${n} transaksi terkirim`); await muatData().catch(() => {}); if ($('#rak')) rak(); }
}
// nota sementara dengan bentuk yang sama seperti jawaban server
function catatLuring(isi) {
  const item = isi.item.map((c, i) => { const p = prod(c), bebas = p.tipe === 'jasa' || p.tipe === 'tarik'; return { id: 'L' + i, produk_id: p.id, nama: c.paket ? `${p.nama} ${c.paket}` : p.nama, kategori: p.kategori, tipe: p.tipe, tujuan: c.tujuan || '', bank: c.bank || '', penerima: c.penerima || '', hp: c.hp || '', sn: '', qty: c.qty || 1, harga: p.tipe === 'jasa' ? c.nominal + c.admin : bebas ? c.admin : p.harga, nominal: c.nominal || 0, potong: c.potong ? c.admin : 0 }; });
  const jml = k => item.reduce((n, i) => n + k(i), 0), subtotal = jml(i => i.harga * i.qty), potong = jml(i => i.potong), diskon = isi.diskon || 0, total = subtotal - diskon, tagih = total - potong, u = isi.bayar || 0;
  if (tagih < 0) throw new Error('Diskon melebihi total belanja.');
  if (isi.metode === 'tunai' && u < tagih) throw new Error('Uang diterima kurang.');
  if (isi.metode === 'utang' && !isi.pelanggan) throw new Error('Isi nama pelanggan untuk mencatat utang.');
  if (isi.metode === 'utang' && u >= tagih) throw new Error('Uang muka sudah menutup total. Pilih metode Tunai.');
  const waktu = Date.now(), nota = { id: 'L' + isi.kunci, no: 'Belum terkirim', luring: 1, waktu, kasir: S.user.nama, pelanggan: isi.pelanggan?.nama, pelanggan_hp: isi.pelanggan?.hp, metode: isi.metode, item, diskon, total, potong, status: 'selesai', catatan: isi.catatan,
    bayar: (['tunai', 'utang'].includes(isi.metode) ? u : tagih) + potong, kembali: isi.metode === 'tunai' ? u - tagih : 0, utang: isi.metode === 'utang' ? tagih - u : 0 };
  tulisAntrean([...antrean().filter(t => t.isi.kunci !== isi.kunci), { us: S.us, waktu, total, isi, nota }]); notaLuring.set(nota.id, nota);
  for (const i of item) if (i.tipe === 'fisik') prod({ id: i.produk_id }).stok -= i.qty; tulisSimpanan();
  return nota;
}
const notaLuring = new Map();
const ambilTrx = id => { const n = /^L/.test(id) && (notaLuring.get(id) || antrean().find(t => t.nota.id === id)?.nota); return n || api('GET', '/trx/' + id); };
const bukaAntrean = () => buka('Transaksi belum terkirim', `<p class="redup">Tersimpan di perangkat ini dan dikirim sendiri saat internet tersambung. Jangan hapus data browser sebelum semuanya terkirim.</p>${antrean().map(t => `<div class="brg"><div><b>${rp(t.nota.total - t.nota.potong)}</b> <span class="lencana">${METODE[t.nota.metode]}</span><div class="kecil redup">${waktu(t.waktu)} · ${USAHA[t.us]} · ${esc(t.nota.item.map(i => i.nama + (i.tujuan ? ' ' + i.tujuan : '')).join(', '))}</div>${t.salah ? `<p class="salah">${esc(t.salah)}</p>` : ''}<div class="baris" style="margin-top:6px"><button class="btn mini" data-aksi="cetak" data-id="${esc(t.nota.id)}">Cetak</button>${t.salah ? `<button class="btn mini utama" data-aksi="antreUlang" data-k="${esc(t.isi.kunci)}">Kirim ulang</button><button class="btn mini" data-aksi="antreBuka" data-k="${esc(t.isi.kunci)}">Pindah ke keranjang</button><button class="btn mini bahaya" data-aksi="antreHapus" data-k="${esc(t.isi.kunci)}">Hapus</button>` : ''}</div></div></div>`).join('') || '<p class="kosong">Semua transaksi sudah terkirim.</p>'}${antrean().some(t => !t.salah) ? '<button class="btn utama besar" data-aksi="antreKirim">Kirim sekarang</button>' : ''}`);
if (!OWNER) {
  addEventListener('online', () => { if (S.user) kirimAntrean(); });
  setInterval(() => { if (S.user && (S.luring || antrean().some(t => !t.salah))) api('GET', '/awal', null, { batas: 8000 }).then(kirimAntrean).catch(() => {}); }, 20000);
  navigator.serviceWorker?.register('/luring.js').catch(() => {});
}
let jamToast;
function toast(t, galat) { const e = $('#toast'); e.textContent = t; e.className = 'ada' + (galat ? ' galat' : ''); if (e.showPopover) { e.popover = 'manual'; try { e.hidePopover(); } catch {} e.showPopover(); } clearTimeout(jamToast); jamToast = setTimeout(() => { e.className = ''; try { e.hidePopover?.(); } catch {} }, galat ? 5000 : 2600); }

// ---------- waktu ----------
const zona = () => Number(S.toko.zona || 7) * 3600e3;
const kini = (geser = 0) => new Date(Date.now() + zona() + geser * 86400e3).toISOString().slice(0, 10);
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tglPendek = t => `${+t.slice(8, 10)} ${BLN[+t.slice(5, 7) - 1]}`;
const waktu = (ms, thn) => { const s = new Date(ms + zona()).toISOString(); return `${tglPendek(s)}${thn ? ' ' + s.slice(0, 4) : ''}, ${s.slice(11, 16).replace(':', '.')}`; };

// ---------- operator dari awalan nomor ----------
const AWALAN = { Telkomsel: '0811 0812 0813 0821 0822 0823 0852 0853', 'by.U': '0851', Indosat: '0814 0815 0816 0855 0856 0857 0858', XL: '0817 0818 0819 0859 0877 0878 0879', Axis: '0831 0832 0833 0838', Tri: '0895 0896 0897 0898 0899', Smartfren: '0881 0882 0883 0884 0885 0886 0887 0888 0889' };
const PETA = Object.fromEntries(Object.entries(AWALAN).flatMap(([o, a]) => a.split(' ').map(x => [x, o])));
const WARNA = { Telkomsel: '#D21F26', 'by.U': '#0079B8', Indosat: '#C98A00', XL: '#1747A6', Axis: '#6A2A8C', Tri: '#C4006A', Smartfren: '#C8102E', PLN: '#00799A', DANA: '#1070C8', GoPay: '#00831B', OVO: '#4C2A86', ShopeePay: '#D9431E', LinkAja: '#D3222A' };
const rapiNomor = v => { let s = String(v).replace(/[\s.()-]/g, ''); if (/^\+?62\d/.test(s)) s = '0' + s.replace(/^\+?62/, ''); return s; };
const operator = v => { const s = rapiNomor(v); return /^08\d{2,}$/.test(s) ? PETA[s.slice(0, 4)] || '' : ''; };
const pisah = s => /^08\d{6,}$/.test(s) ? s.replace(/^(\d{4})(\d{4})(\d*)$/, '$1 $2 $3').trim() : s;
const waNomor = s => rapiNomor(s).replace(/^0/, '62');

// ---------- logo otomatis: dicocokkan dari operator / merek, lalu dari nama produk ----------
const LOGO = [['bri', /\bbri(va|mo|zzi)?\b/], ['bca', /\bbca\b/], ['mandiri', /mandiri|livin/], ['seabank', /sea ?bank/],
  ['telkomsel', /telkomsel|\btsel\b|simpati/], ['byu', /\bby\.?u\b|\bbayu\b/], ['indosat', /indosat|\b[ia]m3\b|\bisat\b/], ['axis', /\baxis\b/], ['xl', /\bxl\b/], ['tri', /\b(tri|three)\b/], ['smartfren', /smart ?fr/],
  ['dana', /\bdana\b/], ['ovo', /\bovo\b/], ['gojek', /gojek/], ['grab', /\bgrab\b/], ['gopay', /go-?pay/], ['astrapay', /astra ?pay/], ['isaku', /\bi\.?saku\b/], ['doku', /\bdoku\b/], ['linkaja', /link ?aja/], ['shopeepay', /shopee/], ['maxim', /maxim/], ['fif', /honda|\bfif/], ['adira', /adira/], ['baf', /yamaha|\bbaf\b/], ['bpjs', /bpjs(?!.*kerja)/], ['pln', /\bpln\b|listrik/]];
const cariLogo = t => { t = String(t || '').toLowerCase(); return LOGO.filter(([, r]) => r.test(t)).map(x => x[0]); };
const GAMBAR = [[/\bqris\b/, 'qris'], [/\btv\b/, 'tv'], [/(kabel|cable).*(type.?c|tipe.?c)/, 'kabel-c'], [/(kabel|cable).*(iphone|lightning|ios)/, 'kabel-iphone'], [/kabel|cable/, 'kabel-micro'], [/charger|adaptor|kepala/, 'charger'], [/headset|handset|earphone|tws/, 'headset'], [/parfum.*35/, 'parfum-besar'], [/parfum/, 'parfum'], [/tali/, 'tali'], [/kapal|\bbus\b|tiket/, 'tiket'], [/kartu kredit/, 'kartu'], [/\bpbb\b/, 'rumah'], [/\bgas\b/, 'gas'], [/samsat|kendaraan/, 'motor'], [/bpjs/, 'helm'], [/pdam|\bair\b/, 'air'], [/wi-?fi|internet|indihome/, 'wifi'], [/motor/, 'motor'], [/cicilan|angsuran|utang|pinjaman/, 'cicilan'], [/kredit/, 'belanja'], [/pascabayar/, 'pascabayar'], [/tarik tunai/, 'tunai'], [/transfer|bank/, 'bank'], [/nelp|telp|telepon/, 'telepon']];
const GKAT = { pulsa: 'pulsa', data: 'voucher', tembak: 'tembak', ewallet: 'ewallet', qris: 'qris', game: 'game', tagihan: 'tagihan', jasa: 'tunai', bri: 'bank', perdana: 'sim', bank: 'bank' };
// nomor: untuk produk semua operator, logo mengikuti nomor HP yang diketik
function logo(p, nomor) {
  if (p.foto) return `<span class="logo foto"><img src="${esc(p.foto)}" alt="" loading="lazy" draggable="false"></span>`;
  if (dagang() && p.tipe === 'fisik') return `<span class="logo ikon">${ik(p.kategori)}</span>`;
  let l = cariLogo(p.operator); if (!l.length) l = cariLogo(p.nama);
  if (!l.length && ['pulsa', 'data', 'tembak'].includes(p.kategori) && nomor) l = cariLogo(operator(nomor));
  if (l.length) return `<span class="logo">${l.slice(0, 2).map(x => `<img src="/assets/logo/${x}.webp" alt="" draggable="false">`).join('')}</span>`;
  const n = p.nama.toLowerCase(); return `<span class="logo"><img src="/assets/gambar/${GAMBAR.find(([r]) => r.test(n))?.[1] || GKAT[p.kategori] || 'produk'}.svg" alt="" draggable="false"></span>`;
}

const KAT_KONTER = { pulsa: 'Pulsa', data: 'Voucher & paket data', tembak: 'Tembak paket', pln: 'Token PLN', ewallet: 'E-wallet', qris: 'Top up QRIS', game: 'Voucher game', tagihan: 'Bayar tagihan', jasa: 'Transfer & tarik tunai', bri: 'Layanan BRI', perdana: 'Kartu perdana', aksesoris: 'Aksesoris', lainnya: 'Lainnya' };
const KAT_DAGANG = { susu: 'Susu & cokelat', kopi: 'Kopi & teh', minuman: 'Minuman lain', makanan: 'Makanan', lainnya: 'Lainnya' };
let KAT = dagang() ? KAT_DAGANG : KAT_KONTER;
const TIPE = { digital: 'Digital (butuh nomor tujuan)', fisik: 'Barang (pakai stok)', jasa: 'Transfer / top up nominal bebas', tarik: 'Tarik tunai' };
const METODE = { tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer', utang: 'Utang' };
const JENIS = { kas: 'Uang tunai', bank: 'Rekening bank', ewallet: 'E-wallet', server: 'Saldo server' };

const IK = {
  konter: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>', dagang: '<path d="M6 8h12l-1.500 13h-9zM5 8h14M10 8l1-5h4"/>',
  susu: '<path d="M8 3h8v3l2 4v11H6V10l2-4zM6 11h12M8 6h8"/>', kopi: '<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M9 3v3M13 3v3"/>',
  minuman: '<path d="M10 2.500h4V6l2 3v11a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 8 20V9l2-3zM8 12h8M8 16h8"/>', makanan: '<path d="M4 11h16a8 8 0 0 1-16 0zM8 21h8M9 4v3M12 3v4M15 4v3"/>',
  stok: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  tembak: '<circle cx="12" cy="12" r="7.500"/><circle cx="12" cy="12" r="2.500"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  karyawan: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c0-4 3.300-6.500 7.500-6.500s7.500 2.500 7.500 6.500"/>',
  beranda: '<path d="M4 20V10l8-6 8 6v10h-5v-6H9v6z"/>', kasir: '<path d="M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 11h6v6H9z"/>', riwayat: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  produk: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', utang: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>', saldo: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3"/><path d="M16 13.500h.01"/>',
  keluar: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', laporan: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', tutup: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', setelan: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  tagihan: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', air: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>', sehat: '<path d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6z"/><path d="M12 8.500v6M9 11.500h6"/>', tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8"/>', motor: '<circle cx="6" cy="16.500" r="3.300"/><circle cx="18" cy="16.500" r="3.300"/><path d="M9.300 16.500h4L16 9h-3M16 9l2 7.500M6 13l2-3h6.500M5 10h3M16 9l2.500-1"/>', kalender: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  semua: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>',
  pulsa: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>', data: '<path d="M4 9.500a12 12 0 0 1 16 0M7 13a7.500 7.500 0 0 1 10 0M10 16.300a3 3 0 0 1 4 0M12 19.500h.01"/>', pln: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  ewallet: '<rect x="3" y="6" width="18" height="13" rx="2.500"/><path d="M15 10.500h6v4h-6a2 2 0 0 1 0-4z"/>', game: '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4M15.500 12h.01M17.500 14.500h.01"/>', jasa: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  bri: '<path d="M4 9.500L12 4l8 5.500zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16"/>', perdana: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><rect x="9" y="11" width="6" height="6" rx="1"/>', aksesoris: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>', lainnya: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  kabel: '<rect x="3" y="3" width="6" height="7" rx="1.500"/><path d="M6 10v5a4 4 0 0 0 8 0V9a3.500 3.500 0 0 1 4-3.500"/><rect x="16" y="2.500" width="5" height="6" rx="1.500"/>', charger: '<rect x="5" y="8" width="14" height="13" rx="3"/><path d="M9 8V3M15 8V3M12.500 11.500l-2 3h3l-2 3"/>', headset: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.500" height="6.500" rx="1.800"/><rect x="16.500" y="14" width="4.500" height="6.500" rx="1.800"/>',
  parfum: '<rect x="6" y="10" width="12" height="11" rx="3"/><path d="M10 10V7h4v3M9.500 7h5V3.500h-5zM18 4h.01M20 6h.01M20 2.500h.01"/>', tali: '<path d="M12 14C5 12 5 3 12 3s7 9 0 11z"/><rect x="10" y="14" width="4" height="7" rx="1.200"/>', tunai: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.800"/><path d="M6.500 12h.01M17.500 12h.01"/>', bank: '<path d="M4 10l8-6 8 6zM6 10v8M10 10v8M14 10v8M18 10v8M4 20h16"/>',
  telepon: '<path d="M6 3h3.500l1.500 5-2.200 1.500a12 12 0 0 0 5.700 5.700L16 13l5 1.500V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>', kaca: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', qris: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6v-1M17.500 17.500h.01"/>', logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
};
const menuHal = () => MENU.filter(([k, , o]) => (OWNER ? k !== 'kasir' && o !== 2 : o !== 1) && !(k === 'info' && dagang()));
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
const MENU = [['beranda', 'Beranda', 1], ['kasir', 'Kasir'], ['riwayat', 'Riwayat'], ['produk', 'Produk & stok', 1], ['stok', 'Stok barang', 2], ['utang', 'Pelanggan'], ['saldo', 'Saldo', 1], ['keluar', 'Pengeluaran'], ['tutup', 'Tutup kasir'], ['karyawan', 'Karyawan', 1], ['info', 'Info toko'], ['laporan', 'Laporan', 1], ['setelan', 'Pengaturan']]; // angka 1 = hanya di halaman owner, 2 = hanya di halaman kasir

// ---------- dialog, formulir ----------
function buka(judul, isi, { luas, tutup } = {}) {
  dlg.className = luas ? 'luas' : ''; dlg.innerHTML = `<div class="dk"><h2>${esc(judul)}</h2><button type="button" data-aksi="tutupDlg" aria-label="Tutup">×</button></div><div class="di">${isi}</div>`;
  dlg.onclose = tutup || null; if (!dlg.open) dlg.showModal(); return dlg;
}
const isian = (label, nama, o = {}) => `<label class="isian">${esc(label)}${o.pilihan
  ? `<select name="${nama}" ${o.attr || ''}>${o.pilihan.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(o.nilai ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`
  : `<input name="${nama}" type="${o.tipe || 'text'}" ${o.uang ? 'data-uang inputmode="numeric"' : ''} value="${esc(o.uang ? (o.nilai ? ribu(o.nilai) : o.nilai === 0 ? '0' : '') : o.nilai)}" autocomplete="${o.isi || 'off'}" ${o.attr || ''}>`}${o.ket ? `<small>${o.ket}</small>` : ''}</label>`;
const data = f => { const o = Object.fromEntries(new FormData(f)); $$('[data-uang]', f).forEach(i => { if (i.name) o[i.name] = angka(i.value); }); $$('input[type=checkbox]', f).forEach(i => o[i.name] = i.checked); return o; };
// formulir di dalam dialog: kirim, tampilkan galat di tempat, tutup bila berhasil
function formulir(judul, isi, kirim, { tombol = 'Simpan', ekstra = '', luas } = {}) {
  buka(judul, `<form class="f">${isi}<p class="salah" hidden></p><button class="btn utama besar">${esc(tombol)}</button></form>${ekstra}`, { luas });
  pasang($('form', dlg), kirim, () => dlg.close());
  return $('form', dlg);
}
function pasang(f, kirim, usai) {
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('button:not([type=button])', f), s = $('.salah', f); if (b.disabled) return; b.disabled = true; if (s) s.hidden = true;
    try { if (await kirim(data(f)) !== false) usai?.(); } catch (x) { if (s) { s.textContent = x.message; s.hidden = false; s.scrollIntoView({ block: 'nearest' }); } else toast(x.message, 1); } finally { b.disabled = false; }
  };
}
const yakin = (judul, teks, tombol, kerja) => { formulir(judul, `<p>${esc(teks)}</p>`, kerja, { tombol }); };
document.addEventListener('input', e => { const i = e.target; if (i.dataset?.uang === undefined) return; const n = i.value.replace(/\D/g, '').slice(0, 10); i.value = n ? ribu(+n) : ''; });

// ---------- masuk dan pemasangan ----------
async function mulai() {
  let a; try { a = await api('GET', '/awal', null, { batas: 9000 }); } catch (e) { const s = e instanceof Putus && bacaSimpanan(S.us); if (s) a = s; else return void (app.innerHTML = `<p class="muat">${esc(e.message)}<br><br><button class="btn" data-aksi="ulang">Coba lagi</button></p>`); }
  S.user = a.user; S.toko = a.toko;
  if (a.perluSetup && !OWNER) return location.replace('/owner');
  if (!a.user) { hapusSimpanan(); return gerbang(a); }
  try { await muatData(); } catch (e) { return toast(e.message, 1); }
  bukaCart();
  if (!location.hash) history.replaceState(null, '', OWNER ? '#beranda' : '#kasir');
  tampil(); if (!OWNER) { navigator.storage?.persist?.().catch(() => {}); kirimAntrean(); }
}
const bukaCart = () => {
  try { S.cart = JSON.parse(localStorage.getItem(kunciCart(S.us)) || '[]'); } catch { S.cart = []; }
  const sah = new Set(S.produk.map(p => p.id)); S.cart = S.cart.filter(c => sah.has(c.id)); kunci = null; notaBuka = false;
};
async function gantiUsaha(us) {
  if (us === S.us) return; const lama = [S.us, S.toko];
  S.us = us; try { try { S.toko = (await api('GET', '/awal')).toko; } catch (e) { const s = e instanceof Putus && bacaSimpanan(us); if (!s) throw e; S.toko = s.toko; } await muatData(); } catch (e) { [S.us, S.toko] = lama; throw e; }
  try { localStorage.setItem('nd_usaha', us); } catch {}
  KAT = dagang() ? KAT_DAGANG : KAT_KONTER; S.kat = 'semua'; S.plg = null; S.q = S.op = ''; S.metode = 'tunai'; PR.q = PR.kat = ''; RW.q = ''; bukaCart(); tampil();
}
const pilihUsaha = () => `<div class="usaha" role="group" aria-label="Usaha">${Object.entries(USAHA).map(([k, t]) => `<button type="button" data-aksi="usaha" data-k="${k}" aria-pressed="${k === S.us}">${ik(k)}${esc(t)}</button>`).join('')}</div>`;
const muatData = async () => {
  try { [S.produk, S.akun, S.pelanggan] = await Promise.all([api('GET', '/produk'), api('GET', '/akun'), api('GET', '/pelanggan')]); tulisSimpanan(); }
  catch (e) { const s = e instanceof Putus && bacaSimpanan(S.us); if (!s) throw e; S.produk = s.produk; S.akun = s.akun; S.pelanggan = s.pelanggan; }
  const u = Object.keys(WARNA), n = p => (u.indexOf(p.operator) + 1) || 99; S.produk.sort((a, b) => n(a) - n(b)); };
function gerbang({ perluSetup, pakaiKode }) {
  app.innerHTML = `<main class="gerbang"><section class="papan"><img src="/assets/logo-nd.svg" alt="ND PULSA"><p>${OWNER ? 'Halaman owner: laporan, stok, saldo, dan pengaturan.' : 'Halaman kasir: penjualan, tagihan, dan tutup kasir.'}</p></section>
  <form class="f"><h1>${perluSetup ? 'Buat akun pemilik' : OWNER ? 'Masuk sebagai owner' : 'Masuk sebagai kasir'}</h1>
  ${perluSetup ? `<p class="redup">Dilakukan sekali saja. Akun kasir untuk karyawan bisa ditambah nanti di Pengaturan.</p>${pakaiKode ? isian('Kode pemasangan', 'kode', { attr: 'required' }) : ''}${isian('Nama kamu', 'nama', { attr: 'required', isi: 'name' })}` : ''}
  ${OWNER ? isian('Username', 'username', { attr: 'required autocapitalize="none" spellcheck="false"', isi: 'username' }) : isian('Nama', 'nama', { attr: 'required', isi: 'name' }) + isian('Nomor HP', 'hp', { tipe: 'tel', attr: 'required inputmode="tel"', isi: 'username' })}
  ${isian('Kata sandi', 'sandi', { tipe: 'password', attr: 'required minlength="6"', isi: perluSetup ? 'new-password' : 'current-password', ket: perluSetup ? 'Minimal 6 karakter.' : '' })}
  ${perluSetup ? '<label class="cek"><input type="checkbox" name="contoh" checked> <span>Isi dengan daftar produk contoh. Harganya hanya contoh dan perlu kamu sesuaikan.</span></label>' : ''}
  <p class="salah" hidden></p><button class="btn utama besar">${perluSetup ? 'Buat akun' : 'Masuk'}</button>${perluSetup ? '' : `<a class="pindah" href="${OWNER ? '/kasir' : '/owner'}">${OWNER ? 'Masuk ke halaman kasir' : 'Masuk ke halaman owner'}</a>`}</form></main>`;
  pasang($('form', app), async d => { await api('POST', perluSetup ? '/setup' : '/masuk', d); await mulai(); });
}

// ---------- kerangka ----------
const HAL = {};
function tampil() {
  const h = location.hash.slice(1), menu = menuHal(), m = menu.find(x => x[0] === h);
  if (!m) { location.hash = OWNER ? 'beranda' : 'kasir'; return; }
  const hp = OWNER ? ['beranda', 'laporan', 'produk', 'saldo'] : ['kasir', 'riwayat', 'utang', 'tutup'];
  const pendek = { produk: 'Produk', tutup: 'Tutup' };
  app.innerHTML = `<div class="rangka"><nav class="sisi" aria-label="Menu utama"><div class="merek"><img src="/assets/logo-nd.svg" alt="ND PULSA"><span>${OWNER ? 'Halaman owner' : 'Halaman kasir'}</span></div>
  ${menu.map(([k, t]) => `<a href="#${k}" ${k === h ? 'aria-current="page"' : ''}>${ik(k)}${esc(t)}</a>`).join('')}
  <div class="siapa"><i aria-hidden="true">${esc(S.user.nama.trim().slice(0, 2).toUpperCase())}</i><div><b>${esc(S.user.nama)}</b><span>${S.user.pemilik ? 'Owner' : 'Kasir'}</span></div></div>${OWNER ? `<button class="klr" data-aksi="bukaKasir">${ik('kasir')}Buka kasir</button>` : ''}<button class="klr" data-aksi="logout">${ik('logout')}Keluar</button></nav>
  <div class="badan">${OWNER ? '' : '<button type="button" id="luring" data-aksi="antrean" hidden></button>'}${pilihUsaha()}<main class="isi" id="isi"></main></div>
  <nav class="nav-hp" aria-label="Menu">${hp.map(k => `<a href="#${k}" ${k === h ? 'aria-current="page"' : ''}>${ik(k)}${esc(pendek[k] || MENU.find(x => x[0] === k)[1])}</a>`).join('')}<button data-aksi="menuHp" ${hp.includes(h) ? '' : 'aria-current="page"'}>${ik('menu')}Menu</button></nav></div>`;
  document.title = `${m[1]} · ${dagang() ? USAHA.dagang : 'ND PULSA'}`; scrollTo(0, 0); statusLuring();
  const el = $('#isi');
  // halaman yang sudah ditinggalkan tidak perlu melapor galat
  Promise.resolve(HAL[h](el)).catch(e => { if (!el.isConnected) return; toast(e.message, 1); const i = $('#isi'); if (i && !i.innerHTML) i.innerHTML = `<div class="hal"><p class="kosong">${esc(e.message)}<br><br><button class="btn" data-aksi="segar">Coba lagi</button></p></div>`; });
}
const segar = () => tampil();
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); if (S.user) tampil(); });
const hal = (judul, kanan, isi) => `<div class="hal"><div class="atas"><h1>${esc(judul)}</h1><div class="baris">${kanan}</div></div>${isi}</div>`;

// ---------- KASIR ----------
HAL.kasir = el => {
  el.innerHTML = `<div class="kasir"><section class="etalase"><div class="tempel"><div class="cari"><div class="kolom">${ik('kaca')}<input id="q" type="search" value="${esc(S.q)}" placeholder="${dagang() ? 'Nama barang atau barcode' : 'Nama pelanggan, nomor, atau produk'}" aria-label="${dagang() ? 'Nama barang atau barcode' : 'Nama pelanggan, nomor HP, nama produk, atau barcode'}" autocomplete="off" enterkeyhint="search"><div class="op" id="op"></div></div></div><div class="kat" id="kat" role="group" aria-label="Kategori"></div></div><div class="rak" id="rak"></div></section>
  <aside class="nota" id="nota" aria-label="Keranjang"></aside></div><div id="barhp"></div>`;
  const q = $('#q'); q.oninput = () => { S.plg = null; S.q = q.value; S.op = ''; rak(); $('#rak').scrollTop = 0; };
  q.onkeydown = e => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const kode = q.value.trim(), p = kode && S.produk.find(x => x.barcode && x.barcode === kode);
    if (p) { S.q = q.value = ''; tambah(p); rak(); } else if ($$('#rak [data-aksi=tambah]').length === 1) $('#rak [data-aksi=tambah]').click(); else if (!$('#rak .pr') && $('#rak [data-aksi=pilihPlg]')) $('#rak [data-aksi=pilihPlg]').click(); else if (matchMedia('(max-width:860px)').matches) q.blur();
  };
  $('#kat').onwheel = e => { const k = e.currentTarget; if (e.deltaY && k.scrollWidth > k.clientWidth) { e.preventDefault(); k.scrollLeft += e.deltaY; } };
  rak(); nota(); if (matchMedia('(min-width:861px)').matches) q.focus();
};
const nomorQ = () => { const s = rapiNomor(S.q); return /^\d{4,}$/.test(s) ? s : ''; };
function kartu(p, no) {
  const c = p.tipe === 'fisik' && S.cart.find(x => x.id === p.id), habis = p.tipe === 'fisik' && p.stok < 1, bebas = p.tipe === 'jasa' || p.tipe === 'tarik', n = esc(p.nama), t = habis ? 'Stok habis' : p.kategori === 'tembak' ? 'Isi form' : bebas ? 'Isi nominal' : 'Tambah';
  return `<article class="pr ${c ? 'ada' : ''} ${habis ? 'habis' : ''}">${logo(p, no)}<h3>${n}</h3><p><b>${p.kategori === 'tembak' ? '<small>Diisi manual</small>' : `${bebas ? `<small>${p.tarif.length ? 'Admin mulai' : 'Admin'}</small> ` : ''}${rp(p.harga)}`}</b>${p.tipe === 'fisik' && !habis ? `<small class="${p.stok <= p.stok_min ? 'min' : ''}">Stok ${p.stok}</small>` : ''}</p>
  ${c ? `<div class="hitung"><button data-aksi="kurang" data-id="${p.id}" aria-label="Kurangi ${n}">−</button><b>${c.qty}</b><button class="tambah" data-aksi="tambah" data-id="${p.id}" aria-label="Tambah ${n}">+</button></div>` : `<button class="tmb tambah" data-aksi="tambah" data-id="${p.id}" aria-label="${t}: ${n}" ${habis ? 'disabled' : ''}>${t}</button>`}</article>`;
}
// transfer dan tarik tunai juga dikerjakan lewat BRI, jadi ikut tampil di menu Layanan BRI
const diKat = (p, k) => p.kategori === k || (k === 'bri' && p.kategori === 'jasa' && /transfer|tarik tunai/i.test(p.nama));
function rak() {
  const f = document.activeElement?.closest?.('.pr') && { ...document.activeElement.dataset };
  const op = dagang() ? '' : operator(S.q), no = nomorQ(), t = S.q.trim().toLowerCase();
  $('#op').innerHTML = (op ? `<span class="sim" style="--op:${WARNA[op]}">${op}</span>` : '') + (S.q ? '<button class="hapus" data-aksi="hapusQ" aria-label="Kosongkan">×</button>' : '');
  const ada = Object.keys(KAT).filter(k => S.produk.some(p => p.kategori === k));
  $('#kat').innerHTML = [['semua', 'Semua'], ...ada.map(k => [k, KAT[k]])].map(([k, n]) => `<button data-aksi="kat" data-k="${k}" aria-pressed="${S.kat === k}">${ik(k)}<b>${n}</b><small>${k === 'semua' ? S.produk.length : S.produk.filter(p => diKat(p, k)).length} produk</small></button>`).join('');
  let d = S.produk.filter(p => S.kat === 'semua' || diKat(p, S.kat));
  if (op) d = d.filter(p => ['pulsa', 'data'].includes(p.kategori) ? p.operator === op || !p.operator : p.tipe !== 'fisik' && p.kategori !== 'pln');
  else if (no) d = d.filter(p => p.tipe !== 'fisik' || p.barcode.includes(no) || p.nama.includes(no));
  else if (t) d = S.produk.filter(p => t.split(/\s+/).every(w => `${p.nama} ${p.operator} ${KAT[p.kategori]} ${p.barcode}`.toLowerCase().includes(w)));
  const pilihan = !op && !t && S.kat !== 'semua' ? [...new Set(d.map(p => p.operator).filter(Boolean))] : [];
  if (S.op && pilihan.includes(S.op)) d = d.filter(p => p.operator === S.op);
  const grup = Object.keys(KAT).map(k => [k, d.filter(p => p.kategori === k)]).filter(x => x[1].length).sort((a, b) => (b[0] === S.kat) - (a[0] === S.kat));
  const e = S.plg, orang = S.plgCari = e || dagang() ? [] : cariPlg(S.q, null, 5);
  $('#rak').innerHTML = (e ? `<div class="untuk">${barisPlg(e, 'data-aksi="batalPlg" aria-label="Batal memilih pelanggan"', 'Belum ada nomor')}<p class="kecil redup">Pilih produknya. Nama dan nomor sudah terisi.</p></div>${barisUlang()}` : orang.length ? `<h2>Pelanggan</h2><div class="saran">${orang.map((x, i) => barisPlg(x, `data-aksi="pilihPlg" data-n="${i}"`, 'Belum ada nomor')).join('')}</div>` : '') + (pilihan.length > 1 ? `<div class="baris" style="padding-top:12px">${pilihan.map(o => `<button class="btn mini ${S.op === o ? 'utama' : ''}" data-aksi="op" data-k="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : '') +
    (grup.map(([k, l]) => `<h2>${KAT[k]}</h2><div class="ubin">${l.map(p => kartu(p, no)).join('')}</div>`).join('') || (orang.length ? '' :
    `<p class="kosong">${S.produk.length ? 'Tidak ada produk yang cocok.' : 'Belum ada produk.'}${bos() ? '<br><br><a class="btn" href="#produk">Buka daftar produk</a>' : ''}</p>`));
  if (f) ($(`#rak [data-aksi="${f.aksi}"][data-id="${f.id}"]`) || $(`#rak [data-aksi=tambah][data-id="${f.id}"]`))?.focus({ preventScroll: true });
}
const cartTotal = () => S.cart.reduce((n, c) => n + hargaItem(c), 0);
const prod = c => S.produk.find(p => p.id === c.id);
const hargaItem = c => { const p = prod(c); return p.tipe === 'fisik' ? p.harga * c.qty : p.tipe === 'digital' ? p.harga : p.tipe === 'jasa' ? c.nominal + c.admin : c.potong ? 0 : c.admin; };
const uangSerah = l => l.reduce((n, c) => n + (c.potong ? c.nominal - (c.admin ?? c.potong) : 0), 0); // uang tarik tunai setelah dipotong admin
const simpanCart = () => { try { localStorage.setItem(kunciCart(S.us), JSON.stringify(S.cart)); } catch {} kunci = null; nota(); if ($('#rak')) rak(); };
let kunci = null, notaBuka = false;
const tombolMetode = (m, x = '') => Object.entries(METODE).map(([k, t]) => `<button type="button" ${x} data-m="${k}" aria-pressed="${k === m}">${ik(k === 'transfer' ? 'bank' : k)}<span>${t}</span></button>`).join('');
function nota() {
  const el = $('#nota'); if (!el) return; const t = cartTotal();
  if (!S.cart.length) notaBuka = false;
  el.classList.toggle('buka', notaBuka);
  el.innerHTML = `<header><h2>Keranjang</h2><div class="baris">${S.cart.length ? '<button class="btn mini" data-aksi="kosongkan">Kosongkan</button>' : ''}<button class="btn mini tutup-nota" data-aksi="tutupNota">Tambah lagi</button></div></header>
  <div class="daftar">${S.cart.map((c, i) => { const p = prod(c), n = esc(p.nama); return `<div class="brg">${logo(p, c.tujuan)}<div class="ket"><b>${n}</b>${rincian(c) ? `<div class="tuj">${esc(rincian(c))}</div>` : ''}${c.nominal ? `<div class="kecil redup">${c.paket ? 'Modal' : 'Nominal'} ${rp(c.nominal)}, admin ${rp(c.admin)}${c.potong ? ` dipotong. <b>Serahkan ${rp(c.nominal - c.admin)}</b>` : c.bersih ? ' (sudah dipotong)' : ''}</div>` : ''}</div>
    <div class="alat">${p.tipe === 'fisik' ? `<button data-aksi="qty" data-i="${i}" data-n="-1" aria-label="Kurangi ${n}">−</button><b>${c.qty}</b><button data-aksi="qty" data-i="${i}" data-n="1" aria-label="Tambah ${n}">+</button>` : `<button data-aksi="ubah" data-i="${i}">Ubah</button>`}<button data-aksi="buang" data-i="${i}" aria-label="Hapus ${n}">Hapus</button></div><b class="hrg">${rp(hargaItem(c))}</b></div>`; }).join('') || `<div class="kosong">${ik('kasir')}<p>${dagang() ? 'Pilih barang yang dibeli.' : 'Ketik nama atau nomor pelanggan, lalu pilih produknya.'}</p></div>`}</div>
  <footer><div class="jml"><span>Total<small>${S.cart.reduce((n, c) => n + (c.qty || 1), 0)} item</small></span><b>${rp(t)}</b></div>
  <div class="cara" role="group" aria-label="Metode bayar">${tombolMetode(S.metode, 'data-aksi="metode"')}</div><button class="btn bayar besar lebar" data-aksi="bayar" ${S.cart.length ? '' : 'disabled'}>Bayar</button></footer>`;
  $('#barhp').innerHTML = S.cart.length && !notaBuka ? `<button class="bar-hp" data-aksi="bukaNota"><span>${S.cart.length} item</span><span>${rp(t)} · Lihat</span></button>` : '';
}
// tarif bertingkat: ambil tingkat pertama yang batasnya mencukupi; di atas batas terakhir tidak ada tarif
const adminUntuk = (p, n) => { if (!p.tarif.length) return p.harga; const t = p.tarif.find(([b]) => b === null || n <= b); return t ? t[1] : null; };
const barisTarif = t => t.map(([b, a], i) => [b === null ? `Di atas ${ribu(t[i - 1]?.[0] || 0)}` : `${i ? `${t[i - 1][0] % 1000 === 999 ? ribu(t[i - 1][0] + 1) : `Di atas ${ribu(t[i - 1][0])}`} sampai` : 'Sampai'} ${ribu(b)}`, a]);
const butuhPanjang = p => p.kategori === 'pln' ? 11 : 10;
function tambah(p) {
  if (p.tipe === 'fisik') {
    const c = S.cart.find(x => x.id === p.id); if ((c?.qty || 0) >= p.stok) return toast(`Stok ${p.nama} tinggal ${p.stok}.`, 1);
    c ? c.qty++ : S.cart.push({ id: p.id, qty: 1 }); if ($('#barhp') && matchMedia('(max-width:860px)').matches) toast(`${p.nama} ditambahkan`); return simpanCart();
  }
  const e = S.plg, awal = e && isianPlg(e, p), no = awal ? (/^\d+$/.test(awal.tujuan || '') ? awal.tujuan : '') : nomorQ(), usai = () => { S.plg = null; S.q = $('#q').value = ''; rak(); }, cocok = !['pulsa', 'data'].includes(p.kategori) || operator(no) === p.operator || !AWALAN[p.operator];
  if (p.tipe === 'digital' && no.length >= butuhPanjang(p) && no.length <= 14 && cocok) { S.cart.push({ ...awal, id: p.id, tujuan: no }); usai(); return simpanCart(); }
  tanyaItem(p, awal || (isQris(p) ? { hp: no } : { tujuan: no }), c => { S.cart.push(c); usai(); });
}
// kolom nomor per layanan: labelnya mengikuti nama produk, mis. Nomor DANA, Nomor rekening, Nomor meter
const EWALLET = { dana: 'DANA', gopay: 'GoPay', ovo: 'OVO', shopeepay: 'ShopeePay', linkaja: 'LinkAja', astrapay: 'AstraPay', 'i.saku': 'i.saku', doku: 'DOKU' };
const BANK = ['BRI', 'BCA', 'BNI', 'Mandiri', 'BSI', 'BTN', 'CIMB Niaga', 'Danamon', 'Permata', 'SeaBank', 'Bank Jago', 'Allo Bank', 'Neo Commerce', 'blu by BCA', 'Jenius'];
const isQris = p => p.kategori === 'qris' || (p.tipe === 'jasa' && /\bqris\b/i.test(p.nama)); // tujuannya kode QR, jadi tidak ada nomornya
function isianNomor(p) {
  const n = p.nama, k = p.kategori, ada = re => re.test(n), ew = /\b(dana|gopay|ovo|shopeepay|linkaja|astrapay|i\.saku|doku)\b/i.exec(`${p.operator} ${n}`)?.[1];
  if (p.tipe === 'tarik') return { label: 'Nomor rekening / e-wallet pelanggan (opsional)', bank: BANK, bankOpsional: 1, nama: 'Nama pelanggan (opsional)', hp: 1 };
  if (isQris(p)) return { label: 'Nama toko di QRIS (opsional)', teks: 1, nama: 'Nama pelanggan (opsional)', hp: 1 };
  if (['pulsa', 'data'].includes(k)) return { label: 'Nomor HP', nama: 'Nama pelanggan (opsional)' };
  if (k === 'pln') return { label: 'Nomor meter / ID pelanggan', nama: 'Nama pelanggan (opsional)', hp: 1 };
  if (k === 'game') return { label: 'ID pemain (dan server)', nama: 'Nama pelanggan (opsional)', hp: 1 };
  if (ada(/kartu kredit/i)) return { label: '4 angka terakhir kartu', nama: 'Nama pemilik kartu', wajibNama: 1, hp: 1 }; // nomor kartu lengkap tidak disimpan
  if (ada(/\bpbb\b/i)) return { label: 'Nomor objek pajak (NOP)', nama: 'Nama wajib pajak (opsional)', hp: 1 };
  if (ada(/samsat|kendaraan/i)) return { label: 'Nomor polisi / kode bayar', nama: 'Nama pemilik (opsional)', hp: 1 };
  if (ada(/tiket/i)) return { label: 'Kode booking / kode bayar', nama: 'Nama penumpang (opsional)', hp: 1 };
  if (ada(/pinjaman bri/i)) return { label: 'Nomor rekening pinjaman', nama: 'Nama peminjam', wajibNama: 1, hp: 1 };
  if (k === 'tagihan') return ada(/kredit|cicilan|pinjaman|utang/i) ? { label: 'Nomor kontrak', nama: 'Nama pelanggan', wajibNama: 1, hp: 1 } : { label: ada(/pulsa/i) ? 'Nomor HP' : 'Nomor / ID pelanggan', nama: 'Nama pelanggan (opsional)', hp: !ada(/pulsa/i) };
  if (ada(/briva/i)) return { label: 'Nomor BRIVA', nama: 'Atas nama (opsional)', hp: 1 };
  if (ada(/brizzi|e-?money|flazz|tapcash/i)) return { label: 'Nomor kartu', nama: 'Nama pelanggan (opsional)', hp: 1 };
  if (k === 'ewallet' && ada(/lainnya/i)) return { label: 'Nomor HP e-wallet', bank: ['Sakuku', 'Flip'], namaBank: 'Nama e-wallet', nama: 'Atas nama (opsional)' };
  if (ada(/driver/i) || (ada(/maxim|grab|gojek/i) && !ew)) return { label: 'Nomor HP / ID driver', nama: 'Nama driver (opsional)' };
  if (ew || k === 'ewallet') return { label: ew ? `Nomor ${EWALLET[ew.toLowerCase()]}` : 'Nomor HP e-wallet', nama: 'Atas nama (opsional)' };
  if (ada(/transfer|kirim uang|setor tunai/i)) { const b = BANK.filter(x => new RegExp(`\\b${x}\\b`, 'i').test(n)); return { label: 'Nomor rekening', bank: b.length ? b : BANK, pilih: b.length > 0, nama: 'Atas nama', wajibNama: 1, hp: 1, rek: 1 }; }
  return { label: 'Nomor tujuan', nama: 'Atas nama (opsional)', hp: 1 };
}
// ---------- cari pelanggan dari nama: nomornya terisi sendiri ----------
// jenis nomor yang cocok untuk tiap layanan, supaya nomor meter tidak ikut ditawarkan di form DANA
function jenisCocok(p) {
  const k = p.kategori, ada = re => re.test(p.nama);
  if (isQris(p)) return ['hp'];
  if (p.tipe === 'tarik') return ['bank', 'ewallet', 'hp', 'lainnya'];
  if (['pulsa', 'data', 'tembak'].includes(k) || (k === 'tagihan' && ada(/pulsa/i))) return ['hp'];
  if (k === 'pln' || (k === 'tagihan' && ada(/listrik/i))) return ['pln'];
  if (k === 'tagihan') return ada(/pdam|\bair\b/i) ? ['pdam'] : ['lainnya'];
  if (k === 'game') return ['game'];
  if (k === 'ewallet') return ['ewallet', 'hp'];
  if (isianNomor(p).rek) return ['bank'];
  return ada(/briva|brizzi|e-?money|flazz|tapcash|pinjaman|tiket/i) ? ['lainnya'] : ['lainnya', 'ewallet', 'hp', 'bank'];
}
const hpPlg = x => rapiNomor(x.hp || '');
// semua nomor satu pelanggan. cat: nama bank atau e-wallet nomor itu
const nomorPlg = x => { const h = hpPlg(x), l = []; if (x.jenis) l.push({ x, jenis: x.jenis, nomor: x.nomor, cat: x.catatan }); if (h && h !== x.nomor) l.push({ x, jenis: 'hp', nomor: h, cat: '' }); for (const n of x.lain || []) l.push({ x, jenis: n.jenis, nomor: n.nomor, cat: n.catatan }); return l; };
const namaPlg = x => x.nama === 'Belum ada nama' ? '' : x.nama;
const bankDari = (t, l) => l.find(b => new RegExp(`(^|\\W)${b.replace(/\W/g, '\\$&')}(\\W|$)`, 'i').test(t)) || '';
// nomor milik satu pelanggan yang bisa dipakai untuk produk p, yang paling cocok lebih dulu
function nomorUntuk(x, p) {
  if (!p) return nomorPlg(x);
  const j = jenisCocok(p), I = isianNomor(p), merek = `${p.operator} ${p.nama}`.toLowerCase(), sama = e => e.cat && merek.includes(e.cat.toLowerCase()) ? 0 : 1;
  return nomorPlg(x).filter(e => {
    if (!j.includes(e.jenis) && !(j.includes('hp') && e.nomor === hpPlg(x))) return false; // nomor e-wallet yang juga nomor HP-nya
    if (e.jenis === 'ewallet' && p.kategori === 'ewallet' && sama(e) && !/^08\d{7,}$/.test(e.nomor)) return false; // ID driver hanya untuk mereknya sendiri
    const b = e.jenis === 'bank' && bankDari(e.cat, BANK); return !(I.pilih && b && !I.bank.includes(b)); // rekening bank lain
  }).sort((a, b) => sama(a) - sama(b) || j.indexOf(a.jenis) - j.indexOf(b.jenis));
}
// teks boleh nama atau potongan nomor. Tanpa p: semua nomor
function cariPlg(teks, p, maks = 6) {
  const v = teks.trim().toLowerCase().replace(/\s+/g, ' '), a = /^[\d\s.+()-]+$/.test(v), q = a ? rapiNomor(v) : v; if (q.length < (a ? 4 : 2)) return [];
  const ada = [], kosong = [];
  for (const x of S.pelanggan) {
    const n = namaPlg(x).toLowerCase(); if (!a && !q.split(' ').every(w => n.includes(w))) continue;
    const l = nomorUntuk(x, p).filter(e => !a || e.nomor.includes(q)), u = a ? 0 : n === q ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : 3;
    if (l.length) ada.push(...l.map(e => ({ ...e, u }))); else if (!a) kosong.push({ x, jenis: '', nomor: '', u });
  }
  const punya = new Set(ada.map(e => e.x.nama.toLowerCase())), urut = l => l.sort((m, n) => m.u - n.u || m.x.nama.localeCompare(n.x.nama));
  return [...urut(ada), ...urut(kosong.filter(e => !punya.has(e.x.nama.toLowerCase())))].slice(0, maks);
}
const ketPlg = e => [e.jenis === 'hp' ? 'Nomor HP' : JENISP[e.jenis]?.[0], e.jenis !== 'hp' && e.cat].filter(Boolean).join(' · ');
const barisPlg = (e, attr, kosong = 'Nomor untuk layanan ini belum ada') => `<button type="button" ${attr}>${logoPlg(e.jenis === 'hp' ? { hp: e.nomor } : { hp: e.x.hp, catatan: e.cat }, e.jenis === 'hp' ? '' : e.jenis)}<span><b>${esc(e.x.nama)}</b><small>${esc(e.nomor ? ketPlg(e) : kosong)}</small></span>${e.nomor ? `<i>${pisah4(e.nomor)}</i>` : ''}</button>`;
// daftar saran di bawah kolom. Enter memilih yang disorot, panah untuk pindah
function saranPlg(kolom, cari, pilih, setelah) {
  const el = document.createElement('div'); el.className = 'saran'; el.hidden = true; (setelah || kolom.closest('label')).after(el);
  let l = [], i = -1; const tutup = () => { l = []; el.hidden = true; el.innerHTML = ''; }, sorot = () => $$('button', el).forEach((b, n) => { b.classList.toggle('pas', n === i); if (n === i) b.scrollIntoView({ block: 'nearest' }); });
  const ambil = e => { tutup(); pilih(e); };
  kolom.addEventListener('input', () => { const h = cari(kolom.value); l = h.l; i = h.sorot && l.length ? 0 : -1; el.innerHTML = l.map((e, n) => barisPlg(e, `data-n="${n}" tabindex="-1"`, h.kosong)).join(''); el.hidden = !l.length; sorot(); });
  kolom.addEventListener('keydown', e => {
    if (!l.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + l.length) % l.length; sorot(); }
    else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); ambil(l[i]); } else if (e.key === 'Escape') { e.preventDefault(); tutup(); }
  });
  el.addEventListener('mousedown', e => e.preventDefault()); // fokus tetap di kolom sampai pilihannya diklik
  el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) ambil(l[+b.dataset.n]); });
  kolom.addEventListener('blur', tutup);
}
// isi kolom dari data pelanggan. Isian otomatis milik pilihan sebelumnya dibuang, ketikan kasir tidak
const isiAuto = (k, v) => { if (!k) return; if (v || (k.dataset.auto && k.value === k.dataset.auto)) k.value = v; k.dataset.auto = v; };
const bankPlg = (e, p, I) => !I.bank ? '' : e.jenis === 'bank' || e.jenis === 'ewallet' ? bankDari(e.cat || '', [...I.bank, ...I.pilih ? [] : BANK]) || (p.tipe === 'tarik' && e.jenis === 'ewallet' ? e.cat : '') : '';
// orang yang dipilih ikut dikirim, supaya nomor barunya masuk ke data orang itu dan tidak menjadi pelanggan baru
const plgForm = (f, r) => { if (f.dataset.plg && (r.penerima || '') === f.dataset.nama) r.plg = +f.dataset.plg; };
function saranForm(f, p, c = {}) {
  if (c.plg) { f.dataset.plg = c.plg; f.dataset.nama = c.penerima || ''; }
  const I = isianNomor(p), no = I.teks ? f.hp : f.tujuan, pilih = e => { // QRIS: tujuannya nama toko, jadi nomornya masuk ke kolom HP
    f.dataset.plg = e.x.id; f.dataset.nama = namaPlg(e.x); isiAuto(no, e.nomor); isiAuto(f.penerima, namaPlg(e.x)); isiAuto(f.bank, bankPlg(e, p, I)); if (!I.teks) isiAuto(f.hp, e.jenis === 'hp' || hpPlg(e.x) === e.nomor ? '' : hpPlg(e.x));
    f.dispatchEvent(new Event('input')); (!e.nomor ? no : [f.nominal, f.paket, f.bank].find(k => k?.required && !k.value) || $('button:not([type=button])', f)).focus();
  };
  if (f.penerima) saranPlg(f.penerima, v => ({ l: /[^\d\s]/.test(v) ? cariPlg(v, p) : [], sorot: !no.value }), pilih);
  saranPlg(no, v => { const l = cariPlg(v, p); return { l: l.length === 1 && l[0].nomor === rapiNomor(v) && f.penerima?.value ? [] : l.filter(e => e.nomor) }; }, pilih);
}
// pelanggan yang dipilih di kolom cari kasir, dijadikan isian awal untuk produk p
function isianPlg(e, p) {
  const l = nomorUntuk(e.x, p), n = l.find(y => y.nomor === e.nomor && y.jenis === e.jenis) || l.find(y => y.jenis === e.jenis) || l[0] || { x: e.x, jenis: '', nomor: '' }, h = hpPlg(e.x), I = isianNomor(p), c = I.teks ? { hp: n.nomor } : { tujuan: n.nomor };
  c.plg = e.x.id; if (namaPlg(e.x)) c.penerima = e.x.nama; if (I.hp && h && h !== n.nomor) c.hp = h; const b = bankPlg(n, p, I); if (b) c.bank = b;
  return c;
}
const rincian = i => [i.paket, i.bank, i.tujuan && pisah(i.tujuan), i.penerima && `a.n. ${i.penerima}`].filter(Boolean).join(' · ');
// barang nota lama dijadikan isi keranjang lagi. null bila produknya sudah tidak dijual atau stoknya habis
function ulangItem(i) {
  const p = S.produk.find(x => x.id === i.produk_id); if (!p || p.tipe !== i.tipe) return null;
  if (p.tipe === 'fisik') return p.stok > 0 ? { id: p.id, qty: Math.min(i.qty, p.stok) } : null;
  const c = { id: p.id, tujuan: i.tujuan }; for (const k of ['bank', 'penerima', 'hp']) if (i[k]) c[k] = i[k];
  if (p.tipe !== 'digital') { c.nominal = i.nominal; c.admin = p.tipe === 'jasa' ? i.harga - i.nominal : i.harga; if (i.potong) c.potong = true; if (p.kategori === 'tembak') c.paket = i.nama.startsWith(p.nama + ' ') ? i.nama.slice(p.nama.length + 1) : i.nama; }
  return c;
}
// admin nota lama tetap dipakai; bila tarifnya sudah berubah, kasir diingatkan
const tarifBeda = c => { const p = prod(c); return p.kategori !== 'tembak' && p.tarif?.length && c.nominal && ![adminUntuk(p, c.nominal), adminUntuk(p, c.nominal + c.admin)].includes(c.admin); };
function masukLagi(l) {
  let kurang = 0, beda = 0;
  for (const i of l) { const c = ulangItem(i), ada = c?.qty && S.cart.find(x => x.id === c.id); if (!c) kurang++; else if (ada) ada.qty = Math.min(ada.qty + c.qty, prod(c).stok); else { S.cart.push(c); if (tarifBeda(c)) beda++; } }
  simpanCart(); if (kurang) toast(`${kurang} produk tidak bisa diulang karena stoknya habis atau sudah dihapus.`, 1); else if (beda) toast('Biaya adminnya memakai tarif lama. Tekan Ubah bila perlu diganti.', 1); else toast('Masuk ke keranjang');
}
function muatUlang(e) { S.ulang = []; if (e?.x.id) api('GET', `/pelanggan/${e.x.id}/ulang`).then(l => { if (S.plg === e) { S.ulang = l.filter(ulangItem); if ($('#rak')) rak(); } }).catch(() => {}); }
const barisUlang = () => !S.ulang?.length ? '' : `<h2>Ulangi pembelian</h2><div class="saran">${S.ulang.map((i, n) => { const c = ulangItem(i); return c ? `<button type="button" data-aksi="ulangi" data-n="${n}">${logo(prod(c), i.tujuan)}<span><b>${esc(i.nama)}${i.nominal && i.kategori !== 'tembak' ? ' ' + ribu(i.nominal) : ''}</b><small>${esc([i.bank, i.tujuan && pisah(i.tujuan), c.qty > 1 && c.qty + ' buah', tglPendek(new Date(i.waktu + zona()).toISOString())].filter(Boolean).join(' · '))}</small></span><i>${rp(hargaItem(c))}</i></button>` : ''; }).join('')}</div>`;
// tembak paket: semua diisi manual. Total mengikuti modal + admin; bila total yang diketik, adminnya yang menyesuaikan
const KET_NAMA = 'placeholder="Ketik nama, nomornya muncul"';
function tanyaTembak(p, c, simpan) {
  const f = formulir(p.nama, `${isian('Nama pelanggan (opsional)', 'penerima', { nilai: c.penerima || '', attr: `maxlength="60" ${KET_NAMA}` })}${isian('Nomor HP', 'tujuan', { nilai: c.tujuan || '', attr: 'required maxlength="20" inputmode="tel" class="duit"' })}${isian('Jenis paket', 'paket', { nilai: c.paket || '', attr: 'required maxlength="60" placeholder="Contoh: XL 10 GB 30 hari"' })}
    <div class="dua">${isian('Modal', 'nominal', { uang: 1, nilai: c.nominal || '', attr: 'required' })}${isian('Admin', 'admin', { uang: 1, nilai: c.admin ?? (p.harga || '') })}</div>${isian('Total bayar', 'total', { uang: 1, nilai: c.nominal ? c.nominal + c.admin : '', attr: 'class="duit" required' })}<p class="info" id="ket" hidden></p>`,
    d => {
      const r = { id: p.id, tujuan: rapiNomor(d.tujuan), paket: d.paket.trim(), nominal: d.nominal, admin: d.total - d.nominal };
      if (d.penerima?.trim()) r.penerima = d.penerima.trim();
      if (!/^0\d{9,13}$/.test(r.tujuan)) throw new Error('Nomor HP tidak valid. Contoh: 081234567890');
      if (!r.paket) throw new Error('Isi jenis paketnya.'); if (!r.nominal) throw new Error('Isi modalnya.');
      if (r.admin < 0) throw new Error('Total bayar lebih kecil dari modal.');
      plgForm(f, r); simpan(r); simpanCart();
    }, { tombol: 'Masukkan keranjang' });
  $('.dk h2', dlg).insertAdjacentHTML('beforebegin', '<div class="dl"></div>');
  const akun = S.akun.find(a => a.id === p.akun_id)?.nama || 'Saldo', cek = e => {
    const m = angka(f.nominal.value), n = e?.target.name;
    if (n === 'total') f.admin.value = ribu(Math.max(0, angka(f.total.value) - m)); else if (n === 'nominal' || n === 'admin') f.total.value = m ? ribu(m + angka(f.admin.value)) : '';
    const t = angka(f.total.value), k = $('#ket', f); k.hidden = !m || !t; k.textContent = t < m ? 'Total bayar lebih kecil dari modal.' : `Pelanggan membayar ${rp(t)}. ${akun} berkurang ${rp(m)}.`;
    $('.dl', dlg).innerHTML = logo(p, f.tujuan.value);
  };
  f.addEventListener('input', cek); cek(); saranForm(f, p, c); (c.tujuan ? f.paket : f.tujuan).focus();
}
// modal tembak paket tidak boleh tampil di struk pelanggan
const adaTagihan = t => !t.potong || t.total > t.potong; // false: semua biayanya sudah dipotong dari uang tarik tunai
const bukaNominal = i => i.nominal && i.kategori !== 'tembak';
function tanyaItem(p, c, simpan) {
  if (p.kategori === 'tembak') return tanyaTembak(p, c, simpan);
  const I = isianNomor(p), label = I.label;
  const angkaSaja = (['pulsa', 'data', 'ewallet', 'pln'].includes(p.kategori) || I.rek) && p.tipe !== 'tarik' && !I.teks, bisaPotong = p.tipe === 'jasa' && ['ewallet', 'qris', 'jasa', 'bri'].includes(p.kategori) && !/pinjaman|tiket/i.test(p.nama), min = I.rek ? 6 : butuhPanjang(p), bebas = p.tipe === 'jasa' || p.tipe === 'tarik', akun = S.akun.find(a => a.id === p.akun_id)?.nama || 'rekening';
  const f = formulir(p.nama, `${bebas ? isian('Nominal', 'nominal', { uang: 1, nilai: c.bersih ? c.nominal + c.admin : c.nominal || '', attr: 'class="duit" required' }) + isian('Biaya admin', 'admin', { uang: 1, nilai: c.admin ?? p.harga }) : ''}${p.tipe === 'tarik' ? `<label class="cek"><input type="checkbox" name="potong" ${!c.nominal || c.potong ? 'checked' : ''}> Potong admin dari uang yang ditarik</label>` : bisaPotong ? `<label class="cek"><input type="checkbox" name="potong" ${!c.nominal || c.bersih ? 'checked' : ''}> Potong admin dari uang pelanggan</label>` : ''}
    ${isian(I.nama, 'penerima', { nilai: c.penerima || '', attr: `maxlength="60" ${KET_NAMA} ${I.wajibNama ? 'required' : ''}` })}${!I.bank ? '' : I.pilih ? isian('Bank tujuan', 'bank', { nilai: c.bank || (I.bank.length === 1 ? I.bank[0] : ''), attr: 'required', pilihan: [['', 'Pilih bank'], ...I.bank.map(b => [b, b])] }) : isian(I.namaBank || (I.bankOpsional ? 'Bank / e-wallet (opsional)' : 'Bank tujuan'), 'bank', { nilai: c.bank || '', attr: `list="lb" maxlength="40" ${I.bankOpsional ? '' : 'required'}` }) + `<datalist id="lb">${I.bank.map(b => `<option value="${b}">`).join('')}</datalist>`}
    ${isian(label, 'tujuan', { nilai: c.tujuan || '', attr: `${p.tipe === 'tarik' || I.teks ? '' : 'required'} maxlength="60" ${angkaSaja ? 'inputmode="tel" class="duit"' : ''}` })}
    ${I.hp ? isian('Nomor HP pelanggan (opsional)', 'hp', { tipe: 'tel', nilai: c.hp || '' }) : ''}<p class="info" id="ket" hidden></p>`,
    d => {
      const r = { id: p.id, tujuan: angkaSaja ? rapiNomor(d.tujuan) : d.tujuan.trim() };
      if (angkaSaja && !/^\d+$/.test(r.tujuan)) throw new Error('Nomor hanya boleh berisi angka.');
      if (angkaSaja && r.tujuan.length < min) throw new Error(`Nomor kurang panjang, minimal ${min} angka.`);
      for (const k of ['bank', 'penerima']) if (d[k]?.trim()) r[k] = d[k].trim();
      if (d.hp?.trim()) { r.hp = rapiNomor(d.hp); if (!/^0\d{8,14}$/.test(r.hp)) throw new Error('Nomor HP pelanggan tidak valid. Contoh: 081234567890'); }
      if (bebas) { r.nominal = d.nominal; r.admin = d.admin; if (!r.nominal) throw new Error('Isi nominalnya.'); if (d.potong && r.admin) { if (r.admin >= r.nominal) throw new Error(`Biaya admin melebihi uang ${p.tipe === 'tarik' ? 'yang ditarik' : 'pelanggan'}.`); if (p.tipe === 'tarik') r.potong = true; else { r.nominal -= r.admin; r.bersih = true; } } }
      plgForm(f, r); simpan(r); simpanCart();
    }, { tombol: 'Masukkan keranjang' });
  $('.dk h2', dlg).insertAdjacentHTML('beforebegin', '<div class="dl"></div>'); let lg = '';
  const cek = () => {
    const d = data(f), o = operator(d.tujuan), k = $('#ket', f); let t = '';
    if (['pulsa', 'data'].includes(p.kategori) && o && p.operator && o !== p.operator) t = `Nomor ini terbaca sebagai ${o}, sedangkan produknya ${p.operator}. Pastikan tidak salah.`;
    const luar = bebas && d.nominal && adminUntuk(p, d.nominal) === null ? ' Nominal ini di atas daftar tarif, jadi periksa biaya adminnya.' : '';
    if (p.tipe === 'tarik' && d.nominal) t = `Pelanggan mengirim ${rp(d.nominal)} ke ${akun}. ${d.potong ? `Serahkan tunai ${rp(Math.max(0, d.nominal - d.admin))}, sudah dipotong admin ${rp(d.admin)}` : `Kamu menyerahkan tunai ${rp(d.nominal)} dan menerima admin ${rp(d.admin)}`}.${luar}`;
    if (p.tipe === 'jasa' && d.nominal) { const isi = d.potong ? Math.max(0, d.nominal - d.admin) : d.nominal; t = d.potong ? `Pelanggan membayar ${rp(d.nominal)}, sudah termasuk admin ${rp(d.admin)}. ${isQris(p) ? `Bayar QRIS ${rp(isi)}` : p.kategori === 'ewallet' ? `Isi saldo ${rp(isi)} ke pelanggan` : `${I.rek ? 'Transfer' : 'Kirim'} ${rp(isi)} ke ${I.rek ? 'rekening' : 'nomor'} tujuan`}. ${akun} berkurang ${rp(isi)}.${luar}` : `Pelanggan membayar ${rp(d.nominal + d.admin)}. ${akun} berkurang ${rp(isi)}.${luar}`; }
    k.textContent = t; k.hidden = !t;
    const l = logo(p, d.tujuan); if (l !== lg) $('.dl', dlg).innerHTML = lg = l;
  };
  let manual = false;
  if (bebas) { f.admin.addEventListener('input', () => { manual = true; }); f.nominal.addEventListener('input', () => { if (manual) return; const n = angka(f.nominal.value), a = adminUntuk(p, n) ?? p.tarif.at(-1)[1]; f.admin.value = ribu(a); }); }
  f.addEventListener('input', cek); cek(); saranForm(f, p, c); (bebas ? f.nominal : f.tujuan).focus();
}

function bayar() {
  const sub = cartTotal(), akunNon = S.akun.filter(a => a.jenis !== 'kas' && a.jenis !== 'server'), P = { metode: S.metode }, serah = uangSerah(S.cart), cumaSerah = serah > 0 && !sub; if (cumaSerah) P.metode = 'tunai';
  kunci ||= crypto.randomUUID?.() || Date.now() + '-' + Math.random();
  buka('Pembayaran', `<form class="f"><div><span class="redup">${cumaSerah ? 'Serahkan tunai ke pelanggan' : 'Total'}</span><div class="angka-besar" id="tot"></div></div>
  ${cumaSerah ? '<p class="info">Admin sudah dipotong, jadi pelanggan tidak membayar lagi. Pastikan uang pelanggan sudah masuk sebelum menyerahkan tunai.</p>' : `${serah ? `<p class="info">Serahkan juga uang tarik tunai <b>${rp(serah)}</b> (sudah dipotong admin).</p>` : ''}<div class="cara" role="group" aria-label="Metode bayar">${tombolMetode(S.metode)}</div>`}
  <div id="cara" class="kisi" ${cumaSerah ? 'hidden' : ''}></div>
  <details ${cumaSerah ? 'hidden' : ''}><summary class="tebal">Diskon, pelanggan, catatan</summary><div class="kisi" style="padding-top:12px" id="tambahan">${isian('Diskon', 'diskon', { uang: 1 })}<div id="plgOps"></div>${isian('Catatan', 'catatan')}</div></details>
  <p class="salah" hidden></p><button class="btn bayar besar">Selesaikan transaksi</button></form>`);
  const f = $('form', dlg), plg = `<div class="dua" id="plg">${isian('Nama pelanggan', 'plgNama', { attr: 'placeholder="Ketik nama"' })}${isian('Nomor WhatsApp', 'plgHp', { tipe: 'tel' })}</div>`;
  $('#plgOps').innerHTML = `<div id="plgw">${plg}</div>`;
  saranPlg(f.plgNama, v => { const ada = new Set(), l = /[^\d\s]/.test(v) ? cariPlg(v, null, 99).map(e => ({ x: e.x, jenis: 'hp', nomor: hpPlg(e.x) })).filter(e => !ada.has(e.x.id) && ada.add(e.x.id)) : []; return { l: l.slice(0, 5), sorot: !f.plgHp.value, kosong: 'Belum ada nomor WhatsApp' }; },
    e => { f.plgNama.value = e.x.nama; isiAuto(f.plgHp, e.x.hp); P.plg = { id: e.x.id, nama: f.plgNama.value, hp: f.plgHp.value }; if (f.janji && !f.janji.value && e.x.utang > 0) f.janji.value = e.x.janji >= kini() ? e.x.janji : ''; }, $('#plg'));
  const total = () => Math.max(0, sub - angka(f.diskon.value));
  const hitung = () => {
    const t = total(); $('#tot').textContent = rp(cumaSerah ? serah : t); const h = $('#hasil'), u = angka(f.bayar?.value); if (!h) return;
    if (P.metode === 'tunai') { h.className = 'hasil' + (u < t ? ' kurang' : ''); h.innerHTML = `<span>${u < t ? 'Kurang' : 'Kembalian'}</span><b>${rp(Math.abs(u - t))}</b>`; }
    else { h.className = 'hasil kurang'; h.innerHTML = `<span>Dicatat sebagai utang</span><b>${rp(Math.max(0, t - u))}</b>`; }
  };
  const cara = () => {
    $$('[data-m]', f).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === P.metode)); const t = total(), c = $('#cara'), wadah = $('#plgw');
    if (P.metode !== 'utang') $('#plgOps').append(wadah);
    if (P.metode === 'tunai') {
      const pas = [...new Set([5e3, 1e4, 2e4, 5e4, 1e5].map(x => Math.ceil(t / x) * x))].filter(x => x > t).slice(0, 4);
      c.innerHTML = `${isian('Uang diterima', 'bayar', { uang: 1, attr: 'class="duit"' })}<div class="cepat"><button type="button" class="btn" data-u="${t}">Uang pas</button>${pas.map(x => `<button type="button" class="btn" data-u="${x}">${ribu(x)}</button>`).join('')}</div><div id="hasil"></div>`;
    } else if (P.metode === 'utang') { c.innerHTML = `<div id="slot"></div>${isian('Uang muka (opsional)', 'bayar', { uang: 1 })}${isian('Janji bayar (opsional)', 'janji', { tipe: 'date', attr: `min="${kini()}"` })}<div id="hasil"></div>`; $('#slot').append(wadah); }
    else {
      const ew = akunNon.find(a => a.jenis === (P.metode === 'qris' ? 'ewallet' : 'bank')) || akunNon[0];
      c.innerHTML = `${P.metode === 'qris' ? S.toko.qris ? `<img class="qr" src="${esc(S.toko.qris)}" alt="Kode QRIS toko">` : bos() ? '<p class="info">Gambar QRIS bisa dipasang di Pengaturan supaya tampil di sini.</p>' : '' : ''}${akunNon.length ? isian('Uang masuk ke', 'akun_id', { pilihan: akunNon.map(a => [a.id, a.nama]), nilai: ew.id }) : '<p class="info">Belum ada rekening atau e-wallet. Tambahkan di menu Saldo.</p>'}<p class="kecil redup">Pastikan uang ${rp(t)} sudah masuk sebelum menyelesaikan.</p>${P.metode === 'transfer' && S.toko.rekening ? `<details><summary class="tebal">Lihat nomor rekening toko</summary>${daftarRek()}</details>` : ''}`;
    }
    hitung(); if (P.metode === 'tunai') f.bayar.focus(); else if (P.metode === 'utang') f.plgNama.focus();
  };
  f.addEventListener('click', e => { const m = e.target.closest('[data-m]'), u = e.target.closest('[data-u]'); if (m) { P.metode = m.dataset.m; cara(); } if (u) { f.bayar.value = ribu(+u.dataset.u); hitung(); } });
  f.addEventListener('input', e => {
    if (e.target.name === 'diskon') { const m = $('[data-u]', f); if (m) { m.dataset.u = total(); } } hitung();
  });
  cara();
  pasang(f, async d => {
    const e = P.plg, isi = { kunci, metode: P.metode, bayar: d.bayar, akun_id: d.akun_id, diskon: d.diskon, catatan: d.catatan, janji: d.janji, pelanggan: d.plgNama?.trim() ? { nama: d.plgNama, hp: d.plgHp } : null, item: S.cart };
    if (e && e.nama === d.plgNama && e.hp === d.plgHp) isi.pelanggan_id = e.id;
    let t; try { t = await api('POST', '/trx', isi, { batas: 15000 }); } catch (x) { if (OWNER || !(x instanceof Putus)) throw x; t = catatLuring(isi); }
    S.cart = []; S.metode = 'tunai'; notaBuka = false; simpanCart(); selesai(t);
    if (!t.luring) muatData().then(() => { if ($('#rak')) rak(); }).catch(() => {});
    return false;
  });
}
function selesai(t) {
  const isiSn = t.luring ? [] : t.item.filter(i => i.tipe === 'digital' || i.tipe === 'jasa');
  const serah = uangSerah(t.item), kotak = serah ? `<div class="hasil"><span>Serahkan tunai</span><b class="angka-besar">${rp(serah)}</b></div>` : '';
  buka('Transaksi tersimpan', `${t.luring ? '<p class="info">Internet mati, jadi transaksi ini disimpan di perangkat ini dulu. Nanti terkirim sendiri saat tersambung.</p>' : ''}${kotak}${serah && t.total === t.potong ? '' : `<div class="hasil"><span>${t.metode === 'tunai' ? 'Kembalian' : t.metode === 'utang' ? 'Utang' : 'Dibayar ' + METODE[t.metode]}</span><b class="angka-besar">${rp(t.metode === 'tunai' ? t.kembali : t.metode === 'utang' ? t.utang : t.total - t.potong)}</b></div>`}
  ${t.pelanggan_baru ? `<p class="kecil redup">${t.pelanggan_baru > 1 ? t.pelanggan_baru + ' nomor' : 'Nomor'} baru tersimpan di menu Pelanggan.</p>` : ''}${isiSn.length ? `<p class="kecil redup">Kirim produk digital lewat aplikasi server pulsa, lalu catat SN atau token di sini supaya ikut tercetak di struk.</p>${kolomSn(isiSn)}` : ''}
  <div class="dua"><button class="btn besar" data-aksi="cetak" data-id="${t.id}">Cetak struk</button><button class="btn besar" data-aksi="wa" data-id="${t.id}">Kirim WhatsApp</button></div><button class="btn utama besar" data-aksi="tutupDlg">Transaksi baru</button>`, { tutup: () => { if ($('#q') && matchMedia('(min-width:861px)').matches) $('#q').focus(); } });
}
const kolomSn = l => l.map(i => `<label class="isian">${i.kategori === 'pln' ? 'Token' : 'SN / ref'} ${esc(i.nama)}, ${esc(pisah(i.tujuan))}<input data-sn="${i.id}" value="${esc(i.sn)}" maxlength="80" autocomplete="off"></label>`).join('');
const simpanSn = () => Promise.all($$('[data-sn]', dlg).filter(i => i.value !== i.defaultValue).map(async i => { await api('PUT', `/item/${i.dataset.sn}/sn`, { sn: i.value }); i.defaultValue = i.value; }));
dlg.addEventListener('change', e => { if (e.target.dataset?.sn) simpanSn().then(() => toast('SN tersimpan')).catch(x => toast(x.message, 1)); });

// ---------- printer struk Bluetooth (ESC/POS lewat Web Bluetooth) ----------
// Pilihan printer disimpan per perangkat: 'bt' = printer Bluetooth, 'sistem' = menu cetak browser.
const PRN = { get cara() { try { return localStorage.getItem('nd_printer') || ''; } catch { return ''; } }, set cara(v) { try { localStorage.setItem('nd_printer', v); } catch {} }, alat: null, jalur: null, pernah: false, sibuk: false, catat: [] };
const LAYANAN = ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb', '0000ae30-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '6e400001-b5a3-f393-e0a9-e50e24dcca9e'];
const batasWaktu = (j, ms, pesan) => { let w; return Promise.race([j, new Promise((_, x) => { w = setTimeout(() => x(new Error(pesan)), ms); })]).finally(() => clearTimeout(w)); };
// jalur tulis yang biasa dipakai tiap layanan di atas, untuk browser yang tidak melaporkan sifat jalurnya
const TULIS = ['00002af1-0000-1000-8000-00805f9b34fb', '0000ff02-0000-1000-8000-00805f9b34fb', '0000ffe1-0000-1000-8000-00805f9b34fb', '0000fff2-0000-1000-8000-00805f9b34fb', '0000ae01-0000-1000-8000-00805f9b34fb', '49535343-8841-43f4-a8d4-ecbe34729bb3', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f', '6e400002-b5a3-f393-e0a9-e50e24dcca9e'];
// browser Bluetooth di iPhone bisa menulis UUID dengan huruf besar atau bentuk pendek ("18F0")
const uuid = v => { const x = String(v ?? '').toLowerCase().replace(/^0x/, ''); return /^[0-9a-f]{4}$/.test(x) ? `0000${x}-0000-1000-8000-00805f9b34fb` : /^[0-9a-f]{8}$/.test(x) ? `${x}-0000-1000-8000-00805f9b34fb` : x; };
const namaPrinter = n => /print|rpp|rp\d|pos|mtp|mpt|pt-?\d|xp-|thermal|58|80/i.test(n || '');
async function cariJalur(g, nama, catat) {
  const calon = [], periksa = async (l, id) => {
    const u = uuid(l.uuid) || id, n = LAYANAN.indexOf(u); let isi = [];
    try { isi = await batasWaktu(l.getCharacteristics(), 5000, 'lama'); } catch (e) { catat.push(`${u.slice(0, 8)} gagal ${e.name}`); return; }
    for (const c of isi) {
      const p = c.properties || {}, v = uuid(c.uuid), bisa = p.write || p.writeWithoutResponse, kenal = n >= 0 && v === TULIS[n]; catat.push(`${u.slice(0, 8)}/${v.slice(0, 8)} ${p.write ? 'W' : ''}${p.writeWithoutResponse ? 'N' : ''}`);
      if (n >= 0 && (bisa || kenal)) calon.push([n * 2 + (kenal ? 0 : 1), c]);
      // layanan tak dikenal hanya dipakai bila nama alatnya memang printer, supaya struk tidak terkirim ke alat lain
      else if (n < 0 && bisa && namaPrinter(nama) && !/^000018/.test(u)) calon.push([100, c]);
    }
  }, terbaik = () => calon.sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise(r => setTimeout(r, 700)); // sebagian printer baru siap sesaat setelah tersambung
    let l = []; try { l = await batasWaktu(g.getPrimaryServices(), 5000, 'lama'); } catch (e) { catat.push(`daftar gagal ${e.name}`); }
    for (const x of l) await periksa(x, '');
    if (terbaik()) return terbaik();
  }
  for (const id of LAYANAN) { // minta satu per satu bila browser tidak mau memberi daftar lengkap
    let l; try { l = await batasWaktu(g.getPrimaryService(id), 1500, 'lama'); } catch { continue; }
    if (l) await periksa(l, id); if (terbaik()) return terbaik();
  }
  return null;
}
const jeda = ms => new Promise(r => setTimeout(r, ms));
const catatPrn = t => { PRN.catat.push(t); if (PRN.catat.length > 25) PRN.catat.shift(); };
async function pilihAlat() {
  try { return await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: LAYANAN }); } catch (e) {
    catatPrn(`pilih alat: ${e.name} ${e.message}`);
    throw Object.assign(new Error(e.name === 'NotFoundError' ? 'Printer belum dipilih. Nyalakan printer dan Bluetooth, lalu tekan Cetak struk lagi.' : 'Bluetooth tidak bisa dibuka. Nyalakan Bluetooth, izinkan browser memakainya, lalu coba lagi.'), { ringan: e.name === 'NotFoundError' });
  }
}
// sambungan lama ditutup dulu, karena di iPhone bisa terlihat tersambung padahal sudah putus
async function bukaAlat() {
  for (let i = 0; i < 2; i++) {
    if (i || PRN.pernah) { try { PRN.alat.gatt.disconnect(); } catch {} await jeda(400); }
    try { const g = await batasWaktu(PRN.alat.gatt.connect(), i ? 8000 : 6000, 'terlalu lama'); PRN.pernah = true; return g || PRN.alat.gatt; } catch (e) { catatPrn(`sambung ${i + 1}: ${e.name} ${e.message}`); }
  }
  return null;
}
async function sambungPrinter() {
  if (PRN.jalur && PRN.alat && PRN.alat.gatt.connected !== false) return PRN.jalur;
  PRN.jalur = null; const lama = !!PRN.alat; let g;
  if (lama) { toast('Menyambungkan ke printer…'); g = await bukaAlat(); if (!g) lepasPrinter(); }
  if (!g) { PRN.alat = await pilihAlat(); toast('Menyambungkan ke printer…'); g = await bukaAlat(); }
  if (!g) { lepasPrinter(); throw new Error('Printer tidak tersambung. Pastikan printer menyala, dekat, dan tidak sedang dipakai HP lain, lalu coba lagi.'); }
  const alat = PRN.alat, nama = alat.name || 'Tanpa nama', catat = [];
  if (!alat.dipantau) { alat.dipantau = true; alat.addEventListener?.('gattserverdisconnected', () => { if (PRN.alat === alat) { PRN.jalur = null; catatPrn('printer memutus sambungan'); } }); }
  PRN.jalur = await cariJalur(g, nama, catat);
  if (!PRN.jalur) { lepasPrinter(); alatAsing(nama, catat); throw Object.assign(new Error('Jalur cetak tidak ditemukan di alat ini.'), { ringan: true }); }
  return PRN.jalur;
}
// jendela galat tetap terbuka supaya sebabnya terbaca, dengan tombol untuk mencoba lagi
async function jagaCetak(kerja, tombol) {
  PRN.catat = [];
  try { await kerja(); } catch (e) {
    if (!e.ringan) {
      const t = `${e.message}\n${PRN.catat.join('\n')}\n${navigator.userAgent}`;
      buka('Struk belum tercetak', `<p>${esc(e.message)}</p>${tombol}<details><summary class="tebal">Keterangan untuk pembuat aplikasi</summary><pre class="kecil" style="white-space:pre-wrap;overflow-wrap:anywhere;background:var(--latar);border-radius:10px;padding:10px 12px">${esc(t)}</pre><button class="btn besar" data-aksi="salin" data-t="${esc(t)}">Salin keterangan</button></details>`);
    }
    throw e;
  }
}
function alatAsing(nama, catat) {
  const t = `Alat: ${nama}\n${[...new Set(catat)].join('\n') || 'Tidak ada layanan yang terbaca'}\n${navigator.userAgent}`;
  buka('Printer belum bisa dipakai', `<p><b>${esc(nama)}</b> tersambung, tetapi jalur cetaknya tidak ditemukan.</p><ol class="langkah"><li>Pastikan yang dipilih memang printernya.</li><li>Matikan printer, nyalakan lagi, lalu coba sekali lagi.</li><li>Kalau tetap gagal, kirim tangkapan layar halaman ini ke pembuat aplikasi.</li></ol><pre class="kecil" style="white-space:pre-wrap;overflow-wrap:anywhere;background:var(--latar,#F3F6F4);border-radius:10px;padding:10px 12px">${esc(t)}</pre><button class="btn besar" data-aksi="salin" data-t="${esc(t)}">Salin keterangan</button>`);
}
function lepasPrinter() { try { PRN.alat?.gatt.disconnect(); } catch {} PRN.alat = PRN.jalur = null; PRN.pernah = false; }
async function kirimPrinter(isi) {
  if (PRN.sibuk) throw Object.assign(new Error('Struk sebelumnya masih dicetak. Tunggu sebentar.'), { ringan: true });
  PRN.sibuk = true;
  try {
    for (let ulang = 0; ; ulang++) {
      const c = await sambungPrinter(), p = c.properties || {}; let i = 0;
      const dgn = ['writeValueWithResponse', 'writeValue'], tanpa = ['writeValueWithoutResponse', 'writeValue'];
      // cara kirim yang dilaporkan printer dicoba dulu; bila potongan pertama ditolak, pakai cara lain
      const cara = [...new Set(p.write || !p.writeWithoutResponse ? [...dgn, ...tanpa] : [...tanpa, ...dgn])].filter(m => typeof c[m] === 'function');
      try { // potongan 20 byte: batas aman untuk printer Bluetooth kecil
        for (; i < isi.length; i += 20) {
          const b = isi.slice(i, i + 20);
          for (;;) try { await batasWaktu(c[cara[0]](b), 5000, 'terlalu lama'); break; } catch (e) { catatPrn(`kirim ${i}/${isi.length} ${cara[0]}: ${e.name} ${e.message}`); if (i || cara.length < 2 || e.message === 'terlalu lama') throw e; cara.shift(); }
          if (cara[0] !== 'writeValueWithResponse') await jeda(20);
        }
        return;
      } catch {
        PRN.jalur = null; // belum ada yang tercetak: sambungkan ulang ke printer yang sama, lalu kirim dari awal sekali lagi
        if (!i && !ulang) continue;
        lepasPrinter(); throw new Error('Sambungan ke printer terputus. Struk mungkin tidak lengkap, coba cetak lagi.');
      }
    }
  } finally { PRN.sibuk = false; }
}
// isi struk dalam perintah ESC/POS; lebar 32 huruf (58 mm) atau 48 huruf (80 mm)
function strukEsc(t, s) {
  const L = +s.kertas === 80 ? 48 : 32, b = [], polos = v => String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, ' ').replace(/[^\x20-\x7e]/g, '');
  const cmd = (...x) => b.push(...x), lipat = (v, n = L) => { const o = []; let a = ''; for (let k of polos(v).trim().split(' ')) { while (k.length > n) { if (a) { o.push(a); a = ''; } o.push(k.slice(0, n)); k = k.slice(n); } if (!a) a = k; else if ((a + ' ' + k).length <= n) a += ' ' + k; else { o.push(a); a = k; } } if (a) o.push(a); return o; };
  const tulis = (v, n) => lipat(v, n).forEach(x => cmd(...[...x].map(c => c.charCodeAt(0)), 10)), garis = () => tulis('-'.repeat(L)), tebal = v => cmd(27, 69, v ? 1 : 0), tengah = v => cmd(27, 97, v ? 1 : 0), besar = v => cmd(29, 33, v ? 17 : 0);
  const r = (a, c) => { a = polos(a).trim(); c = polos(c).trim(); if (a.length + c.length < L) cmd(...[...(a + ' '.repeat(L - a.length - c.length) + c)].map(x => x.charCodeAt(0)), 10); else { tulis(a); lipat(c).forEach(x => cmd(...[...x.padStart(L)].map(y => y.charCodeAt(0)), 10)); } };
  cmd(27, 64); tengah(1); tebal(1); besar(1); tulis(s.nama, L / 2); besar(0); tebal(0); if (s.alamat) tulis(s.alamat); if (s.hp) tulis(s.hp); tengah(0); garis();
  tulis(t.no); tulis(waktu(t.waktu, 1)); r('Kasir', t.kasir); if (t.pelanggan) r('Pelanggan', t.pelanggan); if (t.status === 'batal') { tengah(1); tebal(1); tulis('DIBATALKAN'); tebal(0); tengah(0); } garis();
  for (const i of t.item) {
    tebal(1); tulis(i.nama); tebal(0);
    if (bukaNominal(i)) { if (i.bank || i.tujuan) tulis([i.bank, i.tujuan].filter(Boolean).join(' ')); if (i.penerima) tulis('a.n. ' + i.penerima); r('Nominal', ribu(i.nominal)); r(i.potong ? 'Admin dipotong' : 'Admin', ribu(i.tipe === 'jasa' ? i.harga - i.nominal : i.harga)); if (i.potong) { tebal(1); r('Uang diterima', ribu(i.nominal - i.potong)); tebal(0); } }
    if (i.tipe !== 'tarik') r(bukaNominal(i) ? 'Jumlah' : i.tujuan || `${i.qty} x ${ribu(i.harga)}`, ribu(i.harga * i.qty));
    if (i.sn) { const pln = i.kategori === 'pln'; tulis(pln ? 'Token:' : 'SN:'); tebal(1); tulis(pln ? i.sn.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ') || i.sn : i.sn); tebal(0); }
  }
  if (adaTagihan(t)) {
    garis(); if (t.diskon) r('Diskon', '-' + ribu(t.diskon)); tebal(1); r('TOTAL', rp(t.total - t.potong)); tebal(0);
    r(t.metode === 'utang' ? 'Uang muka' : METODE[t.metode], ribu(t.bayar - t.potong)); if (t.metode === 'tunai') r('Kembali', ribu(t.kembali));
  }
  if (t.utang) r('Sisa utang', ribu(t.utang));
  garis(); tengah(1); if (s.kaki) tulis(s.kaki); tengah(0); cmd(27, 100, 4);
  return new Uint8Array(b);
}
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function bantuanBt() {
  const alamat = location.origin + (OWNER ? '/owner' : '/kasir');
  buka('Printer Bluetooth', iPhone ? `<p>Safari dan Chrome di iPhone tidak bisa tersambung ke printer Bluetooth. Pakai aplikasi gratis <b>Bluefy</b>:</p><ol class="langkah"><li>Pasang Bluefy dari App Store.</li><li>Buka <b>${esc(alamat)}</b> di dalam Bluefy, lalu masuk.</li><li>Nyalakan printer, lalu tekan Cetak struk.</li></ol>
  <a class="btn utama besar" href="https://apps.apple.com/id/app/bluefy/id1492822055" target="_blank" rel="noopener">Buka Bluefy di App Store</a><button class="btn besar" data-aksi="salin" data-t="${esc(alamat)}">Salin alamat kasir</button>`
    : `<p>Browser ini tidak bisa tersambung ke printer Bluetooth. Buka <b>${esc(alamat)}</b> memakai <b>Google Chrome</b>, lalu tekan Cetak struk lagi.</p><button class="btn utama besar" data-aksi="salin" data-t="${esc(alamat)}">Salin alamat kasir</button>`);
}
const pilihPrinter = (id = '') => buka('Cetak pakai apa?', `<p class="redup">Pilihan ini diingat di perangkat ini. Bisa diganti di Pengaturan.</p><button class="btn utama besar" data-aksi="pakaiPrinter" data-m="bt" data-id="${id}">Printer Bluetooth</button><button class="btn besar" data-aksi="pakaiPrinter" data-m="sistem" data-id="${id}">Menu cetak HP / laptop</button>`);
async function cetak(id) {
  if (PRN.cara !== 'bt' || !navigator.bluetooth) { await simpanSn(); return !PRN.cara ? pilihPrinter(id) : PRN.cara === 'sistem' ? cetakSistem(id) : bantuanBt(); }
  await jagaCetak(async () => {
    const siap = sambungPrinter(); siap.catch(() => {}); // paling awal, karena browser hanya mengizinkan pilihan printer sesaat setelah tombol ditekan
    await simpanSn(); const [t] = await Promise.all([ambilTrx(id), siap]);
    await kirimPrinter(strukEsc(t, S.toko)); toast('Struk dicetak');
  }, `<button class="btn utama besar" data-aksi="cetak" data-id="${id}">Coba lagi</button>`);
}
async function tesCetak() {
  if (PRN.cara !== 'bt') return PRN.cara ? toast('Tes cetak hanya untuk printer Bluetooth.', 1) : pilihPrinter();
  if (!navigator.bluetooth) return bantuanBt();
  await jagaCetak(async () => { await kirimPrinter(strukEsc({ no: 'TES CETAK', waktu: Date.now(), kasir: S.user.nama, status: 'selesai', metode: 'tunai', total: 12000, bayar: 20000, kembali: 8000, item: [{ nama: 'Contoh Pulsa', tujuan: '081234567890', nominal: 10000, harga: 12000, qty: 1, tipe: 'jasa', kategori: 'pulsa', potong: 0 }], potong: 0 }, S.toko)); toast('Tes cetak terkirim'); }, '<button class="btn utama besar" data-aksi="tesCetak">Coba lagi</button>');
}
const kotakPrinter = () => `<section class="kotak"><h2>Printer di perangkat ini</h2><p class="kecil redup" style="margin:6px 0 12px">${PRN.cara === 'bt' ? 'Memakai printer Bluetooth.' : PRN.cara ? 'Memakai menu cetak perangkat.' : 'Belum dipilih.'}</p><div class="dua"><button class="btn" data-aksi="gantiPrinter">Ganti printer</button><button class="btn" data-aksi="tesCetak">Tes cetak</button></div></section>`;

// ---------- struk ----------
async function cetakSistem(id) {
  await simpanSn(); const t = await ambilTrx(id), s = S.toko, c = $('#cetak'), r = (a, b) => `<div class="r"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;
  c.innerHTML = `<div class="t"><div class="nm">${esc(s.nama)}</div>${s.alamat ? `<div>${esc(s.alamat)}</div>` : ''}${s.hp ? `<div>${esc(s.hp)}</div>` : ''}</div><hr><div>${t.no}</div><div>${waktu(t.waktu, 1)}</div>${r('Kasir', t.kasir)}${t.pelanggan ? r('Pelanggan', t.pelanggan) : ''}${t.status === 'batal' ? '<div class="t"><b>DIBATALKAN</b></div>' : ''}<hr>
  ${t.item.map(i => `<div><b>${esc(i.nama)}</b></div>${bukaNominal(i) ? (i.bank || i.tujuan ? `<div>${esc([i.bank, i.tujuan].filter(Boolean).join(' '))}</div>` : '') + (i.penerima ? `<div>a.n. ${esc(i.penerima)}</div>` : '') + r('Nominal', ribu(i.nominal)) + r(i.potong ? 'Admin dipotong' : 'Admin', ribu(i.tipe === 'jasa' ? i.harga - i.nominal : i.harga)) + (i.potong ? r('Uang diterima', ribu(i.nominal - i.potong)) : '') : ''}${i.tipe === 'tarik' ? '' : r(bukaNominal(i) ? 'Jumlah' : i.tujuan || `${i.qty} x ${ribu(i.harga)}`, ribu(i.harga * i.qty))}${i.sn ? `<div>${i.kategori === 'pln' ? 'Token' : 'SN'}:</div><div class="sn">${esc(i.kategori === 'pln' ? i.sn.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ') || i.sn : i.sn)}</div>` : ''}`).join('')}
  ${adaTagihan(t) ? `<hr>${t.diskon ? r('Diskon', '-' + ribu(t.diskon)) : ''}<div class="r"><b>TOTAL</b><b>${rp(t.total - t.potong)}</b></div>${r(t.metode === 'utang' ? 'Uang muka' : METODE[t.metode], ribu(t.bayar - t.potong))}${t.metode === 'tunai' ? r('Kembali', ribu(t.kembali)) : ''}` : ''}${t.utang ? r('Sisa utang', ribu(t.utang)) : ''}<hr><div class="t">${esc(s.kaki)}</div>`;
  const lebar = +s.kertas === 80 ? 80 : 58; c.style.width = lebar - 6 + 'mm'; c.className = 'ukur'; await document.fonts?.ready;
  const tinggi = Math.ceil(c.offsetHeight / 96 * 25.4) + 6; c.className = '';
  let g = $('#hal-cetak'); if (!g) { g = document.createElement('style'); g.id = 'hal-cetak'; document.head.append(g); } g.textContent = `@page{size:${lebar}mm ${Math.max(tinggi, lebar + 1)}mm;margin:0 2mm}`;
  window.print();
}
async function kirimWa(id) {
  const jendela = window.open('', '_blank'); // dibuka dulu supaya tidak diblokir browser
  try {
    await simpanSn(); const t = await ambilTrx(id), s = S.toko;
    const isi = [`*${s.nama}*`, `${t.no} | ${waktu(t.waktu, 1)}`, '', ...t.item.flatMap(i => [i.potong ? `${i.nama}: ${rp(i.nominal)}\nAdmin dipotong: ${rp(i.potong)}\n*Uang diterima: ${rp(i.nominal - i.potong)}*` : `${i.nama}${i.qty > 1 ? ' x' + i.qty : ''}: ${rp(i.harga * i.qty)}`, rincian(i) && `Tujuan: ${rincian(i)}`, i.sn && `${i.kategori === 'pln' ? 'Token' : 'SN'}: *${i.sn}*`].filter(Boolean)), '', t.diskon ? `Diskon: ${rp(t.diskon)}` : '', ...(adaTagihan(t) ? [`*Total: ${rp(t.total - t.potong)}*`, t.utang ? `Sisa utang: ${rp(t.utang)}` : `Dibayar: ${METODE[t.metode]}`] : []), '', s.kaki].filter((x, i, a) => x || a[i - 1]).join('\n');
    const hp = t.pelanggan_hp || t.item.find(i => i.hp)?.hp || t.item.find(i => ['pulsa', 'data', 'tembak', 'ewallet'].includes(i.kategori) && /^08\d{8,}$/.test(i.tujuan))?.tujuan || '';
    bukaWa(hp, isi, jendela);
  } catch (e) { jendela?.close(); throw e; }
}
const bukaWa = (hp, isi, j) => { const u = `https://wa.me/${hp ? waNomor(hp) : ''}?text=${encodeURIComponent(isi)}`; if (j) { j.opener = null; j.location = u; } else window.open(u, '_blank', 'noopener'); };

// ---------- riwayat ----------
const pakaiRentang = (st, muat) => ({
  html: `<select data-r aria-label="Rentang waktu">${[['hari', 'Hari ini'], ['kemarin', 'Kemarin'], ['7', '7 hari terakhir'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['x', 'Pilih tanggal']].map(([v, t]) => `<option value="${v}" ${v === st.r ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="baris" data-x ${st.r === 'x' ? '' : 'hidden'}><input type="date" data-dari aria-label="Dari tanggal" value="${st.dari}"><input type="date" data-sampai aria-label="Sampai tanggal" value="${st.sampai}"></span>`,
  pasang(el) {
    $('[data-r]', el).onchange = e => { st.r = e.target.value; $('[data-x]', el).hidden = st.r !== 'x'; hitungRentang(st); $('[data-dari]', el).value = st.dari; $('[data-sampai]', el).value = st.sampai; muat(); };
    $$('[data-dari],[data-sampai]', el).forEach(i => i.onchange = () => { st.dari = $('[data-dari]', el).value; st.sampai = $('[data-sampai]', el).value; if (st.dari && st.sampai) muat(); });
  },
});
function hitungRentang(s) {
  const k = kini(), b = k.slice(0, 8) + '01', akhirLalu = new Date(Date.parse(b) - 86400e3).toISOString().slice(0, 10);
  const p = { hari: [k, k], kemarin: [kini(-1), kini(-1)], 7: [kini(-6), k], bulan: [b, k], lalu: [akhirLalu.slice(0, 8) + '01', akhirLalu] }[s.r]; if (p) [s.dari, s.sampai] = p; return s;
}
const RW = { r: 'hari', q: '' }, LP = { r: 'hari' }, PK = { r: 'bulan' }, KR = { r: 'hari' };
HAL.riwayat = async el => {
  hitungRentang(RW); const muat = async () => {
    const d = await api('GET', `/trx?dari=${RW.dari}&sampai=${RW.sampai}&q=${encodeURIComponent(RW.q)}`), w = $('#rw'); if (!w) return;
    w.innerHTML = d.data.length ? `<p class="redup" style="margin-bottom:8px">${d.jumlah} transaksi, total ${rp(d.total)}${d.jumlah > 300 ? '. Menampilkan 300 terbaru.' : ''}</p><table class="tumpuk"><thead><tr><th>Waktu</th><th>Isi</th><th>Kasir</th><th>Bayar</th><th class="kanan">Total</th></tr></thead><tbody>${d.data.map(t => `<tr data-aksi="trx" data-id="${t.id}" tabindex="0" class="${t.status}"><td class="penuh"><b>${waktu(t.waktu)}</b><div class="kecil redup">${t.no}</div></td><td class="penuh">${esc(t.isi)}${t.pelanggan ? `<div class="kecil redup">${esc(t.pelanggan)}</div>` : ''}</td><td class="redup pc">${esc(t.kasir)}</td><td>${t.status === 'batal' ? '<span class="lencana m">Batal</span>' : `<span class="lencana ${t.metode === 'utang' ? 'k' : ''}">${METODE[t.metode]}</span>`}</td><td class="kanan tebal total">${rp(t.total)}</td></tr>`).join('')}</tbody></table>` : `<p class="kosong">${RW.q ? 'Tidak ada transaksi yang cocok.' : 'Belum ada transaksi di rentang ini.'}</p>`;
  }, aman = () => muat().catch(e => toast(e.message, 1)), rg = pakaiRentang(RW, aman);
  el.innerHTML = hal('Riwayat transaksi', `<input type="search" id="cr" placeholder="Cari nomor, produk, SN" aria-label="Cari transaksi" value="${esc(RW.q)}">${rg.html}`, '<div class="kotak" id="rw"><p class="kosong">Memuat…</p></div>');
  rg.pasang(el); let j; $('#cr').oninput = e => { RW.q = e.target.value; clearTimeout(j); j = setTimeout(aman, 300); }; await muat();
};
async function rinciTrx(id) {
  const t = await api('GET', '/trx/' + id), r = (a, b) => `<div><span class="redup">${a}</span><span>${b}</span></div>`;
  buka(t.no, `${t.status === 'batal' ? `<p class="salah">Dibatalkan ${waktu(t.batal_waktu)}: ${esc(t.batal_alasan)}</p>` : ''}
  <div class="rinci">${r('Waktu', waktu(t.waktu, 1))}${r('Kasir', esc(t.kasir))}${t.pelanggan ? r('Pelanggan', esc(t.pelanggan)) : ''}${t.catatan ? r('Catatan', esc(t.catatan)) : ''}</div>
  <div>${t.item.map(i => `<div class="brg"><div><b>${esc(i.nama)}</b>${i.qty > 1 ? ` x${i.qty}` : ''}${rincian(i) ? `<div class="tuj">${esc(rincian(i))}</div>` : ''}${i.hp ? `<div class="kecil redup">HP pelanggan ${esc(pisah(i.hp))}</div>` : ''}${i.nominal ? `<div class="kecil redup">${i.kategori === 'tembak' ? `Modal ${rp(i.nominal)}, admin ${rp(i.harga - i.nominal)}` : `Nominal ${rp(i.nominal)}${i.potong ? `, admin dipotong, diserahkan ${rp(i.nominal - i.potong)}` : ''}`}</div>` : ''}</div><b>${rp(i.harga * i.qty)}</b></div>`).join('')}</div>
  <div class="rinci">${t.diskon ? r('Diskon', '−' + rp(t.diskon)) : ''}${r('Total', `<b>${rp(t.total)}</b>`)}${r(t.metode === 'utang' ? 'Uang muka' : METODE[t.metode] + (t.metode === 'tunai' ? '' : ' ke ' + esc(t.akun)), rp(t.bayar))}${t.kembali ? r('Kembalian', rp(t.kembali)) : ''}${t.utang ? r('Utang', rp(t.utang)) : ''}${bos() ? r('Laba', `<b class="${t.laba < 0 ? 'min' : 'plus'}">${rp(t.laba)}</b>`) : ''}</div>
  ${t.status === 'selesai' ? kolomSn(t.item.filter(i => i.tipe === 'digital' || i.tipe === 'jasa')) : ''}
  <div class="dua"><button class="btn" data-aksi="cetak" data-id="${t.id}">Cetak struk</button><button class="btn" data-aksi="wa" data-id="${t.id}">Kirim WhatsApp</button></div>${!OWNER && t.status === 'selesai' ? `<button class="btn" data-aksi="ulangTrx" data-id="${t.id}">Ulangi transaksi</button>` : ''}${bos() && t.status === 'selesai' ? `<button class="btn bahaya" data-aksi="batal" data-id="${t.id}" data-no="${t.no}">Batalkan transaksi</button>` : ''}`);
}

// ---------- produk ----------
const PR = { q: '', kat: '' };
const lencanaStok = p => `<span class="lencana ${p.stok <= p.stok_min ? 'm' : ''}">${p.stok < 1 ? 'Habis' : 'Stok ' + p.stok}</span>`;
const tombolKelola = (aksi, teks, p) => `<button class="tmb" data-aksi="${aksi}" data-id="${p.id}" aria-label="${teks} ${esc(p.nama)}">${teks}</button>`;
HAL.produk = async el => {
  S.produk = await api('GET', '/produk');
  el.innerHTML = hal('Produk & stok', `<input type="search" id="cp" placeholder="Cari produk" aria-label="Cari produk" value="${esc(PR.q)}"><select id="kp" aria-label="Kategori"><option value="">Semua kategori</option><option value="_tipis">Stok menipis</option>${Object.entries(KAT).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><button class="btn utama" data-aksi="produkBaru">Tambah produk</button>`, '<div id="lp"></div>');
  $('#kp').value = PR.kat;
  const g = () => {
    const d = S.produk.filter(p => (!PR.kat || (PR.kat === '_tipis' ? p.tipe === 'fisik' && p.stok <= p.stok_min : p.kategori === PR.kat)) && `${p.nama} ${p.barcode}`.toLowerCase().includes(PR.q.toLowerCase()));
    $('#lp').innerHTML = d.length ? `<div class="ubin kelola">${d.map(p => {
      const u = p.harga - p.modal, jasa = p.tipe === 'jasa' || p.tipe === 'tarik', kosong = !p.modal && !jasa;
      return `<article class="pr">${logo(p)}<h3>${esc(p.nama)}</h3><p><b>${jasa ? '<small>Admin</small>' : ''}${rp(p.harga)}</b>${kosong ? '<small class="min">Modal belum diisi</small>' : `<small>Modal ${rp(p.modal)}</small><small class="${u < 0 ? 'min' : 'plus'}">Untung ${rp(u)}</small>`}</p>${p.tipe === 'fisik' ? lencanaStok(p) + tombolKelola('stok', 'Stok', p) : ''}${tombolKelola('produkUbah', 'Ubah', p)}</article>`;
    }).join('')}</div>` : '<p class="kosong">Tidak ada produk yang cocok.</p>';
  };
  $('#cp').oninput = e => { PR.q = e.target.value; g(); }; $('#kp').onchange = e => { PR.kat = e.target.value; g(); }; g();
};
// halaman kasir: hanya jumlah stok, tanpa modal
HAL.stok = async el => {
  S.produk = await api('GET', '/produk'); const l = S.produk.filter(p => p.tipe === 'fisik'), kat = Object.entries(KAT).filter(([k]) => l.some(p => p.kategori === k));
  el.innerHTML = hal('Stok barang', `<input type="search" id="cs" placeholder="Cari barang atau barcode" aria-label="Cari barang" value="${esc(PR.q)}"><select id="ks" aria-label="Kategori"><option value="">Semua barang</option><option value="_tipis">Stok menipis</option>${kat.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>`, '<div id="ls"></div>');
  $('#ks').value = PR.kat; if (!$('#ks').value) $('#ks').value = PR.kat = '';
  const g = () => {
    const d = l.filter(p => (!PR.kat || (PR.kat === '_tipis' ? p.stok <= p.stok_min : p.kategori === PR.kat)) && `${p.nama} ${p.barcode}`.toLowerCase().includes(PR.q.trim().toLowerCase()));
    $('#ls').innerHTML = d.length ? `<div class="ubin kelola">${d.map(p => `<article class="pr">${logo(p)}<h3>${esc(p.nama)}</h3>${lencanaStok(p)}${tombolKelola('stok', 'Atur', p)}</article>`).join('')}</div>` : '<p class="kosong">Tidak ada barang yang cocok.</p>';
  };
  $('#cs').oninput = e => { PR.q = e.target.value; g(); }; $('#ks').onchange = e => { PR.kat = e.target.value; g(); }; g();
};
async function kecilkan(file, maks) {
  const b = await createImageBitmap(file), s = Math.min(1, maks / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .86);
}
function formProduk(p) {
  const baru = !p; p ||= { kategori: KAT[PR.kat] ? PR.kat : dagang() ? 'susu' : 'pulsa', tipe: dagang() || ['aksesoris', 'perdana', 'lainnya'].includes(PR.kat) ? 'fisik' : ['tagihan', 'jasa', 'bri', 'ewallet', 'qris', 'tembak'].includes(PR.kat) ? 'jasa' : 'digital', akun_id: S.akun.find(a => a.jenis === 'server')?.id };
  let foto; // tidak diisi = foto lama tetap dipakai
  const f = formulir(baru ? 'Tambah produk' : 'Ubah produk', `${isian('Nama produk', 'nama', { nilai: p.nama, attr: 'required maxlength="80"' })}
  <div class="${dagang() ? 'kisi' : 'dua'}">${isian('Kategori', 'kategori', { pilihan: Object.entries(KAT), nilai: p.kategori })}${dagang() ? '' : isian('Operator / merek', 'operator', { nilai: p.operator, attr: 'list="ops"', ket: 'Logo mengikuti isian ini.' })}</div><datalist id="ops">${[...new Set([...Object.keys(WARNA), ...S.produk.map(x => x.operator)])].filter(Boolean).map(o => `<option>${esc(o)}`).join('')}</datalist>
  <div class="isian">Foto produk<div class="baris"><span id="fp">${logo(p)}</span><label class="btn mini">Pilih foto<input type="file" accept="image/*" id="ff" hidden></label><button type="button" class="btn mini" id="fh" ${p.foto ? '' : 'hidden'}>Hapus foto</button></div></div>
  <div ${dagang() ? 'hidden' : ''}>${isian('Tipe', 'tipe', { pilihan: Object.entries(TIPE), nilai: p.tipe })}</div><div class="dua">${isian('Modal', 'modal', { uang: 1, nilai: p.modal ?? '' })}${isian('Harga jual', 'harga', { uang: 1, nilai: p.harga ?? '' })}</div><p class="kecil redup" id="kp2" hidden>Untuk tipe ini, isi Modal dengan biaya yang dipotong bank/server dan Harga jual dengan biaya admin dari pelanggan.</p>
  <div data-t="fisik" class="kisi"><div class="dua">${baru ? isian('Stok awal', 'stok', { uang: 1 }) : ''}${isian('Ingatkan bila stok tinggal', 'stok_min', { uang: 1, nilai: p.stok_min ?? 3 })}</div>${isian('Barcode', 'barcode', { nilai: p.barcode, ket: 'Klik kolom ini lalu scan barangnya.' })}</div>
  <label class="isian" data-t="tarif">Tarif admin bertingkat (opsional)<textarea name="tarif" rows="6" placeholder="100.000 = 2.000&#10;200.000 = 3.000&#10;seterusnya = 5.000">${esc((p.tarif || []).map(([b, a]) => `${b === null ? 'seterusnya' : ribu(b)} = ${ribu(a)}`).join('\n'))}</textarea><small>Satu baris: nominal paling tinggi = biaya admin. Admin terisi otomatis di kasir.</small></label>
  <div data-t="lain">${isian('Pakai saldo dari', 'akun_id', { pilihan: S.akun.map(a => [a.id, a.nama]), nilai: p.akun_id, ket: 'Saldo ini otomatis berubah setiap ada penjualan.' })}</div>`,
  async d => { await api(baru ? 'POST' : 'PUT', '/produk' + (baru ? '' : '/' + p.id), { ...d, foto }); toast('Produk tersimpan'); segar(); }, { ekstra: baru ? '' : `<button class="btn bahaya" data-aksi="produkHapus" data-id="${p.id}">Hapus produk</button>` });
  const g = () => { const t = f.tipe.value; $('[data-t=fisik]', f).hidden = t !== 'fisik'; $('[data-t=lain]', f).hidden = t === 'fisik'; $('#kp2', f).hidden = $('[data-t=tarif]', f).hidden = t !== 'jasa' && t !== 'tarik'; }; f.tipe.onchange = g; g();
  $('#ff', f).onchange = async e => { try { foto = await kecilkan(e.target.files[0], 480); $('#fp', f).innerHTML = logo({ foto }); $('#fh', f).hidden = false; } catch { toast('Foto tidak bisa dibaca. Coba foto lain.', 1); } };
  $('#fh', f).onclick = () => { foto = ''; $('#fp', f).innerHTML = logo({ ...p, foto }); $('#fh', f).hidden = true; $('#ff', f).value = ''; };
  f.barcode.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
}
function formStok(p) {
  const f = formulir(`Stok ${p.nama}`, `<p>Stok sekarang <b>${p.stok}</b></p>${isian('Yang dilakukan', 'jenis', { pilihan: [['masuk', 'Barang masuk'], ['koreksi', 'Perbaiki jumlah stok']] })}${isian('Jumlah', 'qty', { uang: 1, attr: 'required' })}
  <p class="info" id="jadi" hidden></p><div class="kisi" id="msk" ${bos() ? '' : 'hidden'}>${!bos() ? '' : isian('Harga beli per buah', 'modal', { uang: 1, nilai: p.modal }) + isian('Dibayar dari', 'akun_id', { pilihan: [['', 'Tidak dicatat'], ...S.akun.map(a => [a.id, a.nama])], nilai: '' })}</div>${isian('Keterangan (opsional)', 'ket')}<details id="rs"><summary class="tebal">Riwayat stok</summary><div class="rinci"></div></details>`,
  async d => { await api('POST', `/produk/${p.id}/stok`, d); toast('Stok diperbarui'); segar(); });
  f.jenis.onchange = () => { const m = f.jenis.value === 'masuk'; $('#msk', f).hidden = !m || !bos(); f.qty.closest('label').firstChild.textContent = m ? 'Jumlah' : 'Jumlah yang benar'; g(); };
  const g = () => { const k = $('#jadi', f), n = angka(f.qty.value); k.hidden = !f.qty.value; k.textContent = `Stok menjadi ${ribu(f.jenis.value === 'masuk' ? p.stok + n : n)}.`; }; f.qty.addEventListener('input', g);
  $('#rs', f).addEventListener('toggle', async e => {
    if (!e.target.open || e.target.dataset.isi) return; e.target.dataset.isi = 1; const J = { awal: 'Stok awal', masuk: 'Barang masuk', koreksi: 'Diperbaiki', terjual: 'Terjual', batal: 'Dibatalkan' };
    try { const l = await api('GET', `/produk/${p.id}/stok`); $('.rinci', e.target).innerHTML = l.map(x => `<div><span>${esc(J[x.jenis] || x.jenis)}${x.oleh ? ', ' + esc(x.oleh) : ''}<br><small class="redup">${waktu(x.waktu)}${x.ket ? ' · ' + esc(x.ket) : ''}</small></span><b>${x.qty < 0 ? '−' : '+'}${ribu(Math.abs(x.qty))} → ${ribu(x.stok)}</b></div>`).join('') || '<p class="redup">Belum ada perubahan stok.</p>'; } catch (x) { delete e.target.dataset.isi; toast(x.message, 1); }
  });
}

// ---------- pelanggan ----------
// kategori nomor pelanggan selain nomor HP: [nama, ikon]
const JENISP = { pln: ['Token PLN', 'pln'], pdam: ['PDAM', 'air'], bank: ['Rekening', 'bank'], ewallet: ['E-wallet', 'ewallet'], game: ['ID game', 'game'], lainnya: ['Nomor lain', 'lainnya'] };
const pisah4 = n => esc(/^\d+$/.test(n) ? n.replace(/(\d{4})(?=\d)/g, '$1 ') : n);
const logoPlg = (p, jenis) => logo(jenis ? { operator: jenis === 'pln' ? 'pln' : jenis === 'bank' || jenis === 'ewallet' ? p.catatan : '', nama: jenis === 'pdam' ? 'pdam' : '', kategori: jenis } : { operator: operator(p.hp), nama: '', kategori: 'pulsa' });
HAL.utang = async el => {
  S.pelanggan = await api('GET', '/pelanggan'); const total = S.pelanggan.reduce((n, p) => n + Math.max(0, p.utang), 0);
  el.innerHTML = hal('Pelanggan', '<input type="search" id="cu" placeholder="Cari nama, nomor, atau catatan" aria-label="Cari pelanggan"><button class="btn utama" data-aksi="plgBaru">Tambah pelanggan</button>' + (OWNER ? '<a class="btn" href="/api/pelanggan.xlsx?h=owner&usaha=' + S.us + '" download>Unduh Excel</a>' : ''), `<div class="angka"><div><span>Total utang pelanggan</span><b>${rp(total)}</b><small>${S.pelanggan.filter(p => p.utang > 0).length} orang belum lunas</small></div></div>${OWNER && dobelPlg().length ? `<p class="info baris" style="margin-bottom:12px;justify-content:space-between"><span>${dobelPlg().length} nama tercatat lebih dari sekali.</span><button class="btn mini" data-aksi="dobel">Periksa dan gabungkan</button></p>` : ''}<div class="kat katp" id="kp" role="group" aria-label="Kategori pelanggan"></div><div class="kotak" id="lu"></div>`);
  const masuk = { semua: () => true, utang: p => p.utang > 0, lewat: p => sisaJanji(p) < 0, hp: p => nomorPlg(p).some(e => e.jenis === 'hp' || e.nomor === hpPlg(p)) }; for (const k in JENISP) masuk[k] = p => nomorPlg(p).some(e => e.jenis === k);
  const g = S.gPlg = () => {
    const isi = [['semua', 'Semua', 'semua'], ['utang', 'Berutang', 'utang'], ['lewat', 'Lewat janji', 'kalender'], ['hp', 'Nomor HP', 'pulsa'], ...Object.entries(JENISP).map(([k, [n, i]]) => [k, n, i])].map(x => [...x, S.pelanggan.filter(masuk[x[0]]).length]).filter(x => x[3]);
    if (!isi.some(x => x[0] === S.katP)) S.katP = 'semua';
    $('#kp').innerHTML = isi.map(([k, n, i, j]) => `<button data-aksi="katPlg" data-k="${k}" aria-pressed="${S.katP === k}">${ik(i)}<b>${n} (${j})</b></button>`).join('');
    const v = $('#cu').value.trim().toLowerCase(), q = /^[\d\s+-]+$/.test(v) ? v.replace(/\D/g, '').replace(/^62/, '0') : v;
    const d = S.pelanggan.filter(p => masuk[S.katP](p) && `${p.nama} ${p.hp} ${p.catatan} ${nomorPlg(p).map(e => `${e.nomor} ${e.cat} ${JENISP[e.jenis]?.[0] || ''}`).join(' ')}`.toLowerCase().includes(q));
    $('#lu').innerHTML = d.length ? `<div class="rek plg">${d.map(p => {
      const l = nomorPlg(p), e = (q && l.find(x => x.nomor.toLowerCase().includes(q))) || l.find(x => x.jenis === S.katP) || l.find(x => x.jenis === 'hp') || l[0], no = e?.nomor;
      return `<article><button type="button" class="isi" data-aksi="plg" data-id="${p.id}" aria-label="Rincian ${esc(p.nama)}">${e && e.jenis !== 'hp' ? logoPlg({ hp: p.hp, catatan: e.cat }, e.jenis) : logoPlg({ hp: no })}<b>${esc(p.nama)}</b><span class="no">${no ? pisah4(no) : 'Tanpa nomor'}</span>${e && e.jenis !== 'hp' ? `<span class="lencana">${JENISP[e.jenis][0]}</span>` : ''}${l.length > 1 ? `<span class="lencana h">${l.length} nomor</span>` : ''}${p.utang > 0 ? `<span class="lencana m">Utang ${rp(p.utang)}</span>` : ''}${lencanaJanji(p)}</button>${no ? `<button type="button" class="sln" data-aksi="salin" data-t="${esc(no)}" aria-label="Salin nomor ${esc(p.nama)}">Salin</button>` : ''}</article>`;
    }).join('')}</div>` : `<p class="kosong">${S.pelanggan.length ? 'Tidak ada yang cocok.' : 'Belum ada pelanggan. Nomor pelanggan tersimpan sendiri setiap ada transaksi pulsa, token, e-wallet, atau bank.'}</p>`;
  };
  $('#cu').oninput = g; g();
};
// janji bayar: sisa hari (minus = lewat). NaN bila tidak ada utang atau belum berjanji
const sisaJanji = p => p.utang > 0 && p.janji ? Math.round((Date.parse(p.janji) - Date.parse(kini())) / 86400e3) : NaN;
const lencanaJanji = p => { const n = sisaJanji(p); return Number.isNaN(n) ? '' : `<span class="lencana ${n < 0 ? 'm' : n < 2 ? 'k' : ''}">${n < 0 ? `Lewat ${-n} hari` : n ? n === 1 ? 'Janji besok' : 'Janji ' + tglPendek(p.janji) : 'Janji hari ini'}</span>`; };
const dobelPlg = () => { const m = new Map(); for (const p of S.pelanggan) if (namaPlg(p)) { const k = p.nama.trim().toLowerCase().replace(/\s+/g, ' '); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); } return [...m.values()].filter(l => l.length > 1); };
const formGabung = l => formulir('Gabungkan data pelanggan', `<p>Centang data yang orangnya sama. Semua nomor, utang, dan riwayatnya menjadi satu dengan nama pertama yang dicentang.</p>${l.map(p => `<label class="cek gab"><input type="checkbox" name="g${p.id}" checked> <span><b>${esc(p.nama)}</b>${nomorPlg(p).map(e => `<small>${esc(ketPlg(e))}: ${pisah4(e.nomor)}</small>`).join('') || '<small>Belum ada nomor</small>'}${p.utang > 0 ? `<small class="min">Utang ${rp(p.utang)}</small>` : ''}</span></label>`).join('')}<p class="info">Penggabungan tidak bisa dibatalkan.</p>`, async d => {
  const [ke, ...dari] = l.filter(p => d['g' + p.id]).map(p => p.id); if (!dari.length) throw new Error('Centang minimal dua data.');
  await api('POST', '/pelanggan/gabung', { ke, dari }); toast('Data digabungkan'); segar();
}, { tombol: 'Gabungkan' });
function formPlg(p) {
  const jenis = [['hp', 'Nomor HP lain'], ...Object.entries(JENISP).map(([k, [n]]) => [k, n])];
  const baris = (n = {}) => `<div class="nlain"><select aria-label="Kategori nomor">${jenis.map(([k, t]) => `<option value="${k}" ${k === (n.jenis || 'bank') ? 'selected' : ''}>${t}</option>`).join('')}</select><input data-l="nomor" maxlength="40" placeholder="Nomor" aria-label="Nomor" value="${esc(n.nomor)}"><input data-l="catatan" maxlength="60" placeholder="Nama bank / e-wallet" aria-label="Nama bank atau e-wallet" value="${esc(n.catatan)}"><button type="button" class="btn mini" data-buang aria-label="Hapus nomor">×</button></div>`;
  const f = formulir(p ? 'Ubah pelanggan' : 'Tambah pelanggan', isian('Nama', 'nama', { nilai: p?.nama, attr: 'required' }) + isian('Nomor WhatsApp', 'hp', { tipe: 'tel', nilai: p?.hp }) + `<div class="dua">${isian('Kategori nomor lain', 'jenis', { pilihan: [['', 'Tidak ada'], ...jenis.slice(1)], nilai: p?.jenis })}${isian('Nomor lain', 'nomor', { nilai: p?.nomor, attr: 'maxlength="40"' })}</div>` + isian('Catatan', 'catatan', { nilai: p?.catatan, ket: 'Misalnya nama bank, atau ciri pelanggan.' }) + `<div id="nlain">${(p?.lain || []).map(baris).join('')}</div><button type="button" class="btn" id="ntambah">Tambah nomor</button>`,
    async d => { await api(p ? 'PUT' : 'POST', '/pelanggan' + (p ? '/' + p.id : ''), { ...d, lain: $$('.nlain', f).map(b => ({ jenis: $('select', b).value, nomor: $('[data-l=nomor]', b).value, catatan: $('[data-l=catatan]', b).value })) }); toast('Pelanggan tersimpan'); segar(); },
    { ekstra: p && bos() ? `<button class="btn" data-aksi="gabungCari" data-id="${p.id}">Gabungkan dengan pelanggan lain</button><button class="btn bahaya" data-aksi="plgHapus" data-id="${p.id}">Hapus pelanggan</button>` : '' });
  $('#ntambah').onclick = () => { $('#nlain').insertAdjacentHTML('beforeend', baris()); $('.nlain:last-child input', f).focus(); };
  $('#nlain').onclick = e => e.target.closest('[data-buang]')?.parentElement.remove();
}
const formBayar = p => formulir(`Pembayaran ${p.nama}`, `<p>Utang <b>${rp(p.utang)}</b></p>${isian('Jumlah dibayar', 'jumlah', { uang: 1, nilai: p.utang, attr: 'class="duit" required' })}${isian('Uang masuk ke', 'akun_id', { pilihan: S.akun.filter(a => a.jenis !== 'server').map(a => [a.id, a.nama]) })}`, async d => { const r = await api('POST', `/pelanggan/${p.id}/bayar`, d); toast(r.sisa ? `Tersimpan. Sisa utang ${rp(r.sisa)}` : 'Utang lunas'); segar(); }, { tombol: 'Simpan pembayaran' });
async function rinciPlg(id) {
  const p = await api('GET', '/pelanggan/' + id), b = [...p.trx.map(t => ({ w: t.waktu, a: t.no + (t.status === 'batal' ? ' (batal)' : ''), n: t.utang ? `<b class="min">+${rp(t.utang)}</b>` : rp(t.total), k: t.isi + (t.utang ? ', utang' : '') })), ...p.bayar.map(x => ({ w: x.waktu, a: 'Bayar ke ' + x.akun, n: `<b class="plus">−${rp(x.jumlah)}</b>`, k: 'Pembayaran' }))].sort((x, y) => y.w - x.w);
  buka(p.nama, `<div class="hasil ${p.utang > 0 ? 'kurang' : ''}"><span>Sisa utang</span><b>${rp(p.utang)}</b></div>${nomorPlg(p).map(e => [ketPlg(e), e.nomor]).map(([n, v]) => `<div class="brg"><div><span class="kecil redup">${esc(n)}</span><div class="tuj">${pisah4(v)}</div></div><button type="button" class="btn mini" data-aksi="salin" data-t="${esc(v)}">Salin</button></div>`).join('')}${p.catatan && !p.jenis ? `<p>${esc(p.catatan)}</p>` : ''}${OWNER || dagang() ? '' : `<button class="btn" data-aksi="plgKasir" data-id="${p.id}">Belanja lagi</button>`}${p.utang > 0 ? `<div class="brg"><div><span class="kecil redup">Janji bayar</span><div>${p.janji ? `<b>${tglPendek(p.janji)} ${p.janji.slice(0, 4)}</b> ${lencanaJanji(p)}` : 'Belum ada'}</div></div><button type="button" class="btn mini" data-aksi="janji" data-id="${p.id}">Atur</button></div><div class="dua"><button class="btn utama" data-aksi="plgBayar" data-id="${p.id}">Terima bayar</button>${p.hp ? `<button class="btn" data-aksi="tagih" data-id="${p.id}">Ingatkan</button>` : ''}</div>` : ''}<div>${b.map(x => `<div class="brg dua-kol"><div>${esc(x.a)}<div class="kecil redup">${waktu(x.w)}, ${esc(x.k)}</div></div><div>${x.n}</div></div>`).join('') || '<p class="kosong">Belum ada riwayat.</p>'}</div><button class="btn" data-aksi="plgUbah" data-id="${p.id}">Ubah data pelanggan</button>`);
}

// ---------- saldo ----------
HAL.saldo = async el => {
  S.akun = await api('GET', '/akun');
  el.innerHTML = hal('Saldo', '<button class="btn" data-aksi="akunBaru">Tambah akun</button><button class="btn utama" data-aksi="pindah">Isi / pindah saldo</button>', `<div class="saldo">${S.akun.map(a => `<div class="kotak"><span class="tebal">${esc(a.nama)}</span><span class="kecil redup">${JENIS[a.jenis]}</span><b class="${a.saldo < 0 ? 'min' : ''}">${rp(a.saldo)}</b><div class="baris" style="margin-top:6px"><button class="btn mini" data-aksi="mutasi" data-id="${a.id}">Mutasi</button><button class="btn mini" data-aksi="sesuai" data-id="${a.id}">Sesuaikan</button><button class="btn mini" data-aksi="akunUbah" data-id="${a.id}">Ubah</button></div></div>`).join('')}</div><p class="redup kecil">Saldo di sini adalah catatan. Cocokkan dengan saldo asli di aplikasi server, bank, dan e-wallet secara rutin memakai tombol Sesuaikan.</p>`);
};
const akunPilih = (f = () => 1) => S.akun.filter(f).map(a => [a.id, `${a.nama}${a.saldo === undefined ? '' : ` (${rp(a.saldo)})`}`]);

// ---------- pengeluaran ----------
HAL.keluar = async el => {
  hitungRentang(PK); const muat = async () => { const d = await api('GET', `/pengeluaran?dari=${PK.dari}&sampai=${PK.sampai}`), w = $('#lk'); if (!w) return; w.innerHTML = d.length ? `<p class="redup" style="margin-bottom:8px">Total ${rp(d.reduce((n, k) => n + k.jumlah, 0))}</p><table class="tumpuk"><thead><tr><th>Waktu</th><th>Keperluan</th><th>Dari</th><th class="kanan">Jumlah</th><th></th></tr></thead><tbody>${d.map(k => `<tr><td class="redup penuh">${waktu(k.waktu)}, ${esc(k.oleh)}</td><td><b>${esc(k.kategori)}</b>${k.ket ? `<div class="kecil redup">${esc(k.ket)}</div>` : ''}</td><td class="redup">${esc(k.akun)}</td><td class="kanan tebal">${rp(k.jumlah)}</td><td class="kanan">${bos() ? `<button class="btn mini" data-aksi="keluarHapus" data-id="${k.id}">Hapus</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="kosong">Belum ada pengeluaran di rentang ini.</p>'; };
  const rg = pakaiRentang(PK, () => muat().catch(e => toast(e.message, 1)));
  el.innerHTML = hal('Pengeluaran', `${rg.html}<button class="btn utama" data-aksi="keluarBaru">Catat pengeluaran</button>`, '<div class="kotak" id="lk"><p class="kosong">Memuat…</p></div>'); rg.pasang(el); await muat();
};

// ---------- tutup kasir ----------
let riwayatTutup = [];
const jam = t => t.replace(':', '.'), namaShift = s => `${s.nama} (${jam(s.mulai)}–${jam(s.selesai)})`;
// tutup kasir terjadi di sekitar jam selesai, jadi dipilih shift yang jam selesainya paling dekat dengan sekarang
const shiftKini = () => { const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), k = m(new Date(Date.now() + zona()).toISOString().slice(11, 16)), j = s => { const d = Math.abs(m(s.selesai) - k); return Math.min(d, 1440 - d); }; return [...S.toko.shift].sort((a, b) => j(a) - j(b))[0]?.nama || ''; };
async function rinciTutup(t, judul) {
  const b = (a, v, c = '', d = '') => `<div class="${d}"><span>${esc(a)}</span><span class="${c}">${v}</span></div>`, sub = x => `<h2 style="margin:18px 0 8px">${x}</h2>`, tanda = n => n < 0 ? 'min' : 'plus';
  const kurang = (a, n) => n ? b(a, rp(-n), 'min') : '', selisih = t.selisih ? `${t.selisih < 0 ? 'Kurang' : 'Lebih'} ${rp(Math.abs(t.selisih))}` : 'Pas';
  const laci = `<p class="redup">${USAHA[t.usaha]} · ${waktu(t.waktu)} · ${esc([t.shift, t.oleh].filter(Boolean).join(' · '))}</p><div class="rinci">${b('Seharusnya ada di laci', rp(t.sistem))}${b('Uang di laci', rp(t.fisik))}${b('Selisih', selisih, tanda(t.selisih))}${t.setor ? b('Disetor ke owner', rp(t.setor)) + b('Tersisa di laci', rp(t.fisik - t.setor), '', 'tebal garis') : ''}</div>`;
  // modal dan keuntungan hanya di halaman owner; server juga menolak permintaan dari halaman kasir
  const k = bos() ? await api('GET', `/tutup/${t.id}/buku`) : null, p = k ? k.produk : t.ringkas.produk, diskon = k ? k.diskon : t.ringkas.diskon, jml = x => p.reduce((n, i) => n + i[x], 0);
  const buku = k ? `${sub('Pembukuan')}<div class="rinci">${b('Modal', rp(k.modal))}${b('Biaya admin', rp(k.admin))}${b('Untung barang', rp(k.barang))}${kurang('Diskon', k.diskon)}${b('Total penjualan', rp(k.total), '', 'tebal garis')}</div>
  <div class="rinci" style="margin-top:16px">${b('Keuntungan penjualan', rp(k.laba))}${kurang('Pengeluaran', k.pengeluaran)}${k.selisih ? b('Selisih uang di laci', (k.selisih > 0 ? '+' : '') + rp(k.selisih), tanda(k.selisih)) : ''}${b('Keuntungan bersih', rp(k.bersih), tanda(k.bersih), 'tebal garis')}</div>${p.some(x => x.kosong) ? '<p class="info-modal">Ada barang yang modalnya belum diisi, jadi seluruh harganya terhitung untung. Isi modalnya di Produk &amp; stok supaya penjualan berikutnya tepat.</p>' : ''}` : '';
  const baris = x => `<div><span><b>${x.qty}×</b> ${esc(x.nama)}${k ? `<small>Modal ${x.kosong ? 'belum diisi' : rp(x.modal)} · ${x.jasa ? 'Admin' : 'Untung'} ${rp(x.untung)}</small>` : ''}</span><span>${rp(x.total)}</span></div>`;
  const jasa = x => x.tipe === 'jasa' || x.tipe === 'tarik', kosong = x => !jasa(x) && !x.modal;
  const nota = x => `<div><span><small>${waktu(x.waktu)} · ${esc(x.no)}</small><b>${x.qty > 1 ? x.qty + '× ' : ''}${esc(x.nama)}</b>${x.tujuan || x.bank ? `<span class="tuju">${esc([x.bank, x.tujuan].filter(Boolean).join(' · '))}</span>` : ''}${[x.penerima && 'a.n. ' + x.penerima, x.hp && 'HP ' + x.hp, x.pelanggan && 'Pelanggan ' + x.pelanggan, x.sn && 'SN ' + x.sn].filter(Boolean).map(v => `<small>${esc(v)}</small>`).join('')}${x.tipe === 'tarik' ? `<small>Uang ditarik ${rp(x.nominal)}</small>` : ''}<small>Modal ${kosong(x) ? 'belum diisi' : rp(x.modal)} · ${jasa(x) ? 'Admin' : 'Untung'} ${rp(x.untung)}</small>${x.diskon ? `<small class="min">Diskon nota ${rp(x.diskon)}</small>` : ''}<small>${METODE[x.metode]} · ${esc(x.kasir)}</small></span><span>${rp(x.total)}</span></div>`;
  const catatan = k?.rinci.length ? `${sub('Rincian transaksi')}<div class="rinci terjual">${k.rinci.map(nota).join('')}</div>` : '';
  buka(judul || (k ? 'Pembukuan tutup kasir' : 'Rincian tutup kasir'), `${laci}${buku}${sub('Produk terjual')}${!p ? '<p class="redup">Rincian produk belum dicatat waktu tutup kasir ini.</p>' : p.length ? `<div class="rinci terjual">${p.map(baris).join('')}${kurang('Diskon', diskon)}${b(`Total ${jml('qty')} terjual`, rp(jml('total') - diskon), '', 'tebal')}</div>` : '<p class="redup">Tidak ada penjualan.</p>'}${catatan}
  <button class="btn utama besar" data-aksi="tutupDlg">Selesai</button>`);
}
HAL.tutup = async el => {
  if (!OWNER && antrean().length) { await kirimAntrean(); if (antrean().length) throw new Error('Masih ada transaksi yang belum terkirim ke server. Selesaikan dulu supaya hitungan kasnya tepat.'); }
  const [{ kini: k, riwayat }, w] = await Promise.all([api('GET', '/tutup'), api('GET', '/awal')]); riwayatTutup = riwayat; S.toko = w.toko;
  const modal = S.toko.modal_laci, shift = S.toko.shift;
  const r = (a, b, c = '') => `<div><span>${esc(a)}</span><span class="${c}">${b}</span></div>`, nama = s => s[0].toUpperCase() + s.slice(1);
  el.innerHTML = hal(`Tutup kasir ${USAHA[S.us]}`, '', `<div class="kisi k2"><section class="kotak"><h2>${k.sejak ? 'Sejak ' + waktu(k.sejak) : 'Sejak pertama dipakai'}</h2><div class="rinci">${r('Uang di laci saat mulai', rp(k.awal))}${k.kas.map(x => r(nama(x.jenis), (x.total > 0 ? '+' : '') + rp(x.total), x.total < 0 ? 'min' : 'plus')).join('')}<hr style="width:100%;border:0;border-top:1px solid var(--garis);margin:2px 0">${r('Seharusnya ada di laci', `<b>${rp(k.sistem)}</b>`)}</div><h2 style="margin:18px 0 8px">Penjualan per cara bayar</h2><div class="rinci">${k.metode.map(m => r(`${METODE[m.metode]} (${m.jumlah})`, rp(m.total))).join('') || '<p class="redup">Belum ada penjualan.</p>'}</div></section>
  <section class="kotak"><h2>Hitung uang di laci</h2><form class="f">${shift.length ? isian('Shift yang ditutup', 'shift', { pilihan: shift.map(s => [s.nama, namaShift(s)]), nilai: shiftKini() }) : ''}${isian('Jumlah uang yang ada', 'fisik', { uang: 1, attr: 'class="duit" required' })}<div id="sl" class="hasil" hidden></div>${modal ? `${isian('Disetor ke owner', 'setor', { uang: 1, ket: `Modal ${rp(modal)} ditinggal di laci untuk shift berikutnya.` })}<p class="info" id="sm" hidden></p>` : ''}${isian('Catatan (opsional)', 'catatan')}<p class="salah" hidden></p><button class="btn utama besar">Tutup kasir</button><p class="kecil redup">Selisih dicatat dan kas laci disamakan dengan hasil hitungan.</p></form></section></div>
  <section class="kotak" style="margin-top:14px"><h2>Riwayat tutup kasir</h2>${riwayat.length ? `<table class="tumpuk"><thead><tr><th>Waktu</th><th>Oleh</th><th class="kanan">Seharusnya</th><th class="kanan">Di laci</th><th class="kanan">Selisih</th><th></th></tr></thead><tbody>${riwayat.map((t, i) => `<tr><td><b>${waktu(t.waktu)}</b>${t.shift || t.setor ? `<div class="kecil redup">${esc([t.shift, t.setor && 'Setor ' + rp(t.setor)].filter(Boolean).join(' · '))}</div>` : ''}${t.catatan ? `<div class="kecil redup">${esc(t.catatan)}</div>` : ''}</td><td class="kanan">${esc(t.oleh)}</td><td class="kanan redup">${rp(t.sistem)}</td><td class="kanan">${rp(t.fisik)}</td><td class="kanan">${t.selisih ? `<b class="${t.selisih < 0 ? 'min' : 'plus'}">${t.selisih < 0 ? 'Kurang' : 'Lebih'} ${rp(Math.abs(t.selisih))}</b>` : '<span class="lencana h">Pas</span>'}</td><td class="penuh kanan"><button class="btn mini" data-aksi="rinciTutup" data-i="${i}">${bos() ? 'Pembukuan' : 'Produk terjual'}</button></td></tr>`).join('')}</tbody></table>` : '<p class="kosong">Belum pernah tutup kasir.</p>'}</section>`);
  const f = $('form', el), s = $('#sl'); f.fisik.addEventListener('input', () => { const d = angka(f.fisik.value) - k.sistem; s.hidden = !f.fisik.value; s.className = 'hasil' + (d < 0 ? ' kurang' : ''); s.innerHTML = `<span>${d ? d < 0 ? 'Kurang' : 'Lebih' : 'Pas'}</span><b>${rp(Math.abs(d))}</b>`; });
  if (modal) f.addEventListener('input', e => {
    const u = angka(f.fisik.value), i = $('#sm'); if (e.target === f.fisik) f.setor.value = ribu(Math.max(0, u - modal)); const sisa = u - angka(f.setor.value);
    i.hidden = !f.fisik.value; i.textContent = sisa < 0 ? 'Uang yang disetor melebihi uang di laci.' : `Tersisa di laci ${rp(sisa)}${sisa < modal ? `, kurang ${rp(modal - sisa)} dari modal. Minta tambahan ke owner.` : sisa > modal ? `, lebih ${rp(sisa - modal)} dari modal.` : ', pas untuk shift berikutnya.'}`;
  });
  pasang(f, async d => { let t; try { t = await api('POST', '/tutup', { ...d, sistem: k.sistem }); } catch (e) { if (/transaksi baru/.test(e.message)) { toast(e.message, 1); segar(); return; } throw e; } segar(); rinciTutup(t, 'Kasir ditutup').catch(e => toast(e.message, 1)); return false; });
};

// ---------- grafik dan laporan ----------
const singkat = n => n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : n >= 1e3 ? (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' rb' : n;
function grafik(harian, dari, sampai) {
  const m = new Map(harian.map(h => [h.tgl, h])), d = []; for (let t = Date.parse(dari); t <= Date.parse(sampai) && d.length < 370; t += 86400e3) { const k = new Date(t).toISOString().slice(0, 10); d.push(m.get(k) || { tgl: k, laba: 0, omzet: 0, jumlah: 0 }); }
  const mx = Math.max(...d.map(x => x.laba), 1000), p = 10 ** Math.floor(Math.log10(mx)), puncak = [1, 2, 4, 5, 10].map(x => x * p).find(x => x >= mx);
  return `<div class="grafik"><div class="sumbu" aria-hidden="true"><span>${singkat(puncak)}</span><span>${singkat(puncak / 2)}</span><span>0</span></div><div class="plot" role="group" aria-label="Laba per hari">${d.map(x => { const t = `${tglPendek(x.tgl)}: laba ${rp(x.laba)}, ${x.jumlah} transaksi`; return `<button type="button" data-tip="${t}" aria-label="${t}"><i style="height:${Math.max(0, x.laba) / puncak * 100}%"></i></button>`; }).join('')}</div><div class="tgl" aria-hidden="true"><span>${tglPendek(dari)}</span><span>${tglPendek(sampai)}</span></div></div>`;
}
const tip = e => { const b = e.target.closest?.('[data-tip]'), g = b?.closest('.grafik'); $$('.tip').forEach(x => x.remove()); if (!b) return; const t = document.createElement('div'); t.className = 'tip'; t.textContent = b.dataset.tip; g.append(t); const G = g.getBoundingClientRect(), B = b.getBoundingClientRect(), w = t.offsetWidth / 2; t.style.left = Math.min(G.width - w, Math.max(w, B.left - G.left + B.width / 2)) + 'px'; };
document.addEventListener('pointerover', tip); document.addEventListener('focusin', tip);
const banding = (a, b) => !b ? 'Kemarin belum ada' : `Kemarin ${rp(b)}`;
HAL.beranda = async el => {
  const b = await api('GET', '/beranda'), h = b.hariIni, k = b.kemarin;
  el.innerHTML = hal(`Beranda ${USAHA[S.us]}`, '<button class="btn bayar" data-aksi="bukaKasir">Buka kasir</button>', `${b.cadang.gagal > (b.cadang.berhasil || 0) ? `<p class="salah" style="margin-bottom:14px">Cadangan ke Google Drive gagal: ${esc(b.cadang.pesan)} <a href="#setelan">Buka Pengaturan</a></p>` : ''}<div class="angka"><div><span>Laba kotor hari ini</span><b>${rp(h.laba)}</b><small>${banding(h.laba, k.laba)}</small></div><div><span>Omzet hari ini</span><b>${rp(h.omzet)}</b><small>${banding(h.omzet, k.omzet)}</small></div><div><span>Transaksi</span><b>${h.jumlah}</b><small>Kemarin ${k.jumlah}</small></div><div><span>Pengeluaran hari ini</span><b>${rp(h.pengeluaran)}</b><small>Laba bersih ${rp(h.bersih)}</small></div></div>
  <section class="kotak" style="margin-bottom:14px"><h2>Laba kotor 14 hari terakhir</h2>${grafik(b.harian, b.awal, b.tgl)}</section>
  <div class="kisi k2"><section class="kotak"><h2>Saldo</h2><div class="rinci">${b.akun.map(a => `<div><span>${esc(a.nama)}</span><b class="${a.saldo < 0 ? 'min' : ''}">${rp(a.saldo)}</b></div>`).join('')}</div></section>
  <section class="kotak"><h2>Stok menipis</h2><div class="rinci">${b.stok.map(s => `<div><span>${esc(s.nama)}</span><span class="lencana ${s.stok < 1 ? 'm' : 'k'}">${s.stok < 1 ? 'Habis' : 'Tinggal ' + s.stok}</span></div>`).join('') || '<p class="redup">Semua stok aman.</p>'}</div></section>
  <section class="kotak"><h2>Utang belum lunas</h2><div class="rinci">${b.piutang.slice(0, 8).map(p => `<div><span>${esc(p.nama)} ${lencanaJanji(p)}</span><b>${rp(p.utang)}</b></div>`).join('') || '<p class="redup">Tidak ada utang.</p>'}</div>${b.piutang.length ? '<a class="btn mini" style="margin-top:12px" href="#utang">Lihat semua</a>' : ''}</section></div>`);
};
HAL.laporan = async el => {
  hitungRentang(LP);
  const tabel = (judul, kol, d) => `<section class="kotak"><h2>${judul}</h2><div class="gulung"><table><thead><tr>${kol.map(([t], i) => `<th class="${i ? 'kanan' : ''}">${t}</th>`).join('')}</tr></thead><tbody>${d.map(x => `<tr>${kol.map(([, f], i) => `<td class="${i ? 'kanan' : ''}">${f(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  const O = ['Omzet', x => rp(x.omzet)], L = ['Laba', x => `<b>${rp(x.laba)}</b>`];
  const muat = async () => {
    const d = await api('GET', `/laporan?dari=${LP.dari}&sampai=${LP.sampai}`), r = d.ringkas, w = $('#lap'); if (!w) return; $('#csv').href = `/api/laporan.csv?h=owner&usaha=${S.us}&dari=${LP.dari}&sampai=${LP.sampai}`;
    w.innerHTML = `<div class="angka"><div><span>Omzet</span><b>${rp(r.omzet)}</b><small>${r.jumlah} transaksi</small></div><div><span>Laba kotor</span><b>${rp(r.laba)}</b><small>Setelah diskon ${rp(r.diskon)}</small></div><div><span>Pengeluaran</span><b>${rp(r.pengeluaran)}</b><small>${r.selisih ? `Selisih laci ${rp(r.selisih)}` : 'Tidak ada selisih laci'}</small></div><div><span>Laba bersih</span><b class="${r.bersih < 0 ? 'min' : 'plus'}">${rp(r.bersih)}</b><small>${r.utang ? `Termasuk utang ${rp(r.utang)}` : 'Semua sudah dibayar'}</small></div></div>
    ${!r.jumlah ? '<div class="kotak"><p class="kosong">Belum ada penjualan di rentang ini.</p></div>' : `${LP.dari !== LP.sampai ? `<section class="kotak" style="margin-bottom:14px"><h2>Laba kotor per hari</h2>${grafik(d.harian, LP.dari, LP.sampai)}</section>` : ''}<div class="kisi k2">${tabel('Per kategori', [['Kategori', x => KAT[x.kategori]], ['Jumlah', x => x.qty], O, L], d.kategori)}${tabel('Paling laku', [['Produk', x => esc(x.nama)], ['Terjual', x => x.qty], L], d.produk)}${tabel('Per kasir', [['Kasir', x => esc(x.nama)], ['Transaksi', x => x.jumlah], O, L], d.kasir)}${tabel('Cara bayar', [['Cara', x => METODE[x.metode]], ['Transaksi', x => x.jumlah], O], d.metode)}${LP.dari !== LP.sampai ? tabel('Per hari', [['Tanggal', x => tglPendek(x.tgl)], ['Transaksi', x => x.jumlah], O, L], d.harian) : ''}</div><p class="redup kecil" style="margin-top:12px">${dagang() ? '' : 'Omzet transfer dan top up termasuk nominal yang dikirim. '}Laba per kategori dan per produk dihitung sebelum diskon nota.</p>`}`;
  };
  const rg = pakaiRentang(LP, () => muat().catch(e => toast(e.message, 1))); el.innerHTML = hal(`Laporan ${USAHA[S.us]}`, `${rg.html}<a class="btn" id="csv" download>Unduh Excel (CSV)</a>`, '<div id="lap"><p class="kosong">Memuat…</p></div>'); rg.pasang(el); await muat();
};

// ---------- info toko ----------
// rekening: satu baris satu rekening, "Bank | nomor | atas nama"
const daftarRek = () => `<div class="rek">${S.toko.rekening.split('\n').map(b => b.split('|').map(x => x.trim())).filter(b => b[1]).map(([bank, no, an]) => `<button type="button" data-aksi="salin" data-t="${esc(no)}" aria-label="Salin nomor ${esc(bank)} ${esc(no)}${an ? ' atas nama ' + esc(an) : ''}">${logo({ operator: bank, nama: bank, kategori: 'bank' })}<b>${esc(bank)}</b><span class="no">${esc(no.replace(/(\d{4})(?=\d)/g, '$1 '))}</span>${an ? `<small>${esc(an)}</small>` : ''}<i>Salin</i></button>`).join('')}</div>`;
HAL.info = async el => {
  S.toko = (await api('GET', '/awal')).toko;
  const t = S.toko, r = (a, b) => `<div><span>${esc(a)}</span><b>${b}</b></div>`, jasa = S.produk.filter(p => p.kategori !== 'tembak' && p.tipe !== 'fisik' && p.tipe !== 'digital'), telp = S.produk.filter(p => /nelp|telp/i.test(p.nama)), datar = jasa.filter(p => !p.tarif.length), grup = new Map();
  for (const p of jasa) if (p.tarif.length) { const k = JSON.stringify(p.tarif); const n = p.kategori === 'tagihan' ? KAT.tagihan : p.nama; grup.set(k, [...new Set([...(grup.get(k) || []), n])]); }
  const kotak = (j, isi, kosong) => `<section class="kotak"><h2>${j}</h2>${isi || `<p class="redup">${kosong}</p>`}</section>`;
  el.innerHTML = hal('Info toko', bos() ? '<a class="btn" href="#setelan">Ubah di Pengaturan</a>' : '', `<div class="kisi k2" style="align-items:start">
  ${kotak('Biaya admin', datar.length && `<div class="rinci">${datar.map(p => r(p.nama, rp(p.harga))).join('')}</div>`, 'Belum ada layanan admin.')}
  ${[...grup].map(([k, n]) => kotak(esc(n.join(', ')), `<div class="rinci">${barisTarif(JSON.parse(k)).map(([a, b]) => r(a, rp(b))).join('')}</div>`)).join('')}
  ${kotak('Paket nelpon', telp.length && `<div class="rinci">${telp.map(p => r(p.nama, rp(p.harga))).join('')}</div>`, 'Belum ada paket nelpon.')}
  ${kotak('Cara cek voucher', t.info && `<div class="rinci">${t.info.split('\n').filter(x => x.trim()).map(x => { const [a, ...b] = x.split(':'); return b.length ? `<div style="display:block"><b>${esc(a)}</b><br><span>${esc(b.join(':').trim())}</span></div>` : `<div>${esc(x)}</div>`; }).join('')}</div>`, 'Belum diisi.')}
  ${kotak('Rekening toko', t.rekening && daftarRek(), 'Belum diisi.')}</div>`);
};

// ---------- pengaturan ----------
let dataCadang = {};
function tampilCadang(c) {
  dataCadang = { ...dataCadang, ...c }; const e = $('#cdg'); if (!e) return;
  e.innerHTML = !c.url ? '<p class="redup" style="margin-bottom:12px">Belum dipasang. Kalau server bermasalah, salinan di Google Drive tetap aman.</p><button class="btn utama" data-aksi="cadangPasang">Pasang</button>'
    : `<p class="redup">${c.berhasil ? `Terakhir terkirim ${waktu(c.berhasil, 1)}. Dikirim otomatis setiap hari.` : 'Belum pernah terkirim.'}</p>${c.gagal > (c.berhasil || 0) ? `<p class="salah" style="margin-top:8px">${esc(c.pesan)}</p>` : ''}<div class="baris" style="margin-top:12px"><button class="btn" data-aksi="cadangKirim">Kirim sekarang</button><button class="btn" data-aksi="cadangPasang">Ubah</button><button class="btn" data-aksi="cadangLepas">Hentikan</button></div>`;
}
function pasangCadang() {
  formulir('Pasang cadangan Google Drive', `<p class="redup">Dilakukan sekali saja, lebih mudah di laptop. Pakai akun Google milik sendiri.</p>
  <ol class="langkah"><li>Salin skrip ini. <button type="button" class="btn mini" data-aksi="cadangSalin">Salin skrip</button></li><li>Buka <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com</a>. Hapus semua isinya, tempel skripnya, lalu simpan.</li><li>Di sebelah tombol Jalankan, pilih fungsi <b>izinkan</b>, lalu tekan <b>Jalankan</b> dan beri izin. Bila muncul peringatan aplikasi belum diverifikasi, pilih <b>Lanjutan</b>, lalu buka proyeknya.</li><li>Tekan <b>Terapkan</b>, <b>Deployment baru</b>, lalu pilih jenis <b>Aplikasi web</b>. Jalankan sebagai: <b>Saya</b>. Yang memiliki akses: <b>Siapa saja</b>.</li><li>Salin alamat aplikasi web yang berakhiran <b>/exec</b>, lalu tempel di bawah.</li></ol>
  <textarea id="skrip" rows="4" readonly aria-label="Skrip Google" spellcheck="false">${esc(dataCadang.skrip)}</textarea><p class="kecil redup">Skrip berisi kode rahasia, jadi hanya aplikasi ini yang bisa mengirim. Jangan bagikan skripnya.</p>${isian('Alamat aplikasi web', 'url', { nilai: dataCadang.url, attr: 'required placeholder="https://script.google.com/macros/s/…/exec"' })}`,
    async d => { const c = await api('PUT', '/cadang', { url: d.url.trim() }); tampilCadang(c); if (c.gagal) throw new Error(c.pesan); toast('Cadangan pertama sudah terkirim'); }, { tombol: 'Simpan dan coba kirim' });
}
HAL.setelan = async el => {
  const sandi = `<section class="kotak"><h2>Ganti kata sandi</h2><form class="f" id="fs">${isian('Kata sandi lama', 'lama', { tipe: 'password', attr: 'required', isi: 'current-password' })}${isian('Kata sandi baru', 'baru', { tipe: 'password', attr: 'required minlength="6"', isi: 'new-password' })}<p class="salah" hidden></p><button class="btn utama">Ganti kata sandi</button></form></section>`;
  const pasangSandi = () => pasang($('#fs'), async d => { await api('POST', '/sandi', d); $('#fs').reset(); toast('Kata sandi diganti'); });
  if (!bos()) { el.innerHTML = hal('Pengaturan', '', `<div class="kisi k2">${kotakPrinter()}${sandi}</div>`); return pasangSandi(); }
  const t = S.toko; let qris;
  el.innerHTML = hal('Pengaturan', '', `<div class="kisi k2"><section class="kotak"><h2>Toko dan struk</h2><form class="f" id="ft">${isian(`Nama toko di struk ${USAHA[S.us]}`, 'nama', { nilai: t.nama, attr: 'required maxlength="40"' })}${isian('Alamat', 'alamat', { nilai: t.alamat })}${isian('Nomor HP / WhatsApp', 'hp', { nilai: t.hp })}${isian('Kalimat di bawah struk', 'kaki', { nilai: t.kaki })}<div class="dua">${isian('Lebar kertas struk', 'kertas', { pilihan: [['58', '58 mm'], ['80', '80 mm']], nilai: t.kertas })}${isian('Zona waktu', 'zona', { pilihan: [['7', 'WIB'], ['8', 'WITA'], ['9', 'WIT']], nilai: t.zona })}</div>
  <label class="isian">Rekening toko<textarea name="rekening" rows="5" maxlength="3000">${esc(t.rekening)}</textarea><small>Satu baris satu rekening: Bank | nomor | atas nama. Jangan tulis PIN atau kata sandi.</small></label>
  <label class="isian">Cara cek voucher<textarea name="info" rows="4" maxlength="3000">${esc(t.info)}</textarea><small>Satu baris satu operator: Nama: caranya.</small></label>
  <label class="isian">Gambar QRIS toko<input type="file" accept="image/*" id="qr"><small>Tampil saat pelanggan membayar dengan QRIS.</small></label><div id="qrp">${t.qris ? `<img class="qr" src="${esc(t.qris)}" alt="QRIS toko"><button type="button" class="btn mini" id="qrh" style="margin-top:8px">Hapus gambar</button>` : ''}</div><p class="salah" hidden></p><button class="btn utama">Simpan</button></form></section>
  <div class="kisi" style="align-content:start"><section class="kotak"><h2>Karyawan</h2><p class="redup" style="margin-bottom:12px">Tambah, ubah, atau hapus karyawan dan lihat data kasirnya.</p><a class="btn" href="#karyawan">Buka Karyawan</a></section>
  <section class="kotak"><h2>Shift dan modal laci ${USAHA[S.us]}</h2><form class="f" id="fsh">${isian('Modal awal di laci tiap shift', 'modal', { uang: 1, nilai: t.modal_laci, ket: 'Saat tutup kasir, uang di atas jumlah ini disetor ke owner. Isi 0 bila tidak dipakai.' })}${[0, 1, 2].slice(0, Math.max(2, t.shift.length + (t.shift.length > 2 ? 0 : 1))).map(i => { const s = t.shift[i] || {}; return `${isian(`Nama shift ${i + 1}${i > 1 ? ' (opsional)' : ''}`, 'n' + i, { nilai: s.nama || '', attr: 'maxlength="30"' })}<div class="dua">${isian('Mulai', 'm' + i, { tipe: 'time', nilai: s.mulai || '' })}${isian('Selesai', 's' + i, { tipe: 'time', nilai: s.selesai || '' })}</div>`; }).join('')}<p class="salah" hidden></p><button class="btn utama">Simpan shift</button></form></section>
  ${kotakPrinter()}${sandi}<section class="kotak"><h2>Cadangan data</h2><p class="redup" style="margin-bottom:12px">Server menyimpan cadangan otomatis setiap hari selama 14 hari.</p><a class="btn" href="/api/backup?h=owner" download>Unduh cadangan</a><h3 style="margin:18px 0 6px">Salinan ke Google Drive</h3><div id="cdg"><p class="redup">Memuat…</p></div></section><button class="btn" data-aksi="logout">Keluar dari akun</button></div></div>`);
  pasangSandi(); api('GET', '/cadang').then(tampilCadang).catch(e => toast(e.message, 1));
  $('#qr').onchange = async e => { try { qris = await kecilkan(e.target.files[0], 800); $('#qrp').innerHTML = `<img class="qr" src="${qris}" alt="QRIS toko">`; } catch { toast('Gambar tidak bisa dibaca. Coba file JPG atau PNG.', 1); } };
  if ($('#qrh')) $('#qrh').onclick = () => { qris = ''; $('#qrp').innerHTML = ''; };
  pasang($('#fsh'), async d => { S.toko = await api('PUT', '/shift', { modal: d.modal, shift: [0, 1, 2].filter(i => d['n' + i] !== undefined).map(i => ({ nama: d['n' + i], mulai: d['m' + i], selesai: d['s' + i] })) }); toast('Shift tersimpan'); });
  pasang($('#ft'), async d => { S.toko = await api('PUT', '/setelan', { ...d, qris }); toast('Pengaturan tersimpan'); });
};
// ---------- karyawan (owner) ----------
HAL.karyawan = async el => {
  hitungRentang(KR);
  const muat = async () => {
    const u = await api('GET', `/karyawan?dari=${KR.dari}&sampai=${KR.sampai}`), w = $('#kry'); if (!w) return; S.pengguna = u;
    w.innerHTML = u.map(x => `<section class="kotak"><div class="baris" style="justify-content:space-between"><h2>${esc(x.nama)}</h2><span class="lencana ${x.dihapus || !x.aktif ? 'm' : x.peran === 'pemilik' ? 'k' : 'h'}">${x.dihapus ? 'Sudah dihapus' : !x.aktif ? 'Nonaktif' : x.peran === 'pemilik' ? 'Owner' : 'Kasir'}</span></div>
    <p class="kecil redup" style="margin-bottom:10px">${x.dihapus ? 'Riwayatnya tetap tersimpan' : x.hp ? esc(x.hp) : x.peran === 'pemilik' ? 'Username ' + esc(x.username) : '<b class="min">Nomor HP belum diisi</b>'}</p>
    <div class="rinci"><div><span>Transaksi</span><b>${x.jumlah}</b></div><div><span>Omzet</span><b>${rp(x.omzet)}</b></div><div><span>Laba kotor</span><b>${rp(x.laba)}</b></div><div><span>Transaksi terakhir</span><span>${x.akhir ? waktu(x.akhir) : 'Belum ada'}</span></div></div>
    <div class="baris" style="margin-top:14px"><button class="btn mini utama" data-aksi="dataKasir" data-id="${x.id}">Data kasir</button>${x.dihapus ? '' : `<button class="btn mini" data-aksi="userUbah" data-id="${x.id}">Ubah</button>${x.id === S.user.id ? '' : `<button class="btn mini bahaya" data-aksi="userHapus" data-id="${x.id}" data-n="${esc(x.nama)}">Hapus</button>`}`}</div></section>`).join('');
  }, rg = pakaiRentang(KR, () => muat().catch(e => toast(e.message, 1)));
  el.innerHTML = hal(`Karyawan ${USAHA[S.us]}`, `${rg.html}<button class="btn utama" data-aksi="userBaru">Tambah karyawan</button>`, `<div class="kisi k2" id="kry" style="align-items:start"><p class="kosong">Memuat…</p></div><p class="kecil redup" style="margin-top:12px">Karyawan masuk di ${location.host}/kasir memakai nama, nomor HP, dan kata sandi. Karyawan tidak bisa melihat modal, laba, saldo bank, dan laporan, serta tidak bisa membatalkan transaksi.</p>`);
  rg.pasang(el); await muat();
};
async function dataKasir(id) {
  const d = await api('GET', `/karyawan/${id}?dari=${KR.dari}&sampai=${KR.sampai}`), sub = x => `<h2 style="margin:18px 0 8px">${x}</h2>`, kosong = x => `<p class="redup">${x}</p>`; riwayatTutup = d.tutup;
  buka(`Data kasir ${d.nama}`, `<p class="redup">${USAHA[S.us]} · ${tglPendek(KR.dari)}${KR.dari === KR.sampai ? '' : ' sampai ' + tglPendek(KR.sampai)}</p>
  <div class="rinci"><div><span>Transaksi</span><b>${d.jumlah}</b></div><div><span>Omzet</span><b>${rp(d.omzet)}</b></div><div><span>Laba kotor</span><b>${rp(d.laba)}</b></div>${d.batal ? `<div><span>Transaksi dibatalkan</span><b class="min">${d.batal}</b></div>` : ''}</div>
  ${sub('Transaksi')}${d.trx.length ? `${d.trx.length === 300 ? kosong('Menampilkan 300 terbaru.') : ''}<div class="rinci terjual">${d.trx.map(t => `<div><span><small>${waktu(t.waktu)} · ${t.no}</small>${esc(t.isi)}<small>${t.status === 'batal' ? '<b class="min">Dibatalkan</b>' : METODE[t.metode]}</small></span><span>${rp(t.total)}<br><button class="btn mini" style="margin-top:4px" data-aksi="trx" data-id="${t.id}">Lihat</button></span></div>`).join('')}</div>` : kosong('Belum ada transaksi.')}
  ${sub('Tutup kasir')}${d.tutup.length ? `<div class="rinci terjual">${d.tutup.map((t, i) => `<div><span>${waktu(t.waktu)}<small>${t.shift ? esc(t.shift) + ' · ' : ''}Uang di laci ${rp(t.fisik)}${t.setor ? ' · Setor ' + rp(t.setor) : ''}${t.catatan ? ' · ' + esc(t.catatan) : ''}</small></span><span><b class="${t.selisih < 0 ? 'min' : 'plus'}">${t.selisih ? `${t.selisih < 0 ? 'Kurang' : 'Lebih'} ${rp(Math.abs(t.selisih))}` : 'Pas'}</b><br><button class="btn mini" style="margin-top:4px" data-aksi="rinciTutup" data-i="${i}">Pembukuan</button></span></div>`).join('')}</div>` : kosong('Belum pernah tutup kasir.')}
  ${d.pengeluaran.length ? `${sub('Pengeluaran')}<div class="rinci terjual">${d.pengeluaran.map(k => `<div><span>${esc(k.kategori)}<small>${waktu(k.waktu)}${k.ket ? ' · ' + esc(k.ket) : ''}</small></span><span>${rp(k.jumlah)}</span></div>`).join('')}</div>` : ''}
  <button class="btn utama besar" data-aksi="tutupDlg">Selesai</button>`);
}
const formUser = x => {
  const o = x?.peran === 'pemilik';
  return formulir(x ? `Ubah akun ${o ? 'owner' : 'kasir'}` : 'Tambah karyawan', `${isian('Nama', 'nama', { nilai: x?.nama, attr: 'required', ket: o ? '' : 'Dipakai kasir untuk masuk.' })}${isian(o ? 'Nomor HP (opsional)' : 'Nomor HP', 'hp', { tipe: 'tel', nilai: x?.hp, attr: o ? '' : 'required' })}${isian(x ? 'Kata sandi baru (kosongkan bila tetap)' : 'Kata sandi', 'sandi', { tipe: 'password', isi: 'new-password', attr: x ? '' : 'required minlength="6"', ket: 'Minimal 6 karakter.' })}${x ? `<label class="cek"><input type="checkbox" name="aktif" ${x.aktif ? 'checked' : ''}> Boleh masuk</label>` : ''}`,
    async d => { await api(x ? 'PUT' : 'POST', '/pengguna' + (x ? '/' + x.id : ''), { ...d, peran: x?.peran || 'kasir' }); toast('Akun tersimpan'); segar(); },
    { ekstra: x && x.id !== S.user.id ? `<button class="btn bahaya" data-aksi="userHapus" data-id="${x.id}" data-n="${esc(x.nama)}">Hapus ${o ? 'akun ini' : 'karyawan'}</button>` : '' });
};

function pilihOrang(e) {
  const k = { pln: 'pln', pdam: 'tagihan', bank: 'jasa', ewallet: 'ewallet', game: 'game' }[e.jenis];
  S.plg = e; S.q = $('#q').value = /^\d{4,}$/.test(e.nomor) ? e.nomor : ''; S.op = ''; S.kat = S.produk.some(p => p.kategori === k) ? k : 'semua'; muatUlang(e); rak(); $('#rak').scrollTop = 0;
}
// ---------- semua tombol ----------
const cari = (l, d) => l.find(x => x.id === +d.id);
const A = {
  ulang: mulai, segar, tutupDlg: async () => { await simpanSn(); dlg.close(); },
  logout: () => { if (!OWNER && antrean().length) throw new Error('Masih ada transaksi yang belum terkirim. Sambungkan internet dulu, lalu keluar.'); yakin(OWNER ? 'Keluar dari halaman owner?' : 'Keluar dari kasir?', S.cart.length && !OWNER ? 'Isi keranjang akan dikosongkan.' : 'Kamu perlu masuk lagi untuk membukanya.', 'Keluar', async () => { await api('POST', '/keluar'); if (!OWNER) hapusSimpanan(); if (!OWNER) for (const k in USAHA) localStorage.removeItem(kunciCart(k)); S.user = null; S.cart = []; S.plg = null; S.q = ''; location.hash = ''; mulai(); }); },
  bukaKasir: async () => { await api('POST', '/buka-kasir'); location.href = '/kasir'; },
  menuHp: () => buka('Menu', `<div class="kisi" style="grid-template-columns:1fr 1fr;gap:9px">${menuHal().map(([k, t]) => `<a class="btn besar" style="justify-content:flex-start;font-size:15px;white-space:normal" href="#${k}">${ik(k)}${esc(t)}</a>`).join('')}${OWNER ? `<button class="btn besar" style="justify-content:flex-start;font-size:15px" data-aksi="bukaKasir">${ik('kasir')}Buka kasir</button>` : ''}</div><p class="redup kecil">Masuk sebagai ${esc(S.user.nama)}</p><button class="btn" data-aksi="logout">Keluar dari akun</button>`),
  usaha: d => gantiUsaha(d.k),
  pilihPlg: d => {
    pilihOrang(S.plgCari[+d.n]);
  },
  ulangi: d => { const i = S.ulang[+d.n]; S.plg = null; S.q = $('#q').value = ''; masukLagi([i]); }, ulangTrx: async d => { const t = await ambilTrx(d.id); dlg.close(); masukLagi(t.item); location.hash = 'kasir'; },
  plgKasir: d => { const x = cari(S.pelanggan, d), l = nomorPlg(x); dlg.close(); location.hash = 'kasir'; setTimeout(() => pilihOrang(l.find(e => e.jenis === 'hp') || l[0] || { x, jenis: '', nomor: '' }), 60); },
  antrean: bukaAntrean, antreKirim: async () => { await kirimAntrean(); bukaAntrean(); }, antreUlang: async d => { tulisAntrean(antrean().map(t => t.isi.kunci === d.k ? { ...t, salah: undefined } : t)); await kirimAntrean(); bukaAntrean(); },
  antreHapus: d => yakin('Hapus transaksi ini?', 'Transaksi ini belum tercatat di server. Setelah dihapus, datanya hilang.', 'Hapus', () => { tulisAntrean(antrean().filter(t => t.isi.kunci !== d.k)); }),
  antreBuka: async d => {
    const t = antrean().find(x => x.isi.kunci === d.k); if (t.us !== S.us) throw new Error(`Buka usaha ${USAHA[t.us]} dulu.`); if (S.cart.length) throw new Error('Kosongkan keranjang dulu.');
    S.cart = t.isi.item.filter(c => prod(c)); simpanCart(); tulisAntrean(antrean().filter(x => x.isi.kunci !== d.k)); dlg.close(); location.hash = 'kasir';
  },
  janji: d => { const p = cari(S.pelanggan, d); formulir(`Janji bayar ${p.nama}`, `<p>Utang <b>${rp(p.utang)}</b></p>${isian('Tanggal janji bayar', 'tgl', { tipe: 'date', nilai: p.janji || '', ket: 'Kosongkan bila belum ada janji.' })}`, async x => { await api('PUT', `/pelanggan/${p.id}/janji`, x); toast('Janji bayar tersimpan'); segar(); }); },
  dobel: () => buka('Nama yang tercatat dobel', `<p class="redup">Nama yang sama belum tentu orang yang sama. Periksa nomornya sebelum digabung.</p>${dobelPlg().map((l, n) => `<div class="brg"><div><b>${esc(l[0].nama)}</b><div class="kecil redup">${l.length} data</div></div><button class="btn mini utama" data-aksi="dobelBuka" data-n="${n}">Periksa</button></div>`).join('')}`),
  dobelBuka: d => formGabung(dobelPlg()[+d.n]),
  gabungCari: d => { const p = cari(S.pelanggan, d), f = formulir(`Gabungkan ${p.nama}`, `<p class="redup">Cari data lain milik orang yang sama.</p>${isian('Nama atau nomor', 'cari', { attr: 'required' })}`, () => { throw new Error('Pilih orangnya dari daftar.'); }, { tombol: 'Lanjut' }); saranPlg(f.cari, v => { const ada = new Set([p.id]); return { l: cariPlg(v, null, 99).filter(e => !ada.has(e.x.id) && ada.add(e.x.id)).slice(0, 8), sorot: true, kosong: 'Belum ada nomor' }; }, e => formGabung([p, e.x])); f.cari.focus(); },
  cadangPasang: () => pasangCadang(), cadangKirim: async () => { toast('Mengirim cadangan…'); const c = await api('POST', '/cadang'); tampilCadang(c); if (c.gagal > (c.berhasil || 0)) throw new Error(c.pesan); toast('Cadangan terkirim'); },
  cadangSalin: async () => { try { await navigator.clipboard.writeText($('#skrip').value); toast('Skrip disalin'); } catch { $('#skrip').select(); toast('Tekan lama lalu pilih Salin.', 1); } },
  cadangLepas: () => yakin('Hentikan cadangan ke Google Drive?', 'File yang sudah ada di Google Drive tidak dihapus.', 'Hentikan', async () => { await api('PUT', '/cadang', { url: '' }); segar(); }),
  batalPlg: () => A.hapusQ(), hapusQ: () => { S.plg = null; S.q = $('#q').value = ''; rak(); $('#q').focus(); }, kat: d => { S.kat = d.k; S.op = ''; if (S.q && !nomorQ()) S.q = $('#q').value = ''; rak(); $('#rak').scrollTop = 0; if (matchMedia('(max-width:860px)').matches) scrollTo(0, 0); }, op: d => { S.op = S.op === d.k ? '' : d.k; rak(); },
  tambah: d => tambah(cari(S.produk, d)), buang: d => { S.cart.splice(d.i, 1); simpanCart(); }, kosongkan: () => { S.cart = []; simpanCart(); },
  kurang: d => A.qty({ i: S.cart.findIndex(c => c.id === +d.id), n: -1 }), metode: d => { S.metode = d.m; nota(); },
  qty: d => { const c = S.cart[d.i], p = prod(c), n = c.qty + +d.n; if (n > p.stok) return toast(`Stok ${p.nama} tinggal ${p.stok}.`, 1); if (n < 1) S.cart.splice(d.i, 1); else c.qty = n; simpanCart(); },
  ubah: d => tanyaItem(prod(S.cart[d.i]), S.cart[d.i], c => { S.cart[d.i] = c; }), bukaNota: () => { notaBuka = true; nota(); }, tutupNota: () => { notaBuka = false; nota(); }, bayar,
  rinciTutup: d => rinciTutup(riwayatTutup[d.i]), cetak: d => cetak(d.id), tesCetak: () => tesCetak(), gantiPrinter: () => { lepasPrinter(); pilihPrinter(); },
  pakaiPrinter: async d => { PRN.cara = d.m; if (d.id) { await cetak(d.id); if (d.m === 'bt' && navigator.bluetooth) dlg.close(); } else { if (d.m === 'bt') await tesCetak(); if (d.m !== 'bt' || navigator.bluetooth) dlg.close(); segar(); } }, wa: d => kirimWa(d.id), trx: d => rinciTrx(d.id),
  batal: d => formulir(`Batalkan ${d.no}?`, `<p>Saldo dan stok dikembalikan seperti sebelum transaksi. Riwayatnya tetap tersimpan.</p>${isian('Alasan', 'alasan', { attr: 'required list="al"' })}<datalist id="al">${dagang() ? '' : '<option>Pulsa gagal<option>Salah nomor'}<option>Salah produk<option>Pelanggan batal beli</datalist>`, async x => { await api('POST', `/trx/${d.id}/batal`, x); toast('Transaksi dibatalkan'); await muatData(); segar(); }, { tombol: 'Batalkan transaksi' }),
  salin: async d => { try { await navigator.clipboard.writeText(d.t); toast('Disalin'); } catch { toast('Tidak bisa menyalin. Tekan lama nomornya.', 1); } },
  produkBaru: () => formProduk(), produkUbah: d => formProduk(cari(S.produk, d)), stok: d => formStok(cari(S.produk, d)),
  produkHapus: d => yakin('Hapus produk?', 'Produk hilang dari kasir. Riwayat penjualannya tetap ada.', 'Hapus', async () => { await api('DELETE', '/produk/' + d.id); S.cart = S.cart.filter(c => c.id !== +d.id); segar(); }),
  katPlg: d => { S.katP = d.k; S.gPlg(); }, plgBaru: () => formPlg(), plg: d => rinciPlg(d.id), plgUbah: d => formPlg(cari(S.pelanggan, d)), plgBayar: d => formBayar(cari(S.pelanggan, d)),
  plgHapus: d => yakin('Hapus pelanggan?', 'Riwayat belanjanya tetap tersimpan.', 'Hapus', async () => { await api('DELETE', '/pelanggan/' + d.id); segar(); }),
  tagih: d => { const p = cari(S.pelanggan, d); bukaWa(p.hp, `Halo ${p.nama}, ini dari ${S.toko.nama}. Kami mengingatkan masih ada tagihan sebesar ${rp(p.utang)}${p.janji ? `, dengan janji bayar tanggal ${tglPendek(p.janji)} ${p.janji.slice(0, 4)}` : ''}. Terima kasih.`); },
  akunBaru: () => formulir('Tambah akun saldo', isian('Nama', 'nama', { attr: 'required placeholder="Contoh: BRI, DANA, Digipos"' }) + isian('Jenis', 'jenis', { pilihan: (dagang() ? ['bank', 'ewallet'] : ['server', 'bank', 'ewallet']).map(k => [k, JENIS[k]]) }) + isian('Saldo sekarang', 'saldo', { uang: 1 }), async d => { await api('POST', '/akun', d); segar(); }),
  akunUbah: d => { const a = cari(S.akun, d); formulir('Ubah akun', isian('Nama', 'nama', { nilai: a.nama, attr: 'required' }), async x => { await api('PUT', '/akun/' + a.id, x); segar(); }, { ekstra: a.jenis === 'kas' ? '' : `<button class="btn bahaya" data-aksi="akunHapus" data-id="${a.id}">Hapus akun</button>` }); },
  akunHapus: d => yakin('Hapus akun saldo?', 'Akun hanya bisa dihapus bila saldonya 0 dan tidak dipakai produk.', 'Hapus', async () => { await api('DELETE', '/akun/' + d.id); segar(); }),
  pindah: () => formulir('Isi / pindah saldo', `<p class="redup">Contoh: ${dagang() ? '' : 'isi saldo server pulsa dari rekening bank, atau '}setor uang laci ke bank.</p>${isian('Dari', 'dari', { pilihan: akunPilih(), nilai: S.akun.find(a => a.jenis === 'bank')?.id })}${isian('Ke', 'ke', { pilihan: akunPilih(), nilai: S.akun.find(a => a.jenis === 'server')?.id })}<div class="dua">${isian('Jumlah', 'jumlah', { uang: 1, attr: 'required' })}${isian('Biaya admin', 'biaya', { uang: 1 })}</div>`, async d => { await api('POST', '/akun/pindah', d); toast('Saldo dipindahkan'); segar(); }),
  sesuai: d => { const a = cari(S.akun, d); formulir(`Sesuaikan ${a.nama}`, `<p>Tercatat <b>${rp(a.saldo)}</b></p>${isian('Saldo yang sebenarnya', 'saldo', { uang: 1, attr: 'class="duit" required' })}${isian('Keterangan (opsional)', 'ket')}`, async x => { await api('POST', `/akun/${a.id}/sesuaikan`, x); toast('Saldo disesuaikan'); segar(); }); },
  mutasi: async d => { const l = await api('GET', `/akun/${d.id}/mutasi`); buka('Mutasi ' + cari(S.akun, d).nama, l.length ? `<div class="gulung"><table><thead><tr><th>Waktu</th><th>Keterangan</th><th class="kanan">Jumlah</th><th class="kanan">Saldo</th></tr></thead><tbody>${l.map(m => `<tr><td class="redup" style="white-space:nowrap">${waktu(m.waktu)}</td><td>${esc(m.jenis[0].toUpperCase() + m.jenis.slice(1))}<div class="kecil redup">${esc(m.ket)}</div></td><td class="kanan ${m.jumlah < 0 ? 'min' : 'plus'}">${m.jumlah > 0 ? '+' : ''}${rp(m.jumlah)}</td><td class="kanan">${rp(m.saldo)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="kosong">Belum ada mutasi.</p>', { luas: 1 }); },
  keluarBaru: () => formulir('Catat pengeluaran', `${isian('Keperluan', 'kategori', { attr: 'required list="kk"' })}<datalist id="kk"><option>Listrik<option>Internet<option>Gaji<option>Sewa<option>Makan<option>Perlengkapan</datalist>${isian('Jumlah', 'jumlah', { uang: 1, attr: 'class="duit" required' })}${bos() ? isian('Dibayar dari', 'akun_id', { pilihan: akunPilih() }) : '<p class="redup kecil">Diambil dari kas laci.</p>'}${isian('Keterangan (opsional)', 'ket')}`, async d => { await api('POST', '/pengeluaran', d); toast('Pengeluaran tercatat'); segar(); }),
  keluarHapus: d => yakin('Hapus pengeluaran?', 'Uangnya dikembalikan ke saldo asal.', 'Hapus', async () => { await api('DELETE', '/pengeluaran/' + d.id); segar(); }),
  userBaru: () => formUser(), userHapus: d => yakin(`Hapus ${d.n}?`, 'Akun ini langsung tidak bisa masuk lagi. Riwayat transaksinya tetap tersimpan.', 'Hapus', async () => { await api('DELETE', '/pengguna/' + d.id); toast('Akun dihapus'); segar(); }),
  userUbah: d => formUser(cari(S.pengguna, d)), dataKasir: d => dataKasir(d.id),
};
document.addEventListener('click', async e => { const b = e.target.closest('[data-aksi]'); if (!b || b.disabled) return; try { await A[b.dataset.aksi](b.dataset); } catch (x) { toast(x.message, 1); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('tr[data-aksi]')) e.target.click(); if (e.key === 'F2' && $('#nota') && !dlg.open && S.cart.length) { e.preventDefault(); bayar(); } });
mulai();
