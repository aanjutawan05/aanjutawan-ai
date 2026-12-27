// Pekerja luring (service worker) halaman kasir: menyimpan tampilan aplikasi supaya tetap terbuka saat internet mati.
// Data toko dan antrean transaksi diurus app.js; permintaan /api dan halaman owner tidak disentuh.
const ISI = '__ISI__', NAMA = 'kasir-' + ISI.versi;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAMA); await c.addAll(ISI.inti);
  await Promise.allSettled(ISI.aset.map(a => c.add(a))); // gambar yang gagal diambil tidak membatalkan pemasangan
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kasir-') && k !== NAMA) await caches.delete(k);
  await self.clients.claim();
})()));
const jaringan = async (r, ms) => { const b = new AbortController(), t = setTimeout(() => b.abort(), ms); try { return await fetch(r, { signal: b.signal }); } finally { clearTimeout(t); } };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    if (!['/', '/kasir', '/index.html'].includes(u.pathname)) return;
    return e.respondWith(jaringan(r, 6000).then(x => { if (x.status >= 500) throw 0; return x; }).catch(async () => (await caches.match('/kasir')) || Response.error()));
  }
  if (/^\/(assets|foto)\//.test(u.pathname) || (/^\/app\.(js|css)$/.test(u.pathname) && u.search)) e.respondWith((async () => {
    const ada = await caches.match(r); if (ada) return ada;
    const x = await fetch(r); if (x.status === 200) { const c = await caches.open(NAMA); c.put(r, x.clone()).catch(() => {}); } return x;
  })());
});
