// 有網就攞最新，冇網就用上次存低嘅
const C = 'english-daily';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'js/app.js', 'js/ui.js', 'js/session.js', 'js/speech.js', 'js/store.js', 'js/engine.js', 'js/content.js', 'js/cloud.js', 'js/sync.js', 'js/secp256k1.js', 'js/stories.js', 'js/reader.js', ...[1, 2, 3].map(n => `content/s${n}.js`), ...[1, 2, 3, 4, 5, 6].map(n => `content/l${n}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
