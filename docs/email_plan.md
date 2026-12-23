# SMME411 Email Setup & Titan Mail SMTP Architecture

This is the operational runbook for the `smme411.biz` mailbox/DNS setup on
Titan Mail, plus how that setup connects to this codebase's real email
sending (`backend/config/email.js`, `backend/config/email-templates.js`,
`backend/routes/email.js`). `info@smme411.biz` is already live.

**This replaces the previous GoDaddy Pro Plus SMTP setup.** Titan here
means a standalone Titan Mail account (titan.email or a reseller offering
it, e.g. Hostinger) with its own native SMTP endpoint
(`smtp.titan.email`) -- not the GoDaddy-resold variant this plan used to
describe (`smtpout.secureserver.net`). If your domain's DNS/nameservers
are still managed elsewhere (e.g. still at a GoDaddy registrar even though
mail hosting has moved), the DNS steps below still happen in whichever
panel actually controls `smme411.biz`'s DNS records -- this plan no longer
assumes that's GoDaddy.

Steps that happen inside the Titan web portal (or your domain's DNS panel)
are **manual** -- nothing in this repo can create a mailbox, add a DNS
record, or configure DKIM for you. Each such step below is marked
**[Manual — Titan/DNS portal]**. Everything else refers to real code
already in this repo, with its file path, and is marked **[Code — done]**
or **[Code — not yet built]**.

See `docs/real-vs-demo.md` for the house rule this plan follows: never
imply something is live/automated when it isn't. In that spirit: Titan's
real per-plan sending ceiling varies by plan/reseller -- there is no
single verified number to assert as "the real limit" the way the old
GoDaddy Pro Plus plan had a documented 500/day, 100/hour cap. Wherever
this plan used to state a specific GoDaddy limit as fact, it now says so
explicitly and points at the configurable `EMAIL_MAX_PER_DAY`/
`EMAIL_MAX_PER_HOUR` env vars instead.

---

## Status at a glance

| Area | Status |
|---|---|
| `info@smme411.biz` mailbox | **Live** (already set up) |
| `admin@`, `support@`, `partners@`, `team@`, `newsletter@` mailboxes | **[Manual — Titan portal]** not yet created |
| SPF / DMARC DNS records | **[Manual — DNS portal]** verify they exist (Phase 1) |
| DKIM | **[Manual — Titan portal]** not yet configured |
| 15 forwarding aliases (Phase 2, Step 4) | **[Manual — Titan portal]** not yet created |
| SMTP send via Titan / SendGrid | **[Code — done]** `backend/config/email.js` (`EmailService`) |
| Daily/hourly rate limiting + retry queue | **[Code — done]** `EmailService.checkRateLimits()` / `EmailQueue` in `backend/config/email.js` |
| Admin test-send / preview / stats dashboard | **[Code — done]** `backend/routes/email.js`, `src/components/email/EmailDashboard.tsx` (admin-only, see Phase 5 note) |
| 7 backend HTML templates (OTP, welcome, trust score, certificate, funding, compliance, monthly performance) | **[Code — done]** -- 6 of 7 are wired to a real trigger (`welcomeBusiness`, `trustScoreUpdate`, `certificateIssued`, `fundingReceived`, `complianceAlert`, `monthlyPerformance`); only `otpVerification` remains deliberately unwired -- see Phase 5 |
| Real-time CRM campaign email send (bulk, tenant-scoped, consent-gated) | **[Code — done]** `backend/routes/crm.js` `POST /campaigns` |
| Named "from" aliases (`fromMap`) | **[Code — done]** `backend/config/email.js` |
| Health-check endpoint | **[Code — done]** `GET /api/email` (not `/api/health/email` -- see Phase 7) |
| Remaining 9 Titan-only template types (password reset, business passport, funding alerts, etc.) | **[Code — not yet built]** -- manual Titan templates only, see Phase 5 |

---

## Phase 1: DNS & Authentication Setup

### Step 1: Verify DNS Records **[Manual — DNS portal]**

1. Log in to whichever panel manages `smme411.biz`'s DNS (your domain
   registrar's or hosting provider's DNS panel -- not necessarily Titan
   itself, since Titan is an email host, not a DNS host).
2. Find `smme411.biz` → DNS records.
3. Confirm these exist (Titan's standard standalone values -- if you
   signed up through a reseller, double-check its dashboard for the
   exact hostnames it expects, as some resellers front Titan with their
   own MX/SPF values):

| Record Type | Name | Value | TTL |
|---|---|---|---|
| MX | `@` | `mx1.titan.email` (priority 10) | 1 Hour |
| MX | `@` | `mx2.titan.email` (priority 20) | 1 Hour |
| TXT | `@` | `v=spf1 include:spf.titan.email ~all` | 1 Hour |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; pct=100; rua=mailto:admin@smme411.biz` | 1 Hour |

If any are missing, add them with the same type/name/value above.

### Step 2: Set Up DKIM **[Manual — Titan portal]**

1. Go to the Titan control panel → **Email Authentication** (or
   equivalent **DKIM** setting for your domain).
2. Copy the DKIM record(s) Titan generates (they are unique to this
   account -- do not reuse an example value from anywhere, including this
   doc).
3. Go to your DNS panel and add each DKIM record as a TXT record exactly
   as shown (typically `Name: titan1._domainkey` or similar -- Titan's
   dashboard shows the exact selector for your domain).
4. Allow 24-48 hours for propagation before relying on it.

There is no DKIM-verification code anywhere in this repo
(`src/lib/email/email-verification.ts` deliberately reports
`dkimConfigured: false` rather than guessing, since checking it for real
would mean the server doing its own `dns.resolveTxt()` lookup, which
doesn't exist yet). Verify DKIM manually at
[mxtoolbox.com](https://mxtoolbox.com) or similar after propagation.

---

## Phase 2: Create Email Accounts

### Step 3: Create Mailboxes **[Manual — Titan portal]**

In the Titan control panel → **Create Email Account**, create:

| Email Address | Purpose | Password Policy |
|---|---|---|
| `admin@smme411.biz` | System admin, DMARC reports | 12+ chars, mixed case, numbers, symbols |
| `support@smme411.biz` | User support tickets | Same |
| `partners@smme411.biz` | Partner/municipality/funder/investor communications | Same |
| `team@smme411.biz` | Internal team | Same |
| `newsletter@smme411.biz` | Marketing newsletters | Same |

`info@smme411.biz` already exists and needs no action.

### Step 4: Create Email Aliases **[Manual — Titan portal]**

Under Titan's mailbox settings → **Aliases**. For an alias to also work
as a **From:** address for outbound mail (not just inbound forwarding),
grant it "send as" permission on the mailbox it points to, not just a
forwarding rule -- `backend/config/email.js`'s `fromMap` (Phase 3, Step
6) assumes every alias listed there can actually send, not only receive.

| Alias | Forwards To | Purpose | Used as a `from` in code today? |
|---|---|---|---|
| `noreply@smme411.biz` | `admin@smme411.biz` | Automated transactional emails | Yes -- `fromMap.noreply` (default) |
| `notifications@smme411.biz` | `admin@smme411.biz` | System notifications | No |
| `verification@smme411.biz` | `admin@smme411.biz` | OTPs, verification codes | Yes -- `fromMap.verification` |
| `certificates@smme411.biz` | `admin@smme411.biz` | Certificate issuances | No |
| `funding@smme411.biz` | `admin@smme411.biz` | Funding applications | No |
| `onboarding@smme411.biz` | `admin@smme411.biz` | Welcome emails | No |
| `billing@smme411.biz` | `admin@smme411.biz` | Invoices, receipts | Yes -- `fromMap.billing` |
| `alerts@smme411.biz` | `admin@smme411.biz` | Security and system alerts | Yes -- `fromMap.alerts` |
| `hello@smme411.biz` | `support@smme411.biz` | General inquiries | No |
| `municipalities@smme411.biz` | `partners@smme411.biz` | Municipality communications | No |
| `funders@smme411.biz` | `partners@smme411.biz` | Funder communications | No |
| `investors@smme411.biz` | `partners@smme411.biz` | Investor communications | No |
| `marketing@smme411.biz` | `newsletter@smme411.biz` | Marketing campaigns | Yes -- `fromMap.marketing` |
| `academy@smme411.biz` | `newsletter@smme411.biz` | Academy updates | No |
| `stories@smme411.biz` | `newsletter@smme411.biz` | Success stories | No |

The "No" rows aren't broken -- they're aliases that exist for routing
*inbound* replies to the right inbox; nothing in this codebase has a
reason to send *as* them yet. Add a `fromMap` entry (see Step 6) only
once something real actually needs to send from that identity.

---

## Phase 3: SMTP Configuration

### Step 5: Configure SMTP Credentials **[Manual — Titan portal, then code reads it]**

1. Titan control panel → **Email Authentication** / **SMTP Settings** →
   copy the SMTP credentials for `admin@smme411.biz`.
2. Store them as environment variables (never commit these):

```
# .env.local
SMTP_HOST=smtp.titan.email
SMTP_PORT=587
SMTP_USERNAME=admin@smme411.biz
SMTP_PASSWORD=your-admin-password
```

`backend/config/email.js` already reads exactly these variable names
(`SMTP_HOST`/`SMTP_PORT`/`SMTP_USERNAME`/`SMTP_PASSWORD`, with
`TITAN_SMTP_*` accepted as aliases) -- no code change is needed once
these are set. `TLS`/`STARTTLS` on port 587 is already the default
(`secure: false` unless `TITAN_SMTP_SECURE=true` for port 465).

Test the connection with the existing script:

```bash
node scripts/test-email.js
```

### Step 6: Email Service Configuration **[Code — done]**

`backend/config/email.js` already implements the real `EmailService`
class: Titan SMTP via `nodemailer` and a real SendGrid v3 API path
(picked by `ACTIVE_EMAIL_PROVIDER`), honest simulation when no provider
is configured (never a fabricated "sent" result), and real rate
limiting:

```js
rateLimit: {
  maxPerDay: Number(process.env.EMAIL_MAX_PER_DAY || 300),
  maxPerHour: Number(process.env.EMAIL_MAX_PER_HOUR || 50),
}
```

These 300/50 defaults are a **conservative placeholder, not a verified
Titan limit** -- unlike GoDaddy Pro Plus's documented, fixed 500/day,
100/hour cap, Titan's real ceiling depends on your specific plan/reseller
(published ranges run roughly 250-1000/day). Check your Titan plan's own
documentation for the real number and set `EMAIL_MAX_PER_DAY`/
`EMAIL_MAX_PER_HOUR` to a safe margin below it.
`EmailService.checkRateLimits()` enforces whatever these two vars resolve
to, so a burst of sends gets rejected by this app's own queue before it
ever reaches Titan's real limit, instead of risking the account getting
flagged/throttled by Titan itself.

Named senders are available via `fromMap` (added alongside this plan
refresh):

```js
// backend/config/email.js
export const defaultFrom;      // noreply@smme411.biz
export const supportFrom;      // support@smme411.biz
export const marketingFrom;    // newsletter@smme411.biz
export const teamFrom;         // team@smme411.biz
export const billingFrom;      // billing@smme411.biz
export const verificationFrom; // verification@smme411.biz
export const alertsFrom;       // alerts@smme411.biz
export const fromMap;          // { noreply, support, marketing, team, billing, verification, alerts }
```

A caller picks one of these instead of hardcoding a `"Name <address>"`
string: `emailService.sendEmail(to, subject, html, fromMap.billing)`.
These aliases must actually have "send as" permission (Step 4) or the
real send will be rejected by Titan regardless of what the code passes.

**Do not** reintroduce a second, parallel rate-limiter or retry-queue
class (e.g. a standalone `EmailLimits`/`EmailQueue`) alongside the one in
`backend/config/email.js`. That class and its singleton `emailQueue` are
already the single source of truth for how many emails have gone out
today/this hour, and a second counter would silently drift from it. If a
change is needed, change `EmailService.checkRateLimits()` and
`EmailQueue` in place.

---

## Phase 4: Email Client Setup

These are informational for staff who need to read/send from a mailbox
directly (not used by the application's own automated sends, which go
through SMTP only -- see Phase 3).

### Step 7: Webmail Access **[Manual]**

```
https://mail.titan.email
```

(If you signed up through a reseller, e.g. Hostinger, check whether it
fronts Titan webmail at its own branded URL instead -- the underlying
mailbox and SMTP credentials are the same either way.)

Titan webmail features: Smart Write (AI drafting), AI Summary, Email
Templates (see Phase 5's caveat on these), Read Receipts, Contact Groups.

### Step 8: Desktop Email Client

**Outlook** (Settings → Accounts → Add Account → Advanced Setup):

| Field | Value |
|---|---|
| Incoming Server | `imap.titan.email` |
| Incoming Port | 993 (SSL/TLS) |
| Outgoing Server | `smtp.titan.email` |
| Outgoing Port | 587 (STARTTLS) |
| Username | full email address |

**Gmail (web)** (Settings → See All Settings → Accounts and Import → Add
Email Account):

| Field | Value |
|---|---|
| Email Address | e.g. `admin@smme411.biz` |
| SMTP | `smtp.titan.email` |
| Port | 587 |
| Username | same email address |

### Step 9: Mobile Email

**iPhone** (Settings → Mail → Accounts → Add Account → Other → Add Mail
Account):

| Field | Value |
|---|---|
| Incoming Host | `imap.titan.email` |
| Outgoing Host | `smtp.titan.email` |
| Advanced | SSL, port 993 (IMAP) / 587 (SMTP) |

**Android / Gmail App** (Add Account → Other → Personal (IMAP)):

| Field | Value |
|---|---|
| Incoming Server | `imap.titan.email`, port 993 |
| Outgoing Server | `smtp.titan.email`, port 587 |
| Security Type | SSL/TLS |

---

## Phase 5: Email Templates -- two separate systems, do not conflate them

### 5.1 Backend templates **[Code — done, but not automated]**

`backend/config/email-templates.js` exports 7 real HTML-generating
functions, used by `emailService.sendEmail()` and rendered live by
`GET /api/email/preview-template/:templateName`:

| Template function | Status |
|---|---|
| `otpVerification` | **Deliberately not wired.** Built, only called from admin test/preview routes with sample data. There is no real gap for it to fill: phone-based OTP already goes via SMS/WhatsApp (`src/lib/whatsapp/session-service.ts`'s real `generateOTP`/`verifyOTP`), and account email verification already goes through Supabase Auth's own magic-link confirmation (`src/lib/AuthContext.tsx`'s `register()`), not a 6-digit code at all. Wiring this would mean inventing a brand-new email-OTP verification flow (code generation, storage, a verify endpoint) as a second channel alongside the two that already exist -- a new feature, not "wiring an existing trigger". Revisit only if a real product need for a code-based email channel shows up. |
| `welcomeBusiness` | **Wired, both registration rails.** `backend/routes/business.js` `POST /register` (field-agent onboarding) queues it right after a new business is created, whenever the agent captured a real email (never the `contact@smme.co.za` placeholder). `POST /business/welcome-email` (same file) is the self-service trader counterpart -- called from `src/lib/AuthContext.tsx`'s `onAuthStateChange` listener on every real `SIGNED_IN` event, since Supabase's client exposes no distinct "first sign-in ever" event that would otherwise let `register()` alone cover both "confirmations disabled, session appears immediately" and "confirmations enabled, session only appears once the email link is clicked". `profiles.welcome_email_sent_at` (`449_profile_welcome_email_tracking.sql`) makes every call after the real first one a no-op -- claimed atomically (`UPDATE ... WHERE welcome_email_sent_at IS NULL`) so two concurrent sign-ins (e.g. two open tabs) can never both send -- and the route also no-ops for any non-`trader` role, since a promoted investor/municipal/admin account shouldn't get "your business profile has been initialized" copy. |
| `trustScoreUpdate` | **Wired.** `TrustScoreEngine.addPoints()` (`src/lib/trust/TrustScoreEngine.ts`) is the one chokepoint every real trust-score mutation funnels through; it now surfaces `levelChanged`/`previousScore` on its result when a call crosses a tier boundary. `backend/lib/trust-score-notifications.js`'s `maybeSendTrustScoreUpdateEmail()` acts on that -- called from `backend/routes/business.js` (ledger award + its reversal), `kazang.js` (sales-volume bonus) and `trust/scoring.js` (`POST /points/:businessId`) right after `addPoints()` returns. Deliberately split across two files: the engine lives under `src/lib/`, outside `tsconfig.json`'s `include` for `backend/`, so it has no clean way to import `backend/config/email.js` itself. Only fires on an actual upgrade (never a downgrade, e.g. after reversing a voided ledger entry) -- the copy ("Excellent news!") only reads correctly one way. **Not** wired on `src/lib/whatsapp/message-processor.ts`'s WhatsApp-sourced ledger entries -- a WhatsApp user already gets real-time feedback over WhatsApp itself, so adding an email there is lower value; revisit if that stops being true. |
| `certificateIssued` | **Wired.** `backend/routes/certificates.js`'s three real issuance call sites (`POST /issue`, `POST /purchase/initiate`'s free-tier branch, and `POST /payfast-itn` after a confirmed Payfast payment) all call `backend/lib/certificate-notifications.js`'s `maybeSendCertificateIssuedEmail()` right after `CertificateEngine.issueCertificate()` returns. Not wired inside `CertificateEngine.ts` itself -- that engine (`src/lib/certificates/CertificateEngine.ts`) is a confirmed real frontend dependency (exports a singleton for browser callers), so pulling `backend/config/email.js` into it would risk shipping Node-only code into the Vite bundle. Its own `sendCertificateNotification` stays as-is -- it's real, working code (an in-app notification row), just narrowly named; this is a second, email-specific notification alongside it, not a replacement. |
| `fundingReceived` | **Wired -- but check its real copy before reusing it elsewhere.** Despite the function name, this template's actual HTML is a "Funding Request Received / Matching Requested" acknowledgment, not a "money disbursed" notice. `backend/routes/funding.js`'s `POST /apply` -- the real self-service application-submission moment -- is what it's wired to. The real "money disbursed" event (`backend/routes/disbursements.js`'s `POST /:id/confirm`) has no template of its own yet; don't wire this one there, the copy would be wrong. |
| `complianceAlert` | **Wired -- new scheduled job, since none existed.** No real expiry/compliance-deadline detection mechanism existed anywhere in this codebase (a previous attempt, `201_certificate_expiry.sql`'s renewal-tracking columns, was dropped in `445_drop_dead_certificate_renewal_system.sql` for being completely unreachable). `backend/lib/certificate-expiry-reminders.js`'s `sendCertificateExpiryReminders()` is the real mechanism: it checks the `certifications` table's real `expiry_date` and sends a reminder at exactly 30/14/7 days out -- no extra "already reminded" tracking column needed, since each certification only ever crosses those three exact day-counts once. Run daily via `POST /api/scheduled-emails/certificate-expiry-reminders` -- see Phase 6. |
| `monthlyPerformance` | **Wired -- new scheduled job.** `backend/lib/monthly-performance-reports.js`'s `sendMonthlyPerformanceReports()` sends one report per business with a resolvable email, covering the month that just ended. Uses only real, already-tracked data: the real trust score (`trust_score_history`), the real `businesses.employee_count` column, and real CRM contact counts (`crm_contacts.type`) for "customers"/"suppliers" -- there is no other tracked count for either anywhere in this codebase, so a business that's never used the CRM feature honestly gets 0 for both rather than an invented number. Run monthly (1st) via `POST /api/scheduled-emails/monthly-performance-reports` -- see Phase 6. |

All 7 escape every business-controlled value they interpolate
(`escapeHtml()` in that same file) -- safe to wire to real data whenever
a real trigger is built for one of them.

The one **real, live, automated** send path today is
`backend/routes/crm.js`'s `POST /campaigns` (channel `email`): a
business's own CRM bulk campaign to its own consented contacts, tenant-
scoped and HTML-escaped, going through the same `EmailService`.

6 of the 7 now have a real trigger (see the table above); only
`otpVerification` remains deliberately unwired, since no real gap exists
for it to fill (see its row above). If that ever changes, update the
"Status" column here and in `src/components/email/EmailDashboard.tsx`'s
template list the same way -- that UI was previously labeled
"P0 - Immediate" etc. as if these were already live, which this plan and
that fix both now correct.

### 5.2 Titan webmail templates **[Code — not yet built, manual only]**

Titan's own **Templates** feature (Phase 4, Step 7) is a *separate*,
purely manual system for staff composing one-off emails by hand in
webmail -- it has no connection to this codebase at all. The guide's
requested template list included several names with no backend
equivalent:

| Titan template name | Backend equivalent? |
|---|---|
| OTP Verification | `otpVerification` (reuse, see below) |
| Welcome | `welcomeBusiness` (reuse) |
| Trust Score Update | `trustScoreUpdate` (reuse) |
| Certificate Issued | `certificateIssued` (reuse) |
| Funding Application | `fundingReceived` (reuse) |
| Compliance Reminder | `complianceAlert` (reuse) |
| Weekly Tips / Funding Alerts / Company News | Could reuse `monthlyPerformance`'s layout, but none of these exist as named functions |
| Email Confirmation, Password Reset, Business Passport, Funding Ready, Verification Complete | **Not built anywhere in this codebase.** Titan-manual-only until/unless a real feature calls for one. |

**Recommendation:** for the 6 templates that do have a backend
equivalent, don't hand-write a second copy of the HTML into Titan's
editor -- it will drift from `email-templates.js`'s real design the
first time either one is touched. Instead, open
`GET /api/email/preview-template/<name>` (admin session required) in a
browser, copy the rendered HTML, and paste that into Titan's template
editor. That keeps one real source of truth.

For the templates with no backend equivalent, build them in Titan as
genuinely manual drafts (fill in the business name/amount/etc. by hand
each time you send) -- do not present them as automated in any internal
documentation or UI until a real trigger exists, per `docs/real-vs-demo.md`.

---

## Phase 6: Automation -- already implemented, don't duplicate it

Rate limiting and the retry queue are **already real and tested** in
`backend/config/email.js`:

- `EmailService.checkRateLimits()` enforces whatever `EMAIL_MAX_PER_DAY`/
  `EMAIL_MAX_PER_HOUR` resolve to (default 300/50, a conservative
  placeholder -- see Phase 3, Step 6) before every Titan-routed send
  (SendGrid sends are exempt -- that's a separate account-level
  throughput, not this cap).
- The `EmailQueue` singleton (`emailQueue`) retries a failed send up to
  3 times (5s / 15s / 30s backoff) before logging a permanent failure.
- `tests/unit/email/email-service.test.ts` covers the provider-routing
  and rate-limit logic; `tests/integration/api/email-admin-api.test.ts`
  covers the route-level auth gating and the real health-check shape.

### New scheduled jobs: certificate expiry reminders and monthly reports

`complianceAlert` and `monthlyPerformance` (Phase 5.1) needed a brand-new
scheduled job each, since no real trigger for either existed anywhere in
this codebase. Both live in `backend/routes/scheduled-emails.js`,
gated by the shared `requireCronSecret` (`backend/middleware/
cronAuth.js`, extracted from `advisor-business.js`'s identical inline
check so a third cron route didn't re-copy it), and wired into
`backend/cron/activate-cron-jobs.sh` + `.github/workflows/
scheduled-jobs.yml` the same way the Business Advisor cron tasks already
are:

- `POST /api/scheduled-emails/certificate-expiry-reminders` (daily,
  07:00 UTC) -- `backend/lib/certificate-expiry-reminders.js`.
- `POST /api/scheduled-emails/monthly-performance-reports` (1st of the
  month, 07:30 UTC) -- `backend/lib/monthly-performance-reports.js`.

If a future guide proposes a different standalone cron/expiry system,
check here first -- this is now the real one.

### Known duplicate/regression-risk patterns -- checked twice now, don't re-implement

Two separate "setup guide" documents fed into refining this plan have
each proposed a near-identical set of standalone files and snippets.
Every one of them either duplicates something already real and tested
above, or is itself broken. If a future guide proposes any of these
again, treat it the same way: don't create the file, update this table
instead.

| Proposed (guide 1 / guide 2 file paths) | Why not |
|---|---|
| `backend/lib/email-limits.js`, `backend/lib/email-queue.js`, `src/lib/email/email-queue.ts` -- standalone `EmailLimits`/`EmailQueue` classes | Duplicates `EmailService.checkRateLimits()`/`emailQueue` above -- a second counter that would silently drift from the real one. The `src/lib/email/email-queue.ts` variant is also actually broken as written: `enqueue()` pushes unsent/retrying emails onto `this.queue` but nothing ever reads from that array again (no `process()`/drain loop), so a queued email would just sit there forever; it also calls `transporter.sendMail()` directly, bypassing `EmailService` entirely (no provider routing, no rate-limit check, no log entry). |
| `src/lib/email/titan-ai.ts` -- a `TitanAI` class with `draftEmail()`/`summarizeThread()` | These would be exported, awaitable methods that do nothing (the guide's own body is just comments: "use manual drafting", "access via webmail interface"). That is exactly the "looks implemented, isn't" pattern `docs/real-vs-demo.md` exists to stop. Smart Write and AI Summary are Titan webmail UI features with no API surface in either guide -- there is nothing for this repo's code to call. If Titan ever exposes a real API, wire it directly where it's used; don't pre-build an empty stub class for it. |
| `backend/templates/{verification,welcome,notifications,compliance,marketing}/*.html` (14 static files) | A second, incompatible template system (file-based HTML with `{{mustache}}` placeholders) next to the real one (`backend/config/email-templates.js`'s JS template-literal functions, escaped, already wired to `EmailService`). Phase 5 above already covers which of these 14 names have a real backend equivalent and which are Titan-manual-only -- update that table, not a new directory. |
| A `backend/routes/health.js` `/email` handler that hardcodes `dailyLimit: 500` / `remaining: 500 - dailyCount` with no `mode` field | Regresses the real handler, which reports the actual configured `maxPerDay`/`maxPerHour` and honestly distinguishes `"live"` from `"simulated"`. The guide's own snippet also references a bare `dailyCount` variable that isn't defined anywhere in that scope -- it would throw if used as written. Don't hardcode a specific "real" Titan limit here either -- it isn't one, see Phase 3, Step 6. |
| A `scripts/test-email.js` that calls `transporter.verify()` unconditionally, or reads `emailConfig.dailyCount` | The real script already guards on whether credentials are configured before calling `verify()`/`sendMail()`, reporting "simulated mode" otherwise instead of throwing. `dailyCount` was never a property of `emailConfig` -- it lives inside `EmailService`'s private state, read via `getStats()`. |
| An `EmailUsageWidget.tsx` rewritten with light-theme classes (`bg-white`, `text-gray-900`, `bg-primary-500`) and a hardcoded `/500` | Every other surface in this app (including this same component today) uses the dark theme (`bg-slate-900`/`border-slate-800`) and the real, configured limit from `GET /api/email`, not a hardcoded number. |

### Weekly review checklist

Complements the daily checklist in Phase 7 -- a slower cadence for
things that don't need checking every day.

| Day | Task | Owner |
|---|---|---|
| Monday | Check daily usage statistics (`GET /api/email`) | DevOps |
| Wednesday | Review bounce rates (Titan control panel) | DevOps |
| Friday | Test deliverability (`node scripts/test-email.js`) | QA |
| Monthly | Review overall email performance (open/bounce trends, any alias that should be promoted from forwarding-only to a real `fromMap` entry) | Team |

---

## Phase 7: Monitoring & Maintenance

### Step 14: Health Check Endpoint **[Code — done]**

The real path is **`GET /api/email`** -- not `/api/health/email` and not
`/health/email`. (`backend/routes/email.js` and `backend/routes/health.js`
both mount under overlapping `/api` prefixes; Express falls through to
`health.js`'s `GET /email` handler for the bare path, since
`backend/routes/email.js` has no route matching an empty remainder.)
This is public (no admin session needed) since it carries no recipient
data, only aggregate counts.

```bash
curl https://smme411.biz/api/email
```

Response shape (flat fields kept for existing callers, nested
`daily`/`hourly` objects added for convenience):

```json
{
  "status": "healthy",
  "provider": "Titan Mail",
  "dailyLimit": 300,
  "dailyUsed": 42,
  "hourlyLimit": 50,
  "hourlyUsed": 12,
  "remaining": 258,
  "mode": "live",
  "daily": { "used": 42, "limit": 300, "remaining": 258 },
  "hourly": { "used": 12, "limit": 50, "remaining": 38 },
  "timestamp": "2026-12-21T08:00:00Z"
}
```

`dailyLimit`/`hourlyLimit` reflect whatever `EMAIL_MAX_PER_DAY`/
`EMAIL_MAX_PER_HOUR` are set to (default 300/50) -- not a verified Titan
plan ceiling, see Phase 3, Step 6. `mode` is `"live"` only once real
Titan SMTP or SendGrid credentials are configured; otherwise it honestly
reports `"simulated"` -- nothing was actually sent. The full per-email
log (`to`/`subject`/status, for the last 100 sends) is a *separate*,
admin-only endpoint, `GET /api/email/stats`, not exposed here.

### Step 15: Daily Monitoring Checklist

| Time | Task | Owner |
|---|---|---|
| 08:00 | Check `GET /api/email` | DevOps |
| 09:00 | Review daily usage stats (admin dashboard, Comms Hub tab) | DevOps |
| 10:00 | Test deliverability (`node scripts/test-email.js`) | QA |
| 16:00 | Review bounce rates (Titan control panel) | DevOps |
| 17:00 | Check queue status (admin dashboard) | DevOps |

The admin dashboard referenced above is `src/components/email/
EmailDashboard.tsx`, reachable only from the Command Centre's **Comms
Hub** tab (admin role required) -- it was previously also rendered
inside every trader's own dashboard with no gating; that has been fixed.
