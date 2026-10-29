# Verification Dispute Process

This documents the real dispute mechanism for a rejected CIPC/SARS/identity/
bank/address verification request. It's a working feature, not a plan --
backed by `backend/routes/trust/verification.js`'s
`POST /api/verification/requests/:requestId/dispute` and
`backend/routes/admin/verification-review.js`'s admin review queue.

## Before this existed

A rejected `verification_requests` row was a dead end: an admin could
reject a submission and write a reason into `review_notes`
(`backend/routes/admin/verification-review.js`), but nothing let the
business contest that decision. The only option was submitting an entirely
new, unrelated document set via `/api/verification/submit`, with no way to
reference or explain why the original rejection was wrong.

## How it works now

1. **See the rejection.** In the Verification tab
   (`src/components/verification/VerificationPipeline.tsx`), a rejected
   request shows the real reason an admin wrote (`review_notes`), not a
   generic "rejected" label.
2. **File a dispute.** Click "Dispute This Rejection", write your
   explanation, and submit. This calls
   `POST /api/verification/requests/:requestId/dispute` with your reason.
3. **What happens server-side.** The request's `status` moves from
   `rejected` back to `review` (an existing, valid status in
   `verification_requests`'s own schema, meant for "needs another human
   look") and your reason is recorded in `metadata.disputeReason`. This is
   logged to `verification_logs` as a `DISPUTE_FILED` action, same as every
   other state change in this pipeline, so there's a full audit trail.
4. **Admin re-review.** The admin verification queue
   (`src/components/admin/VerificationReviewQueue.tsx`, served by
   `GET /api/admin/verification/queue`) now includes `review`-status
   requests by default, so a disputed rejection resurfaces automatically.
   It's shown with a distinct "disputed" badge, your dispute reason, and
   the original rejection reason side by side, so the admin has full
   context for the second look. They can then approve or reject again,
   same as any other request.

## What this does not cover

- You can only dispute a request that's currently `rejected`. A `pending`
  or `processing` request isn't rejected yet, so there's nothing to
  dispute.
- This is a single re-review round, not an escalation ladder with multiple
  appeal tiers. If you disagree with the second decision too, the real
  option today is the WhatsApp human-handoff queue
  (`whatsapp_handoff_tickets` -- see `docs/onboarding-guide.md`) or the
  in-app Support tab's escalation form, which (as that page honestly
  discloses) is currently saved in-browser only and not yet wired to a live
  desk -- a genuine gap, not something this dispute feature claims to
  solve.
