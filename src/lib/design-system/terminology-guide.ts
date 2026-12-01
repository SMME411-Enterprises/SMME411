// src/lib/design-system/terminology-guide.ts

export const TERMINOLOGY_GUIDE = {
  // One term per concept
  concepts: {
    'Business Passport': {
      never: ['Business Profile Passport', 'Verified Passport', 'Business ID Passport'],
      description: 'Your verified business identity',
    },
    'Trust Score': {
      never: ['Trust Rating', 'Credibility Score', 'Business Score'],
      description: 'Your business credibility score (0-1000)',
    },
    'Verification': {
      never: ['Validation', 'Authentication', 'Confirmation'],
      description: 'Proof that your business is real and legitimate',
    },
    'Certificate': {
      never: ['Certification', 'Award', 'Badge'],
      description: 'Recognition of your business achievements',
    },
    'Funding Readiness': {
      never: ['Funding Score', 'Investment Readiness', 'Capital Readiness'],
      description: 'How prepared your business is for funding',
    },
    'Business Health': {
      never: ['Business Performance', 'Business Status', 'Business Wellness'],
      description: 'Overall assessment of your business performance',
    },
  },
  
  // Never use these terms. "Business DNA", "Trust Stack", and "Investor
  // Intelligence" used to be listed here as deprecated, but they're real,
  // actively-used names across multiple live files (DNACentralDisplay.tsx,
  // TrustStackDashboard.tsx, InvestorIntelligence.ts, etc.) -- a guide that
  // deprecates terms the product actually uses everywhere was never going
  // to get followed, so they're removed from this list instead of pretending
  // a renaming happened that didn't.
  deprecated: [
    'Verified DNA',
    'Impact Warehouse',
    'Business Health Engine',
    'Success Story Engine',
    'Business Discovery Engine',
    'Agency Distribution',
  ],

  // Always use these terms
  preferred: [
    'Business Profile',
    'Business DNA',
    'Verification',
    'Impact Reports',
    'Funding Insights',
    'Business Health',
    'Trust Stack',
    'Investor Intelligence',
    'Success Stories',
    'Find Businesses',
    'Partner Network',
  ],
};
