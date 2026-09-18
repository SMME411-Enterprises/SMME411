// tests/unit/financial/scoring.test.ts

describe('Financial Scoring & Underwriting Models', () => {
  // Helper functions for SMME financial credit assessment
  function calculateDSCR(annualRevenue: number, operatingExpenses: number, annualDebtService: number): number {
    const netOperatingIncome = annualRevenue - operatingExpenses;
    if (annualDebtService <= 0) return 999; // Infinite coverage when debt-free
    return parseFloat((netOperatingIncome / annualDebtService).toFixed(2));
  }

  function determineCreditTier(dscr: number, operatingMargin: number, cashFlowConsistency: number): 'TIER_1_PRIME' | 'TIER_2_STANDARD' | 'TIER_3_HIGH_RISK' {
    if (dscr >= 1.35 && operatingMargin >= 0.18 && cashFlowConsistency >= 80) {
      return 'TIER_1_PRIME';
    }
    if (dscr >= 1.15 && operatingMargin >= 0.08 && cashFlowConsistency >= 60) {
      return 'TIER_2_STANDARD';
    }
    return 'TIER_3_HIGH_RISK';
  }

  function calculateEstimatedLendingCapacity(monthlyRevenue: number, dscr: number): number {
    if (dscr < 1.1) return 0;
    // Lending capacity multiplier based on monthly revenue & DSCR tier
    const multiplier = dscr >= 1.5 ? 3.5 : dscr >= 1.25 ? 2.5 : 1.5;
    return Math.round(monthlyRevenue * multiplier);
  }

  test('should calculate correct DSCR meeting SEDA and NEF SMME lending benchmarks', () => {
    const annualRevenue = 360000; // R30k/month
    const operatingExpenses = 180000; // R15k/month
    const monthlyRepayment = 5400; // R5.4k/month
    const annualDebtService = monthlyRepayment * 12; // R64,800/yr

    const dscr = calculateDSCR(annualRevenue, operatingExpenses, annualDebtService);
    expect(dscr).toBe(2.78);
    expect(dscr).toBeGreaterThan(1.25); // Pass SEDA / NEF 1.25 threshold
  });

  test('should handle zero debt service correctly', () => {
    const dscr = calculateDSCR(200000, 100000, 0);
    expect(dscr).toBe(999);
  });

  test('should classify SMME business into credit tier 1 for strong financials', () => {
    const tier = determineCreditTier(1.5, 0.25, 85);
    expect(tier).toBe('TIER_1_PRIME');
  });

  test('should classify SMME business into credit tier 2 for standard financials', () => {
    const tier = determineCreditTier(1.2, 0.12, 65);
    expect(tier).toBe('TIER_2_STANDARD');
  });

  test('should flag high-risk business when DSCR or margin fails threshold', () => {
    const tier = determineCreditTier(0.9, 0.04, 40);
    expect(tier).toBe('TIER_3_HIGH_RISK');
  });

  test('should calculate estimated lending capacity based on monthly turnover and DSCR', () => {
    const monthlyTurnover = 50000;
    const capacityPrime = calculateEstimatedLendingCapacity(monthlyTurnover, 1.6);
    expect(capacityPrime).toBe(175000); // 50,000 * 3.5

    const capacityHighRisk = calculateEstimatedLendingCapacity(monthlyTurnover, 1.05);
    expect(capacityHighRisk).toBe(0);
  });
});
