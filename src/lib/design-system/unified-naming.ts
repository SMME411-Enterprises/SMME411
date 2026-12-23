// src/lib/design-system/unified-naming.ts
//
// Single source of truth for user-facing product terminology. Consolidates
// what used to be three separate, overlapping files (naming-hierarchy.ts,
// terminology-guide.ts, and this file) -- each held a different shape of the
// same "what do we call this concept" question, and none of the three was
// ever imported or enforced anywhere in the real app
// (scripts/check-orphaned-files.js tracked all three as known orphans).
//
// Known open question this file does NOT resolve: the live app itself
// currently disagrees on "Investor Intelligence" vs "Funding Insights" for
// the investor-analytics feature -- RevenueDashboard.tsx, RevenueStreams.ts
// and CohortMetrics.tsx show "Investor Intelligence"; PlatformIdentity.tsx,
// FundingStatusWidget.tsx, HomePortal.tsx and language.ts show "Funding
// Insights". That's a real, currently-visible naming inconsistency in
// production, not just a disagreement between dead files -- picking a
// winner and rewriting the live UI strings is a product/branding call, left
// to a human rather than decided here as a drive-by.

// Ordered concept hierarchy: the progression a user moves through.
export const NAMING_HIERARCHY = {
  'Identity': { description: 'Who you are (ID, phone, email)', order: 1 },
  'Verification': { description: 'Proof that your identity and business are real', order: 2 },
  'Business Passport': { description: 'Your verified business identity', order: 3 },
  'Trust Score': { description: 'How credible your business is', order: 4 },
  'Certificates': { description: 'Recognition of your achievements', order: 5 },
};

// Legacy name -> current name. "Business DNA", "Trust Stack", and "Investor
// Intelligence" used to be listed here as deprecated, but all three are
// real, actively-used names across multiple live files -- removed so
// getUnifiedName() doesn't rewrite a term the product actually uses.
export const UNIFIED_NAMES: Record<string, string> = {
  'Verified DNA': 'Verification',
  'Impact Warehouse': 'Impact Reports',
  'Business Health Engine': 'Business Health',
  'Success Story Engine': 'Success Stories',
  'Business Discovery Engine': 'Find Businesses',
  'Agency Distribution': 'Partner Network',
};

export function getUnifiedName(legacyName: string): string {
  return UNIFIED_NAMES[legacyName] || legacyName;
}

// Per-concept guidance: the one approved term, its description, and the
// synonyms that should never be used for it instead.
export const TERMINOLOGY_GUIDE = {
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

  deprecated: [
    'Verified DNA',
    'Impact Warehouse',
    'Business Health Engine',
    'Success Story Engine',
    'Business Discovery Engine',
    'Agency Distribution',
  ],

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

// Slug (code-facing key) -> display name, plus a short definition of each
// concept to keep adjacent ones from blurring together.
export const UNIFIED_NAMING = {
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

  clearDefinitions: {
    'Business DNA': 'Who you are - your business identity and story.',
    'Business Passport': 'Your verified business identity that you can share.',
    'Trust Score': 'How credible your business is - built from verifications.',
    'Verification': 'Proof that your claims have been checked by SMME411.',
    'Certificate': 'Recognition of your business achievements and membership.',
    'Funding Passport': 'Your readiness for funding opportunities.',
  },
};
