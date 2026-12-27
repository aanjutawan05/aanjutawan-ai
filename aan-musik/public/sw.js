// Utamakan jaringan supaya update langsung terasa; salinan terakhir dipakai saat offline.
const NAMA = 'aan-musik-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAMA).then(c => c.addAll(['./', 'app.css', 'app.js', 'mesin.js', 'suara.js', 'pola.js', 'nada.js', 'simpan.js', 'rekam.js', 'manifest.webmanifest', 'assets/archivo.woff2', 'assets/ikon.svg', 'assets/ikon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(NAMA).then(c => c.put(e.request, s)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
