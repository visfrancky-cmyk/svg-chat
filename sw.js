const CACHE = 'lasheo-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'config.js', 'products.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
