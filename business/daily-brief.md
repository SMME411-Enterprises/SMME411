# SMME411 Daily Brief

A one-screen summary every weekday at 07:45, before the 08:00 CEO review in the operations schedule. Read it in 3 minutes, act on the top 3.

## How to run it

**Option A: in the Claude app (simplest).** Once Gmail, Calendar and Drive are connected, ask Claude to "set up my morning brief" (the `/morning` command) and give it the prompt below. It can run as a recurring weekday task.

**Option B: scheduled task in Claude Code.** A Routine can run the prompt below on a cron schedule (e.g. weekdays 07:45 Africa/Johannesburg) and post the result to Slack or email. Ask Claude to set it up once your connectors and metrics source are ready.

## The prompt

```
Prepare my SMME411 daily brief for today. Use my calendar, Gmail, the pipeline tracker and
the metrics sheet. Keep it to one phone screen. Use this structure exactly:

1. TOP 3 TODAY: the three things that most move SMME411 forward today, each with a time.
2. MEETINGS: each meeting with who, why it matters, and the one thing I want from it.
3. FOLLOW-UPS DUE: partners, funders or investors waiting on me, oldest first. Draft a
   one-line reply for each.
4. NUMBERS (yesterday / week to date / vs target):
   - New businesses registered
   - Verifications completed
   - Average Trust Score of new businesses
   - Funding applications submitted
   - Revenue (R)
   - WhatsApp onboarding drop-off (% who started but didn't finish)
5. ALERTS: anything broken, overdue or unusual (failed verifications, error spikes, a
   number that moved more than 20%).
6. ONE THING TO STOP OR DELEGATE.

Use rand. Be direct. If a data source is missing, say which one in one line and carry on.
```

## Metrics sheet (what the brief reads)

Create one sheet with a row per day:

| Date | New registrations | Verifications | Avg Trust Score (new) | Funding applications | Revenue (R) | Onboarding started | Onboarding completed | Notes |
|---|---|---|---|---|---|---|---|---|

Until the dashboard exports this automatically, a team member fills it by 17:00 each day (5 minutes).

## Weekly review (Friday, 30 min)

```
Using this week's daily briefs, metrics and pipeline, write my Friday review:
- Wins (with numbers)
- Misses against weekly targets, and the likely reason
- Pipeline: what moved stage, what's stuck more than 14 days
- Next week's 3 priorities
- One question I should be asking that I'm not
```

## Targets the brief compares against (Year 1)

| Weekly | Monthly |
|---|---|
| 20 new registrations | 85 |
| 10 verifications | 42 |
| 2 discovery calls with institutions | 8 |
| 1 funding application submitted | 4 |
