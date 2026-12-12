-- supabase/migrations/432_investors_and_sponsor_listings.sql
--
-- `investors` and `sponsor_listings` never actually existed as tables:
-- backend/routes/investors.js's GET/POST /api/investors and
-- backend/routes/sponsors.js's GET/POST /api/sponsors and the
-- /payments/payfast-itn webhook already read/write them via Supabase, with
-- every call silently failing (caught and logged, or in sponsors.js's POST
-- case now correctly surfaced as a 500 per the fix in backend/routes/
-- sponsors.js) and falling back to a non-durable store instead -- an
-- in-memory Map in backend/db/sqlite.js (despite its filename, not actual
-- SQLite -- it resets to empty on every server restart) for investors.js,
-- and a plain in-process array for sponsors.js. Neither registered
-- investor nor paid sponsor listing has ever actually survived a restart
-- or been visible across multiple server instances. Creating the tables
-- the code already assumes exist, matching their columns exactly, rather
-- than building a new feature.
--
-- Same known gap already documented for agency_partners/investor_commitments:
-- no real investor-user or sponsor-user identity/auth system exists, so
-- these self-service forms (POST /api/investors, POST /api/sponsors) stay
-- public, and reading/updating is service-role only via the already
-- admin-gated (investors.js) or webhook-only (sponsors.js) backend routes.

CREATE TABLE IF NOT EXISTS investors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  fund_type TEXT DEFAULT 'Venture & Growth',
  ticket_size TEXT DEFAULT 'R100,000 - R1,000,000',
  asset_allocation TEXT DEFAULT 'R10,000,000',
  active_deals INTEGER DEFAULT 1,
  min_ticket TEXT DEFAULT 'R50,000',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE investors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "investors_service_role_all" ON investors;
CREATE POLICY "investors_service_role_all" ON investors
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS sponsor_listings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  logo_text TEXT DEFAULT 'SMME',
  logo_bg TEXT DEFAULT 'bg-indigo-600',
  expiry_date TEXT,
  duration_days INTEGER DEFAULT 30,
  fee_paid NUMERIC(10,2) DEFAULT 299,
  payment_confirmed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sponsor_listings_payment_confirmed ON sponsor_listings(payment_confirmed);

ALTER TABLE sponsor_listings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sponsor_listings_service_role_all" ON sponsor_listings;
CREATE POLICY "sponsor_listings_service_role_all" ON sponsor_listings
  FOR ALL TO service_role USING (true) WITH CHECK (true);
