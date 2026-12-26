// tests/unit/funding/businessSnapshot.test.ts
//
// computeBusinessFundingSnapshot() is the shared "real business data ->
// funding application snapshot" derivation used by
// FundingApplicationService.getBusinessState() (ApplicationSnapshot.ts).
// A near-duplicate of this used to live in
// AutomatedApplicationProcessor.submitApplication()
// (src/lib/funders/ApplicationProcessor.ts) reading fake camelCase columns
// (business.registered/trustScore/bankAccountOpened/etc.) that don't exist
// on `businesses` -- that method has since been removed, but this suite
// locks in the real-column derivation so nothing reintroduces the bug.
import { computeBusinessFundingSnapshot } from '../../../src/lib/funding/businessSnapshot';
import { TRUST_SCORE_BASELINE } from '../../../src/lib/score/trustScale';

describe('computeBusinessFundingSnapshot', () => {
  test('a business with no row returns the synthetic fallback, not a crash', () => {
    const snapshot = computeBusinessFundingSnapshot({ business: null, bankAccounts: [], transactions: [], trustScoreRow: null });

    expect(snapshot).toEqual({
      trustScore: TRUST_SCORE_BASELINE,
      complianceScore: 15,
      monthlyRevenue: 0,
      businessAge: 0,
      registrationStatus: 'unregistered',
      taxCompliant: false,
      businessName: 'SMME411 Trader'
    });
  });

  test('a fully compliant, verified, real-trust-scored business gets full compliance credit', () => {
    const snapshot = computeBusinessFundingSnapshot({
      business: { cipc_active: true, sars_active: true, id_verified: true, created_at: '2020-01-01', business_name: 'Khayelitsha Bakery' },
      bankAccounts: [{ verification_status: 'verified' }],
      transactions: [],
      trustScoreRow: { overall_score: 780 }
    });

    expect(snapshot.complianceScore).toBe(100); // 15 base + 35 registered + 25 verified bank + 25 id verified
    expect(snapshot.registrationStatus).toBe('registered');
    expect(snapshot.taxCompliant).toBe(true);
    expect(snapshot.trustScore).toBe(780);
    expect(snapshot.businessName).toBe('Khayelitsha Bakery');
  });

  test('an unregistered business with no verified bank and no id verification only gets the base score', () => {
    const snapshot = computeBusinessFundingSnapshot({
      business: { cipc_active: false, sars_active: false, id_verified: false, created_at: '2026-01-01', business_name: null },
      bankAccounts: [{ verification_status: 'pending' }],
      transactions: [],
      trustScoreRow: null
    });

    expect(snapshot.complianceScore).toBe(15);
    expect(snapshot.registrationStatus).toBe('unregistered');
    expect(snapshot.taxCompliant).toBe(false);
    expect(snapshot.trustScore).toBe(TRUST_SCORE_BASELINE);
    expect(snapshot.businessName).toBe('SMME411 Trader');
  });

  test('monthly revenue only sums real credit/deposit transactions, not debits', () => {
    const snapshot = computeBusinessFundingSnapshot({
      business: { cipc_active: true, created_at: '2022-01-01' },
      bankAccounts: [],
      transactions: [
        { amount: 5000, transaction_type: 'credit' },
        { amount: 3000, transaction_type: 'deposit' },
        { amount: -1200, transaction_type: 'debit' }
      ],
      trustScoreRow: null
    });

    expect(snapshot.monthlyRevenue).toBe(8000);
  });

  test('business age is derived from created_at, floored at 0', () => {
    const currentYear = new Date().getFullYear();
    const snapshot = computeBusinessFundingSnapshot({
      business: { created_at: `${currentYear + 1}-01-01` },
      bankAccounts: [],
      transactions: [],
      trustScoreRow: null
    });

    expect(snapshot.businessAge).toBe(0);
  });
});
