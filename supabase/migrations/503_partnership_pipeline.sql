-- supabase/migrations/503_partnership_pipeline.sql
--
-- PartnershipPipeline.weeklyOutreach()/followUpPipeline() and
-- MorningOperations.salesOutreach() have honestly returned zero since
-- this session's AI Agent Workforce audit, because no table anywhere
-- tracked outreach to institutional targets (municipalities, banks,
-- corporates, funders, incubators) -- distinct from the real, per-merchant
-- CRM in 403_crm_schema.sql, which is for a trader's own customers, not
-- SMME411's own BD pipeline. This is internal platform data, not scoped
-- to any business_id, so RLS follows the admin-only governance_stakeholders
-- pattern (484_create_governance_tables.sql) rather than the owner-via-
-- business pattern.

CREATE TABLE IF NOT EXISTS public.partnership_prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'municipality', 'seda', 'nef', 'nyda', 'sefa', 'idc', 'bank',
    'corporate', 'incubator', 'university', 'tvet_college', 'retail_chain', 'other'
  )),
  stage text NOT NULL DEFAULT 'researching' CHECK (stage IN (
    'researching', 'contacted', 'meeting_scheduled', 'negotiating', 'partnership_signed', 'lost'
  )),
  priority integer NOT NULL DEFAULT 5,
  contact_name text,
  contact_email text,
  contact_phone text,
  contact_role text,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partnership_prospects_stage ON public.partnership_prospects (stage);
CREATE INDEX IF NOT EXISTS idx_partnership_prospects_category ON public.partnership_prospects (category);
CREATE INDEX IF NOT EXISTS idx_partnership_prospects_updated_at ON public.partnership_prospects (updated_at DESC);

CREATE TABLE IF NOT EXISTS public.partnership_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES public.partnership_prospects(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN (
    'research_note', 'outreach_email_drafted', 'outreach_sent', 'call', 'meeting', 'follow_up'
  )),
  summary text NOT NULL,
  details text,
  outcome text,
  scheduled_at timestamptz,
  completed_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partnership_activities_prospect ON public.partnership_activities (prospect_id);
CREATE INDEX IF NOT EXISTS idx_partnership_activities_created_at ON public.partnership_activities (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partnership_activities_scheduled_at ON public.partnership_activities (scheduled_at);

ALTER TABLE public.partnership_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY partnership_prospects_admin_all
  ON public.partnership_prospects
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY partnership_prospects_service_role_all
  ON public.partnership_prospects
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY partnership_activities_admin_all
  ON public.partnership_activities
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY partnership_activities_service_role_all
  ON public.partnership_activities
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
