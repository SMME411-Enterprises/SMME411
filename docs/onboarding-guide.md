# Onboarding Guide

This documents the real onboarding flow in the app today -- what a new
trader actually sees and does, not an aspirational or planned version. It's
backed by the real code at `src/components/onboarding/OnboardingWizard.tsx`
and `backend/routes/onboarding.js`.

## 1. Create an account

Sign up via the auth modal (Supabase Auth -- real email/password or OAuth,
not a mock session). This creates a real row in `profiles` tied to your
Supabase user id.

## 2. Open the Onboarding tab

From the home portal, open the **Onboarding** tab. You'll see, in order:

1. **Quick Onboarding** (`QuickOnboarding`) -- a short overview of what's
   ahead and why it's worth finishing.
2. **Pregenerated content** -- example business documents you can preview.
3. **The full onboarding wizard** (`OnboardingWizard`) -- the actual
   step-by-step flow, described below.

## 3. The 6-step wizard

Each step POSTs to `/api/onboarding/complete` as you finish it, persisting
real progress against your business record (not just local component
state) -- progress survives a page reload or a different device, loaded via
`GET /api/onboarding/steps`.

| # | Step | What it does |
|---|------|---------------|
| 1 | **Business Profile** | Basic business details: name, sector, location. |
| 2 | **CIPC Registration** | Cross-references the CIPC enterprise registry. |
| 3 | **SARS Tax Clearance** | Verifies your SARS Tax Compliance Pin and active status. |
| 4 | **RSA Owner ID Check** | Verifies your South African Smart ID / DHA record. |
| 5 | **Bank Account Sync** | Links a verified commercial bank account. |
| 6 | **Business Passport & DNA** | Generates your signed digital business passport. |

You can jump between steps using the step pills at the top of the wizard --
you don't have to complete them strictly in order, but step 6 (the passport)
pulls in whatever you've completed so far, so finishing 1-5 first gives you
a more complete passport.

## 4. What "done" looks like

When all 6 steps show as completed, your Business Passport is generated
with a real RSA-signed certificate (see `src/lib/certificates/CertificateEngine.ts`)
tied to whatever CIPC/SARS/identity/banking data you provided. This feeds
your real Trust Score (see the Trust Score system elsewhere in the app) --
onboarding completion is not cosmetic, it's the actual input to it.

## 5. If you get stuck

See `docs/database-restore-runbook.md`'s neighbor docs for operational
runbooks, or use the in-app Support tab (`BusinessSupportPage.tsx`) --
note that its "file a ticket" and "escalate" actions are currently honestly
disclosed in-app as saved locally in your browser only, not yet connected
to a live help desk. The one real, persisted support channel today is the
WhatsApp human-handoff queue (`whatsapp_handoff_tickets`): if the WhatsApp
bot can't answer your question after a couple of tries, it hands you off to
a real queued ticket reviewed by an admin via
`GET /api/whatsapp/whatchimp/handoff-queue`.
