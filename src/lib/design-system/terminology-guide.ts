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
  
  // Never use these terms
  deprecated: [
    'Business DNA',
    'Verified DNA',
    'Impact Warehouse',
    'Investor Intelligence',
    'Business Health Engine',
    'Trust Stack',
    'Success Story Engine',
    'Business Discovery Engine',
    'Agency Distribution',
  ],
  
  // Always use these terms
  preferred: [
    'Business Profile',
    'Verification',
    'Impact Reports',
    'Funding Insights',
    'Business Health',
    'Trust System',
    'Success Stories',
    'Find Businesses',
    'Partner Network',
  ],
};
