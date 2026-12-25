-- supabase/migrations/507_partner_api_fintech_ngo_types.sql
--
-- agency_partners.type and partner_applications.partner_type were both
-- CHECK-constrained to exactly the 5 government-agency codes this table
-- was first built for ('sefa', 'nyda', 'seda', 'dti', 'municipality') --
-- confirmed via 409_agency_partners_and_referrals.sql and
-- 458_partner_applications.sql. The real Partner API being added now
-- (backend/routes/partners.js's new business-lookup + referral-submit
-- routes under requirePartnerApiKey) is explicitly for external fintechs
-- and NGOs integrating with SMME411's verification/credit data, neither
-- of which could ever apply or be onboarded as a partner before this --
-- the INSERT would fail the CHECK constraint outright. Widening both
-- constraints additively; no existing row's type changes.
ALTER TABLE agency_partners DROP CONSTRAINT IF EXISTS agency_partners_type_check;
ALTER TABLE agency_partners ADD CONSTRAINT agency_partners_type_check
  CHECK (type IN ('sefa', 'nyda', 'seda', 'dti', 'municipality', 'fintech', 'ngo'));

ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS partner_applications_partner_type_check;
ALTER TABLE partner_applications ADD CONSTRAINT partner_applications_partner_type_check
  CHECK (partner_type IN ('sefa', 'nyda', 'seda', 'dti', 'municipality', 'fintech', 'ngo'));
