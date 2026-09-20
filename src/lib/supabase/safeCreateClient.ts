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
// have a native WebSocket.
let wsTransport: unknown;
if (typeof WebSocket === 'undefined') {
  try {
    wsTransport = eval('require')('ws');
  } catch (err) {
    // `ws` unavailable (e.g. an edge runtime) — leave undefined and let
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
