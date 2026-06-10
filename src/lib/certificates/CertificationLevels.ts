// src/lib/certificates/CertificationLevels.ts

export enum CertificationLevel {
  MEMBER = 'member',
  VERIFIED = 'verified',
  TRUSTED = 'trusted',
  ELITE = 'elite'
}

export interface CertificationLevelDefinition {
  level: CertificationLevel;
  name: string;
  badge: string;
  price: number; // annual
  requirements: string[];
  benefits: string[];
  color: string;
}

export const certificationLevels: CertificationLevelDefinition[] = [
  {
    level: CertificationLevel.MEMBER,
    name: 'Member',
    badge: 'SMME411 MEMBER',
    price: 0,
    requirements: [
      'Registered account',
      'Business profile completed',
      'Contact details verified'
    ],
    benefits: [
      'Digital Membership Certificate',
      'Digital Badge',
      'Public Profile'
    ],
    color: 'blue'
  },
  {
    level: CertificationLevel.VERIFIED,
    name: 'Verified Business',
    badge: 'SMME411 VERIFIED BUSINESS',
    price: 149,
    requirements: [
      'Identity verification',
      'Business registration verification',
      'Basic compliance checks'
    ],
    benefits: [
      'Verification Certificate',
      'Verification Badge',
      'Business Passport',
      'Priority in search results'
    ],
    color: 'green'
  },
  {
    level: CertificationLevel.TRUSTED,
    name: 'Trusted Business',
    badge: 'SMME411 TRUSTED BUSINESS',
    price: 399,
    requirements: [
      'Trust Score > 600',
      'Financial records uploaded',
      'Compliance completed (CIPC, tax, POPIA)',
      '6+ months active'
    ],
    benefits: [
      'Trusted Business Certificate',
      'Public Trust Badge',
      'Preferred Supplier Listing',
      'Funding eligibility boost',
      'Priority support'
    ],
    color: 'amber'
  },
  {
    level: CertificationLevel.ELITE,
    name: 'Elite Business',
    badge: 'SMME411 ELITE VERIFIED BUSINESS',
    price: 999,
    requirements: [
      'Trust Score > 800',
      'Verified DNA complete',
      'Growth metrics (20%+ revenue increase)',
      'Customer references (3+)',
      '12+ months active'
    ],
    benefits: [
      'Elite Certificate',
      'Gold Verification Badge',
      'Priority Marketplace Access',
      'Investor Visibility',
      'Featured in directory',
      'Dedicated account manager'
    ],
    color: 'purple'
  }
];
