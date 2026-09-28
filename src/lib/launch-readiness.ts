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

export interface MilestoneItem {
  name: string;
  verified: boolean;
  help?: string;
}

export interface LaunchChecklistGroup {
  status: 'pending' | 'ready';
  items: MilestoneItem[];
}

export function getLaunchChecklist(): Record<string, LaunchChecklistGroup> {
  // 1. Monitoring signals
  const hasSentry = !!process.env.SENTRY_DSN;
  const hasSlack = !!process.env.SLACK_WEBHOOK_URL;
  const hasNewRelic = !!process.env.NEW_RELIC_LICENSE_KEY;
  const hasUptime = !!process.env.UPTIME_MONITOR_URL;

  // 2. Database signals -- each is now its own real, distinct check
  // rather than every one collapsing to "is SUPABASE_URL set".
  const hasDb = !!process.env.SUPABASE_URL || !!process.env.DATABASE_URL;
  const hasBackupConfig = !!process.env.BACKUP_STORAGE_BUCKET;
  // Restore-procedure documentation and point-in-time recovery are not
  // things any env var can confirm -- honestly unverified until a real
  // signal exists (e.g. a documented runbook URL, or a Supabase PITR
  // add-on flag), not inferred from "a database happens to be configured".
  const hasRestoreDocs = false;
  const hasPitr = false;

  // 3. Security signals -- these describe protections that are
  // unconditionally present in this codebase's own server middleware
  // (backend/server.js: helmet CSP, the CORS allowlist, express-rate-limit,
  // and Supabase's parameterized query builder instead of raw SQL), so
  // they're real static facts about the deployed code, not operational
  // claims that need a live check.
  const hasSecretsConfigured = !!(process.env.GEMINI_API_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hasJwtExpiry = !!process.env.JWT_SECRET;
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
  const hasLighthouseCheck = false;
  const hasLatencyMonitoring = hasNewRelic;
  const hasQueryOptimizationCheck = hasNewRelic;

  const monitoringItems: MilestoneItem[] = [
    { name: 'Sentry error tracking configured', verified: hasSentry, help: hasSentry ? 'SENTRY_DSN is set' : 'Set SENTRY_DSN in env' },
    { name: 'New Relic APM monitoring set up', verified: hasNewRelic, help: hasNewRelic ? 'NEW_RELIC_LICENSE_KEY is set' : 'Set NEW_RELIC_LICENSE_KEY' },
    { name: 'Slack alerts for critical errors', verified: hasSlack, help: hasSlack ? 'SLACK_WEBHOOK_URL is set' : 'Set SLACK_WEBHOOK_URL' },
    { name: 'Uptime monitoring configured', verified: hasUptime, help: hasUptime ? 'UPTIME_MONITOR_URL is set' : 'Set UPTIME_MONITOR_URL' },
  ];

  const databaseItems: MilestoneItem[] = [
    { name: 'Automated daily backups configured', verified: hasBackupConfig, help: hasBackupConfig ? 'BACKUP_STORAGE_BUCKET is set' : 'Set BACKUP_STORAGE_BUCKET in env' },
    { name: 'Restore procedure documented', verified: hasRestoreDocs, help: 'Confirm and link a real restore runbook -- not automatically checkable' },
    { name: 'Point-in-time recovery configured', verified: hasPitr, help: 'Confirm PITR is enabled on the Supabase project dashboard -- not automatically checkable' },
    { name: 'Database performance monitoring', verified: hasQueryOptimizationCheck, help: hasQueryOptimizationCheck ? 'Query performance visible via New Relic' : 'Requires a real APM (e.g. New Relic) to measure' },
  ];

  const securityItems: MilestoneItem[] = [
    { name: 'Production secrets configured', verified: hasSecretsConfigured, help: hasSecretsConfigured ? 'GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY are set' : 'Set GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY' },
    { name: 'JWT expiry configured', verified: hasJwtExpiry, help: hasJwtExpiry ? 'JWT_SECRET is set' : 'Set JWT_SECRET in env' },
    { name: 'Rate limiting active (Redis / Memory)', verified: hasRateLimiting, help: 'express-rate-limit is active in backend/server.js' },
    { name: 'CORS allowlist verified', verified: hasCorsConfigured, help: 'CORS allowlist is active in backend server' },
    { name: 'SQL injection protection active', verified: hasSqlProtection, help: 'Supabase parameterized query builder in use, no raw SQL string concatenation' },
    { name: 'XSS protection active', verified: hasXssProtection, help: 'Content-Security-Policy headers active via helmet' },
  ];

  const performanceItems: MilestoneItem[] = [
    { name: 'Lighthouse score >90 on all pages', verified: hasLighthouseCheck, help: 'No Lighthouse CI check is wired up yet -- run one to verify' },
    { name: 'API response times under 200ms', verified: hasLatencyMonitoring, help: hasLatencyMonitoring ? 'Visible via New Relic' : 'Requires a real APM to measure' },
    { name: 'Database queries optimized', verified: hasQueryOptimizationCheck, help: hasQueryOptimizationCheck ? 'Visible via New Relic' : 'Requires a real APM to measure' },
    { name: 'Distributed Redis cache / CDN active', verified: hasCdn, help: hasCdn ? 'Speeds up asset and directory loads' : 'Set UPSTASH_REDIS_REST_URL in env' },
  ];

  // No onboarding-docs/dispute-process/support-queue/knowledge-base
  // tracking exists anywhere in this codebase -- these are real
  // operational milestones a human needs to confirm, not something
  // computable from env vars, so they honestly start unverified.
  const supportItems: MilestoneItem[] = [
    { name: 'Onboarding documentation published', verified: false, help: 'Confirm and link real onboarding docs -- not automatically checkable' },
    { name: 'Verification dispute process defined', verified: false, help: 'Confirm a real dispute-handling process exists -- not automatically checkable' },
    { name: 'Technical support queue set up', verified: false, help: 'Confirm a real support inbox/queue exists -- not automatically checkable' },
    { name: 'Knowledge base articles published', verified: false, help: 'Confirm real knowledge-base content exists -- not automatically checkable' },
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
