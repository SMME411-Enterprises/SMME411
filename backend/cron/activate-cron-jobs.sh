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
# Usage: activate-cron-jobs.sh [all|daily|followup|advisor-daily|advisor-weekly|certificate-expiry|monthly-performance|funder-portfolio-report|investor-weekly-report|benchmark-snapshots|agent-operations|alert-escalation|whatsapp-delivery-retry]

set -uo pipefail

TASK="${1:-all}"
ANY_TASK_FAILED=0

# Every curl call below used to be `curl -s ... || echo "⚠️ ... failed"`.
# curl without -f treats any HTTP response, including a 500 or 401, as
# success -- only a network-level failure (DNS, connection refused,
# timeout) would ever trip that `|| echo`. Combined with this script's
# own exit code always being 0 (every command was individually guarded),
# a real failure -- Gemini quota exhausted, Supabase down, a bad
# CRON_SECRET -- surfaced only as one swallowed stdout line in a GitHub
# Actions log nobody was watching; the workflow run itself always showed
# green. run_task below makes curl itself fail on a non-2xx response
# (--fail-with-body, which still prints the error body for diagnosis)
# and records the failure so the script's own exit code goes non-zero at
# the end -- the one signal GitHub Actions actually surfaces (a red run
# in the Actions tab, and an email to the repo's configured watchers).
# Every task still runs even if an earlier one failed, matching the
# existing "run everything, note what broke" behaviour.
run_task() {
  local label="$1"
  shift
  if curl -sS --fail-with-body "$@"; then
    return 0
  fi
  echo "⚠️ ${label} failed"
  ANY_TASK_FAILED=1
  return 0
}

echo "🚀 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Bootstrapping SMME411 Cron Tasks (task: ${TASK})..."

# Verify variables needed by Supabase Edge Function tasks. The alert,
# advisor, email, and reporting tasks use the deployed app/CRON_SECRET
# contract instead and must not be blocked by these credentials.
if [ "$TASK" = "all" ] || [ "$TASK" = "daily" ] || [ "$TASK" = "followup" ]; then
  if [ -z "${SUPABASE_URL:-}" ] || [ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
    echo "❌ CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment keys are missing." >&2
    exit 1
  fi
fi

# ====================================================================
# TASK: DAILY WIN SUMMARY (intended cadence: once daily, 18:00 UTC)
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "daily" ]; then
  echo "📊 Triggering Daily Win Summary..."

  run_task "Daily Win Summary" -X POST "${SUPABASE_URL}/functions/v1/daily-win-summary" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"trigger": "cron"}'

  # ====================================================================
  # ACTION FEED MAINTENANCE (Cleanup old resolved actions) -- runs
  # alongside the daily task since it's a plain idempotent cleanup with
  # no per-call side effect a user would see duplicated.
  # ====================================================================
  echo "🧹 Running action feed maintenance..."

  # Used to POST this cleanup as a raw SQL string to a
  # rest/v1/rpc/execute_sql_maintenance function -- which was never
  # defined anywhere in supabase/migrations/, so this task 404'd on every
  # single run (silently before run_task's --fail-with-body change, loudly
  # after). It's also the wrong shape for a fix: a Postgres function that
  # just EXECUTEs whatever SQL string it's handed is a generic
  # SQL-injection-as-a-service RPC gated only by the service-role key in
  # this workflow's secrets -- far more dangerous than the problem it
  # would solve. A plain parameterized PostgREST PATCH against the table
  # needs no RPC function at all: PostgREST's filter query params
  # (is_resolved=eq.true, resolved_at=lt.<cutoff>) are bound values, not
  # string-concatenated SQL.
  NOW_TS=$(date -u +'%Y-%m-%dT%H:%M:%SZ')
  CUTOFF_TS=$(date -u -d '7 days ago' +'%Y-%m-%dT%H:%M:%SZ' 2>/dev/null || date -u -v-7d +'%Y-%m-%dT%H:%M:%SZ')

  run_task "Action feed cleanup" -X PATCH "${SUPABASE_URL}/rest/v1/daily_action_feeds?is_resolved=eq.true&resolved_at=lt.${CUTOFF_TS}&deleted_at=is.null" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -H "Prefer: return=minimal" \
    -d "{\"deleted_at\": \"${NOW_TS}\"}"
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

  run_task "Follow-up Engine" -X POST "${SUPABASE_URL}/functions/v1/followup-engine" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"trigger": "cron"}'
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
    run_task "Production Monitor check" -X POST "${APP_BASE_URL}/api/monitor"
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
    run_task "Business Advisor (daily)" -X POST "${APP_BASE_URL}/api/advisor/business/run-daily" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Business Advisor (daily) -- APP_BASE_URL and/or CRON_SECRET is not set."
    # scheduled-jobs.yml's advisor-daily-task cron entry exists for exactly
    # this one task -- if it's skipped, that scheduled run did nothing, and
    # that must surface as a failed (red) Actions run, not a false green,
    # or nobody would ever notice the secrets were never configured. An
    # "all" run (manual workflow_dispatch testing every task at once) stays
    # a plain informational skip, since whoever ran it already sees this
    # line directly.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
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
    run_task "Business Advisor (weekly)" -X POST "${APP_BASE_URL}/api/advisor/business/run-weekly" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Business Advisor (weekly) -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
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
    run_task "Certificate Expiry Reminders" -X POST "${APP_BASE_URL}/api/scheduled-emails/certificate-expiry-reminders" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Certificate Expiry Reminders -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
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
    run_task "Monthly Performance Reports" -X POST "${APP_BASE_URL}/api/scheduled-emails/monthly-performance-reports" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Monthly Performance Reports -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

# ====================================================================
# TASK: FUNDER PORTFOLIO REPORT (intended cadence: once monthly, 1st at
# 07:45 UTC)
#
# Sends funderPortfolioReport (backend/config/email-templates.js) to
# every active, emailable row in funder_profiles, covering the month
# that just ended, computed from that funder's own funding_applications
# rows -- against POST /api/scheduled-emails/funder-portfolio-report.
# Same gating as above. (A municipality-portfolio equivalent was
# considered but is not buildable honestly today -- no real municipality
# identity/contact or business-to-municipality linkage exists yet; see
# backend/lib/funder-portfolio-report.js's header comment.)
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "funder-portfolio-report" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📊 Triggering Funder Portfolio Report..."
    run_task "Funder Portfolio Report" -X POST "${APP_BASE_URL}/api/scheduled-emails/funder-portfolio-report" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Funder Portfolio Report -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

# ====================================================================
# TASK: INVESTOR WEEKLY REPORT (intended cadence: once weekly, Monday
# 08:00 UTC)
#
# Sends investorWeeklyReport (backend/config/email-templates.js) to every
# active row in investor_report_subscriptions -- real-time, with real
# live business/certification counts, no invented growth figures --
# against POST /api/scheduled-emails/investor-weekly-report. Backs
# InvestorPitchHub.tsx's "Schedule Weekly Report" button (previously
# disabled with no backend at all). Same gating as above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "investor-weekly-report" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📧 Triggering Investor Weekly Report..."
    run_task "Investor Weekly Report" -X POST "${APP_BASE_URL}/api/scheduled-emails/investor-weekly-report" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Investor Weekly Report -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

# ====================================================================
# TASK: BENCHMARK SNAPSHOTS (intended cadence: once monthly, 1st at
# 08:00 UTC)
#
# Captures one benchmark_snapshots row per active business via the real,
# set-based capture_benchmark_snapshots() RPC (supabase/migrations/457_
# benchmark_snapshots_and_region_scoping.sql), against
# POST /api/benchmark-snapshots/run-monthly, so IndustryBenchmarks.ts can
# show a real percentile trend over time. Same gating as above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "benchmark-snapshots" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📊 Triggering Benchmark Snapshots..."
    run_task "Benchmark Snapshots" -X POST "${APP_BASE_URL}/api/benchmark-snapshots/run-monthly" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Benchmark Snapshots -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

# ====================================================================
# TASK: AI AGENT WORKFORCE DAILY/WEEKLY OPERATIONS (intended cadence:
# once daily, 09:00 UTC)
#
# Runs the platform-wide daily operations report and that day's themed
# weekly-workforce report (backend/routes/scheduled-agent-operations.js)
# against POST /api/scheduled-agent-operations/run. This used to run from
# an in-process setTimeout/setInterval inside backend/server.js instead --
# the one scheduled task in this codebase not driven by this same GitHub
# Actions cron, and the one that would silently stop firing on any
# restart-heavy host. Same APP_BASE_URL/CRON_SECRET gate as the Business
# Advisor tasks above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "agent-operations" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "🤖 Triggering AI Agent Workforce (daily + weekly)..."
    run_task "AI Agent Workforce Operations" -X POST "${APP_BASE_URL}/api/scheduled-agent-operations/run" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping AI Agent Workforce Operations -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

# ====================================================================
# TASK: ALERT ESCALATION (intended cadence: every 15 minutes)
#
# Finds every 'critical' system_alerts row (467_system_alerts.sql)
# unacknowledged for more than 15 minutes and emails
# ALERT_ESCALATION_EMAIL (backend/lib/alert-escalation.js) -- the real
# fallback path for when SLACK_WEBHOOK_URL/Twilio aren't configured, so
# a critical alert doesn't just sit as a DB row nobody is watching. Same
# APP_BASE_URL/CRON_SECRET gate as the tasks above; skips honestly inside
# the handler itself if ALERT_ESCALATION_EMAIL also isn't set.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "alert-escalation" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "🚨 Triggering Alert Escalation check..."
    run_task "Alert Escalation" -X POST "${APP_BASE_URL}/api/scheduled-emails/alert-escalation" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping Alert Escalation -- APP_BASE_URL and/or CRON_SECRET is not set."
    # See the advisor-daily task above -- a skipped single-task run must
    # not report green.
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi


# ====================================================================
# TASK: WHATSAPP DELIVERY RETRY (intended cadence: every 5 minutes)
#
# Drains whatsapp_delivery_queue (supabase/migrations/
# 508_whatsapp_delivery_retry_queue.sql): replies that were already
# computed by a real inbound webhook call but failed to send because
# Meta/WhatChimp was down, rate-limited, or briefly erroring. This only
# resends that already-decided text -- it never reruns business logic.
# Same APP_BASE_URL/CRON_SECRET gate as the tasks above.
# ====================================================================
if [ "$TASK" = "all" ] || [ "$TASK" = "whatsapp-delivery-retry" ]; then
  if [ -n "${APP_BASE_URL:-}" ] && [ -n "${CRON_SECRET:-}" ]; then
    echo "📨 Draining WhatsApp delivery retry queue..."
    run_task "WhatsApp Delivery Retry" -X POST "${APP_BASE_URL}/api/whatsapp/delivery-retry/run" \
      -H "x-cron-secret: ${CRON_SECRET}" \
      -H "Content-Type: application/json"
  else
    echo "ℹ️  Skipping WhatsApp Delivery Retry -- APP_BASE_URL and/or CRON_SECRET is not set."
    if [ "$TASK" != "all" ]; then ANY_TASK_FAILED=1; fi
  fi
fi

echo "🏁 [$(date -u +'%Y-%m-%dT%H:%M:%SZ')] Maintenance session concluded."

if [ "$ANY_TASK_FAILED" -eq 1 ]; then
  echo "❌ At least one task above failed -- exiting non-zero so this run shows red, not a false-green." >&2
  exit 1
fi
