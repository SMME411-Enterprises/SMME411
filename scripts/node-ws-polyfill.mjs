// scripts/node-ws-polyfill.mjs
//
// Preloaded via `node --import` (see the dev/start scripts in package.json)
// so it fully evaluates BEFORE the application's own module graph loads —
// that ordering guarantee is the whole point of --import, and is what makes
// both things this file does safe/necessary:
//
// 1. Load `.env.local` into process.env before anything else. A plain
//    `dotenv.config()` inside backend/server.js is too late: ES module
//    imports are hoisted and evaluated before that module's own top-level
//    code runs, so backend/shared.js (which reads process.env.SUPABASE_URL
//    etc. into a module-load-time constant) would already have evaluated
//    against an empty environment by the time server.js got to call it.
//    `--import` guarantees this file's own top-level code finishes first.
// 2. Polyfill globalThis.WebSocket so every downstream import (all ~35
//    call sites that construct a Supabase client) sees one ready, no
//    matter what order they're required in.
//
// @supabase/supabase-js always constructs a realtime client, even if the
// app never subscribes to a channel, and on Node < 22 that throws unless a
// WebSocket implementation is available — real browsers and Node 22+
// already have a native `WebSocket` global. This file is never loaded by
// Vite (it only runs via this explicit Node CLI preload) and never by Jest
// (jsdom's own WebSocket makes it unnecessary there), so plain static
// imports of `node:module`/`dotenv` here are completely safe.
import { createRequire } from 'node:module';
import dotenv from 'dotenv';

// `.env.local` holds real local/dev credentials (see .env.example,
// scripts/validate-env.js); `.env` is loaded after as a lower-priority
// fallback for any deployment that uses that name instead -- dotenv never
// overrides a variable `.env.local` already set.
dotenv.config({ path: '.env.local' });
dotenv.config();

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
