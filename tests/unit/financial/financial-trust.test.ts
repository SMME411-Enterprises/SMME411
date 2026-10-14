// tests/unit/financial/financial-trust.test.ts

describe('Financial Trust Score & Health Index Rules', () => {
  interface FinancialTrustInput {
    isBankVerified: boolean;
    isBusinessAccount: boolean;
    monthsHistory: number;
    monthlyTurnover: number;
    cashFlowConsistency: number; // 0-100
    fraudScore: number; // 0-100
  }

  function calculateFinancialTrustScore(input: FinancialTrustInput): {
    score: number;
    level: number;
    levelName: string;
    benefits: string[];
  } {
    if (!input.isBankVerified) {
      return { score: 0, level: 0, levelName: 'Not Verified', benefits: [] };
    }

    let score = 20; // Base points for verified bank account

    if (input.isBusinessAccount) score += 15;

    // Account history bonus (up to 20 pts)
    const historyPoints = Math.min(20, input.monthsHistory * 1.5);
    score += historyPoints;

    // Turnover scaling (up to 25 pts)
    const turnoverPoints = Math.min(25, (input.monthlyTurnover / 20000) * 10);
    score += turnoverPoints;

    // Consistency bonus (up to 20 pts)
    const consistencyPoints = (input.cashFlowConsistency / 100) * 20;
    score += consistencyPoints;

    // Fraud score penalty
    score = Math.max(0, score - input.fraudScore * 0.5);

    const finalScore = Math.min(100, Math.round(score));

    // Determine Financial Trust Level (0 to 6)
    let level = 1;
    let levelName = 'Account Verified';
    let benefits = ['digital_wallet'];

    if (finalScore >= 85 && input.monthsHistory >= 12 && input.isBusinessAccount) {
      level = 6;
      levelName = 'Trusted Financial Partner';
      benefits = ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants', 'fast_funding', 'procurement'];
    } else if (finalScore >= 75 && input.monthsHistory >= 9) {
      level = 5;
      levelName = 'Funding Ready';
      benefits = ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants', 'fast_funding'];
    } else if (finalScore >= 65 && input.monthsHistory >= 6) {
      level = 4;
      levelName = 'Growth Confirmed';
      benefits = ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants'];
    } else if (finalScore >= 50) {
      level = 3;
      levelName = 'Financially Stable';
      benefits = ['digital_wallet', 'insurance_discounts', 'instant_payments'];
    } else if (input.isBusinessAccount) {
      level = 2;
      levelName = 'Business Account';
      benefits = ['digital_wallet', 'insurance_discounts'];
    }

    return { score: finalScore, level, levelName, benefits };
  }

  test('should return Level 0 for unverified bank accounts', () => {
    const res = calculateFinancialTrustScore({
      isBankVerified: false,
      isBusinessAccount: false,
      monthsHistory: 0,
      monthlyTurnover: 0,
      cashFlowConsistency: 0,
      fraudScore: 0
    });

    expect(res.score).toBe(0);
    expect(res.level).toBe(0);
    expect(res.levelName).toBe('Not Verified');
    expect(res.benefits).toHaveLength(0);
  });

  test('should increase score proportional to verified revenue consistency and account history', () => {
    const res = calculateFinancialTrustScore({
      isBankVerified: true,
      isBusinessAccount: true,
      monthsHistory: 14,
      monthlyTurnover: 45000,
      cashFlowConsistency: 85,
      fraudScore: 0
    });

    expect(res.score).toBeGreaterThanOrEqual(85);
    expect(res.level).toBe(6);
    expect(res.levelName).toBe('Trusted Financial Partner');
    expect(res.benefits).toContain('procurement');
    expect(res.benefits).toContain('fast_funding');
  });

  test('should apply fraud risk penalties when fraud indicators are present', () => {
    const cleanRes = calculateFinancialTrustScore({
      isBankVerified: true,
      isBusinessAccount: true,
      monthsHistory: 12,
      monthlyTurnover: 30000,
      cashFlowConsistency: 80,
      fraudScore: 0
    });

    const riskyRes = calculateFinancialTrustScore({
      isBankVerified: true,
      isBusinessAccount: true,
      monthsHistory: 12,
      monthlyTurnover: 30000,
      cashFlowConsistency: 80,
      fraudScore: 60 // 30 pts penalty
    });

    expect(riskyRes.score).toBe(cleanRes.score - 30);
    expect(riskyRes.level).toBeLessThan(cleanRes.level);
  });
});
