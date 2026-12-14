# What's Real vs. Demo

This codebase grew fast, and a lot of UI was scaffolded with convincing
placeholder data before the backend behind it existed. An extended
fabrication audit this project went through found the same pattern
repeated in dozens of files: a feature that *looked* finished (a
success toast, a trust badge, a dollar figure) with no real backend
call behind it, no disclosure that it was a mock, and often invented
specific details (a person's name, a business name, an ID-shaped
number) that made it read as real history rather than a placeholder.

This doc exists so the next person touching a file doesn't have to
re-derive "is this real?" from scratch, and so a new feature doesn't
quietly join the same pile. Read it before you trust a number on
screen, and update it when you change a file's status.

## The house rule

**Never fabricate data.** If a real data source or backend call
doesn't exist yet for something:
- Fail closed and say so, don't fake success.
- Show "Not yet available" / "Not tracked" / an honest empty state,
  not an invented number.
- If a feature is a genuine sandbox/demo (useful for showing the UI
  before the backend exists), label it as such in the UI itself —
  "Demo", "Simulated", "Sample data" — not just in a code comment
  nobody reading the rendered page will ever see.
- Never invent a specific person's name, business name, or
  ID-shaped number (SA ID, tax PIN, CIPC number) and present it as if
  it were real. Generic placeholders ("Sample Business", "Your
  Business") are fine; specific-looking fake identities are not —
  they read as real data to anyone who doesn't already know better.

`scripts/check-fabrication.js` catches one narrow slice of this
(Math.random()-fed values shaped like a real metric) as a CI gate.
It is not a substitute for reading the code — it catches one pattern,
not the whole taxonomy above.

## How to tell real from demo in this codebase

- **Real**: makes an actual network call to a `backend/routes/*.js`
  endpoint (or Supabase directly) and the UI's success/failure state
  reflects what that call actually returned.
- **Demo/Simulated**: a UI flow that is intentionally mocked — look
  for an explicit "Demo", "Simulated", or "Sandbox" label in the
  rendered UI (not just a comment), and/or a code comment explaining
  there's no real backend behind it yet.
- **Mixed**: some fields on a component are real (passed in as real
  props from real state) while others are still sample/illustrative
  — these should have a visible disclosure for the sample part
  specifically (see `GrowthMetrics.tsx` for the established pattern:
  real current Trust Score shown plainly, the historical trend chart
  explicitly labeled "Illustrative Sample Trend").

If you're not sure which a file is, check whether it imports and
calls something from `src/lib/api/APIClient.ts` or a backend route,
versus whether its state is seeded with a `useState([...])` literal
array of specific-looking records.

## Known real subsystems

These make real backend calls and reflect real state:

- **Trust score engine** (`src/lib/trust/TrustScoreEngine.js`,
  `backend/routes/business.js` ledger endpoints, `src/lib/score/
  trustScale.ts` for the real 0–1000 scale/tiers/baseline) — every
  trust score shown anywhere should trace back to this, not a
  hardcoded fallback.
- **CIPC / SARS / DHA / bank verification pipeline**
  (`backend/routes/trust/verification.js`) — real third-party calls,
  fails closed (503) when a provider's API key isn't configured in
  production rather than faking a pass.
- **Business ledger** (`POST/GET/DELETE /api/business/ledger`) — real
  sales/expense entries, real trust-score deltas from the backend's
  own `TrustScoreEngine`, not a client-invented bonus.
- **Payment webhooks** (Payfast ITN in `sponsors.js`/`certificates.js`/
  `pos-gateway.js`, Ozow in `trust/payments.js`) — real HMAC signature
  verification, amount checks, and idempotency guards;
  `scripts/check-webhook-security.js` enforces this stays true for any
  new inbound payment route.
- **Funding decision flow** (`backend/routes/funding.js` +
  `src/lib/funding/ApplicationSnapshot.ts`) — a real, server-side,
  trust-score-snapshot-based approve/refer/decline decision.
- **RLS-backed Supabase schema** (170+ tables,
  `scripts/check-rls-policies.js` enforced) — the database layer
  itself is real and policy-gated.
- **Make.com event bridge** (`backend/routes/automation.js`,
  `backend/routes/make.js`, `backend/lib/make-dispatcher.js`,
  `supabase/migrations/462_make_integration.sql`) — an admin-configured
  real event subscription actually POSTs a signed payload to a real
  Make.com webhook URL when a trust tier changes, a CIPC lookup
  verifies, or a funding decision is made; every attempt is recorded to
  `make_webhook_deliveries`. The inbound webhook durably records a
  verified Make.com call to `make_inbound_events` instead of discarding
  it. `backend/routes/automation.js` used to be a fully in-memory
  simulation (a hardcoded list with invented trigger counts) with zero
  frontend callers anywhere in the app.

## Known demo/simulated subsystems

These are intentionally mocked, now explicitly labeled as such in the
UI (they were not always labeled — see git history on each if you want
the "before" state):

- **Admin OpsConsole kernel terminal** (`src/components/admin/
  OpsConsole.tsx`) — `ps`/`top`/`df`/`meminfo`/`netstat`/`sysctl`
  commands print reference output, not this container's real state.
  The env-var editor in its Settings tab is a separate, local-only
  sandbox (distinct from the real admin Environment Config page).
- **Reconciliation dashboard** (`src/components/admin/
  ReconciliationDashboard.tsx` + `src/lib/finance/
  ReconciliationEngine.ts`) — in-memory only; "Run Instant EOD Audit"
  and "Release Capital Now" do not touch any real ledger or move any
  real money.
- **Circuit breakers / dead-letter queue** (`src/components/admin/
  DeadLetterQueuePanel.tsx` + `src/lib/services/
  CircuitBreakerManager.ts`) — in-memory only; "replay" never calls a
  real webhook.
- **WhatsApp simulator panels** (`WhatsAppFirstDashboard.tsx`'s
  campaign broadcast, `CentralAPIGateway.tsx`) — sandbox payment-link
  previews, no real WhatsApp Business API send or payment collection.
- **Growth/trend charts without real historical tracking**
  (`GrowthMetrics.tsx` and similar) — the app doesn't yet record
  historical Trust Score/revenue over time, so multi-month trend
  charts are illustrative sample data layered under a real current
  value.
- **Trust Growth D3 visualizer** (`src/components/trust/
  TrustGrowthD3Dashboard.tsx`, mounted both at dedicated `/trust-growth`/
  `/trust-analytics` routes and inside the real `TrustCentre.tsx`'s
  "Growth" tab) — same underlying limitation as above (no real per-
  business historical timeline exists yet), so it lets the viewer pick
  between 3 fictional sample businesses rather than showing their own
  data. Already labeled "Illustrative Sample Data" plus an explicit "not
  your own business" sentence in the rendered header, satisfying the
  house rule below -- move this entry once a real per-business timeline
  is wired in.

If a demo subsystem above ever gets wired to a real backend, delete
its entry here (or move it to "Known real subsystems") in the same PR.

## Adding a new demo/sandbox feature

It's fine to ship a UI preview of something before its backend exists
— just don't let it look finished:

1. Put a visible "Demo" / "Simulated" / "Sandbox" badge or line in the
   rendered UI, not only a code comment.
2. Any success toast must say what didn't really happen ("Simulated —
   no real payment was processed"), not just omit the caveat.
3. Don't seed state with an invented specific name/ID that reads as a
   real historical record — use `[]`/empty or an obviously generic
   placeholder instead.
4. Add it to the list above in this doc.

## Related tooling

- `npm run check:fabrication` — catches `Math.random()`-fed
  metric-shaped values (one narrow pattern, not the whole taxonomy
  above).
- `npm run check:orphans` — flags components/lib files nothing
  references.
- `npm run check:webhooks` — every inbound webhook/payment route must
  show a signature check and an idempotency guard nearby.
- `npm run check:rls` — every Supabase table must have RLS coverage.
- `npm run check:design-system` — a ratchet against new ad-hoc
  Card/Modal/Badge markup (see `scripts/check-design-system.js`'s own
  header comment); use the real primitives in
  `src/components/ui/{Card,ModalShell,StatusBadge}.tsx` instead.

All five run in CI (`.github/workflows/ci.yml`) as required,
non-skippable steps.
