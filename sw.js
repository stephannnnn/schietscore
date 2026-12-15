// Offline cache: de app werkt zonder internet na de eerste keer openen.
const CACHE = 'schijfscan-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/app.js', 'js/detect.js', 'js/targets.js', 'js/render.js', 'js/advies.js', 'js/db.js', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // netwerk eerst (nieuwe versies), cache als terugval
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
