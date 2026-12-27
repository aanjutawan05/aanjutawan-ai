// Utamakan jaringan supaya update langsung terasa; salinan terakhir dipakai saat offline.
const NAMA = 'aan-musik-5';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAMA).then(c => c.addAll(['./', 'app.css', 'app.js', 'mesin.js', 'suara.js', 'pola.js', 'nada.js', 'simpan.js', 'sosial.js', 'api.js', 'logika.js', 'mp3.js', 'vendor/lamejs.js', 'rekam.js', 'efek.js', 'alat.js', 'master.js', 'kerja.js', 'tukang.js', 'regang.js', 'aset.js', 'telinga.js', 'klip.js', 'olah.js', 'lirik.js', 'gabung.js', 'kolab.js', 'ide.js', 'rilis.js', 'midi.js', 'pisah-kerja.js', 'vendor/ort.js', 'vendor/ort-wasm-simd-threaded.js', 'manifest.webmanifest', 'assets/archivo.woff2', 'assets/ikon.svg', 'assets/ikon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const j = new URL(e.request.url).pathname;
  if (e.request.method !== 'GET' || j.includes('/api/') || j.startsWith('/admin') || j.includes('/berkas/') || j.includes('/model/') || j.endsWith('.gz') || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(NAMA).then(c => c.put(e.request, s)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
