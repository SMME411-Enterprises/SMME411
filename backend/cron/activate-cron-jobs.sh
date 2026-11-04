#!/usr/bin/env bash
# backend/cron/activate-cron-jobs.sh (FIXED)
#
# Each task below has its own intended cadence (noted in its header), but
# they're all idempotent-safe to call together, so running this script
# with no argument (or "all") runs every task once -- handy for a manual
# or local run. For real scheduling, .github/workflows/scheduled-jobs.yml
# invokes this script once per task via the first argument, each on its
# own cron schedule, so e.g. the daily win summary doesn't fire every 4
# hours just because the follow-up engine needs to.
#
# Usage: activate-cron-jobs.sh [all|daily|followup|advisor-daily|advisor-weekly|certificate-expiry|monthly-performance]

set -euo pipefail

TASK="${1:-all}"

echo "🚀 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Bootstrapping SMME411 Cron Tasks (task: ${TASK})..."

# Verify environment variables
if [ -z "${SUPABASE_URL:-}" ] || [ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
    echo "❌ CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment keys are missing." >&2
    exit 1
fi

# ====================================================================
# TASK: DAILY WIN SUMMARY (intended cadence: once daily, 18:00 UTC)
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "daily" ]; then
  echo "📊 Triggering Daily Win Summary..."

  curl -s -X POST "${SUPABASE_URL}/functions/v1/daily-win-summary" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"trigger": "cron"}' || echo "⚠️ Daily Win Summary failed"

  # ====================================================================
  # ACTION FEED MAINTENANCE (Cleanup old resolved actions) -- runs
  # alongside the daily task since it's a plain idempotent cleanup with
  # no per-call side effect a user would see duplicated.
  # ====================================================================
  echo "🧹 Running action feed maintenance..."

  CLEANUP_SQL="
UPDATE public.daily_action_feeds
SET deleted_at = clock_timestamp()
WHERE is_resolved = true
  AND resolved_at < (clock_timestamp() - INTERVAL '7 days')
  AND deleted_at IS NULL;
"

  curl -s -X POST "${SUPABASE_URL}/rest/v1/rpc/execute_sql_maintenance" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -d "{\"query\": \"${CLEANUP_SQL}\"}" || echo "⚠️ Cleanup failed"
fi

# ====================================================================
# TASK: FOLLOW-UP ENGINE (intended cadence: every 4 hours)
#
# (A former "TASK 3: Weekly compliance audit" ran here, POSTing to
# ${SUPABASE_URL}/functions/v1/compliance-audit on Sunday midnight --
# removed because no supabase/functions/compliance-audit directory has
# ever existed in this repo, so that call 404d on every run it ever
# fired. No evidence elsewhere in the repo of an intended real target to
# repoint it to.)
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "followup" ]; then
  echo "📱 Triggering Follow-Up Engine..."

  curl -s -X POST "${SUPABASE_URL}/functions/v1/followup-engine" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"trigger": "cron"}' || echo "⚠️ Follow-up Engine failed"
fi

# ====================================================================
# SYSTEM INTEGRATION HEALTH MONITOR (intended cadence: every 5 minutes)
#
# Needs the real, publicly reachable app URL -- not localhost, since this
# script now also runs from a GitHub Actions runner with no app of its
# own. Skipped entirely (not attempted, not reported as a failure) until
# APP_BASE_URL is actually set, since hitting localhost from a CI runner
# would just be a guaranteed, meaningless failure every run. Once the app
# has a real deployment URL, set APP_BASE_URL and add this as its own
# scheduled task in scheduled-jobs.yml.
# ====================================================================
if [ "$TASK" = "all" ]; then
  if [ -n "${APP_BASE_URL:-}" ]; then
    echo "🔍 Triggering Production Monitor System Health check..."
    curl -s -X POST "${APP_BASE_URL}/api/monitor" || echo "⚠️ Production Monitor check failed"
  else
    echo "ℹ️  Skipping Production Monitor health check -- APP_BASE_URL is not set (no deployed app URL yet)."
  fi
fi

# ====================================================================
# TASK: BUSINESS ADVISOR -- DAILY (intended cadence: once daily, 06:00 UTC)
#
# Runs the five daily standing instructions from backend/lib/
# business-advisor.js (business strategist analysis, market/niche
# opportunities, marketing strategy, bottleneck diagnosis, revenue growth
# plan) against POST /api/advisor/business/run-daily, which itself
# requires GEMINI_API_KEY server-side and fails closed without it. Same
# APP_BASE_URL gate as the health monitor above -- skipped honestly, not
# silently, until there's a real deployed app to call. Also needs
# CRON_SECRET (shared with the backend's own CRON_SECRET env var) since
# this endpoint triggers real, billed Gemini calls and must not be left
# open to anyone who finds the URL.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "advisor-daily" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "🧭 Triggering Business Advisor (daily)..."
    curl -s -X POST "${APP_BASE_URL}/api/advisor/business/run-daily" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json" || echo "⚠️ Business Advisor (daily) failed"
  else
    echo "ℹ️  Skipping Business Advisor (daily) -- APP_BASE_URL and/or CRON_SECRET is not set."
  fi
fi

# ====================================================================
# TASK: BUSINESS ADVISOR -- WEEKLY (intended cadence: once weekly, Monday
# 06:00 UTC)
#
# Runs the sixth standing instruction (the weekly business-advisor review
# that compensates for the founder's own described lack of business
# skills/experience) against POST /api/advisor/business/run-weekly. Same
# gating as the daily task above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "advisor-weekly" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "🧭 Triggering Business Advisor (weekly)..."
    curl -s -X POST "${APP_BASE_URL}/api/advisor/business/run-weekly" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json" || echo "⚠️ Business Advisor (weekly) failed"
  else
    echo "ℹ️  Skipping Business Advisor (weekly) -- APP_BASE_URL and/or CRON_SECRET is not set."
  fi
fi

# ====================================================================
# TASK: CERTIFICATE EXPIRY REMINDERS (intended cadence: once daily, 07:00 UTC)
#
# Checks every active row in the real `certifications` table (backend/
# routes/certificates.js's Payfast-integrated certification system) for
# one at exactly 30, 14 or 7 days from its real expiry_date, and sends
# complianceAlert (backend/config/email-templates.js) for each -- against
# POST /api/scheduled-emails/certificate-expiry-reminders. Same
# APP_BASE_URL/CRON_SECRET gate as the Business Advisor tasks above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "certificate-expiry" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📜 Triggering Certificate Expiry Reminders..."
    curl -s -X POST "${APP_BASE_URL}/api/scheduled-emails/certificate-expiry-reminders" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json" || echo "⚠️ Certificate Expiry Reminders failed"
  else
    echo "ℹ️  Skipping Certificate Expiry Reminders -- APP_BASE_URL and/or CRON_SECRET is not set."
  fi
fi

# ====================================================================
# TASK: MONTHLY PERFORMANCE REPORTS (intended cadence: once monthly, 1st
# at 07:30 UTC)
#
# Sends monthlyPerformance (backend/config/email-templates.js) to every
# business with a resolvable email, covering the month that just ended,
# against POST /api/scheduled-emails/monthly-performance-reports. Same
# gating as above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "monthly-performance" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📈 Triggering Monthly Performance Reports..."
    curl -s -X POST "${APP_BASE_URL}/api/scheduled-emails/monthly-performance-reports" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json" || echo "⚠️ Monthly Performance Reports failed"
  else
    echo "ℹ️  Skipping Monthly Performance Reports -- APP_BASE_URL and/or CRON_SECRET is not set."
  fi
fi

echo "🏁 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Maintenance session concluded."
