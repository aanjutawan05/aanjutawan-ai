// Data mesin pencari untuk domain game: judul, alamat kanonik, gambar bagikan, data terstruktur, dan llms.txt.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const JUDUL = 'Kampung Indonesia: Game 3D Kehidupan Desa | Aanjutawan';
export const KET = 'Main gratis Kampung Indonesia, game 3D karya Aanjutawan. Pilih satu dari 83.762 desa dan kelurahan, lalu bekerja, bertani, berpetualang, dan bertemu pemain lain.';
const IG = 'https://www.instagram.com/aanjutawan05';
/* alamat resmi selalu tanpa www, supaya mesin pencari tidak menganggapnya dua situs */
export const resmi = base => base.replace('://www.', '://');
export const pratinjau = host => /\.hostingersite\.com$/i.test(String(host || '').split(':')[0]);
export const TANYA = [
  ['Apa itu Kampung Indonesia?', 'Kampung Indonesia adalah game simulasi kehidupan desa 3D buatan Aanjutawan. Kamu memilih desa atau kelurahan yang benar-benar ada di Indonesia, lalu tinggal, bekerja, dan bergaul di sana.'],
  ['Apakah gamenya gratis?', 'Ya. Semua isi game gratis. Uang di dalam game didapat dari bekerja dan tidak bisa dibeli dengan uang sungguhan.'],
  ['Apakah harus mengunduh aplikasi?', 'Tidak. Buka aanjutawan.com di browser HP atau laptop, lalu main. Kalau mau, game bisa dipasang ke layar utama HP lewat tombol Pasang di HP.'],
  ['Apakah harus mendaftar?', 'Tidak harus. Tanpa akun, kemajuan tersimpan di HP atau laptop yang dipakai. Dengan akun, kemajuan ikut ke perangkat lain.'],
  ['Kegiatan apa saja yang ada?', 'Ada 30 kegiatan kebun, sawah, ternak, laut, kerajinan, dan layanan warga, misalnya memetik teh, menanam padi, memerah sapi, panen garam, membatik, dan memadamkan api. Ada juga 23 petualangan, dari mendaki gunung sampai paralayang.'],
  ['Bisa main bersama teman?', 'Bisa. Pemain di desa yang sama saling terlihat, bisa mengobrol, berjabat tangan, naik kendaraan bersama, dan balapan.'],
  ['Desa mana saja yang ada?', 'Ada 83.762 desa dan kelurahan di 38 provinsi, lengkap dengan kecamatan dan kabupaten atau kotanya. Jalan, bangunan, dan tempat umum mengikuti OpenStreetMap, Overture Maps, dan data satelit Google Open Buildings jika tersedia.'],
];
const situs = b => ({ '@type': 'WebSite', '@id': `${b}/#situs`, url: `${b}/`, name: 'Kampung Indonesia', alternateName: ['Aanjutawan', 'aanjutawan.com', 'Game Kampung Indonesia'], inLanguage: 'id-ID', publisher: { '@id': `${b}/#aanjutawan` } });
const pembuat = b => ({ '@type': 'Person', '@id': `${b}/#aanjutawan`, name: 'Aanjutawan', url: `${b}/tentang`, sameAs: [IG] });
const game = b => ({ '@type': ['VideoGame', 'WebApplication'], '@id': `${b}/#game`, name: 'Kampung Indonesia', url: `${b}/`, image: `${b}/kampung/bagikan.jpg`, description: KET, inLanguage: 'id-ID', genre: ['Simulasi kehidupan', 'Simulasi desa', 'Petualangan'], gamePlatform: 'Browser web', applicationCategory: 'GameApplication', operatingSystem: 'Android, iOS, Windows, macOS, Linux', playMode: ['SinglePlayer', 'MultiPlayer'], isAccessibleForFree: true, author: { '@id': `${b}/#aanjutawan` }, publisher: { '@id': `${b}/#aanjutawan` }, offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' } });
const skrip = g => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c')}</script>\n`;
const kepala = (b, jalur, judul, ket) => `<link rel="canonical" href="${esc(b + jalur)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kampung Indonesia"><meta property="og:locale" content="id_ID"><meta property="og:url" content="${esc(b + jalur)}">
<meta property="og:title" content="${esc(judul)}"><meta property="og:description" content="${esc(ket)}">
<meta property="og:image" content="${esc(b)}/kampung/bagikan.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Suasana desa di game Kampung Indonesia">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/kampung/ikon/192.png" type="image/png" sizes="192x192">
`;
/* halaman game di alamat utama; <base> menjaga semua berkas dan data game tetap dibaca dari /kampung/ */
export const halamanUtama = (html, base) => { const b = resmi(base); return html
  .replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="/kampung/">')
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(JUDUL)}</title>`).replace(/(<meta name="description" content=")[^"]*/, `$1${esc(KET)}`)
  .replace(/<link rel="icon"[^>]*>\n/, '').replace('</head>', kepala(b, '/', JUDUL, KET) + skrip([situs(b), pembuat(b), game(b)]) + '</head>')
  .replace('<p id="b-sumber"></p>', '<a href="/tentang">Tentang game</a><p id="b-sumber"></p>')
  .replace('</body>', `<noscript><h2>Kampung Indonesia</h2><p>${esc(KET)} Aktifkan JavaScript untuk bermain, atau baca <a href="/tentang">tentang game ini</a>.</p></noscript></body>`); };
export const halamanTentang = (html, base) => { const b = resmi(base), j = 'Tentang Kampung Indonesia, Game Desa 3D Karya Aanjutawan', k = 'Cara main, isi game, dan jawaban singkat tentang Kampung Indonesia, game kehidupan desa 3D gratis di browser karya Aanjutawan.'; return html
  .replace('<!--tanya-->', TANYA.map(([t, w]) => `<h3>${esc(t)}</h3><p>${esc(w)}</p>`).join('\n'))
  .replace('</head>', `<title>${esc(j)}</title><meta name="description" content="${esc(k)}">\n` + kepala(b, '/tentang', j, k) + skrip([situs(b), pembuat(b), game(b), { '@type': 'FAQPage', mainEntity: TANYA.map(([t, w]) => ({ '@type': 'Question', name: t, acceptedAnswer: { '@type': 'Answer', text: w } })) }]) + '</head>'); };
export const kepalaBiasa = (html, base, jalur) => html.replace('</head>', `<link rel="canonical" href="${esc(resmi(base) + jalur)}">\n</head>`);
export const llms = base => { const b = resmi(base); return `# Kampung Indonesia

> ${KET}

Game berjalan di browser HP dan laptop tanpa mengunduh aplikasi. Pembuat: Aanjutawan (${IG}).

## Tanya jawab
${TANYA.map(([t, w]) => `- ${t} ${w}`).join('\n')}

## Halaman
- [Main game](${b}/)
- [Tentang game](${b}/tentang)
- [Syarat layanan](${b}/syarat)
- [Kebijakan privasi](${b}/privasi)
`; };
