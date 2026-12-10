-- supabase/migrations/472_drop_dead_security_definer_view_and_pin_search_paths.sql
--
-- Supabase's own security advisor flags 3 SECURITY DEFINER views
-- (bypass the caller's RLS) and 25 functions with a mutable search_path
-- (search-path-confusion risk, especially for SECURITY DEFINER ones).
--
-- Views:
-- - v_unified_verification: confirmed via a full-repo grep to have ZERO
--   real callers anywhere in src/ or backend/ (only referenced by its own
--   defining migration, 301, and the stale consolidated-migrations
--   file). Dead code carrying a real advisor ERROR for no benefit --
--   dropped outright.
-- - investor_impact_summary / public_funding_summary: confirmed real,
--   live callers (src/lib/warehouse/ImpactWarehouse.ts,
--   backend/routes/{public,impact}.js, src/components/home/HeroSection.tsx).
--   Both are PURE AGGREGATES (counts/sums across all businesses/
--   fact_business_funding, no raw per-business rows, no PII) --
--   backend/routes/impact.js's own comment already documents this as a
--   deliberate design: "investor_impact_summary is aggregate counts/sums
--   only". SECURITY DEFINER is *required* here, not a bypass to close --
--   an anonymous investor-landing-page visitor needs the real
--   platform-wide total, which their own (owner-scoped) RLS view of
--   `businesses`/`fact_business_funding` would never produce. Flipping
--   to security_invoker would silently break this for every caller
--   except service_role. Left as-is; documented here as a reviewed,
--   intentional exception (same posture as this repo's other reasoned
--   RLS/security exceptions, e.g. whatsapp_opt_outs, system_alerts).
--
-- Functions: pin search_path on every PL/pgSQL/SQL function the advisor
-- flagged, so an attacker-controlled session-level search_path can't
-- redirect an unqualified table/function reference inside them
-- (particularly important for the SECURITY DEFINER ones in this list,
-- which run with elevated privilege). Signatures below were read
-- directly from pg_proc on the live project, not guessed.

DROP VIEW IF EXISTS public.v_unified_verification;

ALTER FUNCTION public.set_tenant_context(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_db_trust_score(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_trust_score_v2(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.refresh_all_trust_scores() SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_certificate_number() SET search_path = public, pg_temp;
ALTER FUNCTION public.log_migration(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.update_bank_verification_timestamp() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_bank_trust_score(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_trust_progress(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.trigger_update_trust_progress() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_financial_health(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_financial_recommendations(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.extract_last4(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_smme411_id() SET search_path = public, pg_temp;
ALTER FUNCTION public.query_business_graph(uuid, integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_municipality_dashboard(uuid, date, date) SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_kazang_daily_summary(uuid, date) SET search_path = public, pg_temp;
ALTER FUNCTION public.sync_certificate_status_from_certification() SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_trust_score_columns() SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_certification_level_column() SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_funding_received_column() SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_business_compliance_columns() SET search_path = public, pg_temp;
ALTER FUNCTION public.is_own_business_or_funder_municipality(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.add_trust_score_component_points(uuid, text, numeric, numeric) SET search_path = public, pg_temp;
ALTER FUNCTION public.apply_wallet_balance_delta(text, numeric, boolean) SET search_path = public, pg_temp;
