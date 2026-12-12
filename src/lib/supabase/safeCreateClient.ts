import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';

// @supabase/supabase-js always constructs a realtime client, even if the
// caller never subscribes to a channel, and on Node < 22 that throws
// synchronously unless a WebSocket implementation is supplied explicitly
// (real browsers and Node 22+ already have a native `WebSocket` global).
// This app has ~35 call sites across src/lib/** and backend/ that each
// construct their own Supabase client — rather than duplicate the
// workaround at every one, they all go through this single factory.
//
// `eval('require')` (not a plain `require(...)` call) keeps bundlers like
// Vite from trying to statically resolve/bundle `ws` into the browser
// build; real browsers never hit this branch at all since they already
// have a native WebSocket. It also covers the production server, which
// runs as an esbuild-bundled CommonJS file (dist/server.cjs) with a real
// `require`, and Jest (ts-jest transpiles to CommonJS, and jsdom's own
// WebSocket means this branch isn't even reached there anyway).
//
// It does NOT cover `npm run dev`, which runs backend/server.js directly
// as genuine ESM via tsx — plain ESM has no `require` binding at all. A
// top-level-await + dynamic import('node:module') fallback was tried here
// and reverted: ts-jest cannot transpile top-level await to CommonJS at
// all ("Must use import to load ES Module"), and that error hits every
// test that transitively imports this file, not just the dev-server path.
// The dev/ESM case is instead handled once, globally, before any app code
// loads: see scripts/node-ws-polyfill.mjs, preloaded via `node --import`
// in the `dev` and `start` npm scripts, which sets globalThis.WebSocket
// so @supabase/realtime-js's own environment detection finds it exactly
// like a native WebSocket — no per-call-site transport option needed.
// Vite/rolldown and esbuild both print a "direct eval" warning for the
// line below -- that's expected and safe to ignore here, not a bug to
// silence by changing the mechanism: see the dynamic-import/top-level-await
// history above, which was tried, reverted, and documented precisely
// because it broke ts-jest. The warning is a one-line build-log line with
// no runtime effect; swapping it out risks resurrecting that regression.
let wsTransport: unknown;
if (typeof WebSocket === 'undefined') {
  try {
    wsTransport = eval('require')('ws');
  } catch (err) {
    // `require` doesn't exist in this context (e.g. genuine ESM without
    // the node-ws-polyfill preload) — leave undefined and let
    // supabase-js throw its own descriptive error only if realtime is
    // actually used.
  }
}

export function createSupabaseClient<Database = any>(
  url: string,
  key: string,
  options?: SupabaseClientOptions<any>
): SupabaseClient<Database> {
  if (!wsTransport) {
    return createClient<Database>(url, key, options);
  }
  return createClient<Database>(url, key, {
    ...options,
    realtime: {
      transport: wsTransport as never,
      ...options?.realtime,
    },
  });
}
