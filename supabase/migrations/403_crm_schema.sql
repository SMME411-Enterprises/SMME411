-- supabase/migrations/403_crm_schema.sql
--
-- The Stakeholder CRM (src/components/crm/CRMPage.tsx) had no backing
-- tables at all -- src/lib/crm/crm-service.ts read/wrote exclusively to
-- browser localStorage (contacts, deals, interactions, campaigns, quotes),
-- and the one mounted backend router (backend/routes/crm.js) was a
-- separate, unauthenticated, in-memory-array implementation that the
-- frontend never actually called for CRUD. Every "Contact Registered" /
-- "Deal Created" toast implied a real saved business record, but nothing
-- was ever persisted server-side, visible on another device, or isolated
-- per business. This migration adds real tables, scoped and isolated the
-- same way businesses/onboarding_progress already are (see
-- 402_fix_business_ownership.sql): every row belongs to a business_id,
-- and RLS only lets a business's own owner (auth.uid() = businesses.user_id)
-- see or touch its rows.

CREATE TABLE IF NOT EXISTS crm_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  company_name TEXT,
  role TEXT,
  type TEXT NOT NULL DEFAULT 'retail_customer'
    CHECK (type IN ('retail_customer', 'wholesale_client', 'supplier', 'partner', 'funder')),
  email TEXT,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  address TEXT,
  township TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'lead'
    CHECK (stage IN ('lead', 'contacted', 'nurturing', 'verified', 'active_client', 'vip_client', 'at_risk', 'churned')),
  lead_score INTEGER NOT NULL DEFAULT 50 CHECK (lead_score BETWEEN 0 AND 100),
  tags TEXT[] NOT NULL DEFAULT '{}',
  notes JSONB NOT NULL DEFAULT '[]',
  total_purchases NUMERIC(12,2) NOT NULL DEFAULT 0,
  order_count INTEGER NOT NULL DEFAULT 0,
  last_interaction_date TIMESTAMPTZ,
  popia_consent BOOLEAN NOT NULL DEFAULT false,
  consent_date TIMESTAMPTZ,
  preferred_channel TEXT NOT NULL DEFAULT 'whatsapp',
  credit_limit NUMERIC(12,2),
  outstanding_balance NUMERIC(12,2),
  -- Populated only on demand (a real Gemini call, see backend/routes/crm.js
  -- POST /contacts/:id/ai-recommendation) rather than shipped as static
  -- seed text pretending to be a live AI recommendation.
  ai_recommendation TEXT,
  ai_recommendation_generated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_crm_contacts_business ON crm_contacts(business_id);

CREATE TABLE IF NOT EXISTS crm_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_phone TEXT,
  company_name TEXT,
  title TEXT NOT NULL,
  value NUMERIC(12,2) NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'prospecting'
    CHECK (stage IN ('prospecting', 'qualification', 'proposal_quote', 'negotiation', 'closed_won', 'closed_lost', 'invoiced', 'paid')),
  probability INTEGER NOT NULL DEFAULT 50 CHECK (probability BETWEEN 0 AND 100),
  expected_close_date DATE,
  products JSONB NOT NULL DEFAULT '[]',
  payment_terms TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_deals_business ON crm_deals(business_id);
CREATE INDEX IF NOT EXISTS idx_crm_deals_contact ON crm_deals(contact_id);

CREATE TABLE IF NOT EXISTS crm_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE CASCADE,
  contact_name TEXT,
  type TEXT NOT NULL,
  summary TEXT NOT NULL,
  details TEXT,
  "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  staff_name TEXT,
  outcome TEXT,
  value NUMERIC(12,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_interactions_business ON crm_interactions(business_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_contact ON crm_interactions(contact_id);

CREATE TABLE IF NOT EXISTS crm_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email')),
  target_segment TEXT NOT NULL DEFAULT 'all',
  template_id TEXT,
  content TEXT NOT NULL,
  total_recipients INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  opted_out_count INTEGER NOT NULL DEFAULT 0,
  -- Real reply/engagement attribution would need inbound-message
  -- correlation this app doesn't have yet -- left at 0 rather than a
  -- fabricated percentage (see backend/routes/crm.js POST /outreach/send).
  response_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'completed', 'failed')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_campaigns_business ON crm_campaigns(business_id);

CREATE TABLE IF NOT EXISTS crm_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  quote_number TEXT NOT NULL,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  issue_date DATE,
  expiry_date DATE,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  vat NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'sent', 'accepted', 'declined', 'converted_invoice')),
  terms TEXT,
  payment_bank TEXT,
  bank_account_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_quotes_business ON crm_quotes(business_id);

-- RLS: same owner-via-business pattern as 402_fix_business_ownership.sql.
-- A caller only sees/touches CRM rows for a business they themselves own;
-- the backend's service-role client (backend/shared.js) bypasses this for
-- the ownership-verifying queries it does before every write.
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['crm_contacts', 'crm_deals', 'crm_interactions', 'crm_campaigns', 'crm_quotes']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "%s_owner_all" ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "%s_owner_all" ON %I FOR ALL USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())) WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))',
      tbl, tbl
    );

    EXECUTE format('DROP POLICY IF EXISTS "%s_service_role_all" ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "%s_service_role_all" ON %I FOR ALL TO service_role USING (true) WITH CHECK (true)',
      tbl, tbl
    );
  END LOOP;
END $$;
