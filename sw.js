// Service worker de LASHÉO – source. `node scripts/build.mjs` génère sw.js
// (version + liste de précache injectées). Ne pas modifier sw.js à la main.
const VERSION = 'de25bb18c4';
const CACHE = 'lasheo-' + VERSION;
const PRECACHE = [
  "./",
  "index.html",
  "produits/visiere-50.html",
  "mentions-legales.html",
  "cgv.html",
  "confidentialite.html",
  "livraison-retours.html",
  "contact.html",
  "offline.html",
  "manifest.webmanifest",
  "style.css",
  "app.js",
  "cart-core.js",
  "config.js",
  "products.json",
  "icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];
const OFFLINE = 'offline.html';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(PRECACHE.map(url => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('lasheo-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const putInCache = (request, response) => {
  if (!response || !response.ok || response.type !== 'basic') return response;
  const copy = response.clone();
  caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
  return response;
};

// Pages : réseau d'abord (contenu toujours à jour), cache puis page hors ligne en secours.
const handleNavigation = request =>
  fetch(request)
    .then(response => putInCache(request, response))
    .catch(() =>
      caches.match(request, { ignoreSearch: true })
        .then(hit => hit || caches.match(OFFLINE))
        .then(hit => hit || new Response('Hors ligne', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))
    );

// Fichiers statiques : cache d'abord, mise à jour en arrière-plan.
const handleAsset = request =>
  caches.match(request).then(hit => {
    const refresh = fetch(request).then(response => putInCache(request, response)).catch(() => null);
    if (hit) { refresh.catch(() => {}); return hit; }
    return refresh.then(response => response || new Response('', { status: 504 }));
  });

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? handleNavigation(request) : handleAsset(request));
});
