// Service worker του Cinema SKG.
// - Σελίδες: πρώτα από το δίκτυο (για φρέσκο πρόγραμμα). Αν δεν υπάρχει σύνδεση,
//   δείχνει την τελευταία αποθηκευμένη έκδοση της σελίδας.
// - Αρχεία του Next (/_next/static), λογότυπα και εικονίδια: από την cache (δεν αλλάζουν).
// - Τα /api/ και το /admin δεν αποθηκεύονται ποτέ.
const VERSION = 'v2';
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((cache) => cache.add('/')).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![PAGES, STATIC].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            // Όλες οι παραλλαγές (?day=…&movie=…) είναι η ίδια σελίδα: κρατάμε μία, το "/".
            caches.open(PAGES).then((cache) => cache.put('/', copy));
          }
          return response;
        })
        .catch(async () => (await caches.match('/')) || Response.error())
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || /^\/logo-[\w-]+\.png$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
});
