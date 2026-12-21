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

  // system_alerts (467_system_alerts.sql): AlertSystem.sendAlert
  // (src/lib/alerts.ts) runs from both server-side code (agent-
  // orchestrator, the observability pipeline's Express-middleware path)
  // and, via the same isomorphic src/lib/db/supabase client
  // CertificateEngine.ts already uses this way, potentially from a
  // browser session with only an anon key -- so INSERT must work for any
  // caller, not just service_role. The worst case of a forged/spammed row
  // is noise in an admin-only alert feed (no money, PII, or other table's
  // integrity is touched by this table at all), and reading the feed back
  // is still service_role/admin-only.
  'system_alerts',

  // monitoring_metrics_log / unified_analytics_events (502_analytics_
  // metric_event_tables.sql): src/lib/analytics/metricTracker.ts writes to
  // both through the isomorphic src/lib/db/supabase client -- a real
  // anon-key browser client, or the same module reused server-side from
  // backend/routes/analytics.js -- so INSERT must work for anon/
  // authenticated, not just service_role. Payload is always plain
  // action/category/label/value/metadata telemetry, no PII; only
  // service_role can read either table back.
  'monitoring_metrics_log',
  'unified_analytics_events',
]);

// The first real run of this script (2026, against this repo's existing
// migration history) surfaced 49 tables that had never had RLS enabled.
// Migration 439_triage_unreviewed_legacy_rls_baseline.sql individually
// triaged every one of them against the actual application code (not
// assumed) and gave each a real, reviewed outcome:
//   - fact_business_registrations/fact_jobs_created/fact_sales_transactions/
//     fact_compliance_completed/fact_business_funding and business_insights
//     got real policies (public read-only warehouse facts; owner-scoped
//     insights) and need no entry here -- they now pass this checker like
//     any other properly-policied table.
//   - The other 43 (28 confirmed dead code, 14 backend/service-role-only,
//     plus the legacy pre-Supabase-Auth `sessions` table) got RLS enabled
//     with a deliberate zero-policy deny-all posture. See that migration's
//     header comment for the full per-table reasoning. A table with RLS
//     enabled and no policy reports clean to this checker (hasRLS is true,
//     there's no permissive policy to flag) -- that's the intended outcome
//     of a reviewed "deny everyone but service_role" decision, not a gap.
// This backlog is intentionally empty now. A future migration that adds a
// new table without RLS, or a new permissive policy, is caught by the
// strict CI failure path below -- nothing goes back on this list without
// the same individual review these 49 got.
const UNREVIEWED_LEGACY_BASELINE = new Set([]);

// table -> reason this table's policy was manually read and confirmed safe,
// even though this checker cannot see the policy text itself (see
// findDynamicPolicyTargets below). Only add an entry here after actually
// reading the EXECUTE format(...) string the migration generates.
const KNOWN_DYNAMIC_POLICY_REVIEWED = new Set([
  // 403_crm_schema.sql applies RLS to all five CRM tables via a single
  // `FOREACH tbl IN ARRAY ARRAY[...] LOOP EXECUTE format('CREATE POLICY ...
  // ON %I FOR ALL USING (business_id IN (SELECT id FROM businesses WHERE
  // user_id = auth.uid()))', tbl) END LOOP` block -- manually read and
  // confirmed owner-scoped (not a bare `true`), plus a separate
  // service_role-only ALL policy. The literal `ALTER TABLE ... ENABLE ROW
  // LEVEL SECURITY` for these five tables that this checker DOES see comes
  // from 439_triage_unreviewed_legacy_rls_baseline.sql, not from this
  // dynamic block, which is why hasRLS already reads true for them.
  'crm_contacts',
  'crm_deals',
  'crm_interactions',
  'crm_campaigns',
  'crm_quotes',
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

// Detects the "FOREACH tbl IN ARRAY ARRAY[...] LOOP ... EXECUTE
// format('...CREATE POLICY...', tbl, ...) ... END LOOP" pattern this repo
// uses (e.g. 403_crm_schema.sql) to apply the same RLS policy to several
// tables at once via dynamic SQL. The literal-text regexes above can only
// see a CREATE POLICY statement written out in full -- a policy whose text
// only exists inside an `EXECUTE format('...', tbl)` string is invisible to
// them, so a FUTURE migration reusing this exact labor-saving pattern to
// grant something permissive would pass this checker silently, with the
// affected table showing zero recorded policies (not "verified safe",
// simply never looked at). This is not a real SQL engine and doesn't try to
// evaluate the dynamic SQL -- it detects the pattern itself and surfaces
// the tables it targets so a human has to read the actual format() string
// and confirm the policy is safely scoped, the same bar every other finding
// in this script already requires.
function findDynamicPolicyTargets(sql, file) {
  const targets = [];
  if (!/EXECUTE\s+format\s*\(\s*'[^']*CREATE POLICY/i.test(sql)) return targets;

  const foreachRe = /FOREACH\s+\w+\s+IN\s+ARRAY\s+ARRAY\s*\[([^\]]*)\]/gi;
  let m;
  while ((m = foreachRe.exec(sql))) {
    const stringRe = /'([^']+)'/g;
    let sm;
    while ((sm = stringRe.exec(m[1]))) targets.push({ table: sm[1], file });
  }
  return targets;
}

function parseMigrations() {
  if (!fs.existsSync(migrationsDir)) return { tables: new Map(), dynamicPolicyTargets: [] };
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  // table -> { hasRLS: boolean, policies: Map<policyName, {...}> }
  const tables = new Map();
  const dynamicPolicyTargets = [];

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

    dynamicPolicyTargets.push(...findDynamicPolicyTargets(sql, file));
  }

  return { tables, dynamicPolicyTargets };
}

const BARE_TRUE_RE = /^\(?\s*true\s*\)?$/i;

function isRoleListJustServiceRole(roles) {
  const cleaned = roles.replace(/"/g, '').split(',').map((r) => r.trim().toLowerCase());
  return cleaned.length > 0 && cleaned.every((r) => r === 'service_role');
}

function runCheck() {
  console.log('🔍 Running RLS Policy Coverage Check for SMME411...\n');

  const { tables, dynamicPolicyTargets } = parseMigrations();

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

  // Dedupe by table (a file can list the same table in more than one
  // FOREACH array across migrations, e.g. an idempotent re-run migration).
  const dynamicByTable = new Map();
  for (const t of dynamicPolicyTargets) if (!dynamicByTable.has(t.table)) dynamicByTable.set(t.table, t);
  const knownDynamic = [...dynamicByTable.values()].filter((f) => KNOWN_DYNAMIC_POLICY_REVIEWED.has(f.table));
  const newDynamic = [...dynamicByTable.values()].filter((f) => !KNOWN_DYNAMIC_POLICY_REVIEWED.has(f.table));

  if (knownDynamic.length > 0) {
    console.log(`ℹ️  ${knownDynamic.length} table(s) with RLS applied via dynamic SQL (EXECUTE format), manually reviewed (see KNOWN_DYNAMIC_POLICY_REVIEWED):`);
    knownDynamic.forEach((f) => console.log(`   - ${f.table} (${f.file}): policy text not visible to this checker, read and confirmed safe by hand`));
    console.log('');
  }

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
  const totalNew = newNoRls.length + newPermissive.length + newDynamic.length;

  if (totalNew === 0) {
    console.log(`✅ Success: ${tables.size} table(s) checked, no NEW RLS coverage gaps detected.`);
    process.exit(0);
  } else {
    console.error(`❌ Found ${totalNew} new RLS coverage gap(s):`);
    newNoRls.forEach((t) => console.error(`   - ${t}: CREATE TABLE found but RLS is never enabled (no policy can protect this table)`));
    newPermissive.forEach((f) =>
      console.error(`   - ${f.table} (${f.file}): policy "${f.policyName}" grants ${f.command} TO ${f.roles} with an unconditional true -- any such role can write any row`)
    );
    newDynamic.forEach((f) =>
      console.error(`   - ${f.table} (${f.file}): RLS policy is applied via EXECUTE format(...) -- this checker cannot read its text, read the migration by hand`)
    );
    console.error('\nEither scope the policy to the real owner/service-role, enable RLS on the table, or,');
    console.error('if this is genuinely intentional (reviewed), add the table to KNOWN_RLS_RISK (or,');
    console.error('for a dynamic-SQL policy, KNOWN_DYNAMIC_POLICY_REVIEWED) in');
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
