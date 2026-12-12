// src/lib/investor/illustrativePortfolioSample.ts
//
// Shared illustrative sample data for the investor-facing dashboards
// (InvestorHub.tsx, InvestorPitchHub.tsx). Both already carry a
// disclosure that this is a modeled illustration, not sourced from a
// live feed -- but each dashboard used to hardcode its own independent
// copy of "the same" 1,247-business sample population, and the two
// copies described that population's top trust tier with different,
// non-reconciling counts (412 vs 345 "pristine/platinum" businesses)
// while also reusing the exact same magic number (5,420,000) for two
// unrelated concepts (capital deployed vs. a single month's verified
// revenue). A single shared sample removes that drift at the source.

export const ILLUSTRATIVE_PORTFOLIO_TOTAL = 1247;

export interface IllustrativeTrustTier {
  name: string;
  count: number;
  percentage: string;
  readiness: string;
}

// Counts sum to ILLUSTRATIVE_PORTFOLIO_TOTAL (412 + 528 + 224 + 83 = 1247).
export const ILLUSTRATIVE_TRUST_TIERS: IllustrativeTrustTier[] = [
  { name: 'Platinum (800+)', count: 412, percentage: '33%', readiness: 'Grant + Bank Micro-Loan + Equity' },
  { name: 'Gold (700-799)', count: 528, percentage: '42%', readiness: 'SEFA Grant + Bank Micro-Loan' },
  { name: 'Silver (500-699)', count: 224, percentage: '18%', readiness: 'Seda Technical Assistance + Seed Pool' },
  { name: 'Bronze (<500)', count: 83, percentage: '7%', readiness: 'Compliance Incubator Program' },
];
