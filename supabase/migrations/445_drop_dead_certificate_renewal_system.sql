-- 201_certificate_expiry.sql's renewal-tracking feature (certificate_renewals
-- table, check_expiring_certificates() function, and the renewal_status/
-- renewal_reminder_sent/last_renewal_reminder_at columns on certificates) was
-- only ever read/written by src/lib/certificates/renewal-system.ts
-- (CertificateRenewalSystem), which no route, cron, or UI component anywhere
-- in the app imports or instantiates -- confirmed via a repo-wide grep before
-- this migration was written. certificate_renewals itself has RLS enabled
-- with zero policies (Postgres denies all access), so it was already
-- unreachable even if something had tried to use it. Deleting the dead
-- source file and dropping its unused schema together rather than leaving
-- half a dead feature behind.
DROP FUNCTION IF EXISTS check_expiring_certificates();
DROP TABLE IF EXISTS certificate_renewals;

ALTER TABLE certificates
  DROP COLUMN IF EXISTS renewal_status,
  DROP COLUMN IF EXISTS renewal_reminder_sent,
  DROP COLUMN IF EXISTS last_renewal_reminder_at;
