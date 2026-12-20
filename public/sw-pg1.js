/* Scoped service worker for the PG1 book PWA.
 * Registered only on /books/praktijkboek-gedragstherapie-1 with scope
 * /books/praktijkboek-gedragstherapie-1, so it never controls other pages.
 *  - navigations under the scope: network-first, cached for offline fallback
 *  - the book's book.json: cached so the reader works offline
 *  - everything else: untouched (no respondWith -> normal network)
 */

const VERSION = 'pg1-v1';
const CACHE = `${VERSION}-runtime`;
const SCOPE = '/books/praktijkboek-gedragstherapie-1';
const BOOK_JSON = '/content/books/praktijkboek-gedragstherapie-1/book.json';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add('/offline'))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  const isBookJson = url.pathname === BOOK_JSON;
  const isScopedNavigation = request.mode === 'navigate' && url.pathname.startsWith(SCOPE);
  if (!isBookJson && !isScopedNavigation) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then(
          (cached) => cached || caches.match('/offline') || Response.error()
        )
      )
  );
});
