-- supabase/migrations/430_whatsapp_handoff_tickets.sql
--
-- message-processor.ts's triggerAgentHandoff/getHandoffQueue used to keep
-- the entire human-advisor handoff queue in a single in-process array
-- (HANDOFF_TICKETS). A backend restart or redeploy -- routine in any
-- container/serverless deployment -- silently wiped every pending ticket,
-- including ones raised by a billing dispute or a user stuck for two
-- consecutive messages, with no record anywhere that they ever existed.
-- It also never worked across more than one server instance.

CREATE TABLE IF NOT EXISTS whatsapp_handoff_tickets (
  id TEXT PRIMARY KEY,
  phone_number TEXT NOT NULL,
  business_name TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_AGENT' CHECK (status IN ('PENDING_AGENT', 'IN_PROGRESS', 'RESOLVED')),
  priority TEXT NOT NULL DEFAULT 'HIGH' CHECK (priority IN ('HIGH', 'MEDIUM', 'URGENT')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_handoff_tickets_status ON whatsapp_handoff_tickets(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_handoff_tickets_created_at ON whatsapp_handoff_tickets(created_at);

ALTER TABLE whatsapp_handoff_tickets ENABLE ROW LEVEL SECURITY;

-- Written and read only by the backend (service role) -- the inbound
-- WhatChimp webhook creates tickets, and the admin-gated
-- GET /api/whatsapp/whatchimp/handoff-queue route (requireWhatsAppAdminOrAuth)
-- reads them. No end-user client reads or writes this table directly.
DROP POLICY IF EXISTS "whatsapp_handoff_tickets_service_role_all" ON whatsapp_handoff_tickets;
CREATE POLICY "whatsapp_handoff_tickets_service_role_all" ON whatsapp_handoff_tickets
  FOR ALL TO service_role USING (true) WITH CHECK (true);
