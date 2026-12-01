-- supabase/migrations/453_business_events_owner_insert.sql
--
-- business_events (034_business_intelligence_engine.sql) has RLS enabled
-- (439_triage_unreviewed_legacy_rls_baseline.sql) but no policy at all --
-- a default-deny table that only the service role could ever write to.
-- Its only writer so far (BusinessIntelligenceEngine.trackEvent(), always
-- called server-side) never needed more than that. CertificateEngine.ts's
-- finalizeCertificateIssuance() now also writes a real event here, and
-- while its only confirmed live caller today is already server-side, this
-- adds the owner-scoped policy a browser-context caller would need too,
-- consistent with every other per-business table in this schema.
DROP POLICY IF EXISTS "business_events_owner_select" ON public.business_events;
CREATE POLICY "business_events_owner_select" ON public.business_events
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = business_events.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "business_events_owner_insert" ON public.business_events;
CREATE POLICY "business_events_owner_insert" ON public.business_events
  FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = business_events.business_id AND businesses.user_id = auth.uid()
  ));
