# External Security Audit — Scope of Work / RFP

This document is meant to be handed to prospective security firms when
requesting quotes for an independent audit of SMME411. It summarizes the
system, what an internal review already covered (so firms don't re-bill
for it), and what we specifically want checked.

> **Who commissions the engagement:** an AI agent cannot sign a contract,
> select a vendor, or pay an invoice. This doc is prep work so a human
> (founder, CTO, or whoever holds the budget) can get comparable quotes
> quickly. Vendor selection, legal/contract terms, and payment are
> deliberately left out of scope for this doc.

## 1. System summary

SMME411 is a South African fintech/compliance platform for small
businesses (spazas and SMMEs). Key components:

- **Backend**: Node/Express (`backend/`), REST API, role-gated routes
  (trader / field agent / admin / sponsor).
- **Database**: Supabase/Postgres with Row-Level Security (170+ tables,
  policy-gated). `backend/db/sqlite.js` ("SQLite" in name only -- see its
  own header comment) is an in-memory, same-request, server-side fallback
  for a handful of routes when a Supabase write fails; it is not
  persistent and not related to client offline capability.
- **Frontend**: React/Vite admin + business dashboards (`src/`), and a
  separate Next.js 16 public marketing/directory site (`public-site/`).
- **Third-party integrations**:
  - CIPC, SARS, DHA, and bank-account verification (business identity
    checks) — `backend/routes/trust/verification.js`.
  - Payment webhooks: Payfast ITN (`sponsors.js`, `certificates.js`,
    `pos-gateway.js`) and Ozow (`trust/payments.js`) — inbound,
    signature-verified, idempotency-guarded.
  - Smile Identity for biometric/ID verification.
- **Core business logic**: a trust-score engine (0–1000 scale) driving
  funding decisions, derived from a real transaction ledger plus
  verification results.

## 2. Already addressed (internal review, November 2026)

An internal audit pass found and fixed the following. Please treat these
as a baseline rather than re-discovering them from scratch — though
independent verification that the fixes are correct and complete is
exactly the kind of thing we want checked:

- **Critical: lockout-bypass bug in the SQLite fallback path**
  (`backend/db/sqlite.js`) — a naive UPDATE-statement handler was
  stamping `updated_at` without applying the actual column assignments,
  silently no-op'ing writes including account-lockout counters. Fixed
  with a real SQL fragment parser; regression tests added.
- **Dependency CVEs**: Next.js upgraded 14.x → 16.4.4 (patches disclosed
  Next.js CVEs with no fix in any 14.x/15.x release); React 18 → 19
  alongside it.
- **Alert noise / signal quality**: error-rate and rate-limit alerting
  was using cumulative-since-boot counters, causing false CRITICAL
  alerts on sparse early traffic. Replaced with a rolling 5-minute
  window and a minimum-sample-size gate.
- **Payment webhook hardening**: confirmed HMAC signature verification,
  amount/merchant-ID cross-checks, and idempotency guards on all inbound
  Payfast/Ozow routes; added integration tests exercising forged
  signatures, amount tampering, and replay.
- **Route-mounting audit**: `backend/server.js` had several sub-routers
  silently reachable at undocumented bare `/api/*` paths via Express
  mount-order fallthrough, including one case where a field-agent-only
  `/register` handler was shadowing the real public registration
  endpoint. Mounts were made explicit and documented; the one shadowing
  bug was fixed.
- **Fabrication/demo-data audit**: an earlier pass (see
  `docs/real-vs-demo.md`) found and fixed UI surfaces presenting
  simulated data (ops console, reconciliation dashboard, circuit
  breakers, WhatsApp campaign sends) as if they were real; these are
  now explicitly labeled "Demo"/"Simulated" in the UI.
- **Automated regression guards added to CI**: dependency audit,
  orphaned-file check, fabrication-pattern check, webhook
  signature/idempotency check, RLS-coverage check, and a design-system
  consistency ratchet — all required, non-skippable steps.

Internal review was code-level and done by an AI coding agent working
from the repository alone — it did not include infrastructure,
deployment/hosting configuration, third-party service configuration
(e.g., actual Supabase project settings, API key scoping, CDN/WAF
rules), dependency supply-chain provenance beyond `npm audit`, or any
dynamic/runtime penetration testing against a live deployment.

## 3. What we want the external audit to cover

Priority order:

1. **Authentication & authorization** — session/JWT handling, role
   checks across all routes (trader/agent/admin/sponsor), and whether
   any endpoint trusts a client-supplied identity/ownership claim it
   shouldn't (e.g., business ID, user ID) instead of deriving it
   server-side.
2. **Row-Level Security correctness** — not just "does every table have
   a policy" (we check that already) but whether the policies
   themselves are correct: can a user read/write rows they shouldn't
   given the actual policy logic, not just its presence.
3. **Payment & financial integrity** — webhook endpoints (Payfast,
   Ozow), the trust-score/ledger pipeline, and the funding
   approve/refer/decline flow. Look for logic that could let a user
   inflate their own trust score, fake a transaction, or manipulate a
   funding decision.
4. **Third-party verification integrations** — CIPC/SARS/DHA/bank/Smile
   Identity calls: can verification be spoofed, replayed, or bypassed;
   does the system fail closed (reject) rather than fail open (approve)
   when a provider is unreachable or misconfigured.
5. **Infrastructure & deployment** — hosting configuration, secrets
   management, network exposure, CORS, rate limiting, and anything
   dependency-supply-chain related beyond what `npm audit` catches.
6. **Standard web app checks** — injection (SQL/NoSQL/command), SSRF,
   IDOR, mass assignment, deserialization, file upload handling if
   applicable, and security headers.

Dynamic/black-box testing against a staging deployment is preferred
over a purely static code read, since several of the areas above
(RLS policy correctness, trust-score manipulation, verification
bypass) are easiest to prove or disprove by actually trying them.

## 4. Deliverables requested

- A written report: findings ranked by severity (CVSS or equivalent),
  each with reproduction steps and a concrete remediation recommendation.
- A debrief call to walk through critical/high findings.
- Re-test of any critical/high findings once fixed, included in scope
  or priced separately — please specify which in your quote.

## 5. Practical constraints for quoting firms

- **Data residency/POPIA**: this platform handles South African SMME
  financial and identity data. If your firm is not based in South
  Africa, please confirm how you handle POPIA-regulated data during
  testing (e.g., staging environment with synthetic data only, no
  export of real records).
- **Environment**: testing should target a staging/sandbox deployment,
  not production. We can provision one on request.
- **Timeline and cost**: please quote as a range with assumptions
  stated (e.g., "X person-days assuming a provided staging environment
  and API documentation").

---

## Appendix: candidate firms to send this to

Researched November 2026. **Caveat first**: most "top pentest company"
rankings found online are vendor-published/SEO content, not independent
evaluations — treat this as a list of leads to vet, not endorsements.
Before engaging any firm, confirm CREST or ISO 27001 accreditation,
request a sample report, and ask for a reference from a fintech client
of similar size.

### South Africa–based (simplest for POPIA / data residency)

1. **Orange Cyberdefense South Africa** (formerly SensePost) —
   long-established (founded 2000), part of Orange Telecom's global
   security arm; strong enterprise/financial-sector track record.
2. **Subverted** (Cape Town/Johannesburg) — boutique firm founded by
   experienced pentesters, actively presenting at ITWeb Security
   Summit 2026; worth a call for a smaller platform like this one.
3. **Wolfpack Information Risk** — SA-based, recently expanded a
   partnership with Synack (AI+human pentest platform), giving them
   access to a broader testing bench if needed.

### International, fintech-focused

Consider these if open to offshore testing with a staging-only /
synthetic-data policy (see §5 above on POPIA handling):

4. **Cobalt** — PTaaS model, shows up consistently across fintech and
   startup shortlists; good fit for a fast-moving codebase with
   frequent deploys.
5. **BreachLock** — also PTaaS, appears on both fintech and startup
   lists; known for structured retest-included packages.
6. **Software Secured** — North American, explicitly focused on
   product security for fintech/SaaS companies; likely to ask good
   questions about the trust-score/ledger logic specifically.

Suggested next step: confirm accreditation, then specifically ask
Orange Cyberdefense and Subverted about POPIA-compliant staging-data
handling, since that's called out as a constraint in §5.

## Outreach status (November 2026)

**Sent** — full scope-of-work emailed from the repository owner's Gmail,
using the content in §1–5 above:

- Wolfpack Information Risk (info@wolfpackrisk.com)
- Software Secured (sales@softwaresecured.com)

**Pending manual submission** — these firms only expose web contact/quote
forms, no verified direct email, and this couldn't be automated from the
working session (no outbound access to arbitrary external sites, and no
browser/device connected to submit forms on the firms' own sites). Submit
these by hand:

- Orange Cyberdefense South Africa — contact form at
  orangecyberdefense.com/za (no pentest-specific form confirmed; fallback
  email activewatch@orangecyberdefense.com if the form doesn't fit).
- Subverted — contact form at subverted.io.
- Cobalt — "Request a Quote" under the "Get Started" menu at cobalt.io.
- BreachLock — breachlock.com/contact-us.

Contact details to use on these forms: name "SMME411 team", email
info@smme411.biz.

Message text, longest to shortest (use the longest that fits the form's
character limit):

> We're SMME411, a South African fintech/compliance platform for small
> businesses, looking to commission an independent external security
> audit/penetration test. Stack: Node/Express backend (role-gated REST
> API), Supabase/Postgres with RLS, a Next.js public site, CIPC/SARS/DHA/
> bank identity-verification integrations, and Payfast/Ozow payment
> webhooks. Priority areas: auth/authorization, RLS policy correctness,
> payment & trust-score integrity, verification-bypass risks,
> infrastructure, and standard OWASP checks. Testing should target a
> staging environment — please advise on POPIA-compliant data handling
> if you're not SA-based. We're comparing quotes from a few firms before
> selecting one. Happy to share a full scope-of-work document on
> request. Contact: info@smme411.biz.

> SMME411 (South African fintech/compliance platform) seeks an external
> security audit/pentest. Stack: Node/Express API, Supabase+RLS,
> Next.js, CIPC/SARS/DHA/bank verification, Payfast/Ozow webhooks.
> Priority: authz, RLS correctness, payment/trust-score integrity,
> verification bypass. Staging-only testing; POPIA data handling if
> non-SA. Comparing quotes. Contact: info@smme411.biz

> SMME411 (SA fintech platform) needs an external pentest — API/auth,
> RLS, payments, trust-score, verification bypass. Staging-only,
> POPIA-aware. Quote request: info@smme411.biz

Sources (vendor/listing pages, cross-checked across multiple lists,
not independently verified rankings):
- [Penetration testing companies South Africa](https://deepstrike.io/blog/penetration-testing-companies-south-africa)
- [Penetration testing companies South Africa 2025](https://deepstrike.io/blog/penetration-testing-companies-south-africa-2025)
- [ITWeb Security Summit 2026 — Subverted](https://www.itweb.co.za/office/itwebsecuritysummit/content/rxP3jqBEbWgMA2ye)
- [CREST Marketplace — RXG Labs](https://marketplace.crest.org/supplier/rxg-labs/)
- [Top 10 fintech penetration testing provider](https://www.softwaresecured.com/post/top-10-fintech-penetration-testing-provider)
- [Best fintech penetration testing companies 2026](https://www.stingrai.io/blog/best-fintech-penetration-testing-companies-2026)
- [Top 10 fintech penetration testing providers 2026](https://www.stingrai.io/blog/top-10-fintech-penetration-testing-providers-2026)
- [Best penetration testing companies for startups 2026](https://www.stingrai.io/blog/best-penetration-testing-companies-startups-2026)

---

*Prepared from an internal code-level audit conducted November 2026.
Contact: repository owner (thokozaninkwanyana113-droid).*
