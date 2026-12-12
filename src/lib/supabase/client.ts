import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseClient } from './safeCreateClient';

const getEnvVar = (key: string, fallback: string = ''): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }
  try {
    const metaEnv = new Function('return typeof import.meta !== "undefined" ? import.meta.env : null')();
    if (metaEnv && metaEnv[key]) {
      return metaEnv[key] as string;
    }
  } catch (err) {
    // Ignore error in environments without import.meta
  }
  return fallback;
};

// Vite only inlines VITE_-prefixed vars into the browser bundle, so those
// are authoritative for the client. We also accept the bare SUPABASE_URL /
// SUPABASE_ANON_KEY names as a fallback (matching .env.example and the
// server-side code in backend/ and src/lib/agents/*) in case a build tool
// or SSR context exposes process.env directly.
const rawUrl = getEnvVar('VITE_SUPABASE_URL', '') || getEnvVar('SUPABASE_URL', '');
const rawAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY', '') || getEnvVar('SUPABASE_ANON_KEY', '');

export const isSupabaseConfigured = Boolean(
  rawUrl && 
  rawAnonKey && 
  !rawUrl.includes('placeholder.supabase.co') && 
  !rawAnonKey.includes('placeholder')
);

if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.info(
    'ℹ️ [SUPABASE CLIENT] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not configured. Running in offline/local mock database mode.'
  );
}

const supabaseUrl = rawUrl || 'https://placeholder.supabase.co';
const supabaseAnonKey = rawAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';

export const supabase: SupabaseClient = createSupabaseClient(supabaseUrl, supabaseAnonKey);

