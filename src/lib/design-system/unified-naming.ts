// src/lib/design-system/unified-naming.ts

export const UNIFIED_NAMING = {
  // Single source of truth for all user-facing names
  concepts: {
    'business-dna': 'Business Profile',
    'business-passport': 'Business Passport',
    'trust-score': 'Trust Score',
    'verification': 'Verification',
    'certificate': 'Certificate',
    'business-directory': 'Directory',
    'funding-passport': 'Funding Readiness',
    'impact-warehouse': 'Impact Reports',
    'investor-intelligence': 'Funding Insights',
  },
  
  // Avoid overlapping concepts
  clearDefinitions: {
    'Business DNA': 'Who you are - your business identity and story.',
    'Business Passport': 'Your verified business identity that you can share.',
    'Trust Score': 'How credible your business is - built from verifications.',
    'Verification': 'Proof that your claims have been checked by SMME411.',
    'Certificate': 'Recognition of your business achievements and membership.',
    'Funding Passport': 'Your readiness for funding opportunities.',
  },
};
