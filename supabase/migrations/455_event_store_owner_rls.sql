-- supabase/migrations/455_event_store_owner_rls.sql
--
-- event_store had RLS enabled with zero policies (439_triage_unreviewed_
-- legacy_rls_baseline.sql), correctly locked down at the time because it
-- was confirmed dead -- zero readers/writers anywhere in src/ or backend/.
-- src/lib/events/EventBus.ts's emit() now runs for real (wired from
-- src/lib/intelligence/event-tracker.ts, a browser-side caller), so a
-- real owner-scoped policy is needed for that client-side write to land.
DROP POLICY IF EXISTS "event_store_owner_select" ON event_store;
CREATE POLICY "event_store_owner_select" ON event_store
  FOR SELECT
  USING (
    aggregate_type = 'business'
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id::text = event_store.aggregate_id AND businesses.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "event_store_owner_insert" ON event_store;
CREATE POLICY "event_store_owner_insert" ON event_store
  FOR INSERT
  WITH CHECK (
    aggregate_type = 'business'
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id::text = event_store.aggregate_id AND businesses.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "event_store_admin_select" ON event_store;
CREATE POLICY "event_store_admin_select" ON event_store
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));
