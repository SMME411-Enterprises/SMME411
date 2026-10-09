-- supabase/migrations/422_fix_overpermissive_rls_policies.sql
-- Closes three RLS policies discovered during a fresh security sweep that
-- granted unrestricted write access to any caller holding the public anon
-- key (shipped in every browser bundle), not just the app's own
-- authenticated flows:
--
-- 1. business_trust_stack: "Allow write access to business trust stack"
--    (FOR ALL TO public USING (true) WITH CHECK (true)) let anyone directly
--    rewrite any business's Trust Score composition via PostgREST, with no
--    scoping to the owning business or any real role check. The one
--    client-side writer (src/lib/trust/trust-stack.ts's
--    addTrustVerification) is unreferenced anywhere in the app today, but
--    the policy itself was the actual exposure regardless of whether any
--    current UI calls it -- PostgREST honors it for any direct REST
--    request. Dropped entirely; writes to this table should go through a
--    real server-side verification path when that's built, using the
--    service-role key.
--
-- 2. business_rules / workflow_instances: each already had a correct
--    "Service role can manage ..." policy for the real write path -- both
--    tables are only ever written by src/lib/rules/rules-engine.ts, which
--    uses createServerSupabaseClient(), a server-only privileged client
--    (verified by search: no client-side code reads or writes either
--    table). The "Public insert/update/delete" policies alongside them,
--    added "to prevent client-side failures" per their own comment, were
--    unrestricted CRUD for every unauthenticated caller -- papering over
--    whatever client error actually caused it rather than fixing it, with
--    nothing in the app actually relying on client-side access to begin
--    with. Dropped.
--
-- 3. certificate_audit_logs: "Allow insert access to certificate audit
--    logs" (FOR INSERT TO public WITH CHECK (true)) let anyone forge an
--    audit-log row for any certificate_id, including action_type
--    'generate'/'revoke' entries that never happened -- undermining the
--    one property an audit log needs (that its entries can be trusted).
--    No code anywhere currently inserts into this table (verified by
--    search), so nothing depends on public insert access either. Dropped;
--    public SELECT is kept since the audit trail itself isn't sensitive
--    to read.

BEGIN;

DROP POLICY IF EXISTS "Allow write access to business trust stack" ON public.business_trust_stack;

DROP POLICY IF EXISTS "Public insert workflow_instances" ON workflow_instances;
DROP POLICY IF EXISTS "Public update workflow_instances" ON workflow_instances;
DROP POLICY IF EXISTS "Public delete workflow_instances" ON workflow_instances;

DROP POLICY IF EXISTS "Public insert business_rules" ON business_rules;
DROP POLICY IF EXISTS "Public update business_rules" ON business_rules;
DROP POLICY IF EXISTS "Public delete business_rules" ON business_rules;

DROP POLICY IF EXISTS "Allow insert access to certificate audit logs" ON certificate_audit_logs;

COMMIT;
