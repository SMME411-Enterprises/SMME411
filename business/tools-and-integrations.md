# Connecting Your Tools to Claude

Claude connects to your other apps through **connectors** (claude.ai → Settings → Connectors). Once connected, Claude can read and, where you allow it, act in those apps from any chat or Project. You connect each one yourself; Claude can't sign in on your behalf.

## Recommended stack and what each connection is for

| Tool | Connect it so Claude can… | Priority |
|---|---|---|
| **Gmail** | Draft partner follow-ups, summarise inbound enquiries, find past threads with funders | Now (already connected in this workspace) |
| **Google Calendar** | Build the daily brief, prep you for meetings, find time for calls | Now |
| **Google Drive** | Read your pitch deck, financials and partner docs; save proposals and reports | Now |
| **GitHub** | Read and change the SMME411 code (already connected for this repo) | Now |
| **Notion** *or* Google Sheets | Keep the sales pipeline, partner CRM and content calendar Claude can update | Next |
| **Slack** *or* WhatsApp Business groups | Post the daily brief and alerts to the team | When you have 3+ staff |
| **Supabase / Sentry** | Answer "how many businesses verified this week?" and spot errors (via MCP server) | Later, with care |

Pick **one** of Notion or Sheets for the pipeline. Two systems of record means neither is right.

## Setup order

1. **Gmail + Calendar + Drive** (one Google sign-in). Test: "What's on my calendar tomorrow and who do I owe a reply?"
2. **Pipeline tracker.** Create one table with columns: Organisation · Type (municipality/funder/ESD/investor) · Contact · Stage · Last contact · Next step · Next date. Test: "Add Ethekwini LED to the pipeline at 'discovery call booked' for 14 Oct."
3. **Slack** (when needed). Create `#daily-brief` and `#alerts`.
4. **Product data.** Expose read-only metrics (registrations, verifications, Trust Score distribution) through a reporting view in Supabase. Never give Claude write access to production data or personal information. Use aggregated views only.

## Rules for connected data (POPIA)

- Connect business tools, not traders' personal records. Claude should see counts and trends, not ID numbers or bank details.
- Use a service account with read-only permissions for any database connection.
- Turn on "ask before acting" for anything that sends email or posts messages until you trust the workflow.
- Remove connectors you stop using.

## In this repository

The app already has integration points you can wire up as the product grows (see `.env.example`): Supabase, Gemini, SendGrid, WhatsApp, Make.com webhooks, PayFast, Sentry, BetterStack. Keep real keys only in your hosting provider's secret settings, never in committed files.
