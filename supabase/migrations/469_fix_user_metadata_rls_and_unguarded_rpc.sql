-- supabase/migrations/469_fix_user_metadata_rls_and_unguarded_rpc.sql
--
-- Two real, live gaps surfaced by Supabase's own security advisor
-- (get_advisors) after bootstrapping all prior migrations against a real
-- project for the first time:
--
-- 1. Four RLS policies gate access on
--    `auth.jwt() -> 'user_metadata' ->> ...` (daily_action_feeds x2,
--    tenants, impact_warehouse_logs -- 021/023/005). `user_metadata` is
--    directly editable by the signed-in user themselves via
--    supabase.auth.updateUser({ data: {...} }) -- a user could set their
--    own user_metadata.platform_role to 'FUNDER' or
--    user_metadata.tenant_id to any UUID and pass these policies outright.
--    Confirmed via a full repo grep that nothing anywhere currently reads
--    or writes `tenant_id`/`platform_role` on user_metadata OR
--    app_metadata -- no admin flow grants either today, so this was never
--    actually exploited, but the policy itself is the real exposure
--    regardless of whether anything currently populates the claim.
--    Fixed by switching to `app_metadata`, which only a service-role call
--    (supabase.auth.admin.updateUserById) can ever set -- never the user
--    themselves. This is the same no-op-today-but-closes-the-real-hole
--    posture already used for several RLS fixes in this migration history
--    (e.g. 440's agency_partners/fact_* gaps).
--
-- 2. 11 SECURITY DEFINER functions had no ownership check AND were still
--    reachable via PostgREST's /rest/v1/rpc/<name> by anon/authenticated
--    -- not because any migration explicitly granted that, but because
--    Postgres grants EXECUTE on a new function to PUBLIC by default
--    unless the creating migration explicitly revokes it, and none of
--    these ever did. A repo-wide grep of every real `.rpc(...)` call site
--    (src/**, backend/**) confirms:
--      - calculate_financial_health, calculate_trust_progress,
--        query_business_graph, capture_benchmark_snapshots: real callers
--        exist, but every one of them already uses
--        createServerSupabaseClient()/the service-role backend client
--        (financial-trust-centre.ts, trust-centre-service.ts,
--        backend/lib/business-graph.js, backend/routes/
--        benchmark-snapshots.js) -- never the browser/anon-key client.
--      - calculate_bank_trust_score, calculate_db_trust_score,
--        calculate_trust_score_v2, calculate_kazang_daily_summary,
--        generate_financial_recommendations,
--        generate_municipality_dashboard, handle_new_user(): zero callers
--        anywhere in src/ or backend/ today (several of these write real
--        rows -- business/trust-score/wallet-adjacent state -- for a
--        caller-supplied business_id/municipality_id with no ownership
--        check of any kind, so this was a live, unauthenticated write
--        path despite having no legitimate caller yet).
--    get_peer_benchmarks (both overloads, 420/457) is deliberately left
--    reachable: it already has a real internal ownership check
--    (`AND user_id = auth.uid()`), so a non-owner call already fails with
--    a raised exception regardless of grants -- that's the one function
--    in this flagged set actually designed for direct client/RPC use.
--    Revoking the default PUBLIC grant closes the gap for the rest
--    without touching any real caller, all of which already go through
--    service_role (which this REVOKE does not affect -- service_role
--    bypasses grant checks the same way it bypasses RLS).

-- ============================================================
-- 1. user_metadata -> app_metadata
-- ============================================================

DROP POLICY IF EXISTS "Users can view actions belonging to their tenant company" ON public.daily_action_feeds;
CREATE POLICY "Users can view actions belonging to their tenant company"
ON public.daily_action_feeds
FOR SELECT
USING (
    tenant_id = ((auth.jwt() -> 'app_metadata' ->> 'tenant_id')::uuid)
    AND deleted_at IS NULL
);

DROP POLICY IF EXISTS "Authorized systems can append actions into tenant workspace" ON public.daily_action_feeds;
CREATE POLICY "Authorized systems can append actions into tenant workspace"
ON public.daily_action_feeds
FOR INSERT
WITH CHECK (
    tenant_id = ((auth.jwt() -> 'app_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

DROP POLICY IF EXISTS "Users can view tenants they belong to" ON public.tenants;
CREATE POLICY "Users can view tenants they belong to"
ON public.tenants
FOR SELECT
USING (
    id = ((auth.jwt() -> 'app_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

DROP POLICY IF EXISTS "Institutions can view fully anonymized economic trends" ON public.impact_warehouse_logs;
CREATE POLICY "Institutions can view fully anonymized economic trends"
ON public.impact_warehouse_logs
FOR SELECT
USING (
    auth.role() = 'authenticated' AND
    ((auth.jwt() -> 'app_metadata' ->> 'platform_role') IN ('FUNDER', 'MUNICIPALITY_ADMIN'))
);

-- ============================================================
-- 2. Revoke EXECUTE on backend-only/dead SECURITY DEFINER functions.
--    Supabase grants EXECUTE on every new `public`-schema function to
--    `anon` and `authenticated` directly (its own PostgREST-exposure
--    default), *separate* from the implicit PUBLIC grant Postgres itself
--    adds -- revoking only FROM PUBLIC leaves anon/authenticated's own
--    direct grant in place (confirmed live: pg_proc.proacl still showed
--    anon=X/postgres, authenticated=X/postgres after a PUBLIC-only
--    revoke). Both must be revoked explicitly. service_role is
--    unaffected either way (it bypasses grant checks entirely);
--    re-granting it explicitly anyway, matching this repo's existing
--    convention (e.g. 457_...sql's capture_benchmark_snapshots) of being
--    explicit rather than relying on that bypass alone.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.calculate_bank_trust_score(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_bank_trust_score(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_db_trust_score(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_db_trust_score(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_financial_health(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_financial_health(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_kazang_daily_summary(UUID, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_kazang_daily_summary(UUID, DATE) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_trust_progress(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_trust_progress(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.calculate_trust_score_v2(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_trust_score_v2(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.capture_benchmark_snapshots() FROM PUBLIC, anon, authenticated;
-- Already explicitly granted TO service_role in 457_benchmark_snapshots_and_region_scoping.sql.

REVOKE EXECUTE ON FUNCTION public.generate_financial_recommendations(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_financial_recommendations(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.generate_municipality_dashboard(UUID, DATE, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_municipality_dashboard(UUID, DATE, DATE) TO service_role;

REVOKE EXECUTE ON FUNCTION public.query_business_graph(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.query_business_graph(UUID, INTEGER) TO service_role;

-- handle_new_user() is an AFTER INSERT trigger on auth.users
-- (007_auth_profiles.sql) -- trigger invocation never checks the
-- invoking role's EXECUTE privilege on the function, so revoking here
-- does not affect the trigger and needs no replacement grant.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
