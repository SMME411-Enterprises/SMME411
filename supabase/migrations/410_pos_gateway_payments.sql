-- supabase/migrations/410_pos_gateway_payments.sql
--
-- The POS (src/lib/commerce/POSEngine.ts) has always been a purely local,
-- device-only ledger: transactions live in localStorage only, and 'card'/
-- 'mobile' sales are marked 'completed' the instant the trader records them
-- on the honest assumption that settlement already happened on some channel
-- outside this app (their own physical card machine, or a mobile money
-- app). That's a legitimate model for a trader who already owns a card
-- machine, but it gives no path for a trader who does NOT have one to
-- accept a real card/mobile payment through this app itself.
--
-- pos_gateway_payments tracks the one new real payment rail this adds: a
-- Payfast-backed "Pay by Link/QR" checkout (the same integration already
-- proven end-to-end for certificate purchases in
-- 407_certificate_issuance_hardening.sql), keyed to the POS's own
-- client-side transaction id so the local ledger and the real,
-- webhook-confirmed payment status can be reconciled.

CREATE TABLE IF NOT EXISTS pos_gateway_payments (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  local_transaction_id TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  gateway TEXT NOT NULL DEFAULT 'payfast',
  gateway_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_business ON pos_gateway_payments(business_id);
CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_local_tx ON pos_gateway_payments(local_transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_status ON pos_gateway_payments(status);

ALTER TABLE pos_gateway_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pos_gateway_payments_owner_select" ON pos_gateway_payments;
CREATE POLICY "pos_gateway_payments_owner_select" ON pos_gateway_payments
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "pos_gateway_payments_service_role_all" ON pos_gateway_payments;
CREATE POLICY "pos_gateway_payments_service_role_all" ON pos_gateway_payments
  FOR ALL TO service_role USING (true) WITH CHECK (true);
