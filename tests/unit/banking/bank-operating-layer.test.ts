// tests/unit/banking/bank-operating-layer.test.ts
//
// BankOperatingLayer previously read trust score from business_trust_scores
// (which has no overall_score column -- always undefined, silently falling
// back to the baseline for every business) and queried four tables that do
// not exist anywhere in this schema (inventory_metrics, customers,
// suppliers, testimonials), with a fifth (funding_history) also fictional.
// generateCreditScore() still "worked" (every missing query was caught and
// defaulted), but a well-verified, financially healthy business and a
// brand-new unverified one landed within the same ~10 points of each other,
// because the "community" dimension always zeroed out identically for both.
// These tests lock in: the real trust_score_history/business_verifications/
// financial_health_scores/funding_applications rows are read and mapped
// correctly, a well-qualified business scores meaningfully higher than an
// unverified one, totalReceived counts only 'disbursed' applications (not
// pending/approved/rejected), and a business with no rows anywhere still
// returns honest zeros/baseline rather than crashing.
import { BankOperatingLayer } from '../../../src/lib/banking/bank-operating-layer';

function makeChain(resolveValue: any) {
  const chain: any = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => chain,
    single: () => Promise.resolve(resolveValue),
    maybeSingle: () => Promise.resolve(resolveValue),
    then: (resolve: any, reject: any) => Promise.resolve(resolveValue).then(resolve, reject)
  };
  return chain;
}

let mockBusiness: any = null;
let mockTrustRow: any = null;
let mockVerifications: any = null;
let mockFinancial: any = null;
let mockFundingApps: any[] = [];

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'businesses') {
        return makeChain({ data: mockBusiness, error: mockBusiness ? null : { message: 'not found' } });
      }
      if (table === 'trust_score_history') {
        return makeChain({ data: mockTrustRow, error: null });
      }
      if (table === 'business_verifications') {
        return makeChain({ data: mockVerifications, error: mockVerifications ? null : { message: 'not found' } });
      }
      if (table === 'financial_health_scores') {
        return makeChain({ data: mockFinancial, error: mockFinancial ? null : { message: 'not found' } });
      }
      if (table === 'funding_applications') {
        return makeChain({ data: mockFundingApps, error: null });
      }
      return makeChain({ data: null, error: null });
    },
    rpc: jest.fn().mockResolvedValue({ data: null, error: null })
  })
}));

describe('BankOperatingLayer (src/lib/banking/bank-operating-layer.ts)', () => {
  const layer = new BankOperatingLayer();

  beforeEach(() => {
    mockBusiness = null;
    mockTrustRow = null;
    mockVerifications = null;
    mockFinancial = null;
    mockFundingApps = [];
  });

  test('maps real rows through field-by-field', async () => {
    mockBusiness = {
      business_name: 'Gugulethu Traders',
      sector: 'Retail',
      created_at: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString(),
      employee_count: 4,
      monthly_turnover: 25000,
      sars_active: true,
      cipc_active: true,
      bbbee_level: 2
    };
    mockTrustRow = { overall_score: 820, level: 'GOLD' };
    mockVerifications = {
      id_verified: true,
      cipc_verified: true,
      tax_verified: true,
      bank_verified: true,
      address_verified: false
    };
    mockFinancial = {
      cash_flow_consistency: 80,
      avg_balance: 12000,
      monthly_turnover: 25000,
      payment_history_score: 90
    };
    mockFundingApps = [
      { amount: 50000, status: 'disbursed' },
      { amount: 20000, status: 'rejected' },
      { amount: 30000, status: 'pending' }
    ];

    const data = await layer.getUnderwritingData('biz-1');

    expect(data.trustScore).toBe(820);
    expect(data.businessDNA.employees).toBe(4);
    expect(data.businessDNA.revenue).toBe(25000);
    expect(data.compliance.beeLevel).toBe('Level 2');
    expect(data.compliance.taxCompliant).toBe(true);
    expect(data.verification.address).toBe(false);
    expect(data.financialHealth.cashFlowConsistency).toBe(80);
    // Only the disbursed application counts as real money received.
    expect(data.fundingHistory.totalReceived).toBe(50000);
    expect(data.fundingHistory.applications).toBe(3);
  });

  test('a well-verified, financially healthy business scores well above an unverified one', async () => {
    mockBusiness = {
      business_name: 'Established Biz',
      created_at: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString(),
      employee_count: 5,
      monthly_turnover: 30000,
      sars_active: true,
      cipc_active: true
    };
    mockTrustRow = { overall_score: 850 };
    mockVerifications = { id_verified: true, cipc_verified: true, tax_verified: true, bank_verified: true, address_verified: true };
    mockFinancial = { cash_flow_consistency: 90, avg_balance: 15000, monthly_turnover: 30000, payment_history_score: 95 };

    const strong = await layer.generateCreditScore('biz-strong');

    mockBusiness = {
      business_name: 'Brand New Biz',
      created_at: new Date().toISOString(),
      employee_count: 0,
      monthly_turnover: 0
    };
    mockTrustRow = null;
    mockVerifications = null;
    mockFinancial = null;

    const weak = await layer.generateCreditScore('biz-weak');

    expect(strong.score).toBeGreaterThan(weak.score + 30);
    expect(strong.rating).toBe('A');
    expect(weak.riskLevel).toBe('high');
  });

  test('a business with no rows anywhere returns honest defaults, not a crash', async () => {
    const data = await layer.getUnderwritingData('biz-ghost');

    expect(data.trustScore).toBe(450); // TRUST_SCORE_BASELINE
    expect(data.businessDNA.employees).toBe(0);
    expect(data.fundingHistory.totalReceived).toBe(0);
    expect(data.fundingHistory.repaymentRate).toBe(0);
    expect(data.compliance.beeLevel).toBe('Not Assessed');

    const score = await layer.generateCreditScore('biz-ghost');
    expect(Number.isFinite(score.score)).toBe(true);
    expect(score.riskLevel).toBe('high');
  });
});
