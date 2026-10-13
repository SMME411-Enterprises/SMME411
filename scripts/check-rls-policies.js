// scripts/check-rls-policies.js
//
// This project has independently discovered the same shape of bug at least
// five separate times across its history (business_trust_stack,
// business_rules/workflow_instances, certificate_audit_logs,
// kazang_merchants, onboarding_progress): a table with Row Level Security
// either never enabled, or enabled with a policy that grants INSERT/UPDATE/
// DELETE to every signed-in user (or the public) with a bare `USING (true)`
// -- effectively no access control at all. Every one of those was found by
// a human reading migrations one at a time, months after the table shipped.
//
// This script is a standing, automated version of that same reading: it
// statically parses every supabase/migrations/*.sql file (in order, so a
// later ALTER TABLE ... ENABLE ROW LEVEL SECURITY or DROP/CREATE POLICY
// correctly supersedes an earlier one) and flags, for each table:
//   1. RLS never enabled at all (no policy can matter if RLS is off).
//   2. A write-capable policy (ALL/INSERT/UPDATE/DELETE) granted to a role
//      other than service_role, whose USING/WITH CHECK clause is a bare
//      `true` (or the clause is omitted entirely, which Postgres treats as
//      an implicit `true`) -- i.e. "any signed-in user can write any row".
//
// This is necessarily a heuristic over SQL text, not a connection to a real
// database: it cannot evaluate a complex USING expression, and it cannot
// see policies this codebase's migrations don't define (e.g. defaults
// applied directly in the Supabase dashboard). It is a floor, not a
// ceiling. Known-reviewed intentional cases (service_role, genuinely
// public read-only data) are tracked in KNOWN_RLS_RISK below with a
// one-line reason -- add to that list only after actually reading the
// policy, never to silence a real finding.
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const migrationsDir = path.join(projectRoot, 'supabase', 'migrations');

// table -> reason this table's RLS posture was reviewed and is INTENTIONAL
// (e.g. a genuinely public reference table, or a policy this codebase's own
// migration comment already explains and justifies). Only add an entry here
// after actually reading the policy/table.
const KNOWN_RLS_RISK = new Set([
  // whatsapp_opt_outs is keyed by phone number, not a Supabase Auth
  // identity -- an opt-out/opt-in STOP/START reply can arrive before any
  // account exists for that number. 401_whatsapp_opt_outs.sql's own
  // comment already reviews and justifies this: intentionally open to
  // anon/authenticated insert/delete, since the worst case is someone
  // opting out a number that isn't theirs (blocking THEIR OWN delivery),
  // not a funds or account-integrity risk.
  'whatsapp_opt_outs',
]);

// The first real run of this script (2026, against this repo's existing
// migration history) surfaced 48 tables that have never had RLS enabled.
// Nineteen of them are confirmed reachable from client-side (anon-key)
// Supabase calls -- fact_business_registrations/fact_jobs_created/
// fact_sales_transactions/fact_compliance_completed/fact_business_funding
// (src/lib/warehouse/ImpactWarehouse.ts, src/lib/reports/
// ImpactReportGenerator.ts, the Municipality OS dashboards, HeroSection's
// public funding ticker), financial_trust_levels/bank_adapters
// (financial-trust-centre.ts), the business-intelligence-engine.ts cluster
// (event_types/business_events/event_aggregates/business_milestones/
// business_insights), opportunities (recommendation-engine.ts), event_store
// (EventStore.ts), product_intelligence (marketplace-intelligence.ts),
// certificate_renewals (renewal-system.ts), agent_knowledge/
// agent_knowledge_cache (knowledge-loader.ts), and sessions
// (gdpr-popia.ts) -- making this a real, not just theoretical, exposure
// class the same shape as the certificates/certifications gap this same
// run found and fixed in migration 438.
//
// This is tracked here as an explicit, DATED, UNREVIEWED backlog -- not
// "confirmed safe" like KNOWN_RLS_RISK above -- so this new CI gate can
// ship today (catching every NEW table/policy from this point on) without
// either (a) blocking all CI on a full legacy audit nobody has done yet, or
// (b) silently pretending these 48 are fine. Each one needs the same
// individual review certificates/certifications got (confirm who should
// read/write it, write the real policy, move it OFF this list) in a
// dedicated follow-up pass -- this list should shrink over time, not grow.
const UNREVIEWED_LEGACY_BASELINE = new Set([
  'sessions', 'password_resets', 'fact_business_registrations', 'fact_jobs_created',
  'fact_sales_transactions', 'fact_compliance_completed', 'migration_history',
  'directory_search_logs', 'financial_trust_levels', 'bank_adapters', 'event_types',
  'business_events', 'event_aggregates', 'business_milestones', 'business_insights',
  'verification_templates', 'domain_events', 'event_queue', 'opportunities',
  'workflow_step_status', 'rule_audit_log', 'automation_logs', 'intelligence_reports',
  'intelligence_warehouse', 'graph_nodes', 'graph_edges', 'event_store',
  'event_projections', 'product_intelligence', 'predictive_recommendations',
  'municipality_dashboards', 'supplier_network', 'supplier_bids', 'supplier_promotions',
  'business_timeline_events', 'timeline_templates', 'verification_dimensions',
  'verification_instances', 'certificate_renewals', 'agent_knowledge',
  'agent_knowledge_cache', 'agent_interactions', 'agent_performance', 'crm_contacts',
  'crm_deals', 'crm_interactions', 'crm_campaigns', 'crm_quotes', 'fact_business_funding',
]);

function stripSqlComments(sql) {
  // Line comments only -- this codebase's migrations don't use /* */ block
  // comments inside policy definitions, and stripping them too risks
  // mangling a USING clause that legitimately contains a `/` or `*`.
  return sql.replace(/--.*$/gm, '');
}

// Extracts the text between a balanced pair of parentheses starting at
// `openIdx` (which must point at '('). Returns the inner text (without the
// outer parens) and the index just after the closing paren.
function extractBalancedParens(text, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') {
      depth--;
      if (depth === 0) return { inner: text.slice(openIdx + 1, i), endIdx: i + 1 };
    }
  }
  return { inner: text.slice(openIdx + 1), endIdx: text.length };
}

function parseMigrations() {
  if (!fs.existsSync(migrationsDir)) return { tables: new Map() };
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  // table -> { hasRLS: boolean, policies: Map<policyName, {...}> }
  const tables = new Map();

  const getTable = (name) => {
    if (!tables.has(name)) tables.set(name, { hasRLS: false, policies: new Map() });
    return tables.get(name);
  };

  for (const file of files) {
    const raw = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const sql = stripSqlComments(raw);

    // CREATE TABLE registers the table (RLS defaults off until an explicit
    // ENABLE below is seen, in this or a later migration).
    const createTableRe = /CREATE TABLE\s+(?:IF NOT EXISTS\s+)?(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?/gi;
    let m;
    while ((m = createTableRe.exec(sql))) getTable(m[1]);

    const enableRlsRe = /ALTER TABLE\s+(?:ONLY\s+)?(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?\s+ENABLE ROW LEVEL SECURITY/gi;
    while ((m = enableRlsRe.exec(sql))) getTable(m[1]).hasRLS = true;

    const disableRlsRe = /ALTER TABLE\s+(?:ONLY\s+)?(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?\s+DISABLE ROW LEVEL SECURITY/gi;
    while ((m = disableRlsRe.exec(sql))) getTable(m[1]).hasRLS = false;

    // Policies: a single pass, in textual order, over every DROP POLICY or
    // CREATE POLICY statement -- order matters, since this repo's own
    // convention is `DROP POLICY IF EXISTS "x" ON t; CREATE POLICY "x" ON
    // t ...;` to idempotently redefine a policy, and a naive "process all
    // CREATEs, then all DROPs" pass would incorrectly delete every policy
    // that convention touches.
    const dropOrCreateRe = /(DROP POLICY\s+(?:IF EXISTS\s+)?("(?:[^"]+)"|[A-Za-z_][A-Za-z0-9_]*)\s+ON\s+(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?)|(CREATE POLICY\s+("(?:[^"]+)"|[A-Za-z_][A-Za-z0-9_]*)\s+ON\s+(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?)/gi;
    while ((m = dropOrCreateRe.exec(sql))) {
      if (m[1]) {
        // DROP POLICY branch (groups 2, 3).
        getTable(m[3]).policies.delete(m[2]);
        continue;
      }
      // CREATE POLICY branch (groups 5, 6).
      const policyName = m[5];
      const tableName = m[6];
      const stmtStart = m.index;
      const semiIdx = sql.indexOf(';', dropOrCreateRe.lastIndex);
      const stmtEnd = semiIdx === -1 ? sql.length : semiIdx;
      const stmtText = sql.slice(stmtStart, stmtEnd);

      const forMatch = stmtText.match(/\bFOR\s+(ALL|SELECT|INSERT|UPDATE|DELETE)\b/i);
      const command = forMatch ? forMatch[1].toUpperCase() : 'ALL'; // omitted FOR defaults to ALL

      const toMatch = stmtText.match(/\bTO\s+([^\n;]+?)(?=\s+USING\b|\s+WITH\s+CHECK\b|$)/i);
      // Omitted TO clause defaults to PUBLIC (every role) in Postgres.
      const roles = toMatch ? toMatch[1].trim() : 'public';

      const usingIdx = stmtText.search(/\bUSING\s*\(/i);
      let usingExpr = null;
      if (usingIdx !== -1) {
        const openParen = stmtText.indexOf('(', usingIdx);
        usingExpr = extractBalancedParens(stmtText, openParen).inner.trim();
      }

      const checkIdx = stmtText.search(/\bWITH\s+CHECK\s*\(/i);
      let withCheckExpr = null;
      if (checkIdx !== -1) {
        const openParen = stmtText.indexOf('(', checkIdx);
        withCheckExpr = extractBalancedParens(stmtText, openParen).inner.trim();
      }

      getTable(tableName).policies.set(policyName, { command, roles, usingExpr, withCheckExpr, file });
    }
  }

  return { tables };
}

const BARE_TRUE_RE = /^\(?\s*true\s*\)?$/i;

function isRoleListJustServiceRole(roles) {
  const cleaned = roles.replace(/"/g, '').split(',').map((r) => r.trim().toLowerCase());
  return cleaned.length > 0 && cleaned.every((r) => r === 'service_role');
}

function runCheck() {
  console.log('🔍 Running RLS Policy Coverage Check for SMME411...\n');

  const { tables } = parseMigrations();

  const noRlsFindings = [];
  const permissiveFindings = [];

  for (const [tableName, info] of tables.entries()) {
    if (!info.hasRLS) {
      noRlsFindings.push(tableName);
      continue; // a policy on a table without RLS enabled doesn't matter
    }

    for (const [policyName, policy] of info.policies.entries()) {
      const touchesWrites = ['ALL', 'INSERT', 'UPDATE', 'DELETE'].includes(policy.command);
      if (!touchesWrites) continue;
      if (isRoleListJustServiceRole(policy.roles)) continue;

      // Real Postgres defaulting rules matter here, not just "a clause is
      // missing": for INSERT only WITH CHECK applies (omitted -> defaults
      // to allow-all, i.e. true); for DELETE only USING applies (omitted
      // -> defaults to true); for UPDATE/ALL, omitting ONE of USING/WITH
      // CHECK makes Postgres reuse the OTHER one for both checks -- it
      // does NOT default the omitted side to true. Treating "omitted" as
      // "true" in the UPDATE/ALL case produced a false positive on this
      // repo's own rls_tenant_* policies (a real, merely-inert USING
      // expression with no WITH CHECK at all is not permissive).
      let isPermissive;
      if (policy.command === 'INSERT') {
        isPermissive = policy.withCheckExpr === null || BARE_TRUE_RE.test(policy.withCheckExpr);
      } else if (policy.command === 'DELETE') {
        isPermissive = policy.usingExpr === null || BARE_TRUE_RE.test(policy.usingExpr);
      } else {
        // ALL or UPDATE.
        if (policy.usingExpr === null && policy.withCheckExpr === null) {
          isPermissive = true; // nothing written at all -- true for everything
        } else {
          const effectiveUsing = policy.usingExpr !== null ? policy.usingExpr : policy.withCheckExpr;
          const effectiveCheck = policy.withCheckExpr !== null ? policy.withCheckExpr : policy.usingExpr;
          isPermissive = BARE_TRUE_RE.test(effectiveUsing) || BARE_TRUE_RE.test(effectiveCheck);
        }
      }

      if (isPermissive) {
        permissiveFindings.push({ table: tableName, policyName, command: policy.command, roles: policy.roles, file: policy.file });
      }
    }
  }

  const isSuppressed = (table) => KNOWN_RLS_RISK.has(table) || UNREVIEWED_LEGACY_BASELINE.has(table);

  const knownNoRls = noRlsFindings.filter((t) => KNOWN_RLS_RISK.has(t));
  const baselineNoRls = noRlsFindings.filter((t) => UNREVIEWED_LEGACY_BASELINE.has(t));
  const newNoRls = noRlsFindings.filter((t) => !isSuppressed(t));
  const knownPermissive = permissiveFindings.filter((f) => KNOWN_RLS_RISK.has(f.table));
  const baselinePermissive = permissiveFindings.filter((f) => UNREVIEWED_LEGACY_BASELINE.has(f.table));
  const newPermissive = permissiveFindings.filter((f) => !isSuppressed(f.table));

  const knownCount = knownNoRls.length + knownPermissive.length;
  if (knownCount > 0) {
    console.log(`ℹ️  ${knownCount} known, reviewed-and-intentional RLS risk(s) (see KNOWN_RLS_RISK in this script):`);
    knownNoRls.forEach((t) => console.log(`   - ${t}: RLS never enabled`));
    knownPermissive.forEach((f) => console.log(`   - ${f.table}: policy "${f.policyName}" (${f.command} TO ${f.roles}) is world-writable`));
    console.log('');
  }

  const baselineCount = baselineNoRls.length + baselinePermissive.length;
  if (baselineCount > 0) {
    console.log(`⚠️  ${baselineCount} UNREVIEWED legacy RLS gap(s) still on the UNREVIEWED_LEGACY_BASELINE backlog (not yet individually triaged -- see that list in this script):`);
    baselineNoRls.forEach((t) => console.log(`   - ${t}: RLS never enabled`));
    baselinePermissive.forEach((f) => console.log(`   - ${f.table}: policy "${f.policyName}" (${f.command} TO ${f.roles}) is world-writable`));
    console.log('   This backlog does not fail CI, but it should shrink over time, not grow. Triage one,');
    console.log('   write its real policy, then move it to KNOWN_RLS_RISK or delete the entry.\n');
  }

  const isAdvisoryOnly = process.env.ALLOW_RLS_RISK === 'true';
  const totalNew = newNoRls.length + newPermissive.length;

  if (totalNew === 0) {
    console.log(`✅ Success: ${tables.size} table(s) checked, no NEW RLS coverage gaps detected.`);
    process.exit(0);
  } else {
    console.error(`❌ Found ${totalNew} new RLS coverage gap(s):`);
    newNoRls.forEach((t) => console.error(`   - ${t}: CREATE TABLE found but RLS is never enabled (no policy can protect this table)`));
    newPermissive.forEach((f) =>
      console.error(`   - ${f.table} (${f.file}): policy "${f.policyName}" grants ${f.command} TO ${f.roles} with an unconditional true -- any such role can write any row`)
    );
    console.error('\nEither scope the policy to the real owner/service-role, enable RLS on the table, or,');
    console.error('if this is genuinely intentional (reviewed), add the table to KNOWN_RLS_RISK in');
    console.error('scripts/check-rls-policies.js with a one-line reason.');

    if (isAdvisoryOnly) {
      console.log('\n⚠️  ALLOW_RLS_RISK=true override active. Continuing build...');
      process.exit(0);
    } else {
      console.error('\n❌ Strict CI Check Failed: Failing build process.');
      process.exit(1);
    }
  }
}

runCheck();
