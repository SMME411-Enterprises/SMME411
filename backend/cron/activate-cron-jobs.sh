#!/usr/bin/env bash
# backend/cron/activate-cron-jobs.sh (FIXED)

set -euo pipefail

echo "🚀 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Bootstrapping SMME411 Cron Tasks..."

# Verify environment variables
if [ -z "${SUPABASE_URL:-}" ] || [ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
    echo "❌ CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment keys are missing." >&2
    exit 1
fi

# ====================================================================
# TASK 1: DAILY WIN SUMMARY (18:00 daily)
# ====================================================================
echo "📊 Triggering Daily Win Summary..."

curl -s -X POST "${SUPABASE_URL}/functions/v1/daily-win-summary" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"trigger": "cron"}' || echo "⚠️ Daily Win Summary failed"

# ====================================================================
# TASK 2: ACTION FEED MAINTENANCE (Cleanup old resolved actions)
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

# ====================================================================
# TASK 3: FOLLOW-UP ENGINE (Every 4 hours)
#
# (A former "TASK 3: Weekly compliance audit" ran here, POSTing to
# ${SUPABASE_URL}/functions/v1/compliance-audit on Sunday midnight --
# removed because no supabase/functions/compliance-audit directory has
# ever existed in this repo, so that call 404d on every run it ever
# fired. No evidence elsewhere in the repo of an intended real target to
# repoint it to.)
# ====================================================================
echo "📱 Triggering Follow-Up Engine..."

curl -s -X POST "${SUPABASE_URL}/functions/v1/followup-engine" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"trigger": "cron"}' || echo "⚠️ Follow-up Engine failed"

# ====================================================================
# TASK 4: SYSTEM INTEGRATION HEALTH MONITOR (Every 5 minutes via cron)
# ====================================================================
echo "🔍 Triggering Production Monitor System Health check..."

PORT_NUM="${PORT:-3000}"
curl -s -X POST "http://localhost:${PORT_NUM}/api/monitor" || echo "⚠️ Production Monitor check failed"

echo "🏁 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Maintenance session concluded."
