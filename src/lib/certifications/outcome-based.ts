// src/lib/certifications/outcome-based.ts

export interface CertificationProgram {
  name: string;
  price: number;
  period?: string;
  outcomes: string[];
  includes: string[];
}

export const certificationPrograms: Record<'member' | 'verified' | 'trusted' | 'enterprise', CertificationProgram> = {
  member: {
    name: 'Member',
    price: 0,
    outcomes: [
      'Access to platform',
      'WhatsApp onboarding',
      'Basic Trust Score'
    ],
    includes: ['Member badge', 'Public profile']
  },
  verified: {
    name: 'Verified Business',
    price: 299,
    period: 'year',
    outcomes: [
      'Become a Verified SMME411 Business',
      'Build customer trust',
      'Access to funding opportunities'
    ],
    includes: [
      'Verification badge',
      'Trust Score display',
      'Certificate of Verification',
      'Priority in search results'
    ]
  },
  trusted: {
    name: 'Trusted Business',
    price: 999,
    period: 'year',
    outcomes: [
      'Become a Trusted SMME411 Business',
      'Attract premium customers',
      'Access to exclusive supplier deals'
    ],
    includes: [
      'Trusted badge',
      'Gold Trust Score display',
      'Certificate of Trust',
      'Featured listing',
      'Lead generation'
    ]
  },
  enterprise: {
    name: 'Enterprise Business',
    price: 2999,
    period: 'year',
    outcomes: [
      'Become an Enterprise SMME411 Business',
      'Multi-location credibility',
      'Corporate partnership opportunities'
    ],
    includes: [
      'Enterprise badge',
      'Platinum Trust Score display',
      'Certificate of Excellence',
      'Multi-location support',
      'Dedicated account manager',
      'API access'
    ]
  }
}
