-- supabase/migrations/452_business_passports.sql
--
-- src/lib/passport/BusinessPassport.ts has queried/inserted into this table
-- since it was written, but no migration ever created it -- every
-- getPassport()/getNextVersion()/getVersionHistoryList() query silently
-- returned no data, so every "versioned snapshot" was regenerated from
-- scratch (version always 1, versionHistory always empty) instead of ever
-- accumulating real history, and the one insert() was never error-checked
-- so the failure was invisible. This creates the real table so the
-- versioning that code already assumes actually works.

CREATE TABLE IF NOT EXISTS public.business_passports (
  version INTEGER NOT NULL,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  registration_number TEXT,
  tax_number TEXT,
  trust_score INTEGER NOT NULL,
  compliance_score INTEGER NOT NULL,
  funding_readiness INTEGER NOT NULL,
  supplier_rating NUMERIC NOT NULL,
  registration_status TEXT NOT NULL CHECK (registration_status IN ('unregistered', 'pending', 'registered', 'verified')),
  compliance_status JSONB NOT NULL,
  sales_history JSONB NOT NULL,
  bookkeeping_status JSONB NOT NULL,
  funding_readiness_details JSONB,
  version_history JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (business_id, version)
);

CREATE INDEX IF NOT EXISTS idx_business_passports_business_version
  ON public.business_passports (business_id, version DESC);

ALTER TABLE public.business_passports ENABLE ROW LEVEL SECURITY;

-- Unlike most tables this session has added migrations for, this one is
-- queried directly from client code (src/lib/passport/BusinessPassport.ts
-- imports the browser-facing `supabase` client, not the service-role
-- server client) -- so RLS is the real and only access gate here, not
-- defense-in-depth for a backend check.
DROP POLICY IF EXISTS "business_passports_owner_select" ON public.business_passports;
CREATE POLICY "business_passports_owner_select" ON public.business_passports
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = business_passports.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "business_passports_owner_insert" ON public.business_passports;
CREATE POLICY "business_passports_owner_insert" ON public.business_passports
  FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = business_passports.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "business_passports_admin_select" ON public.business_passports;
CREATE POLICY "business_passports_admin_select" ON public.business_passports
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));
