-- supabase/migrations/439_triage_unreviewed_legacy_rls_baseline.sql
--
-- Individual triage of the 49 tables scripts/check-rls-policies.js flagged
-- as UNREVIEWED_LEGACY_BASELINE (never had RLS enabled). Each one was
-- checked against the actual application code -- not assumed -- to find
-- every real reader/writer (src/**, backend/**) before deciding its policy:
--
-- GROUP 1 (43 tables): LOCK DOWN, no client policy at all.
--   Of these, 28 have ZERO code anywhere (src/ or backend/) that reads or
--   writes them -- they are dead schema from abandoned/duplicated engines
--   (the lowercase event-bus.ts cluster's event sourcing tables, the
--   recommendation-engine.ts/renewal-system.ts/EventStore.ts modules that
--   nothing imports, orphaned CRM/supplier/verification/timeline tables).
--   14 more ARE read/written, but only from backend/routes/*.js via
--   backend/shared.js or src/lib/supabase/serverClient.ts, which both
--   prefer SUPABASE_SERVICE_ROLE_KEY -- a real service-role connection
--   bypasses RLS entirely, so enabling RLS with zero policies does not
--   break that backend code; it only closes the anon/authenticated gap.
--   `sessions` joins this group too: it's a leftover table from the
--   pre-Supabase-Auth custom scheme in 002_auth.sql (user_id references
--   a legacy `users` table, not Supabase auth.users/auth.uid()), nothing
--   ever INSERTs into it, and gdpr-popia.ts's one DELETE call passes a
--   *business* id where this table expects that legacy user id -- so it
--   already never matches a real row. A policy keyed on auth.uid() would
--   assert a correspondence to that legacy user-id space that cannot be
--   verified from here; locking it down like the rest of this group is
--   the honest, strictly-safer choice without asserting an unverified
--   ownership model.
--
-- GROUP 2 (5 tables): fact_business_registrations, fact_jobs_created,
--   fact_sales_transactions, fact_compliance_completed, fact_business_funding.
--   Confirmed read with the anon-key client directly from the PUBLIC home
--   page (src/components/home/HeroSection.tsx) and the municipality
--   dashboards (src/components/municipality/*.tsx) -- these are read-only
--   aggregate warehouse facts, genuinely meant to be publicly readable.
--   Writes stay service-role only (src/lib/warehouse/ImpactWarehouse.ts,
--   backend-side).
--
-- GROUP 3 (1 table): business_insights. Confirmed read with the anon-key
--   client, scoped by business_id, from src/lib/intelligence/insightsService.ts
--   (imported by src/components/ai/AIBusinessManager.tsx). Owner-scoped
--   SELECT only, matching the same businesses.user_id = auth.uid() pattern
--   migration 438 already used for certificates/trust_score_timeline etc.
--   No client code writes this table, so no write policy is added.
--
-- After this migration, scripts/check-rls-policies.js's
-- UNREVIEWED_LEGACY_BASELINE list is emptied in the same commit -- every
-- one of these 49 either now has a real policy (Groups 2-3) or RLS enabled
-- with a reviewed, deliberate zero-policy deny-all posture (Group 1), which
-- is itself a real, intentional review outcome, not a gap left unexamined.

-- ============================================================
-- GROUP 1: lock down. ENABLE RLS, intentionally no policy for
-- anon/authenticated. service_role continues to bypass RLS.
-- ============================================================

-- Dead: zero readers/writers anywhere in src/ or backend/.
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE migration_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE directory_search_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE domain_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_step_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE rule_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE intelligence_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE intelligence_warehouse ENABLE ROW LEVEL SECURITY;
ALTER TABLE graph_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE graph_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictive_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE municipality_dashboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_network ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_dimensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificate_renewals ENABLE ROW LEVEL SECURITY;

-- Backend/service-role-only: real readers/writers exist, but only in
-- backend/routes/*.js via the service-role client.
ALTER TABLE financial_trust_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_adapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_aggregates ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_intelligence ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_knowledge_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_quotes ENABLE ROW LEVEL SECURITY;

-- Legacy pre-Supabase-Auth table, dead for writes, its one reader is a
-- no-op against real data (see header comment).
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- GROUP 2: public read-only warehouse facts.
-- ============================================================
ALTER TABLE fact_business_registrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read fact_business_registrations" ON fact_business_registrations;
CREATE POLICY "Public can read fact_business_registrations" ON fact_business_registrations
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE fact_jobs_created ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read fact_jobs_created" ON fact_jobs_created;
CREATE POLICY "Public can read fact_jobs_created" ON fact_jobs_created
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE fact_sales_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read fact_sales_transactions" ON fact_sales_transactions;
CREATE POLICY "Public can read fact_sales_transactions" ON fact_sales_transactions
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE fact_compliance_completed ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read fact_compliance_completed" ON fact_compliance_completed;
CREATE POLICY "Public can read fact_compliance_completed" ON fact_compliance_completed
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE fact_business_funding ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read fact_business_funding" ON fact_business_funding;
CREATE POLICY "Public can read fact_business_funding" ON fact_business_funding
  FOR SELECT TO anon, authenticated USING (true);

-- ============================================================
-- GROUP 3: business_insights -- owner-scoped SELECT only.
-- ============================================================
ALTER TABLE business_insights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can read their own business insights" ON business_insights;
CREATE POLICY "Owners can read their own business insights"
ON business_insights
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM businesses b
    WHERE b.id = business_insights.business_id
    AND b.user_id = auth.uid()
  )
);
