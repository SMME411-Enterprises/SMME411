// src/lib/directory/tiers.ts

export interface DirectoryTier {
  name: string;
  price: number;
  period?: string;
  features: string[];
  badge: 'verified' | 'premium' | 'enterprise' | null;
}

export const directoryTiers: Record<'free' | 'verified' | 'premium' | 'enterprise', DirectoryTier> = {
  free: {
    name: 'Free',
    price: 0,
    features: [
      'Basic listing',
      'Business name and location',
      'Contact details',
      'Category listing'
    ],
    badge: null
  },
  verified: {
    name: 'Verified',
    price: 299,
    period: 'year',
    features: [
      'Verification badge',
      'Enhanced profile',
      'Better search ranking',
      'Trust Score display',
      'Certificate of Verification'
    ],
    badge: 'verified'
  },
  premium: {
    name: 'Premium',
    price: 999,
    period: 'year',
    features: [
      'Featured placement',
      'Lead generation',
      'SEO optimization',
      'Google Maps integration',
      'Analytics dashboard',
      'Priority support'
    ],
    badge: 'premium'
  },
  enterprise: {
    name: 'Enterprise',
    price: 2999,
    period: 'year',
    features: [
      'Multi-location support',
      'Dedicated account manager',
      'Custom listing design',
      'API access',
      'Advanced analytics',
      'White-label options'
    ],
    badge: 'enterprise'
  }
}
