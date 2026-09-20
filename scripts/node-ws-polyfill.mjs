// scripts/node-ws-polyfill.mjs
//
// Preloaded via `node --import` (see the dev/start scripts in package.json)
// so it fully evaluates BEFORE the application's own module graph loads —
// that ordering guarantee is the whole point of --import, and is what makes
// this safe: every downstream import (all ~35 call sites that construct a
// Supabase client) sees a ready globalThis.WebSocket, no matter what order
// they're required in.
//
// @supabase/supabase-js always constructs a realtime client, even if the
// app never subscribes to a channel, and on Node < 22 that throws unless a
// WebSocket implementation is available — real browsers and Node 22+
// already have a native `WebSocket` global. This file is never loaded by
// Vite (it only runs via this explicit Node CLI preload) and never by Jest
// (jsdom's own WebSocket makes it unnecessary there), so a plain static
// import of `node:module` here is completely safe.
import { createRequire } from 'node:module';

if (typeof globalThis.WebSocket === 'undefined') {
  try {
    globalThis.WebSocket = createRequire(import.meta.url)('ws');
  } catch (err) {
    console.warn(
      '⚠️ [node-ws-polyfill] Could not load `ws` to polyfill globalThis.WebSocket on Node < 22:',
      err instanceof Error ? err.message : err
    );
  }
}
