-- supabase/migrations/473_kazang_wallet_atomic_balance.sql
--
-- backend/routes/kazang.js's POST /vas/sell and completeKazangTransaction()
-- both mutate kazang_wallets.balance with a plain read-then-write (SELECT,
-- compute in JS, then a separate UPDATE/INSERT) -- no row lock, no atomic
-- SQL delta, unlike wallets.balance, which already has exactly this
-- problem solved by apply_wallet_balance_delta (468_wallet_and_pos_sync.sql).
--
-- Two concurrent POST /vas/sell calls for the same business (double-tap,
-- two open tabs) can both read the same starting kazang_wallets.balance
-- before either write lands, both pass the "currentBalance >= amount"
-- check against that same stale balance, and both then overwrite the
-- balance -- a lost update that lets the wallet be debited for more than
-- it actually held, with no DB-level floor stopping it from going
-- negative (kazang_wallets.balance had no CHECK constraint at all).
-- completeKazangTransaction's commission credit has the same read-then-
-- write shape, so two near-simultaneous distinct Kazang completions for
-- the same business can silently lose one commission credit.
--
-- This adds the same atomic, row-locked delta function for kazang_wallets
-- that 468 already added for wallets, plus a CHECK constraint as defense
-- in depth against the balance ever actually going negative. It also
-- creates the wallet row on first touch (starting at 0, never a
-- fabricated non-zero balance) inside the same locked transaction,
-- replacing the separate "insert if missing" branches currently
-- duplicated in both kazang.js call sites.

ALTER TABLE kazang_wallets
  ADD CONSTRAINT kazang_wallets_balance_nonnegative CHECK (balance >= 0);

CREATE OR REPLACE FUNCTION apply_kazang_wallet_balance_delta(
  p_business_id UUID,
  p_amount NUMERIC,
  p_allow_negative BOOLEAN DEFAULT false
) RETURNS NUMERIC AS $$
DECLARE
  v_balance NUMERIC;
  v_new_balance NUMERIC;
BEGIN
  SELECT balance INTO v_balance FROM kazang_wallets WHERE business_id = p_business_id FOR UPDATE;

  IF v_balance IS NULL THEN
    -- No kazang_wallets row yet for this business -- create one starting
    -- at 0 inside this same transaction, then re-select-for-update it, so
    -- the balance check and the eventual UPDATE below both still happen
    -- under the row lock. A concurrent first-touch from another request
    -- can race this insert; if it loses, fall through and lock the
    -- winner's row instead of erroring out (same race-tolerant shape as
    -- backend/routes/wallet.js's getOrCreateOwnWallet).
    BEGIN
      INSERT INTO kazang_wallets (business_id, balance, pending_balance, last_sync_at, created_at, updated_at)
      VALUES (p_business_id, 0, 0, NOW(), NOW(), NOW());
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;
    SELECT balance INTO v_balance FROM kazang_wallets WHERE business_id = p_business_id FOR UPDATE;
  END IF;

  v_new_balance := v_balance + p_amount;
  IF NOT p_allow_negative AND v_new_balance < 0 THEN
    RAISE EXCEPTION 'insufficient_funds';
  END IF;

  UPDATE kazang_wallets
    SET balance = v_new_balance, last_sync_at = NOW(), updated_at = NOW()
    WHERE business_id = p_business_id;

  RETURN v_new_balance;
END;
$$ LANGUAGE plpgsql;

-- Supabase grants EXECUTE on every new public-schema function to anon and
-- authenticated directly by default (separate from Postgres's own implicit
-- PUBLIC grant) -- this is exactly the gap 469_fix_user_metadata_rls_and_
-- unguarded_rpc.sql closed for 11 pre-existing functions. This function
-- takes a caller-supplied business_id with no ownership check of its own
-- (backend/routes/kazang.js resolves "own business" before calling it), so
-- it must only ever be reachable via the service-role backend, never
-- directly from anon/authenticated over PostgREST.
REVOKE EXECUTE ON FUNCTION public.apply_kazang_wallet_balance_delta(UUID, NUMERIC, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_kazang_wallet_balance_delta(UUID, NUMERIC, BOOLEAN) TO service_role;
