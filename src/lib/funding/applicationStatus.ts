// src/lib/funding/applicationStatus.ts
//
// funding_applications is written to by two separate review flows --
// FundingApplicationService.reviewApplication() (automated SEFA
// decisioning, src/lib/funding/ApplicationSnapshot.ts) and
// backend/routes/funders.js's POST /applications/:id/review (manual
// funder underwriting) -- and both independently re-implemented the same
// "a decision has already been recorded, refuse to re-apply it" guard.
// Two copies of a safety-critical check is how one of them silently goes
// stale: this is the single source of truth both call sites use instead.
//
// Once an application has left 'pending' (an earlier review already
// approved/rejected it, or it has since been disbursed), the outcome is
// final. Re-running a review must never overwrite the row again --
// without this guard, reviewing an already-decided (or already-disbursed)
// application resets its status back to 'approved'/'rejected', which lets
// backend/routes/disbursements.js's generate-batch (which only checks for
// a prior PENDING batch, not a prior CONFIRMED one) generate and confirm
// a second real EFT payout for the same loan.
export function isApplicationDecisionFinal(status: string): boolean {
  return status !== 'pending';
}
