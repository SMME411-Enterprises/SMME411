-- 498_pos_transactions_idempotency.sql
--
-- src/lib/api/APIClient.ts's offline queue retries a POST once the device
-- reconnects, but if the first attempt's HTTP response never made it back
-- to the browser (connection dropped again right after the server wrote
-- the row), the client has no way to know the sale already landed and
-- resubmits it -- recording the same sale twice. The client now sends a
-- stable, client-generated idempotency key with every queued mutating
-- request (same key on every retry of the same logical action); this
-- column plus its unique index lets POST /api/pos-transactions detect a
-- retried insert and return the original row instead of creating a
-- duplicate.
ALTER TABLE pos_transactions
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

-- Scoped per business (not globally unique) so a UUID collision across
-- two unrelated businesses -- astronomically unlikely anyway -- could
-- never block one business's sale because of another's key.
CREATE UNIQUE INDEX IF NOT EXISTS idx_pos_transactions_business_idempotency
  ON pos_transactions (business_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
