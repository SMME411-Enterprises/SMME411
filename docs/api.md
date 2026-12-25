# SMME411 Platform API Reference

This document serves as the official API guide for developers and integrations with the SMME411 ecosystem. All requests require JSON payloads unless stated otherwise, and (unless noted) require an authenticated session.

---

## 1. Compliance & Verification APIs

### 1.1 Manual Document Vetting
Submit CIPC registration documents or SARS tax clearance proofs for manual Zone Captain auditing.
- **Endpoint:** `POST /api/verify/manual` (auth required)
- **Headers:** `Content-Type: application/json`, `Authorization: Bearer <session token>`
- **Request Body:** no `businessId` field — the server always resolves the caller's own business from the session (`getOrCreateOwnBusiness(req.user.id)`) and ignores any client-supplied business ID, so a request can never vet someone else's business.
  ```json
  {
    "type": "CIPC", // Options: "CIPC", "SARS"
    "documentUrl": "https://vault.smme411.biz/docs/proof_cipc_92734.pdf",
    "value": "2026/183749/07"
  }
  ```
- **Response:** CIPC/SARS checks here are format-validation only (reference-number pattern) — there is no live state-registry integration, and the audit log says so. This path is also blocked outside non-production use until a real registry integration exists.
  ```json
  {
    "success": true,
    "message": "Manual CIPC document vetting audit successfully processed and authorized!",
    "type": "CIPC",
    "value": "2026/183749/07",
    "verifiedAt": "2026-06-28T06:50:00.000Z",
    "dbSynced": true,
    "auditLogs": [
      "Initializing manual CIPC verification audit... [SIMULATION MODE]",
      "Validating POPI Act consent...",
      "Format-validating entered reference ID (no live state registry is connected)..."
    ]
  }
  ```

### 1.2 Digital Certificate Validator
Validate any digital SMME411 compliance certificate or Trust Score badge.
- **Endpoint:** `POST /api/verify`
- **Request Body:**
  ```json
  {
    "value": "SMME-VER-2026-001"
  }
  ```
- **Response:** looked up live against the real `businesses` table by `value` (a UUID, registration number, or fuzzy business-name match) — there is no hardcoded example business; a real lookup returns that business's own current trust score and tier (BRONZE/SILVER/GOLD/PLATINUM), and `milestones[].date` is `null` for any tier the business hasn't actually reached yet. A lookup that matches nothing returns:
  ```json
  {
    "valid": false,
    "message": "No certificate found."
  }
  ```

---

## 2. Open Banking & Financial Trust APIs

Every route below requires an authenticated session (`backend/routes/banking.js` gates the whole file with `requireAuthenticatedUser`).

### 2.1 Get Registered Accounts
- **Endpoint:** `GET /api/banking/accounts` (no `businessId` query param — it is always resolved server-side from the caller's own session, never a client-supplied ID)
- **Response:** micro-deposit amounts are stripped from every record before it is returned.
  ```json
  [
    {
      "id": "acc-17028374",
      "bank_name": "Standard Bank",
      "account_number": "10192837483",
      "verification_status": "verified",
      "is_primary": true
    }
  ]
  ```

### 2.2 Submit Bank Statement Verification
Submit bank account details, optionally referencing a statement document, for manual review.
- **Endpoint:** `POST /api/banking/verify-document`
- **Request Body:** `businessId` must be the caller's own business — the server checks ownership and returns `403` otherwise.
  ```json
  {
    "businessId": "<your business id>",
    "accountHolderName": "Sipho Khumalo",
    "bankName": "First National Bank",
    "accountNumber": "62938475839",
    "branchCode": "250655",
    "accountType": "business",
    "documentName": "fnb_statement_june.pdf"
  }
  ```
- **Response:** there is no OCR or document-parsing service integrated — this only format-validates the submitted account/branch-code digits and queues the record for manual review. Status is set to `processing`, never an instant `verified`; the trust score is only affected once a human, or the real micro-deposit match (`POST /verify-amounts`), actually confirms the account.
  ```json
  {
    "success": true,
    "accountId": "acc-1283749",
    "status": "processing",
    "message": "Bank statement received and queued for manual review. Account and branch code format checks passed; this has not yet been confirmed against your actual bank or CIPC records.",
    "auditTrails": [
      "Bank statement document \"fnb_statement_june.pdf\" received... [DONE]",
      "Account number format validated (11 digits)... [DONE]",
      "Branch code format validated (6 digits)... [DONE]",
      "Queued for manual review -- no automated document parsing or registry cross-check is configured."
    ]
  }
  ```

---

## 3. Communication & Engagement APIs

### 3.1 Send Automated SMS (Africa's Talking Gateway)
Dispatches SMS via Africa's Talking API. If no API credentials are configured, fails over to a clearly-labeled simulator mode.
- **Endpoint:** `POST /api/sms` (**admin role required** — `backend/routes/sms.js` gates every route in the file with `requireAdminRole`, not just general authentication)
- **Request Body:**
  ```json
  {
    "recipients": ["+27763243136"],
    "message": "Your spaza shop stock credit of R2,500 is approved! Access details on SMME411."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "simulated": false,
    "data": {
      "SMSMessageData": {
        "Recipients": [
          { "number": "+27763243136", "status": "Success", "cost": "ZAR 0.15" }
        ]
      }
    }
  }
  ```

### 3.2 Email Campaigns
There is no `POST /api/email/scheduled` endpoint. The real routes in `backend/routes/email.js` are:
- `GET /api/email/stats` (**admin role required**) — delivery/engagement stats for sent campaigns.
- `GET /api/email/preview-template/:templateName` (public, no auth — renders static template markup with no real recipient data) — render a stored template for preview.
- `POST /api/email/send-test` (**admin role required**) — send a single test email immediately.
- `POST /api/email/enqueue` (**admin role required**) — queue a campaign for the background email worker to send.
- `POST /api/email/clear-logs` (**admin role required**) — clear stored send logs.

Example — queueing a campaign:
- **Endpoint:** `POST /api/email/enqueue` (admin role required)
- **Request Body:**
  ```json
  {
    "recipients": ["thoko@gugutraders.co.za"],
    "subject": "Monthly BEE Compliance Reminder",
    "message": "Please update your B-BBEE affidavit for Q3."
  }
  ```

### 3.3 Scheduled Jobs (cron-secret only, no user session)
These routes carry no Supabase session at all — they're called only by `backend/cron/activate-cron-jobs.sh` with the shared `CRON_SECRET` (`requireCronSecret`, `backend/middleware/cronAuth.js`), never from the browser.
- `POST /api/scheduled-emails/certificate-expiry-reminders` — intended cadence: once daily. Sends the `complianceAlert` template at exactly 30/14/7 days before a certification's expiry; idempotency-guarded (`certificate_expiry_reminders_sent`, see `450_cron_email_idempotency.sql`) so a retried call never double-sends.
- `POST /api/scheduled-emails/monthly-performance-reports` — intended cadence: once monthly (1st of the month). Sends the `monthlyPerformance` template to every business with a resolvable email, covering the month that just ended; idempotency-guarded (`monthly_performance_reports_sent`).
- `POST /api/advisor/business/run-daily` and `POST /api/advisor/business/run-weekly` — trigger the Business Advisor's daily/weekly auto-generation pass across all businesses (`backend/routes/advisor-business.js`).

Related session-gated (non-cron) routes on the same files:
- `GET /api/advisor/business/latest` and `POST /api/advisor/business/:type/generate` (**admin role required**) — view or manually trigger a Business Advisor report.
- `POST /api/business/welcome-email` (auth required) — called by the frontend on sign-in to send the one-time trader welcome email; idempotency-guarded (`profiles.welcome_email_sent_at`) so repeat logins never re-send it.

---

## 4. Payment Integrations (Ozow & Paystack)

No real Ozow, Paystack, or DebiCheck merchant credentials exist in this codebase. Both endpoints below require an authenticated user and **fail closed with `503` in production** (`NODE_ENV=production`) rather than return a fabricated checkout URL. Outside production they return a clearly-labeled simulated response (`"simulated": true`) for local development and demos.

### 4.1 Initialize Ozow Direct EFT Payment
Generates a simulated direct-EFT checkout link for quick subscription purchases, hardware POS leases, or bulk wholesale orders.
- **Endpoint:** `POST /api/payments/ozow/initialize` (auth required)
- **Request Body:**
  ```json
  {
    "amount": 499.00,
    "businessId": "b-gugulethu-trader"
  }
  ```
- **Response (non-production only — `503` in production):**
  ```json
  {
    "success": true,
    "simulated": true,
    "url": "https://pay.ozow.com/test-auth-9273fd74e?ref=OZOW-PAY-...&businessId=b-gugulethu-trader"
  }
  ```

### 4.2 Initialize Paystack Payment
Generates a simulated Paystack checkout authorization for the same non-production use.
- **Endpoint:** `POST /api/payments/paystack/initialize` (auth required)
- **Request Body:**
  ```json
  {
    "email": "owner@gugutraders.co.za",
    "amount": 499.00,
    "packType": "starter"
  }
  ```
- **Response (non-production only — `503` in production):**
  ```json
  {
    "success": true,
    "simulated": true,
    "data": {
      "authorization_url": "https://checkout.paystack.com/test-verify-auth-9273fd74e",
      "reference": "SIMULATED-PAYSTACK-REF-1772300000000"
    }
  }
  ```

## 5. Partner API (API Key)

The only externally-consumable (non-session) API in this app -- the real integration surface for external fintechs, NGOs, and municipal/government agencies (`agency_partners.type`: `sefa`, `nyda`, `seda`, `dti`, `municipality`, `fintech`, `ngo`) to read SMME411's verification/credit data or submit referrals without needing a signed-in SMME411 user session. The "SLA Access Token (API Key)" an admin generates for a partner (`sk_partner_...`, PartnerPortal.tsx's Integrations tab) authenticates all four routes below directly. No other endpoint accepts this key. Rate-limited per partner id (not per IP, since several partners can share an office/NAT and one partner's own traffic can come from many IPs) -- see `src/middleware/rate-limit.ts`'s `keyedRateLimit`.

### 5.1 Get Own Referrals
- **Endpoint:** `GET /api/partners/me-by-key/referrals`
- **Headers:** `Authorization: Bearer sk_partner_...`
- **Response:**
  ```json
  { "success": true, "referrals": [ { "id": "ref-...", "status": "onboarded", "commission": 350, "...": "..." } ] }
  ```

### 5.2 Get Own Commission Summary
- **Endpoint:** `GET /api/partners/me-by-key/commission`
- **Headers:** `Authorization: Bearer sk_partner_...`
- **Response:**
  ```json
  { "success": true, "partnerId": "partner-seda-001", "referralsCount": 4, "verifiedCount": 3, "lifetimeCommission": 1050, "unpaidCommission": 350 }
  ```

### 5.3 Look Up a Business's Verification Status
- **Endpoint:** `GET /api/partners/me-by-key/business-lookup/:id`
- **Headers:** `Authorization: Bearer sk_partner_...`
- **Rate limit:** 30 requests / 60s per partner.
- Same identity/verification/certificate data `GET /api/public/business/:id` (section on `backend/routes/public.js`) serves publicly, plus the real trust score (`trust_score_history.overall_score`, not the stale `businesses.trust_score` column) and the `alternativeCreditFile` -- a real, multi-channel (WhatsApp ledger / POS / Kazang / bank) 90-day cash-flow profile, honestly reporting `insufficientData: true` instead of a fabricated trend/volatility figure when the business doesn't have enough real transaction history yet. Every call is recorded to `audit_logs` (`actor: "partner:<partnerId>"`) against the business looked up.
- **Response:**
  ```json
  {
    "success": true,
    "business": { "id": "...", "name": "Thandi's Spaza Shop", "sector": "Retail", "location": "Soweto", "registrationNumber": null, "established": "2023" },
    "verifiedDNA": { "trustScore": 720, "verificationSources": [ { "type": "cipc", "status": "verified" }, "..." ], "lastVerified": "2026-12-22T..." },
    "certificates": [ { "certificate_number": "...", "level": "...", "status": "active" } ],
    "alternativeCreditFile": { "totalRevenue90d": 42000, "channelDiversityScore": 3, "activeChannels": ["whatsapp_ledger", "kazang", "pos_payfast"], "revenueTrendPct": 12, "insufficientData": false, "...": "..." }
  }
  ```

### 5.4 Submit a Referral
- **Endpoint:** `POST /api/partners/me-by-key/referrals`
- **Headers:** `Authorization: Bearer sk_partner_...`
- **Rate limit:** 20 requests / 60s per partner.
- **Request Body:** `{ "name": "...", "ownerName"?: "...", "location"?: "...", "employees"?: number, "revenue"?: number }`
- Same real insert as the session-authenticated `POST /:partnerId/referrals` (admin dashboard), just reachable with the API key instead -- always starts `status: "pending"` with no `business_id` attached; commission is read from the partner's own admin-set rate, never from the request body. An admin must still confirm a real, independently-registered business against it (`POST /referrals/:referralId/verify`) before it can earn commission.
- **Response:**
  ```json
  { "success": true, "referral": { "id": "ref-...", "status": "pending", "submittedBusinessName": "...", "...": "..." } }
  ```

The key is resolved from the `Authorization` header itself, never from a URL parameter, so it can only ever read or write the partner it belongs to. Regenerating a key (admin-only, `POST /:partnerId/regenerate-key`) immediately invalidates the old one for all four routes above.

---

## 6. Make.com Event Bridge (Admin)

`backend/routes/automation.js` + `backend/routes/make.js`, backed by `supabase/migrations/462_make_integration.sql`. Lets an admin wire a real platform event to a Make.com scenario's webhook URL without a code deploy, and durably records what a verified inbound Make.com call actually sent. All `/api/automation/*` routes require `requireAdminRole`.

**Dispatchable event types** (fired from `backend/lib/trust-score-notifications.js`, `backend/routes/trust/verification.js`, `backend/routes/funding.js` — the only three real moments this app currently dispatches):
- `trust_tier_changed` — a business's trust tier actually crossed a boundary (`src/lib/trust/TrustScoreEngine.ts`'s `checkLevelUpgrade`).
- `cipc_verified` — a CIPC registration lookup succeeded.
- `funding_decision` — a SEFA micro-grant quick-application was auto-decided (`approved`/`referred`/`declined`).

### 6.1 Manage Subscriptions
- `GET /api/automation/list` — real subscriptions with their real recent delivery success/failure counts.
- `POST /api/automation/subscriptions` — `{ event_type, webhook_url, description? }`. `event_type` must be one of the three above; `webhook_url` must be `https://`.
- `POST /api/automation/toggle` — `{ id }`, flips `is_active`.
- `DELETE /api/automation/subscriptions/:id`
- `POST /api/automation/test` — `{ id }`, sends one real test POST to that subscription's `webhook_url` immediately, without waiting for a real event.

Every outbound POST carries `X-SMME411-Signature: sha256=<hmac>` (keyed by `MAKE_WEBHOOK_SECRET`, the same shared secret the inbound webhook below verifies with) when that secret is configured, and every delivery attempt — success or failure — is recorded to `make_webhook_deliveries`.

### 6.2 Inbound Webhook
- `POST /api/make/webhook` (also mounted at `/api/webhooks/make/webhook`) — requires a valid `x-make-signature` HMAC (`MAKE_WEBHOOK_SECRET`); fails closed with `503` if that secret isn't configured. A verified call is persisted to `make_inbound_events`, not just logged.
- `GET /api/make/inbound` (admin role required) — the real history of what's actually come in, most recent first.
