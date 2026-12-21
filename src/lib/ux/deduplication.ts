// src/lib/ux/deduplication.ts
//
// STATUS: this was a plan for reducing dashboard fatigue by merging several
// standalone dashboards into MasterDashboard. MasterDashboard.tsx used to
// import this object but never once referenced it in the file body -- a
// checked-in plan presented as if it were tracked/enforced config, while
// nothing had actually been merged. The real current state:
// - PARTIALLY done: BusinessDashboard, BookkeepingModule, BusinessPlanBuilder
//   and DistributionChannelsDashboard are already reachable as modes inside
//   MasterDashboard's own mode switcher -- not literally merged into one
//   unified view, but not fully separate either.
// - DECIDED (2026-12-21): TrustCentre, FinancialTrustCentre,
//   FundingReadinessDashboard, ValueDashboard, and RevenueDashboard stay
//   genuinely separate pages. They serve different audiences/contexts
//   (trust/compliance, financial, funding readiness, revenue ops), several
//   have real cross-cutting consumers of their own (TrustCentre alone is
//   used by 8+ files spanning certificates, education, financial, and
//   banking code), and force-merging them into MasterDashboard would be a
//   real redesign (shared layout, resolving overlapping widgets, re-testing
//   each), not a safe cleanup -- the product owner chose to leave them as
//   is rather than take on that redesign risk. `merges` below is kept as a
//   record of the option considered, not a to-do list.
export const DEDUPLICATION = {
  // Merge these dashboards
  merges: [
    { from: 'BusinessDashboard', into: 'MasterDashboard' },
    { from: 'ValueDashboard', into: 'MasterDashboard' },
    { from: 'TrustCentre', into: 'MasterDashboard' },
    { from: 'FinancialTrustCentre', into: 'MasterDashboard' },
    { from: 'FundingReadinessDashboard', into: 'MasterDashboard' },
    { from: 'RevenueDashboard', into: 'MasterDashboard' },
  ],
  
  // Keep these separate (different audiences)
  keepSeparate: [
    'InvestorDashboard',
    'MunicipalityOS',
    'AgencyPortal',
    'SpazaDashboard',
  ],
  
  // Components that can be consolidated
  consolidate: [
    { from: 'BusinessHealthWidget', into: 'MasterDashboard' },
    { from: 'TrustScoreWidget', into: 'MasterDashboard' },
    { from: 'FundingStatusWidget', into: 'MasterDashboard' },
    { from: 'RecentActivityWidget', into: 'MasterDashboard' },
    { from: 'RecommendationsWidget', into: 'MasterDashboard' },
    { from: 'CertificatesWidget', into: 'MasterDashboard' },
    { from: 'MilestonesWidget', into: 'MasterDashboard' },
  ],
};
