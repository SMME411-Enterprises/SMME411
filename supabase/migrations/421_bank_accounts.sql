-- supabase/migrations/421_bank_accounts.sql
--
-- bank_accounts never actually existed as a table: 014_trust_score_algorithm.sql's
-- trust score function already queried it (SELECT EXISTS(... FROM bank_accounts
-- WHERE business_id = ... AND verification_status = ...)), and backend/routes/
-- trust/verification.js's /banking/verify-document route already best-effort
-- wrote to it, but neither of those ever had a table to actually hit -- both
-- have been silently failing (the trust score function erroring on every
-- call that reaches it, the write caught by a try/catch that just logs a
-- warning). Meanwhile every other /banking/* route (linking, listing,
-- micro-deposit verification) stored accounts purely in an in-memory
-- global.bankAccounts object, reset to empty on every server restart.

CREATE TABLE IF NOT EXISTS bank_accounts (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  branch_code TEXT DEFAULT '',
  account_type TEXT DEFAULT 'business',
  verification_status TEXT NOT NULL DEFAULT 'processing',
  verification_method TEXT DEFAULT 'micro_deposit',
  micro_deposit_amounts JSONB,
  micro_deposit_verified BOOLEAN DEFAULT false,
  verification_attempts INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  document_name TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id, account_number)
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_business ON bank_accounts(business_id);

ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;

-- Scoped to the caller's own business from the start (see
-- 405_fix_rls_gaps.sql for why `USING (true)` for all authenticated users
-- is the wrong default here).
CREATE POLICY "bank_accounts_owner_all" ON bank_accounts
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "bank_accounts_service_role_all" ON bank_accounts
  FOR ALL TO service_role USING (true) WITH CHECK (true);
