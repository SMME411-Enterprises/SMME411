// tests/unit/funding/applicationStatus.test.ts
//
// isApplicationDecisionFinal() is the single shared guard both
// FundingApplicationService.reviewApplication() (ApplicationSnapshot.ts)
// and backend/routes/funders.js's POST /applications/:id/review use to
// refuse re-applying a decision once an application has left 'pending'.
import { isApplicationDecisionFinal } from '../../../src/lib/funding/applicationStatus';

describe('isApplicationDecisionFinal', () => {
  test('a pending application has not had a final decision yet', () => {
    expect(isApplicationDecisionFinal('pending')).toBe(false);
  });

  test.each(['approved', 'rejected', 'disbursed'])('a %s application is final', (status) => {
    expect(isApplicationDecisionFinal(status)).toBe(true);
  });
});
