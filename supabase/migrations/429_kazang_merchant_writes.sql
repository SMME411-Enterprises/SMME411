-- supabase/migrations/429_kazang_merchant_writes.sql
--
-- kazang_merchants.api_key_hash was created NOT NULL (200_kazang_integration.sql)
-- back when terminal-linking fabricated a fake-looking hash as if a real
-- Kazang credential had been verified. src/lib/kazang/kazang.service.ts's
-- linkMerchantTerminal() was already fixed to stop fabricating that value
-- and insert NULL instead (self-service registration, unverified against
-- Kazang) -- but the column itself was never relaxed, so every real call
-- hit a NOT NULL constraint violation and the feature could never work.
ALTER TABLE kazang_merchants ALTER COLUMN api_key_hash DROP NOT NULL;
