// src/lib/db/supabase.ts
import { supabase as realSupabaseClient, isSupabaseConfigured } from '../supabase/client';
import { offlineMockClient } from './offlineMockClient';

/**
 * The single data-access entry point the rest of the app imports.
 *
 * - Real Supabase project configured -> every `supabase.from(...)` call
 *   here hits the actual, RLS-protected Postgres database via
 *   @supabase/supabase-js (src/lib/supabase/client.ts).
 * - Not configured (no credentials, or running in a test/offline context)
 *   -> falls back to the localStorage-backed mock in ./offlineMockClient.ts,
 *   so the app still runs and demos correctly without a live backend.
 *
 * Soft-deleted rows: the offline mock auto-hides rows with a non-null
 * `deleted_at` unless a query explicitly filters on that column. A real
 * Postgres table does not do this automatically — enforce it either with
 * an RLS policy or by adding `.is('deleted_at', null)` to the query.
 *
 * `count`: the offline mock always computes a row count. The real
 * PostgREST client only returns `count` when the query opts in with
 * `.select('*', { count: 'exact' })`.
 */
export const supabase: any = isSupabaseConfigured ? realSupabaseClient : offlineMockClient;
