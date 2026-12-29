// Foto kenangan: tokoh menghadap kamera, lalu gambarnya diberi bingkai nama desa dan bisa dibagikan.
import { $, esc, panel, kabar } from './ui.js';
import { bunyi } from './suara.js';
const GAYA = [['dadah', ''], ['tepuk', ''], ['jalan', 'hormat'], ['jalan', 'acung'], ['tari', '']], LB = 1080, TG = 1350;
export function buatFoto(K) {
  let aktif = false, minta = null, gaya = 0, alamat = '';
  /* dipanggil tepat sesudah gambar selesai, saat isi kanvas masih ada */
  const potret = kanvas => { if (!minta) return; const c = document.createElement('canvas'); c.width = LB; c.height = TG; const g = c.getContext('2d'), s = Math.max(LB / kanvas.width, TG / kanvas.height), w = LB / s, h = TG / s; g.imageSmoothingQuality = 'high'; g.drawImage(kanvas, (kanvas.width - w) / 2, (kanvas.height - h) / 2, w, h, 0, 0, LB, TG); const f = minta; minta = null; f([c, g]); };
  const bingkai = (g, L, nama) => {
    const jd = getComputedStyle(document.documentElement).getPropertyValue('--jd').trim() || 'sans-serif', bd = getComputedStyle(document.body).fontFamily, muat = (t, uk, f, mx) => { do g.font = f.replace('#', uk); while (g.measureText(t).width > mx && (uk -= 2) > 20); };
    const b = g.createLinearGradient(0, TG - 430, 0, TG); b.addColorStop(0, '#0000'); b.addColorStop(1, '#000c'); g.fillStyle = b; g.fillRect(0, TG - 430, LB, 430); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    const judul = K.judul() || `${L.sebut} ${L.desa}`; muat(judul, 84, `400 #px ${jd}`, LB - 120); g.fillText(judul, 60, TG - 168); muat(`${L.kab}, ${L.prov}`, 40, `700 #px ${bd}`, LB - 120); g.fillText(`${L.kab}, ${L.prov}`, 60, TG - 108); g.fillStyle = '#ffc93c'; g.font = `700 32px ${bd}`; g.fillText('Kampung Indonesia', 60, TG - 52); g.fillStyle = '#ffffffd0'; g.textAlign = 'right'; g.fillText(`${nama}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, LB - 60, TG - 52); g.textAlign = 'left';
  };
  async function ambil() {
    if (aktif) return; if (!K.boleh()) return kabar('Selesaikan dulu kegiatanmu, lalu berfoto.'); aktif = true; const pulih = K.siap(GAYA[gaya]);
    try { await new Promise(r => setTimeout(r, 1100)); const [c, g] = await Promise.race([new Promise(r => minta = r), new Promise((_, n) => setTimeout(() => n(Error('lama')), 9000))]); bunyi.klik(); const e = $('#kilat'); e.className = ''; void e.offsetWidth; e.className = 'nyala'; bingkai(g, K.L(), K.S().nama); const b = await new Promise((r, n) => c.toBlob(q => q ? r(q) : n(Error('kosong')), 'image/jpeg', .9)); K.catat('foto'); tampil(b); }
    catch { minta = null; kabar('Fotonya gagal dibuat. Coba lagi.', 'buruk'); } finally { pulih(); aktif = false; }
  }
  function tampil(b) {
    const L = K.L(), f = new File([b], `kampung-${L.desa.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`, { type: 'image/jpeg' }), bisa = !!navigator.canShare?.({ files: [f] }); URL.revokeObjectURL(alamat); alamat = URL.createObjectURL(b); const lama = alamat;
    const simpan = () => { const a = document.createElement('a'); a.href = lama; a.download = f.name; a.click(); };
    panel({ judul: 'Fotomu', html: `<img class="foto" src="${alamat}" alt="${esc(`${K.S().nama} di ${L.desa}`)}" width="${LB}" height="${TG}">`, tombol: [bisa ? { t: 'Bagikan', k: 'WhatsApp, Instagram, dan lainnya, beserta tautan ke desa ini', utama: 1, f: () => { bagikan(f); return true; } } : { t: 'Salin tautan desa ini', k: 'Tempel bersama fotonya', f: () => { K.ajak(); return true; } }, { t: 'Simpan foto', utama: !bisa, f: () => { simpan(); return true; } }, { t: 'Ulangi dengan gaya lain', f: () => { gaya = (gaya + 1) % GAYA.length; setTimeout(ambil, 50); } }] });
  }
  async function bagikan(f) { const L = K.L(); try { await navigator.share({ files: [f], title: 'Kampung Indonesia', text: `Aku sedang di ${L.sebut} ${L.desa}, ${L.kab}. Main bareng, yuk! ${K.tautan()}` }); K.S().ajak = 1; } catch (e) { if (e?.name !== 'AbortError') kabar('Tidak bisa dibagikan dari sini. Simpan fotonya dulu.', 'buruk'); } }
  return { ambil, potret, get aktif() { return aktif; } };
}
