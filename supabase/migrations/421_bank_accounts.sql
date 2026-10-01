-- supabase/migrations/421_bank_accounts.sql
--
-- bank_accounts never actually existed as a table: 014_trust_score_algorithm.sql's
-- trust score function already queried it (SELECT EXISTS(... FROM bank_accounts
-- WHERE business_id = ... AND verification_status = ...)), and backend/routes/
-- banking.js's routes (the live, mounted-at-/api/banking implementation --
-- see that file's own routes for /accounts, /verify, /verify-document,
-- /verify-amounts, /score/:businessId) already read/write it via both
-- Supabase and a local SQLite mirror, but neither ever had a Supabase table
-- to actually hit -- the trust score function erroring on every call that
-- reaches it, the Supabase writes caught by try/catch and just logged,
-- silently falling back to the SQLite copy only. A separate, now-removed
-- duplicate /banking/* implementation also lived in backend/routes/trust/
-- verification.js, shadowed at this exact path by banking.js's earlier
-- mount order in backend/server.js (and already flagged by banking.js's
-- own in-code comment as "a separate, duplicate route that drifted out of
-- sync") -- that duplicate stored accounts purely in an in-memory
-- global.bankAccounts object, reset to empty on every server restart, and
-- has been deleted rather than fixed in place.
--
-- Columns match what backend/routes/banking.js actually writes: micro_deposit_1/
-- micro_deposit_2 (its primary pair) plus micro_deposit_amounts (a JSONB
-- array it also writes for forward compatibility with readers that expect
-- an array).

CREATE TABLE IF NOT EXISTS bank_accounts (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  account_holder_name TEXT,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  branch_code TEXT DEFAULT '',
  account_type TEXT DEFAULT 'business',
  verification_status TEXT NOT NULL DEFAULT 'processing',
  verification_method TEXT DEFAULT 'micro_deposit',
  micro_deposit_1 NUMERIC,
  micro_deposit_2 NUMERIC,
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
