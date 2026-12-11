-- supabase/migrations/478_pin_search_path_kazang_rpc.sql
--
-- The Kazang atomic-balance RPC (473_kazang_wallet_atomic_balance.sql)
-- was added after 472's search_path-pinning sweep across the then-25
-- advisor-flagged functions, so it was never covered and still showed
-- up as a fresh function_search_path_mutable finding.

ALTER FUNCTION public.apply_kazang_wallet_balance_delta(uuid, numeric, boolean) SET search_path = public, pg_temp;
