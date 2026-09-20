import type { SupabaseClient, SupabaseClientOptions } from '@supabase/supabase-js';
import { createSupabaseClient } from './safeCreateClient';

// Every privileged server-side module (the AI agents, the automation /
// workflow / rules engines, and backend/shared.js) needs to resolve its own
// Supabase credentials the same way: prefer the service-role key, since
// these modules write to tables like audit_logs, notifications and
// business_rules that anon-level RLS policies aren't meant to allow, and
// fall back to an anon key only if no service-role key is configured.
//
// Before this file existed, ~10 of those modules each duplicated this
// env-var precedence inline, and it had drifted in src/lib/agents/*: those
// 7 files preferred VITE_SUPABASE_ANON_KEY over SUPABASE_SERVICE_ROLE_KEY —
// the opposite of every other server module, and wrong for agent code that
// writes audit log entries and reads across arbitrary businesses.
export function getServerSupabaseUrl(): string {
  return (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://placeholder.supabase.co'
  );
}

export function getServerSupabaseKey(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder'
  );
}

export function createServerSupabaseClient<Database = any>(
  options?: SupabaseClientOptions<any>
): SupabaseClient<Database> {
  return createSupabaseClient<Database>(getServerSupabaseUrl(), getServerSupabaseKey(), options);
}
