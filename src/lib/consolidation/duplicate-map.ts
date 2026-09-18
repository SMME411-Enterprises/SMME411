// src/lib/consolidation/duplicate-map.ts

export const CONSOLIDATION_MAP = {
  // Dashboards to consolidate
  dashboards: {
    keep: ['MasterDashboard'],
    remove: [
      'MobileDashboard',
      'WhatsAppFirstDashboard',
      'SimplifiedPrimaryDashboard',
      'BusinessDashboard',
      'ValueDashboard',
    ],
    reason: 'MasterDashboard with tabs handles all cases',
  },
  
  // Navigation to consolidate
  navigation: {
    keep: ['SimplifiedNavigation'],
    remove: [
      'Navigation',
      'MobileNav',
      'Breadcrumbs',
      'JourneyNavigation',
    ],
    reason: 'SimplifiedNavigation with role detection handles all cases',
  },
  
  // Trust components to consolidate
  trust: {
    keep: ['TrustCentre'],
    remove: [
      'TransparentTrustScore',
      'GranularTrustScore',
      'TrustScoreWidget',
      'TrustBadge',
      'TrustTimeline',
    ],
    reason: 'TrustCentre with tabs handles all trust features',
  },
  
  // Verification to consolidate
  verification: {
    keep: ['VerificationCentre'],
    remove: [
      'UnifiedVerificationStatus',
      'VerificationStatus',
      'VerificationBadge',
      'VerificationPipeline',
      'BankVerification',
    ],
    reason: 'VerificationCentre with tabs handles all verification',
  },
};
