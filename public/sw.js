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
