-- supabase/migrations/024_certificate_security.sql
--
-- This duplicated 019_certificate_security.sql's certificates table under
-- an incompatible schema (verification_uuid here vs. the real, live-used
-- verification_hash column 019 actually creates -- see
-- src/lib/certificates/CertificateEngine.ts,
-- src/app/verify/certificate/[id]/page.tsx, and
-- src/lib/reports/MilestoneReportGenerator.ts, none of which has ever
-- referenced verification_uuid). Since 019 runs first, this file's
-- `CREATE TABLE IF NOT EXISTS public.certificates` was always a silent
-- no-op -- but `CREATE INDEX idx_certificates_uuid ON
-- certificates(verification_uuid)` was not: it fails outright against the
-- real (verification_hash-only) table, on a genuinely fresh database.
-- Keeping only what's actually useful against 019's real schema.

CREATE INDEX IF NOT EXISTS idx_certificates_business ON certificates(business_id);
CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);
