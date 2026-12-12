// public/sw.js - Use Workbox with revision hashes

importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js')

workbox.core.setCacheNameDetails({
  prefix: 'smme411',
  suffix: 'v1',
  precache: 'precache',
  runtime: 'runtime'
})

// Precache with revision hashes
workbox.precaching.precacheAndRoute([
  { url: '/index.html', revision: null },
  { url: '/manifest.json', revision: null },
  // Revision hashes injected at build time
])

// Runtime caching for API responses
workbox.routing.registerRoute(
  ({url}) => url.pathname.startsWith('/api/'),
  new workbox.strategies.NetworkFirst({
    cacheName: 'api-cache',
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 5 * 60
      })
    ]
  })
)

// Image caching
workbox.routing.registerRoute(
  ({request}) => request.destination === 'image',
  new workbox.strategies.CacheFirst({
    cacheName: 'image-cache',
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 30 * 24 * 60 * 60
      })
    ]
  })
)

// Background Sync for the offline action queue (src/lib/offline-first.ts).
//
// The actual queue lives in IndexedDB and is only ever read/written with
// full knowledge of how to call each backend endpoint (auth tokens,
// request shapes) inside the page's own JS (OfflineFirstEngine.syncNow /
// processAction) -- re-implementing that here, in the service worker,
// would mean duplicating and maintaining that logic twice. Instead this
// handler relays the Background Sync event to any open page(s) via
// postMessage, so the browser can wake sync even when the page missed the
// 'online' event (tab backgrounded, OS deferred the event, etc.) -- the
// page is still the one that actually flushes the queue. If no page is
// open when 'sync' fires, nothing happens here; the queue is flushed the
// next time a page opens and sees it's online (the existing fallback
// path), since a bare service worker has no page session/auth context to
// safely call these endpoints with.
self.addEventListener('sync', (event) => {
  if (event.tag === 'offline-queue') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => client.postMessage({ type: 'TRIGGER_OFFLINE_SYNC' }));
      })
    );
  }
});
