-- supabase/migrations/451_fix_investor_impact_summary_zero_bug.sql
--
-- investor_impact_summary (412_investor_commitments_and_impact_warehouse_
-- fix.sql) computed total_businesses/new_businesses_30d/jobs_created/
-- compliance_achieved entirely from fact_business_registrations,
-- fact_jobs_created and fact_compliance_completed -- but
-- ImpactWarehouse.recordBusinessRegistration()/recordJobCreated()/
-- recordComplianceCompleted() (the only writers of those three tables)
-- have no real caller anywhere in the app (confirmed by a full-repo
-- grep): their only callers are their own admin-only, otherwise-unused
-- POST routes in backend/routes/impact.js. Result: every real signup
-- left those tables empty, so GET /api/impact/investor-evidence --
-- consumed by the real, public InvestorDashboard.tsx -- always showed
-- total_businesses/new_businesses_30d/jobs_created/compliance_achieved
-- as 0, no matter how many real businesses actually signed up, while
-- backend/lib/business-metrics.js computes the exact same "how many
-- businesses" concept correctly a few files away, straight from the
-- real `businesses` table.
--
-- Fixed here:
-- - total_businesses / new_businesses_30d: now read directly from the
--   real `businesses` table (same source business-metrics.js already
--   uses correctly), not the unwritten fact table.
-- - compliance_achieved: now counts real, non-revoked rows in the real
--   `certificates` table (019_certificate_security.sql) -- a business
--   that holds an active certificate has demonstrably completed a real
--   compliance track; no new instrumentation needed, the data already
--   exists and is live.
-- - jobs_created: left as a genuine COUNT from fact_jobs_created.
--   Nothing in this app tracks individual job-creation events anywhere
--   else, so there's no other real number to substitute -- this stays
--   an honest 0 until a real job-creation event is wired in somewhere
--   (e.g. a business self-reporting new hires), rather than a second
--   fabricated substitute. src/lib/warehouse/ImpactWarehouse.ts is
--   updated in the same change to flag this explicitly
--   (jobsCreatedTrackingExists: false) rather than let the caller
--   mistake the real 0 for "zero jobs created" vs. "not tracked yet".
CREATE OR REPLACE VIEW investor_impact_summary AS
SELECT
  (SELECT COUNT(*) FROM businesses) AS total_businesses,
  (SELECT COUNT(*) FROM businesses WHERE created_at >= NOW() - INTERVAL '30 days') AS new_businesses_30d,
  COALESCE((SELECT SUM(amount) FROM fact_business_funding WHERE status = 'approved'), 0) AS total_funding_unlocked,
  COALESCE((SELECT COUNT(DISTINCT business_id) FROM fact_business_funding WHERE status = 'approved'), 0) AS businesses_funded,
  (SELECT COUNT(*) FROM fact_jobs_created) AS jobs_created,
  (SELECT COUNT(DISTINCT business_id) FROM certificates WHERE status != 'revoked') AS compliance_achieved,
  NOW() AS snapshot_date;
