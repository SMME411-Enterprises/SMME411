// src/lib/verification/tiers.ts

export const VERIFICATION_TIERS = {
  'bronze': {
    label: 'Bronze',
    icon: '🥉',
    color: 'amber',
    criteria: {
      identity_verified: true,
      business_verified: false,
      bank_verified: false,
      sars_verified: false,
    },
    benefits: [
      'Basic verification badge',
      'Entry-level Trust Score',
      'Limited visibility',
    ],
  },
  'silver': {
    label: 'Silver',
    icon: '🥈',
    color: 'gray',
    criteria: {
      identity_verified: true,
      business_verified: true,
      bank_verified: false,
      sars_verified: false,
    },
    benefits: [
      'Silver verification badge',
      'Enhanced Trust Score',
      'Improved visibility',
    ],
  },
  'gold': {
    label: 'Gold',
    icon: '🥇',
    color: 'yellow',
    criteria: {
      identity_verified: true,
      business_verified: true,
      bank_verified: true,
      sars_verified: false,
    },
    benefits: [
      'Gold verification badge',
      'High Trust Score',
      'Premium visibility',
      'Funding eligibility',
    ],
  },
  'verified': {
    label: 'Verified',
    icon: '✅',
    color: 'green',
    criteria: {
      identity_verified: true,
      business_verified: true,
      bank_verified: true,
      sars_verified: true,
    },
    benefits: [
      'Verified badge',
      'Maximum Trust Score',
      'Top visibility',
      'Full funding access',
      'Trusted status',
    ],
  },
  'trusted': {
    label: 'Trusted',
    icon: '🛡️',
    color: 'blue',
    criteria: {
      identity_verified: true,
      business_verified: true,
      bank_verified: true,
      sars_verified: true,
      trust_score: 700,
    },
    benefits: [
      'Trusted badge',
      'Elite Trust Score',
      'Premium profile',
      'Investor access',
      'Marketplace priority',
    ],
  },
};
