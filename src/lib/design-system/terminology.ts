// src/lib/design-system/terminology.ts

export const TERMINOLOGY = {
  // Single source of truth for all terms
  concepts: {
    'Business Passport': 'Your verified business identity',
    'Business DNA': 'Your business profile',
    'Trust Score': 'Your business credibility score',
    'Verification': 'Proof your business is real',
    'Certification': 'Recognition of achievement',
    'Funding Readiness': 'Your eligibility for funding',
    'Business Health': 'Overall business performance',
  },
  
  // Never use two terms for one concept
  mapping: {
    'Business DNA': 'Business Profile',
    'Verified DNA': 'Verification',
    'Impact Warehouse': 'Impact Reports',
    'Investor Intelligence': 'Funding Insights',
    'Business Health Engine': 'Business Health',
    'Trust Stack': 'Trust System',
    'Success Story Engine': 'Success Stories',
    'Business Discovery Engine': 'Find Businesses',
    'Agency Distribution': 'Partner Network',
  },
  
  // One term, one meaning
  definitions: {
    'Business Passport': 'Your verified business identity that you can share with anyone',
    'Business Profile': 'Your business information and story',
    'Trust Score': 'A number from 0-1000 showing how credible your business is',
    'Verification': 'The process of proving your business is real and legitimate',
    'Certification': 'A recognition of your business achievements and compliance',
    'Funding Readiness': 'How prepared your business is to receive funding',
    'Business Health': 'An overall assessment of your business performance',
  },
};
