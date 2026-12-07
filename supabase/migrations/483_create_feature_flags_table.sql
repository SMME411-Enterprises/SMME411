-- Backs src/lib/features/FeatureFlags.ts, the real runtime flag system
-- MunicipalityOS.tsx (and others) actually gate rendering on via
-- isEnabled(). Previously in-memory only -- every flag reset to its
-- hardcoded default on every page load/server restart, and setFlag()
-- only console.log'd, never persisted anywhere. This table gives it
-- real, durable, cross-session persistence.
CREATE TABLE public.feature_flags (
  flag_key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  percentage integer CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100)),
  allowed_users uuid[],
  allowed_businesses uuid[],
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

-- Flags gate rendering before any auth check in some callers
-- (MunicipalityOS.tsx checks the flag before any login state), so reads
-- must be open to anon too -- a flag's enabled/disabled state is not
-- sensitive.
CREATE POLICY feature_flags_select_all ON public.feature_flags
  FOR SELECT TO public
  USING (true);

CREATE POLICY feature_flags_admin_write ON public.feature_flags
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY feature_flags_service_role_all ON public.feature_flags
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

INSERT INTO public.feature_flags (flag_key, enabled) VALUES
  ('municipality_dashboard', true),
  ('agency_portal', true),
  ('public_directory', true),
  ('funding_marketplace', true),
  ('ai_coach', true),
  ('offline_mode', true),
  ('benchmarking', true),
  ('success_stories', true);
