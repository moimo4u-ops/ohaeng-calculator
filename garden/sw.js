// 인터넷이 될 때는 늘 새 파일을 받고, 안 될 때만 저장해 둔 파일을 써요.
const CACHE = 'ohaeng-garden-1';
const FILES = ['./', 'style.css', 'plants.js', 'rules.js', 'art.js', 'game.js', 'title.woff2', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ohaeng-garden-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const nav = e.request.mode === 'navigate', key = nav ? './' : e.request;
  e.respondWith((nav ? fetch(e.request) : fetch(e.request, { cache: 'no-cache' })).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(q => q.put(key, c))); } return r; }).catch(() => caches.match(key)));
});
