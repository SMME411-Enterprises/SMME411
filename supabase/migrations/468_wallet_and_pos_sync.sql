-- supabase/migrations/468_wallet_and_pos_sync.sql
--
-- src/lib/wallet/WalletEngine.ts and src/lib/commerce/POSEngine.ts ran
-- entirely on browser localStorage, with no backend table backing wallet
-- balance, wallet transaction history, or POS sales history at all. A
-- trader using the POS/wallet from a phone and a tablet got two entirely
-- separate, never-reconciled sales ledgers and wallet balances; clearing
-- site data, reinstalling the browser, or switching devices permanently
-- wiped the trader's whole sales history and wallet balance with no
-- server-side recovery path. This creates the real tables and an atomic
-- balance-mutation function; backend/routes/wallet.js and backend/routes/
-- pos-transactions.js are the real endpoints the engines now call.

CREATE TABLE IF NOT EXISTS wallets (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL UNIQUE REFERENCES businesses(id) ON DELETE CASCADE,
  balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  cash_drawer_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id TEXT PRIMARY KEY,
  wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'payment', 'refund', 'fee')),
  amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
  description TEXT,
  reference TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet ON wallet_transactions (wallet_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pos_transactions (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(12,2) NOT NULL,
  tax NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  gateway_payment_id TEXT,
  customer_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_pos_transactions_business ON pos_transactions (business_id, created_at DESC);

ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wallets_owner_select" ON wallets;
CREATE POLICY "wallets_owner_select" ON wallets
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "wallets_service_role_all" ON wallets;
CREATE POLICY "wallets_service_role_all" ON wallets
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "wallet_transactions_owner_select" ON wallet_transactions;
CREATE POLICY "wallet_transactions_owner_select" ON wallet_transactions
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "wallet_transactions_service_role_all" ON wallet_transactions;
CREATE POLICY "wallet_transactions_service_role_all" ON wallet_transactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "pos_transactions_owner_select" ON pos_transactions;
CREATE POLICY "pos_transactions_owner_select" ON pos_transactions
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "pos_transactions_service_role_all" ON pos_transactions;
CREATE POLICY "pos_transactions_service_role_all" ON pos_transactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- All real writes go through backend/routes/wallet.js (service-role
-- connection), never a direct client-side insert/update -- same owner-
-- select-only / service-role-all shape already used for loan_disbursements
-- and funding_applications (408_funding_real_tables_and_disbursement.sql).

-- Atomically applies a balance delta under a row lock (SELECT ... FOR
-- UPDATE), the same pattern as add_trust_score_component_points
-- (465_trust_score_atomic_update.sql) -- without this, two concurrent
-- deposit/debit requests for the same wallet (two devices open at once)
-- could both read the same starting balance before either write landed,
-- silently losing one of the two changes. Raises insufficient_funds
-- rather than returning a negative balance when p_allow_negative is false.
CREATE OR REPLACE FUNCTION apply_wallet_balance_delta(
  p_wallet_id TEXT,
  p_delta NUMERIC,
  p_allow_negative BOOLEAN DEFAULT false
) RETURNS NUMERIC AS $$
DECLARE
  v_balance NUMERIC;
  v_new_balance NUMERIC;
BEGIN
  SELECT balance INTO v_balance FROM wallets WHERE id = p_wallet_id FOR UPDATE;
  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'wallet_not_found';
  END IF;

  v_new_balance := v_balance + p_delta;
  IF NOT p_allow_negative AND v_new_balance < 0 THEN
    RAISE EXCEPTION 'insufficient_funds';
  END IF;

  UPDATE wallets SET balance = v_new_balance, updated_at = NOW() WHERE id = p_wallet_id;
  RETURN v_new_balance;
END;
$$ LANGUAGE plpgsql;
