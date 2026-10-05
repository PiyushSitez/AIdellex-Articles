const CACHE_NAME = 'aidellex-cache-v4';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/favicon.png',
  '/favicon.png?v=6',
  '/favicon-32x32.png',
  '/favicon-32x32.png?v=6',
  '/favicon-16x16.png',
  '/favicon-16x16.png?v=6',
  '/favicon.ico',
  '/favicon.ico?v=6',
  '/logo.png',
  '/logo-192.png',
  '/logo-192.png?v=6',
  '/logo-512.png',
  '/logo-512.png?v=6',
  '/apple-touch-icon.png',
  '/apple-touch-icon.png?v=6',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  // Instantly take over without waiting for tabs to close
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('Pre-caching some assets failed:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Purging legacy cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Only handle GET requests and local scope
  if (event.request.method !== 'GET') return;
  if (!url.origin.startsWith(self.location.origin)) return;

  // Avoid caching development environment websockets or dynamic admin dashboards
  if (url.pathname.startsWith('/api') || url.pathname.includes('hot-update') || url.pathname.startsWith('/@')) {
    return;
  }

  // Network-first strategy for logos and manifest to ensure installed mobile PWAs update assets immediately
  const isLogoOrManifest = url.pathname.includes('logo') || url.pathname.includes('manifest') || url.pathname.includes('favicon') || url.pathname.includes('apple-touch-icon');

  if (isLogoOrManifest) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Stale-while-revalidate for standard assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) {
            return response;
          }
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return response;
        })
        .catch(() => cachedResponse);

      return cachedResponse || networkFetch;
    })
  );
});
