// Only used when the app folder is served as a website. Change V to push an update.
const V = 'hsk1char-2', CORE = ['./', 'style.css', 'app.js', 'novel.js', 'scene.js', 'story.js', 'data.js', 'strokes.js', 'hanzi-writer.min.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; })));
});
