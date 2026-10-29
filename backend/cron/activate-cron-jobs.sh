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
# Usage: activate-cron-jobs.sh [all|daily|followup]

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

echo "🏁 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Maintenance session concluded."
