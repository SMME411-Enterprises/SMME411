-- supabase/migrations/437_whatsapp_unknown_counts.sql
--
-- src/lib/whatsapp/message-processor.ts's "2 consecutive unrecognized
-- messages -> auto human handoff" rule used to track the count in a
-- plain in-memory module-level object (UNKNOWN_COUNT_MAP), so it reset
-- on every restart/redeploy and wasn't shared across horizontally-scaled
-- instances -- the rule silently degraded under real deployment
-- conditions. A dedicated table (rather than overloading
-- whatsapp_sessions, which has no uniqueness guarantee per phone and
-- serves the onboarding bot flow, not a live mutable counter).

CREATE TABLE IF NOT EXISTS whatsapp_unknown_message_counts (
  phone TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE whatsapp_unknown_message_counts ENABLE ROW LEVEL SECURITY;
