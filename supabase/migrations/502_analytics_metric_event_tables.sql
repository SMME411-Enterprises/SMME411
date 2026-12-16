-- supabase/migrations/502_analytics_metric_event_tables.sql
--
-- src/lib/analytics/metricTracker.ts has been fire-and-forget inserting
-- into these two tables since it was written, but neither ever existed --
-- every write silently failed (caught and swallowed), so nothing it logs
-- was ever persisted. Creating them for real.
--
-- metricTracker runs through src/lib/db/supabase (the isomorphic client:
-- real anon-key client in the browser, same module reused from
-- backend/routes/analytics.js in Node), so INSERT must work for anon and
-- authenticated callers, not just service_role -- matching the existing
-- world-writable-telemetry pattern already reviewed and accepted for
-- whatsapp_opt_outs and system_alerts (see scripts/check-rls-policies.js's
-- KNOWN_RLS_RISK). The payload is always plain strings/numbers (action,
-- category, label, value, metadata) with no PII, and only service_role
-- can read it back -- worst case of a forged row is noise in an
-- admin-only metrics feed.

CREATE TABLE IF NOT EXISTS public.monitoring_metrics_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name text NOT NULL,
  metric_value numeric NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_metrics_log_name_created
  ON public.monitoring_metrics_log (metric_name, created_at DESC);

ALTER TABLE public.monitoring_metrics_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY monitoring_metrics_log_service_role_all
  ON public.monitoring_metrics_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY monitoring_metrics_log_write
  ON public.monitoring_metrics_log
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.unified_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  category text NOT NULL,
  label text,
  event_value numeric,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_unified_analytics_events_category_created
  ON public.unified_analytics_events (category, created_at DESC);

ALTER TABLE public.unified_analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY unified_analytics_events_service_role_all
  ON public.unified_analytics_events
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY unified_analytics_events_write
  ON public.unified_analytics_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
