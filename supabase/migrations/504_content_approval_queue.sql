-- supabase/migrations/504_content_approval_queue.sql
--
-- Real queue backing the admin-approved content dispatch the user asked
-- for: MorningOperations.marketingContent()'s WhatsApp daily tip and
-- AfternoonOperations.publishContent()'s newsletter both used to either
-- no-op or hardcode false. Content is generated and queued here; nothing
-- sends until an admin explicitly approves a row via
-- backend/routes/agents.js's /agents/content/send-* endpoints.
CREATE TABLE IF NOT EXISTS public.content_approval_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'newsletter')),
  title text NOT NULL,
  body text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'rejected')),
  sent_count integer,
  failed_count integer,
  opted_out_count integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_content_approval_queue_status ON public.content_approval_queue (status, created_at DESC);

ALTER TABLE public.content_approval_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY content_approval_queue_admin_all
  ON public.content_approval_queue
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY content_approval_queue_service_role_all
  ON public.content_approval_queue
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
