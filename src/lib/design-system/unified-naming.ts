// src/lib/design-system/unified-naming.ts
//
// This file (along with the sibling terminology-guide.ts and
// naming-hierarchy.ts) is not imported or enforced anywhere in the real
// app (scripts/check-orphaned-files.js tracks all three as known orphans).
// It used to contradict itself: this concepts map said "Business DNA" ->
// "Business Profile" while clearDefinitions below defined "Business DNA"
// as its own distinct concept one section down -- and "Business DNA" is
// in fact a real, actively-used nav/component name across ~10 files
// (ConsolidatedNavigation.tsx, DNACentralDisplay.tsx, VerificationCentre.tsx,
// etc.), not a deprecated synonym. Reconciled below to match what the app
// actually calls things, so this guide would be correct if it's ever wired
// up rather than describing a renaming that never happened.

export const UNIFIED_NAMING = {
  // Single source of truth for all user-facing names
  concepts: {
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
