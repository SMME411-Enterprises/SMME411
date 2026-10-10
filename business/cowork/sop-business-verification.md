# SOP-01: Business Verification

| | |
|---|---|
| **Owner** | Operations lead |
| **Applies to** | Every verification request (ID, CIPC, bank, address, SARS) |
| **Service level** | Instant checks: same session. Manual review: within 24 business hours. |
| **Last reviewed** | [date] |

## Purpose

Make every verification consistent, auditable and POPIA-compliant, so a Trust Score can be relied on by funders and municipalities.

## Rules

- Never verify from a screenshot sent to a personal phone. All documents come through the SMME411 WhatsApp number or the dashboard upload.
- Never copy ID numbers, bank details or documents into email, Slack or chat tools (including Claude). Refer to the business by its SMME411 ID.
- Every decision (approve / reject / request more) is recorded in the platform with a reason. The audit log is the record.
- Trust Score points are only awarded by the system after a recorded verification. Nobody edits a score by hand.

## Steps

| # | Step | Who | Done when |
|---|---|---|---|
| 1 | Confirm consent was captured (consent checkbox + timestamp on the profile) | System / Ops | Consent record exists. If not, stop and re-request consent. |
| 2 | **ID check**: name and photo on ID match the selfie and profile name | Ops reviewer | Match recorded, or rejected with reason "ID mismatch" |
| 3 | **Business check**: if CIPC-registered, the registration number matches the business name and an active status; if unregistered, check the municipal spaza registration number | Ops reviewer | Status recorded: CIPC verified / municipal verified / unregistered |
| 4 | **Bank check**: account holder name matches the owner or the registered business | Ops reviewer | Match recorded |
| 5 | **Address check**: utility bill, lease, or ward councillor / municipal letter dated in the last 3 months | Ops reviewer | Match recorded |
| 6 | **SARS check** (optional): valid tax compliance status PIN | Ops reviewer | Status recorded |
| 7 | Approve or reject each item in the dashboard with a reason code | Ops reviewer | All items have a status |
| 8 | Send the WhatsApp outcome message (templates below) | System | Message delivered |
| 9 | Spot-check: a second reviewer checks 1 in 10 approvals each day | Ops lead | Spot-check logged |

## Reason codes

`ID_MISMATCH` · `DOC_UNREADABLE` · `DOC_EXPIRED` · `CIPC_INACTIVE` · `NAME_MISMATCH_BANK` · `ADDRESS_OLD` · `SUSPECTED_FRAUD` (escalate to Ops lead, do not tell the trader the reason)

## WhatsApp outcome templates

- **Approved:** "✅ Your [ID / business / bank] verification is done. Your Trust Score went up to [score]. Next step: [next action]."
- **More needed:** "We couldn't read your [document]. Please send a clear photo in good light, with all four corners showing. Reply **HELP** if you're stuck."
- **Rejected:** "We couldn't verify your [item] because [plain-language reason]. You can try again with [what to send]. Reply **HELP** to speak to a person."

## Escalation

- Suspected fraud or a document that looks altered → Ops lead within 1 hour. Freeze the profile's public passport.
- Trader disputes a decision → second reviewer re-checks within 48 hours; outcome recorded.
- Data-subject request (access, correction, deletion) → follow the POPIA procedure in the platform (`DataSubjectRights`), within 30 days.

## Metrics (reported weekly)

Verifications completed · median time to decision · rejection rate by reason code · spot-check error rate (target < 2%).
