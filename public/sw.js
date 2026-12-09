// Service worker του Cinema SKG.
// - Σελίδες: πρώτα από το δίκτυο (για φρέσκο πρόγραμμα). Αν δεν υπάρχει σύνδεση,
//   δείχνει την τελευταία αποθηκευμένη έκδοση της σελίδας.
// - Αρχεία του Next (/_next/static), λογότυπα και εικονίδια: από την cache (δεν αλλάζουν).
// - Τα /api/ και το /admin δεν αποθηκεύονται ποτέ.
const VERSION = 'v3';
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
          // Όλες οι παραλλαγές της αρχικής (?day=…&movie=…) είναι η ίδια σελίδα: κρατάμε μία, το "/".
          // Οι σελίδες ταινιών/κινηματογράφων αποθηκεύονται η καθεμία στη δική της διεύθυνση.
          if (response.ok) {
            const copy = response.clone();
            const key = url.pathname === '/' ? '/' : url.pathname;
            caches.open(PAGES).then((cache) => cache.put(key, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(url.pathname === '/' ? '/' : url.pathname)) || (await caches.match('/')) || Response.error())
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
