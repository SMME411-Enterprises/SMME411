// src/lib/ux/deduplication.ts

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
