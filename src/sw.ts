// src/sw.ts -- built into dist/sw.js by vite-plugin-pwa's injectManifest
// strategy (see vite.config.ts), which replaces the self.__WB_MANIFEST
// placeholder below with the real list of built asset URLs + content
// hashes at build time (vite-plugin-pwa's own workbox-build dependency
// handles the actual injection; nothing here does that by hand).
//
// Previously this file was public/sw.js, hand-written, and did
// `importScripts('https://storage.googleapis.com/workbox-cdn/...')` to
// load Workbox at runtime -- a hard dependency on fetching an external
// CDN script for the one component whose entire job is working without a
// network connection. It also had no real precache list at all (a
// comment claimed "revision hashes injected at build time", but nothing
// in the build ever did that) and no caching route for scripts/styles,
// so a fully offline revisit after the very first load could fail to
// load the app's own JS/CSS. Both are fixed here: Workbox is now a real
// npm dependency bundled into this file (no CDN fetch at all), and
// precacheAndRoute's manifest is populated for real by vite-plugin-pwa.
/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

// The triple-slash lib reference above only pulls in webworker ambient
// types for this file's own type-check pass -- it doesn't leak into the
// rest of the project (which targets the DOM lib, incompatible with
// webworker's own conflicting globals) because this file is already a
// module (it has top-level imports), which scopes the reference locally.
declare const self: ServiceWorkerGlobalScope;

// vite.config.ts's build.rollupOptions.manualChunks and the
// injectManifest.globIgnores below (vite.config.ts) both exclude the same
// few large, rarely-used vendor chunks (pdf/charts/qr/ai) from eager
// preloading -- they're cached here opportunistically instead (the
// StaleWhileRevalidate route below) the first time a feature that needs
// one is actually used, rather than forcing every offline-capable device
// to download them upfront just to get basic offline support.
precacheAndRoute(self.__WB_MANIFEST);

// Runtime caching for API responses
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 5 * 60
      })
    ]
  })
);

// Image caching
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'image-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 30 * 24 * 60 * 60
      })
    ]
  })
);

// Scripts/styles not covered by the precache manifest above (the
// excluded large vendor chunks, or any future chunk added between
// deploys that a given device hasn't precached yet) -- served from cache
// immediately when offline, refreshed in the background when online, so
// a feature visited once keeps working offline afterward even if it
// wasn't part of the initial precache set.
registerRoute(
  ({ request }) => request.destination === 'script' || request.destination === 'style',
  new StaleWhileRevalidate({
    cacheName: 'app-shell-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 200,
        maxAgeSeconds: 30 * 24 * 60 * 60
      })
    ]
  })
);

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
self.addEventListener('sync', (event: any) => {
  if (event.tag === 'offline-queue') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => client.postMessage({ type: 'TRIGGER_OFFLINE_SYNC' }));
      })
    );
  }
});
