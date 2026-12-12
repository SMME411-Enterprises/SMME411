-- supabase/migrations/488_drop_dead_municipality_supplier_verification_schema.sql
--
-- Drops three more schema sets from the same earlier pass as 487's
-- domain_events/opportunities/intelligence_warehouse, confirmed by a full
-- repo grep to have zero real readers or writers anywhere in src/ or
-- backend/:
--
-- - municipality_dashboards + generate_municipality_dashboard()
--   (111_municipality_os.sql): a prior security pass (469, 472) already
--   found this had zero callers and locked down its grants/search_path
--   rather than removing it. It remains unreferenced, and its own
--   function body would error if ever called -- it reads
--   businesses.women_owned, youth_owned, tenant_id, trust_score,
--   growth_rate, funding_received, none of which exist as real columns.
--   A real, different municipal feature (backend/routes/municipal.js,
--   business-facing licence/service lookups) is untouched by this.
-- - supplier_network / supplier_bids / supplier_promotions
--   (112_supplier_network.sql): a "suppliers bid for orders" marketplace
--   with no real payout rail or real supplier-side adoption behind it --
--   the same no-real-backing situation as the already-declined Supplier
--   Bridge feature.
-- - verification_dimensions / verification_instances
--   (114_national_verification.sql): a generic weighted-dimension
--   verification system that would triplicate two real systems already
--   doing this job -- business_verifications' per-type booleans and
--   verification_templates' per-type document requirements -- plus
--   TrustScoreEngine.ts's own fixed, validated component vocabulary.
--
-- Dropping dead schema rather than letting a second generation of it
-- accumulate on top of the first (487).

BEGIN;

DROP FUNCTION IF EXISTS generate_municipality_dashboard(UUID, DATE, DATE);
DROP TABLE IF EXISTS municipality_dashboards CASCADE;

DROP TABLE IF EXISTS supplier_bids CASCADE;
DROP TABLE IF EXISTS supplier_promotions CASCADE;
DROP TABLE IF EXISTS supplier_network CASCADE;

DROP TABLE IF EXISTS verification_instances CASCADE;
DROP TABLE IF EXISTS verification_dimensions CASCADE;

COMMIT;
