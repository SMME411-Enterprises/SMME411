# SMME411 Business Workspace

Strategy, brand, sales and operations material for SMME411, organised by the nine-step launch plan.

| # | Step | Where |
|---|---|---|
| 1 | Validate the idea (competitors, gaps, demand, risks, experiments) | [`01-validation.md`](01-validation.md) |
| 2 | Core context files for Claude | [`about-me.md`](about-me.md), [`brand-voice.md`](brand-voice.md) |
| 3 | Claude Projects: Strategy, Content, Operations | [`claude-projects.md`](claude-projects.md) |
| 4 | Artifacts: pitch deck and financial model | Links below |
| 5 | Sales & outreach: cold emails/DMs, follow-ups, call scripts | [`sales-outreach.md`](sales-outreach.md) |
| 6 | Connect tools (Gmail, Calendar, Drive, Notion/Sheets, Slack) | [`tools-and-integrations.md`](tools-and-integrations.md) |
| 7 | Documents: proposal, SOP, report | [`cowork/`](cowork/) |
| 8 | Build with Claude Code | "Engineering priorities" below |
| 9 | Daily brief | [`daily-brief.md`](daily-brief.md) |

## Artifacts (private until you share them)

- **Investor pitch deck (10 slides):** https://claude.ai/artifact/N8PgXgH78ExE2csNLGdpzR
- **Five-year financial model (interactive):** https://claude.ai/artifact/DZNQrpVVdAFvGeGjq6i4fh

With the default assumptions, the model reaches about R4.4m revenue in year 3, turns profitable in year 5, and needs about R5.4m of funding at the low point of cash. Around 70% of revenue comes from municipalities and funding facilitation, not trader fees.

## Engineering priorities (step 8)

Ordered by what unblocks pilots and fundraising:

1. **Rotate the keys that were committed in `.env.local`** (Gemini, Supabase, Sentry, BetterStack, SendGrid, WhatsApp verify token). The file is now untracked and listed in `.gitignore`, but it remains in git history. Treat every value in it as exposed.
2. **Pick one Trust Score scale.** The product spec says 0–1000 with Bronze→Diamond at 600/750/850/950. `src/lib/score/TrustScoreProtection.ts` caps at 100, and `src/__tests__/app.test.ts` uses four different tiers. Make one shared module the source of truth and test it.
3. **WhatsApp verification flow end-to-end** (`src/lib/whatsapp/`): register → ID → business → passport → readiness, in 15 minutes, on a low-end Android phone.
4. **Municipality register dashboard** (`src/components/municipality/MunicipalityOS.tsx`): ward-level register and CSV export. This is the pilot deliverable in `cowork/proposal-municipality-pilot.md`.
5. **Split `server.js`** (1,674 lines) into route modules before adding the Partner API.
6. **Make CI run real tests.** The test file declares its own `describe`/`it` and tests a local copy of the tier logic, not the app's code.

Park until after the first paid pilot: marketplace, academy, stokvels, awards, multi-agent automation.
