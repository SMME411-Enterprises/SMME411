-- supabase/migrations/427_certificate_signing.sql
-- Real RSA-SHA256 certificate signing, replacing the honestly-documented
-- gap noted in 006_certifications.sql/CertificateEngine.ts: verification_
-- hash was always a random, unguessable lookup token, never a signature
-- over the certificate's own fields -- nothing detected a certifications
-- row whose level/business_id/dates were altered after issuance.
--
-- These three columns are nullable: a certificate issued before this
-- migration has no signature at all, which CertificateEngine.
-- verifyCertificate() treats as "not cryptographically verifiable" (still
-- valid by status/expiry) rather than invalid. A certificate that DOES
-- carry a signature but fails to verify is treated as tampered and
-- rejected outright. See src/lib/certificates/CertificateEngine.ts and
-- backend/lib/certificate-signing.js for the signing/verification logic.

ALTER TABLE certifications
    ADD COLUMN IF NOT EXISTS signature TEXT,
    ADD COLUMN IF NOT EXISTS signature_algorithm TEXT,
    ADD COLUMN IF NOT EXISTS signing_key_version TEXT;

-- No RLS changes needed: certifications is already public-SELECT (so
-- anyone verifying a certificate can read its signature) and service-
-- role-only INSERT/UPDATE (407_certificate_issuance_hardening.sql) --
-- these new columns inherit that same policy automatically.
