-- supabase/migrations/20261221072517_recreate_storage_buckets.sql
--
-- Applied directly via the Supabase MCP tool during the eu-west-1 ->
-- eu-west-2 region migration (2026-12-20/21). Recreates the two real
-- Storage buckets the old project has ("smme411 bucket" public,
-- "db-backups" private) -- neither bucket, nor its creation, was ever
-- tracked by a checked-in migration file (buckets were created once,
-- outside any migration, back when the old project was first set up), so
-- there was nothing to replay here; this INSERT is the real, matching
-- bucket configuration confirmed against the old project at migration
-- time. Backfilled here purely so the Supabase GitHub integration's
-- remote-vs-local migration reconciliation check has a local file for
-- this real, already-applied remote version.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types, avif_autodetection)
VALUES
  ('smme411 bucket', 'smme411 bucket', true, null, null, false),
  ('db-backups', 'db-backups', false, null, null, false)
ON CONFLICT (id) DO NOTHING;
