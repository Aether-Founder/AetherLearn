/* AetherLearn service worker — hand-written (next-pwa is incompatible with
 * Next 14.2 app router, see next.config.js). Runtime-caching strategy:
 *  - navigations: network-first, fall back to cache, then /offline
 *  - /_next/static + assets: cache-first (content-hashed, safe to keep)
 *  - /api, supabase, auth: never cached
 * Data (study sets, notes, progress) lives in IndexedDB via lib/offline —
 * this SW only handles the app shell and static assets.
 */

const VERSION = 'aether-v2';
const SHELL_CACHE = `${VERSION}-shell`;
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;
const ALL_CACHES = [SHELL_CACHE, PAGE_CACHE, ASSET_CACHE];

const PRECACHE_URLS = [
  '/',
  '/offline',
  '/manifest.json',
  '/icons/aetherlearn/icon-192x192.png',
  '/icons/aetherlearn/icon-512x512.png',
];

const MAX_PAGE_ENTRIES = 300;
const MAX_ASSET_ENTRIES = 400;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !ALL_CACHES.includes(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() =>
        // Tell open tabs to reload once so they pick up the fresh bundle
        // instead of running stale cached code.
        self.clients.matchAll({ type: 'window' }).then((clients) => {
          clients.forEach((client) => client.postMessage({ type: 'aether:sw-updated' }));
        })
      )
  );
});

function trimCache(cacheName, maxEntries) {
  return caches.open(cacheName).then((cache) =>
    cache.keys().then((keys) => {
      if (keys.length <= maxEntries) return;
      return cache.delete(keys[0]).then(() => trimCache(cacheName, maxEntries));
    })
  );
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|svg|webp|gif|ico|mp3|wav)$/.test(url.pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never touch API calls, auth, or external origins (Supabase etc.)
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return;

  // HTML navigations: network-first so users get fresh pages, cache as fallback.
  // The fetch is raced against a timeout — on slow mobile networks a hanging
  // request would otherwise leave a blank page for a long time.
  if (request.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(request),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('navigation timeout')), 5000)
        ),
      ])
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then((cache) => {
              cache.put(request, copy);
              trimCache(PAGE_CACHE, MAX_PAGE_ENTRIES);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { cacheName: PAGE_CACHE });
          if (cached) return cached;
          const shell = await caches.match('/offline', { cacheName: SHELL_CACHE });
          if (shell) return shell;
          return caches.match('/offline');
        })
    );
    return;
  }

  // Static assets: cache-first (hashed filenames make this safe)
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request, { cacheName: ASSET_CACHE }).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(ASSET_CACHE).then((cache) => {
                cache.put(request, copy);
                trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES);
              });
            }
            return response;
          })
      )
    );
    return;
  }

  // Everything else same-origin (JSON content, book data, fonts):
  // network-first with cache fallback — this is what makes visited
  // content pages work offline. Timed out so slow connections fall back
  // to cache instead of hanging.
  event.respondWith(
    Promise.race([
      fetch(request),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('fetch timeout')), 8000)
      ),
    ])
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(PAGE_CACHE).then((cache) => {
            cache.put(request, copy);
            trimCache(PAGE_CACHE, MAX_PAGE_ENTRIES);
          });
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
