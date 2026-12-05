// License-compliant App Shell Service Worker for Explore Around You.
// Caches ONLY own-origin application shell files (HTML, JS, CSS, worker, bundled icons/covers).
// Never bulk-caches or redistributes third-party map tiles, OSM/Mapbox POIs, or external APIs.

const CACHE_NAME = 'explorearoundyou-shell-v1';

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(Promise.resolve());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Strictly own-origin app assets only; never cache third-party map tiles or APIs.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request).then(hit => hit || caches.match(self.registration.scope)))
    );
    return;
  }

  const isStaticAsset = /\/(_next\/static\/|images\/|icons\/|maplibre-gl-worker\.mjs|manifest\.webmanifest|app-icon\.svg|apple-touch-icon\.png)/.test(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
