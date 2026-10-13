-- supabase/migrations/438_fix_trust_certificate_rls_gaps.sql
--
-- scripts/check-rls-policies.js (a new CI gate that statically audits every
-- migration for RLS coverage) surfaced that these 9 tables -- the same
-- trust-score/certification subsystem already hardened once before
-- (business_dna's fabricated scoring engine fixed in an earlier pass,
-- certificate_audit_logs' own RLS gap fixed in 133) -- have NEVER had Row
-- Level Security enabled at all, in any migration, since the day each was
-- created (003_business_dna.sql, 006_certifications.sql,
-- 014_trust_score_algorithm.sql, 019_certificate_security.sql). Without
-- RLS, any anon/authenticated Supabase client (the anon key is, by design,
-- shipped to the browser) can read AND write every row directly via the
-- PostgREST API, completely bypassing backend/routes/certificates.js's own
-- authorization logic -- certificates, certifications, and badges are
-- confirmed live client-side query targets (src/lib/certificates/*,
-- src/app/verify/certificate/[id]/page.tsx), making this an actively
-- reachable gap, not just a theoretical one.
--
-- certificates/certifications/badges/certification_requirements/
-- certificate_verification_logs are intentionally public-readable (the
-- whole point of a certificate is that anyone can verify it -- see 407's
-- own "certificates are meant to be publicly verifiable" comment), so they
-- get a public SELECT policy. business_dna/score_events/
-- trust_score_timeline/trust_score_snapshots hold more granular internal
-- breakdowns (exact score deltas, revenue-growth-derived components) tied
-- to one business, so those get an owner-scoped SELECT instead, matching
-- the auth.uid() = businesses.user_id pattern 402_fix_business_ownership.sql
-- already established. All writes stay service-role-only in every case --
-- every one of these tables is only ever written by backend/routes code
-- today.

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "certificates_public_select" ON certificates;
CREATE POLICY "certificates_public_select" ON certificates FOR SELECT USING (true);
DROP POLICY IF EXISTS "certificates_service_role_all" ON certificates;
CREATE POLICY "certificates_service_role_all" ON certificates FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE certificate_verification_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "certificate_verification_logs_service_role_all" ON certificate_verification_logs;
CREATE POLICY "certificate_verification_logs_service_role_all" ON certificate_verification_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE certifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "certifications_public_select" ON certifications;
CREATE POLICY "certifications_public_select" ON certifications FOR SELECT USING (true);
DROP POLICY IF EXISTS "certifications_service_role_all" ON certifications;
CREATE POLICY "certifications_service_role_all" ON certifications FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "badges_public_select" ON badges;
CREATE POLICY "badges_public_select" ON badges FOR SELECT USING (true);
DROP POLICY IF EXISTS "badges_service_role_all" ON badges;
CREATE POLICY "badges_service_role_all" ON badges FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE certification_requirements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "certification_requirements_public_select" ON certification_requirements;
CREATE POLICY "certification_requirements_public_select" ON certification_requirements FOR SELECT USING (true);
DROP POLICY IF EXISTS "certification_requirements_service_role_all" ON certification_requirements;
CREATE POLICY "certification_requirements_service_role_all" ON certification_requirements FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE business_dna ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "business_dna_owner_select" ON business_dna;
CREATE POLICY "business_dna_owner_select" ON business_dna FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_dna.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "business_dna_service_role_all" ON business_dna;
CREATE POLICY "business_dna_service_role_all" ON business_dna FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE score_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "score_events_owner_select" ON score_events;
CREATE POLICY "score_events_owner_select" ON score_events FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = score_events.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "score_events_service_role_all" ON score_events;
CREATE POLICY "score_events_service_role_all" ON score_events FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE trust_score_timeline ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "trust_score_timeline_owner_select" ON trust_score_timeline;
CREATE POLICY "trust_score_timeline_owner_select" ON trust_score_timeline FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = trust_score_timeline.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "trust_score_timeline_service_role_all" ON trust_score_timeline;
CREATE POLICY "trust_score_timeline_service_role_all" ON trust_score_timeline FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE trust_score_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "trust_score_snapshots_owner_select" ON trust_score_snapshots;
CREATE POLICY "trust_score_snapshots_owner_select" ON trust_score_snapshots FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = trust_score_snapshots.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "trust_score_snapshots_service_role_all" ON trust_score_snapshots;
CREATE POLICY "trust_score_snapshots_service_role_all" ON trust_score_snapshots FOR ALL TO service_role USING (true) WITH CHECK (true);
