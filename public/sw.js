const SW_VERSION = 'v20261212223000';
const CACHE_NAME = `aidellex-cache-${SW_VERSION}`;
const SHELL_ASSETS = [
  '/favicon.png',
  '/logo-192.png',
  '/logo-512.png',
  '/apple-touch-icon.png',
  '/manifest.json',
];

self.addEventListener('install', (event) => {
  // Take over immediately without waiting for existing tabs/PWA windows to close
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(SHELL_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
      .then(() =>
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
          clients.forEach((client) => {
            client.postMessage({
              type: 'AIDELLEX_SW_ACTIVATED',
              version: SW_VERSION,
            });
          });
        })
      )
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'CLEAR_ALL_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
    );
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept API routes, version checks, SW script itself, or Vite dev/HMR endpoints
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/version.json' ||
    url.pathname === '/sw.js' ||
    url.pathname.includes('hot-update') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  const acceptHeader = request.headers.get('accept') || '';
  const isHtmlNavigation =
    request.mode === 'navigate' ||
    acceptHeader.includes('text/html') ||
    url.pathname === '/' ||
    url.pathname === '/index.html';

  // 1. HTML navigations: ALWAYS Network-First (no-cache) so updates appear immediately.
  // Only fall back to cache when completely offline.
  if (isHtmlNavigation) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // 2. Vite hashed production bundles (/assets/*): Cache-First, but NEVER cache HTML fallback responses as JS/CSS
  if (url.pathname.startsWith('/assets/')) {
    const expectsCodeAsset = /\.(m?js|css)(\?|$)/i.test(url.pathname);
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) {
          const cachedType = (cached.headers.get('content-type') || '').toLowerCase();
          if (!expectsCodeAsset || !cachedType.includes('text/html')) {
            return cached;
          }
          // Purge poisoned HTML-as-JS cache entry immediately
          caches.open(CACHE_NAME).then((cache) => cache.delete(request)).catch(() => {});
        }
        return fetch(request).then((response) => {
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (expectsCodeAsset && (!response.ok || contentType.includes('text/html'))) {
            // Stale deploy hash detected -> clear caches & return error so watchdog auto-reloads cleanly
            caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
            return new Response('Stale asset bundle', { status: 503, statusText: 'Stale Bundle' });
          }
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // 3. Manifest, logos, favicons, and other local assets: Network-First so updates sync cleanly
  event.respondWith(
    fetch(request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
