// Izin dan langganan pemberitahuan di HP, serta hadiah mengajak teman.
import { tanyaServer, daring } from './daring.js';
import { rp, panel, kabar } from './ui.js';
import { bunyi } from './suara.js';
export const HADIAH_AJAK = 50000; const KUNCI = 'kampung-indonesia-ajakan';
const un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/* kode pengajak dari tautan, disimpan sampai tokohnya dibuat; hanya untuk pemain yang belum punya simpanan */
export function catatAjakan(baru) { const a = new URLSearchParams(location.search).get('a'); try { if (baru && /^[0-9a-f]{12}$/.test(a || '')) localStorage.setItem(KUNCI, a); } catch { } }
export function ambilAjakan() { try { const a = localStorage.getItem(KUNCI); localStorage.removeItem(KUNCI); return a || ''; } catch { return ''; } }
export function buatKabarHp(K) {
  const S = () => K.S(), bisa = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; let tik = 12, sibuk = false;
  const daftar = async () => { await navigator.serviceWorker.register('sw.js', { scope: './' }); return navigator.serviceWorker.ready; };
  const kirim = async minta => { const { kunci } = await tanyaServer('/kabar', { aksi: 'kunci' }), r = await daftar(); let s = await r.pushManager.getSubscription(); if (s && s.options?.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey))) !== btoa(String.fromCharCode(...un(kunci)))) { await s.unsubscribe(); s = null; } if (!s) { if (!minta && Notification.permission !== 'granted') return; s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un(kunci) }); } await tanyaServer('/kabar', { aksi: 'simpan', sub: s.toJSON(), z: -new Date().getTimezoneOffset() / 60, d: (S().kawan || []).map(q => q.i) }); };
  async function nyala() { if (sibuk) return; sibuk = true; try { const i = await Notification.requestPermission(); if (i !== 'granted') return kabar(i === 'denied' ? 'Browser memblokir pemberitahuan. Izinkan lewat pengaturan situs di browsermu.' : 'Pemberitahuan belum diizinkan.', 'buruk'); await kirim(true); S().notif = 1; K.simpan(); kabar('Pemberitahuan menyala.', 'baik'); bunyi.sukses(); } catch (e) { kabar(e.tolak || /server/.test(e.message) ? e.message : 'Pemberitahuan gagal dinyalakan di browser ini.', 'buruk'); } finally { sibuk = false; } }
  async function mati() { if (sibuk) return; sibuk = true; try { await tanyaServer('/kabar', { aksi: 'hapus' }); const r = await navigator.serviceWorker.getRegistration('./'); await (await r?.pushManager.getSubscription())?.unsubscribe(); delete S().notif; K.simpan(); kabar('Pemberitahuan dimatikan.'); } catch (e) { kabar(e.message, 'buruk'); } finally { sibuk = false; } }
  const hidup = () => S().notif && bisa() && Notification.permission === 'granted';
  function buka() {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent), pasang = !bisa() && ios;
    panel({ judul: 'Pemberitahuan di HP', sub: hidup() ? 'Sedang menyala' : 'Sedang mati', html: pasang ? '<p>Di iPhone, pasang dulu game ini ke layar utama lewat tombol <b>Pasang di HP</b> di halaman depan. Setelah itu buka dari ikonnya.</p>' : bisa() ? '<p>Kamu diberi tahu saat:</p><ul class="langkah"><li>pemain lain membeli di kiosmu</li><li>teman tetapmu sedang bermain</li><li>hadiah harian belum diambil, sekali pada sore hari</li></ul><p>Tidak ada pemberitahuan malam hari, dan bisa dimatikan kapan saja.</p>' : '<p>Browser ini belum mendukung pemberitahuan. Coba lewat Chrome.</p>', tombol: [bisa() && (hidup() ? { t: 'Matikan pemberitahuan', f: () => { mati(); } } : { t: 'Nyalakan pemberitahuan', utama: 1, f: () => { nyala(); } }), { t: 'Tutup' }].filter(Boolean) });
  }
  // ---------- hadiah mengajak ----------
  async function terima() { const s = S(); if (!s.oleh || s.pd !== undefined || !(s.hit.makan || s.misi > 0)) return; const ke = s.oleh; try { const j = await tanyaServer('/undangan', { ke }); if (S() !== s) return; delete s.oleh; if (j.ok) { K.ubah({ uang: HADIAH_AJAK }); bunyi.sukses(); kabar(`Hadiah datang lewat ajakan teman: ${rp(HADIAH_AJAK)}!`, 'baik'); } K.simpan(); } catch { /* dicoba lagi nanti */ } }
  async function ambil() { const s = S(); if (!s.ajak) return; try { const j = await tanyaServer('/undangan', { aksi: 'lihat' }); if (S() !== s) return; const b = j.n - (s.und || 0); s.und = j.n; if (b > 0) { K.ubah({ uang: b * HADIAH_AJAK }); bunyi.sukses(); kabar(`${j.nama.slice(-b).join(', ')} bergabung lewat ajakanmu. Hadiah ${rp(b * HADIAH_AJAK)}!`, 'baik'); } K.simpan(); } catch { } }
  return { buka, nyala, mati, hidup, tik(dt) { if ((tik -= dt) > 0) return; tik = 90; if (!S().daring || daring.status !== 'nyambung') { tik = 5; return; } terima(); ambil(); if (hidup() && K.hariKirim !== new Date().getDate()) { K.hariKirim = new Date().getDate(); kirim(false).catch(() => {}); } }, segera() { tik = 0; } };
}
