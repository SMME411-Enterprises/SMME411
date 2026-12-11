-- supabase/migrations/476_notnull_certificate_status_columns.sql
--
-- Both certificates.status and certifications.status allow NULL despite
-- looking like closed enums (CHECK status IN (...)) -- a CHECK against
-- an IN-list passes silently on NULL (NULL IN (...) is NULL, not FALSE),
-- so sync_certificate_status_from_certification()'s cascade trigger
-- (`IF NEW.status IN ('expired','revoked') THEN ...`) silently no-ops if
-- status is ever nulled out, desyncing child/parent status with no
-- error. Confirmed 0 existing NULL rows on both tables before applying.

ALTER TABLE public.certificates ALTER COLUMN status SET NOT NULL;
ALTER TABLE public.certifications ALTER COLUMN status SET NOT NULL;
