# Monitoring Setup

What's real in this codebase today, what credentials you need to supply
yourself, and what you'll actually see once each one is configured. None of
this is aspirational -- every integration named below is already built and
calling out to it the moment its env var is set; nothing here requires new
code.

## 1. Error tracking (Sentry)

**Code:** `backend/lib/sentry.js` -- a real HTTP client against Sentry's
store API (no SDK dependency), called from `captureException()` across the
backend wherever a real error happens (see `backend/shared.js`'s
`recordMockFallback`, `backend/routes/health.js`, etc.).

**What you need to supply:** a real `SENTRY_DSN` (create a project at
sentry.io, or self-hosted Sentry, and copy its DSN). Set it in this
deployment's environment variables -- do not paste it into chat or commit
it to the repo.

**Verify it's working:** `GET /api/health` reports `errorReporting:
"connected"` once `SENTRY_DSN` is set and a real request to Sentry's
ingest endpoint succeeds; it reports `"local-log-only"` otherwise (errors
still get logged locally via `logError()`, just not shipped anywhere).

## 2. Slack alerts

**Code:** `src/lib/alerts.ts`'s `AlertSystem`, triggered from
`src/lib/monitoring/observability.ts`'s `checkAlerts()` (wired as real
Express middleware in `backend/server.js`, tracking real request
count/latency/error-rate via an exponential moving average). A `critical`
or `high` severity alert posts to Slack via a real webhook POST.

**What you need to supply:** a real `SLACK_WEBHOOK_URL` (Slack -> your
workspace -> Apps -> Incoming Webhooks -> create one for the channel you
want alerts in).

**Verify it's working:** trigger a real error-rate spike (or lower the
threshold temporarily) and watch for a message in the configured Slack
channel. `launch-readiness.ts`'s "Slack alerts for critical errors" item
reports `verified: true` once `SLACK_WEBHOOK_URL` is set.

## 3. On-call SMS (Twilio)

**Code:** also in `src/lib/alerts.ts` -- a `critical` or `high` alert also
sends a real SMS via the Twilio REST API (Basic Auth, real Account SID in
the URL path).

**What you need to supply:** all four of `TWILIO_ACCOUNT_SID`,
`TWILIO_AUTH_TOKEN`, `TWILIO_PHONE`, `ON_CALL_PHONE` (see `.env.example`).
If any one of the four is missing, the SMS step is skipped (Slack and the
logged support ticket still happen).

## 4. APM / latency (New Relic, with a real built-in fallback)

**Code:** `src/lib/monitoring/observability.ts` already computes a real
in-process EMA of API latency from actual request durations, with zero
external dependency. `launch-readiness.ts`'s "API response times under
200ms" item reads this directly when New Relic isn't configured, and
honestly discloses that it's in-memory, per-process, and resets on
restart -- a real but narrower signal than a real APM gives you.

**What you need to supply (optional, for the fuller signal):** a real
`NEW_RELIC_LICENSE_KEY` if you want cross-instance latency/query-level APM
instead of relying on the built-in fallback. Nothing in this repo
currently calls the New Relic agent SDK -- setting this key only flips the
launch-readiness checklist's help text to say so; integrating the actual
New Relic Node agent is a separate, not-yet-done piece of work if you want
real New Relic dashboards, not just the checklist flag.

## 5. Uptime monitoring

**Code:** `GET /api/health` (`backend/routes/health.js`) is a real,
unauthenticated, publicly reachable health endpoint -- not a stub. It
checks real Supabase connectivity, reports whether Sentry is actually
connected, and surfaces `mockFallbacks` (a non-zero, persistently growing
count here means real database calls are failing in production right
now, not a demo artifact). `GET /api/health/db` gives a more detailed
database-only view.

**What you need to supply:** point any uptime monitor you choose (UptimeRobot,
Better Uptime, Pingdom, a cron-based curl + alert, etc. -- there is
deliberately no in-repo dependency on one specific vendor) at this
deployment's `https://<your-domain>/api/health`, polling on whatever
interval that service offers. Then set `UPTIME_MONITOR_URL` in this
repo's env to the status page or dashboard URL that monitor gives you (not
a URL this app calls -- it's just recorded so
`launch-readiness.ts` can report that uptime monitoring is configured).

**Why this one needs a real third-party account:** uptime monitoring only
means something if it runs somewhere independent of this app's own
infrastructure -- a check this same server runs on itself proves nothing
about whether the server is actually reachable. That's real infrastructure
work for a human to set up with a provider of their choice, not something
any amount of code in this repo can substitute for.

## Summary: what's already real vs. what needs your action

| Signal | Code status | Your action |
|---|---|---|
| Sentry error tracking | Real, built | Create a Sentry project, set `SENTRY_DSN` |
| Slack alerts | Real, built | Create a Slack webhook, set `SLACK_WEBHOOK_URL` |
| Twilio on-call SMS | Real, built | Create a Twilio account, set 4 env vars |
| API latency (built-in) | Real, built, no setup needed | None -- works from real traffic automatically |
| New Relic APM | Checklist flag only, agent not integrated | A real follow-up task if you want full APM, not just env var |
| Uptime monitoring | Depends entirely on external provider | Pick a provider, point it at `/api/health`, set `UPTIME_MONITOR_URL` |
