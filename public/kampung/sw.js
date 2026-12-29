// Hanya menerima pemberitahuan. Sengaja tidak menyimpan berkas game, supaya pemain selalu memakai versi terbaru.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { } e.waitUntil(self.registration.showNotification(d.t || 'Kampung Indonesia', { body: d.b || '', icon: 'ikon/192.png', badge: 'ikon/192.png', tag: d.t || 'kampung', lang: 'id' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(a => (a = a.filter(c => /^\/(kampung\/)?$/.test(new URL(c.url).pathname)))[0] ? a[0].focus() : self.clients.openWindow('/kampung/'))); });
