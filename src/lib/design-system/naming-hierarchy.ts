export const NAMING_HIERARCHY = {
  // Clear progression
  'Identity': {
    description: 'Who you are (ID, phone, email)',
    order: 1,
  },
  'Verification': {
    description: 'Proof that your identity and business are real',
    order: 2,
  },
  'Business Passport': {
    description: 'Your verified business identity',
    order: 3,
  },
  'Trust Score': {
    description: 'How credible your business is',
    order: 4,
  },
  'Certificates': {
    description: 'Recognition of your achievements',
    order: 5,
  },
};

// Single source of truth for all user-facing names
export const UNIFIED_NAMES: Record<string, string> = {
  'Business DNA': 'Business Profile',
  'Verified DNA': 'Verification',
  'Impact Warehouse': 'Impact Reports',
  'Investor Intelligence': 'Funding Insights',
  'Business Health Engine': 'Business Health',
  'Trust Stack': 'Trust System',
  'Success Story Engine': 'Success Stories',
  'Business Discovery Engine': 'Find Businesses',
  'Agency Distribution': 'Partner Network',
};

export function getUnifiedName(legacyName: string): string {
  return UNIFIED_NAMES[legacyName] || legacyName;
}
