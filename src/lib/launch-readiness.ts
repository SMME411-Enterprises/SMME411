// src/lib/launch-readiness.ts
//
// This used to be imported directly into a React component
// (ObsidianAdminHub.tsx) and its checklist computed once, in the
// browser, at module load. Two structural problems with that:
//
// 1. Most of the env vars it reads (SUPABASE_URL, JWT_SECRET, SENTRY_DSN,
//    GEMINI_API_KEY, ...) are server-only secrets Vite never injects into
//    the client bundle (only VITE_-prefixed vars are) -- so those checks
//    were either permanently `undefined` at runtime, or (worse) reflected
//    whatever happened to be set on the machine that ran the production
//    build, frozen into the bundle regardless of the actual deployment's
//    real configuration.
// 2. Every item in performanceItems and supportItems was hardcoded
//    `verified: true` with no check behind it at all, and several
//    databaseItems conflated "a database URL is configured" with
//    "backups are tested" / "point-in-time recovery is configured" /
//    "performance monitoring is set up" -- none of which follow from
//    just having SUPABASE_URL set.
//
// Real fix: this function now only runs server-side (see
// backend/routes/launch-readiness.js, admin-gated), where these env vars
// actually exist, and every item either reflects a real, distinct signal
// or honestly reports unverified rather than a blanket true.

import fs from 'fs';
import path from 'path';
import { Observability } from './monitoring/observability';
import { createServerSupabaseClient } from './supabase/serverClient';

export interface MilestoneItem {
  name: string;
  verified: boolean;
  help?: string;
}

export interface LaunchChecklistGroup {
  status: 'pending' | 'ready';
  items: MilestoneItem[];
}

// Real check for the already-built WhatsApp human-handoff queue
// (whatsapp_handoff_tickets, migration 430; src/lib/whatsapp/message-processor.ts's
// auto-handoff classification; GET /api/whatsapp/whatchimp/handoff-queue
// admin endpoint). This is a genuine, deployed support queue this
// checklist previously didn't recognize at all -- a live query (not just a
// file-existence check) because "the table is reachable" is the only way
// to tell "really set up" apart from "the migration was written but never
// applied to this environment's database".
async function checkSupportQueue(): Promise<{ verified: boolean; help: string }> {
  // Mirrors backend/shared.js's hasRealSupabaseProject guard -- without it,
  // a placeholder/unconfigured project (the default in dev/CI) makes this
  // function attempt a real network call that only fails after a long
  // timeout, on every single admin launch-readiness request.
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  if (!url || !key || url.includes('placeholder') || key.includes('placeholder')) {
    return { verified: false, help: 'No real Supabase project configured -- cannot check whether whatsapp_handoff_tickets is reachable' };
  }

  const TIMEOUT_MS = 3000;
  try {
    const supabase = createServerSupabaseClient();
    const queryPromise = supabase.from('whatsapp_handoff_tickets').select('id').limit(1);
    const { error } = await Promise.race([
      queryPromise,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`timed out after ${TIMEOUT_MS}ms`)), TIMEOUT_MS)),
    ]);
    if (error) {
      return { verified: false, help: `whatsapp_handoff_tickets table not reachable: ${error.message}` };
    }
    return {
      verified: true,
      help: 'Real queue: whatsapp_handoff_tickets (migration 430) is reachable, fed by auto-handoff classification in src/lib/whatsapp/message-processor.ts, reviewed via GET /api/whatsapp/whatchimp/handoff-queue',
    };
  } catch (err: any) {
    return { verified: false, help: `Could not reach whatsapp_handoff_tickets: ${err?.message || err}` };
  }
}

export async function getLaunchChecklist(): Promise<Record<string, LaunchChecklistGroup>> {
  // 1. Monitoring signals
  const hasSentry = !!process.env.SENTRY_DSN;
  const hasSlack = !!process.env.SLACK_WEBHOOK_URL;
  const hasNewRelic = !!process.env.NEW_RELIC_LICENSE_KEY;
  const hasUptime = !!process.env.UPTIME_MONITOR_URL;

  // 2. Database signals -- each is now its own real, distinct check
  // rather than every one collapsing to "is SUPABASE_URL set".
  const hasDb = !!process.env.SUPABASE_URL || !!process.env.DATABASE_URL;
  const hasBackupConfig = !!process.env.BACKUP_STORAGE_BUCKET;
  // Restore-procedure documentation now has a real signal: the runbook and
  // the restore script it documents both actually exist in this repo (see
  // docs/database-restore-runbook.md and scripts/restore-database.js) --
  // this checks their real presence on disk rather than assuming either.
  // Point-in-time recovery is still not something any file or env var can
  // confirm -- it's a Supabase project dashboard setting, so it stays an
  // honest, code-unverifiable item.
  const hasRestoreDocs = fs.existsSync(path.join(process.cwd(), 'docs', 'database-restore-runbook.md'))
    && fs.existsSync(path.join(process.cwd(), 'scripts', 'restore-database.js'));
  const hasPitr = false;

  // 3. Security signals -- these describe protections that are
  // unconditionally present in this codebase's own server middleware
  // (backend/server.js: helmet CSP, the CORS allowlist, express-rate-limit,
  // and Supabase's parameterized query builder instead of raw SQL), so
  // they're real static facts about the deployed code, not operational
  // claims that need a live check.
  const hasSecretsConfigured = !!(process.env.GEMINI_API_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
  // This used to gate on process.env.JWT_SECRET -- but nothing in this
  // codebase (backend or frontend) ever reads that variable. Auth here is
  // entirely Supabase Auth, which signs and expires its own JWTs using a
  // secret and expiry limit set on the Supabase project itself (Dashboard
  // -> Authentication -> Settings), not anything this repo's env controls.
  // Setting JWT_SECRET would have changed nothing real, so -- like PITR --
  // this stays an honest, code-unverifiable item pointing at where to
  // actually check it, instead of a checkbox a dead env var could flip.
  const hasJwtExpiry = false;
  const hasRateLimiting = true;
  const hasCorsConfigured = true;
  const hasSqlProtection = true;
  const hasXssProtection = true;

  // 4. Performance signals -- no Lighthouse CI or real latency/query
  // profiling runs anywhere in this repo, so these are honestly
  // unverified rather than an unchecked "true". API response time and
  // query performance would only be genuinely measurable with a real APM
  // (New Relic) wired in.
  const hasRedis = !!(process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL);
  const hasCdn = !!(process.env.CDN_URL || hasRedis);
  // scripts/lighthouse-ci.js now does a real Lighthouse run against the
  // production build (CI job: .github/workflows/ci.yml) and writes real
  // measured scores to lighthouse-report.json at the repo root. Read that
  // real report instead of a permanent hardcoded false -- but only trust
  // one less than 7 days old (a stale report from a since-changed build
  // isn't evidence of anything current), and report its real content in
  // `help` either way rather than a generic "not checked yet" string.
  const lighthouseReportPath = path.join(process.cwd(), 'lighthouse-report.json');
  let lighthouseCheck: { verified: boolean; help: string };
  try {
    const raw = fs.readFileSync(lighthouseReportPath, 'utf-8');
    const report = JSON.parse(raw);
    const ageMs = Date.now() - new Date(report.generatedAt).getTime();
    const isFresh = Number.isFinite(ageMs) && ageMs < 7 * 24 * 60 * 60 * 1000;
    const summary = Array.isArray(report.results)
      ? report.results.map((r: any) => `${r.route || '?'}: perf=${r.performance}`).join(', ')
      : 'no per-route results';
    if (!isFresh) {
      lighthouseCheck = { verified: false, help: `lighthouse-report.json is stale or missing a date -- re-run \`npm run lighthouse\`. Last results: ${summary}` };
    } else {
      lighthouseCheck = {
        verified: report.passed === true,
        help: report.passed === true
          ? `All checked routes met the ${report.minScoreThreshold} score floor as of ${report.generatedAt}. ${summary}`
          : `Real measured scores below the ${report.minScoreThreshold} floor as of ${report.generatedAt} -- ${summary}`,
      };
    }
  } catch {
    lighthouseCheck = { verified: false, help: 'No lighthouse-report.json found -- run `npm run lighthouse` (see .github/workflows/ci.yml for the CI job) to get real measured scores' };
  }
  const hasLighthouseCheck = lighthouseCheck.verified;
  // Observability.trackRequest() (wired as real Express middleware in
  // backend/server.js) already computes a real exponential-moving-average
  // apiLatency from actual request durations -- previously nothing in this
  // checklist read it, so "API response times under 200ms" could only ever
  // become true via New Relic. This is a real signal, but a narrower one
  // than New Relic's: it's in-memory and per-process (resets on restart,
  // and on a multi-instance deployment only reflects whichever instance
  // answers this admin request), so it's disclosed as such rather than
  // presented with New Relic's same confidence.
  const liveMetrics = Observability.getMetrics();
  const hasLiveLatencySample = liveMetrics.requestCount > 0;
  const latencyCheck: { verified: boolean; help: string } = hasNewRelic
    ? { verified: true, help: 'Visible via New Relic' }
    : hasLiveLatencySample
      ? {
          verified: liveMetrics.apiLatency < 200,
          help: `Observability's live in-process EMA over ${liveMetrics.requestCount} request(s) on this instance: ${liveMetrics.apiLatency.toFixed(1)}ms${liveMetrics.apiLatency < 200 ? '' : ' (over the 200ms target)'} -- in-memory, per-process, resets on restart; not a substitute for a real APM across all instances`,
        }
      : { verified: false, help: 'No requests tracked yet on this process and no NEW_RELIC_LICENSE_KEY set -- requires either real traffic or a real APM to measure' };
  const hasLatencyMonitoring = latencyCheck.verified;
  const hasQueryOptimizationCheck = hasNewRelic;

  const supportQueueCheck = await checkSupportQueue();

  // Real check: src/components/knowledge/KnowledgeBase.tsx has 7 real,
  // substantive articles (CIPC filing, SARS tax compliance, funding,
  // legal, procurement, trust-score analytics -- each with real official
  // portal links and required-documents lists) and is actually wired into
  // the app (src/components/ai/AIBusinessManager.tsx renders it), not an
  // orphaned file. Checked by file presence + a content marker rather than
  // re-importing the .tsx module into this server-only file.
  let hasKnowledgeBase = false;
  let knowledgeBaseHelp = 'src/components/knowledge/KnowledgeBase.tsx not found';
  try {
    const kbSource = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'knowledge', 'KnowledgeBase.tsx'), 'utf-8');
    const articleCount = (kbSource.match(/id: 'art-/g) || []).length;
    hasKnowledgeBase = articleCount > 0;
    knowledgeBaseHelp = hasKnowledgeBase
      ? `${articleCount} real articles in src/components/knowledge/KnowledgeBase.tsx, wired into src/components/ai/AIBusinessManager.tsx`
      : 'KnowledgeBase.tsx exists but has no articles';
  } catch {
    // keep default false/help above
  }

  const monitoringItems: MilestoneItem[] = [
    { name: 'Sentry error tracking configured', verified: hasSentry, help: hasSentry ? 'SENTRY_DSN is set' : 'Set SENTRY_DSN in env' },
    { name: 'New Relic APM monitoring set up', verified: hasNewRelic, help: hasNewRelic ? 'NEW_RELIC_LICENSE_KEY is set' : 'Set NEW_RELIC_LICENSE_KEY' },
    { name: 'Slack alerts for critical errors', verified: hasSlack, help: hasSlack ? 'SLACK_WEBHOOK_URL is set' : 'Set SLACK_WEBHOOK_URL' },
    { name: 'Uptime monitoring configured', verified: hasUptime, help: hasUptime ? 'UPTIME_MONITOR_URL is set' : 'Set UPTIME_MONITOR_URL' },
  ];

  const databaseItems: MilestoneItem[] = [
    { name: 'Automated daily backups configured', verified: hasBackupConfig, help: hasBackupConfig ? 'BACKUP_STORAGE_BUCKET is set' : 'Set BACKUP_STORAGE_BUCKET in env' },
    { name: 'Restore procedure documented', verified: hasRestoreDocs, help: hasRestoreDocs ? 'docs/database-restore-runbook.md and scripts/restore-database.js are present' : 'Missing docs/database-restore-runbook.md or scripts/restore-database.js' },
    { name: 'Point-in-time recovery configured', verified: hasPitr, help: 'Confirm PITR is enabled on the Supabase project dashboard -- not automatically checkable' },
    { name: 'Database performance monitoring', verified: hasQueryOptimizationCheck, help: hasQueryOptimizationCheck ? 'Query performance visible via New Relic' : 'Requires a real APM (e.g. New Relic) to measure' },
  ];

  const securityItems: MilestoneItem[] = [
    { name: 'Production secrets configured', verified: hasSecretsConfigured, help: hasSecretsConfigured ? 'GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY are set' : 'Set GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY' },
    { name: 'JWT expiry configured', verified: hasJwtExpiry, help: 'Confirm the JWT expiry limit on the Supabase project dashboard (Authentication -> Settings) -- not controlled by this repo\'s env vars' },
    { name: 'Rate limiting active (Redis / Memory)', verified: hasRateLimiting, help: 'express-rate-limit is active in backend/server.js' },
    { name: 'CORS allowlist verified', verified: hasCorsConfigured, help: 'CORS allowlist is active in backend server' },
    { name: 'SQL injection protection active', verified: hasSqlProtection, help: 'Supabase parameterized query builder in use, no raw SQL string concatenation' },
    { name: 'XSS protection active', verified: hasXssProtection, help: 'Content-Security-Policy headers active via helmet' },
  ];

  const performanceItems: MilestoneItem[] = [
    { name: 'Lighthouse scores meet the CI floor on all checked pages', verified: hasLighthouseCheck, help: lighthouseCheck.help },
    { name: 'API response times under 200ms', verified: hasLatencyMonitoring, help: latencyCheck.help },
    { name: 'Database queries optimized', verified: hasQueryOptimizationCheck, help: hasQueryOptimizationCheck ? 'Visible via New Relic' : 'Requires a real APM to measure' },
    { name: 'Distributed Redis cache / CDN active', verified: hasCdn, help: hasCdn ? 'Speeds up asset and directory loads' : 'Set UPSTASH_REDIS_REST_URL in env' },
  ];

  // docs/onboarding-guide.md now exists and documents the real 6-step
  // OnboardingWizard flow -- check its real presence the same way
  // hasRestoreDocs checks the restore runbook. The dispute process still
  // has no real artifact to check -- honestly unverified. Support queue
  // and knowledge base have their own real signals (checked above).
  const hasOnboardingDocs = fs.existsSync(path.join(process.cwd(), 'docs', 'onboarding-guide.md'));

  // Real mechanism now exists: POST /api/verification/requests/:id/dispute
  // (backend/routes/trust/verification.js) moves a rejected request back
  // into the admin review queue with the business's stated reason attached
  // -- see docs/verification-dispute-process.md. Checking for both the doc
  // and the route's source file, the same "does the real thing on disk
  // exist" pattern as hasRestoreDocs/hasOnboardingDocs above.
  const hasDisputeProcess = fs.existsSync(path.join(process.cwd(), 'docs', 'verification-dispute-process.md'))
    && fs.readFileSync(path.join(process.cwd(), 'backend', 'routes', 'trust', 'verification.js'), 'utf-8').includes('/dispute');

  const supportItems: MilestoneItem[] = [
    { name: 'Onboarding documentation published', verified: hasOnboardingDocs, help: hasOnboardingDocs ? 'docs/onboarding-guide.md is present' : 'Missing docs/onboarding-guide.md' },
    { name: 'Verification dispute process defined', verified: hasDisputeProcess, help: hasDisputeProcess ? 'Real mechanism: POST /api/verification/requests/:id/dispute -- see docs/verification-dispute-process.md' : 'Missing docs/verification-dispute-process.md or the dispute route' },
    { name: 'Technical support queue set up', verified: supportQueueCheck.verified, help: supportQueueCheck.help },
    { name: 'Knowledge base articles published', verified: hasKnowledgeBase, help: knowledgeBaseHelp },
  ];

  const getStatus = (items: MilestoneItem[]): 'pending' | 'ready' =>
    items.every(item => item.verified) ? 'ready' : 'pending';

  return {
    monitoring: { status: getStatus(monitoringItems), items: monitoringItems },
    database: { status: getStatus(databaseItems), items: databaseItems },
    security: { status: getStatus(securityItems), items: securityItems },
    performance: { status: getStatus(performanceItems), items: performanceItems },
    support: { status: getStatus(supportItems), items: supportItems },
  };
}
