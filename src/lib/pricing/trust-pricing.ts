// src/lib/pricing/trust-pricing.ts
export const TRUST_PRICING = {
  verification: {
    identity: { price: 49, duration: 'one-time', label: 'Identity Verification' },
    business: { price: 99, duration: 'one-time', label: 'Business Verification' },
    bank: { price: 99, duration: 'one-time', label: 'Bank Verification' },
    sars: { price: 149, duration: 'one-time', label: 'SARS Verification' }
  },
  certificates: {
    passport: { price: 199, duration: 'yearly', label: 'Business Passport' },
    badge: { price: 99, duration: 'yearly', label: 'Verified Badge' },
    renewal: { price: 199, duration: 'yearly', label: 'Certificate Renewal' }
  },
  membership: {
    premium: { price: 499, duration: 'yearly', label: 'Premium Trust Membership' },
    enterprise: { price: 999, duration: 'yearly', label: 'Enterprise Trust Membership' }
  },
  bundles: {
    starter: {
      price: 299,
      includes: ['identity', 'business'],
      label: 'Starter Trust Bundle',
      savings: 20
    },
    professional: {
      price: 599,
      includes: ['identity', 'business', 'bank', 'sars'],
      label: 'Professional Trust Bundle',
      savings: 25
    },
    enterprise: {
      price: 999,
      includes: ['identity', 'business', 'bank', 'sars', 'passport', 'badge'],
      label: 'Enterprise Trust Bundle',
      savings: 30
    }
  }
};

export function calculateRevenueProjection(
  businesses: number = 5000,
  averagePrice: number = 500
): { annual: number; monthly: number; perBusiness: number } {
  return {
    annual: businesses * averagePrice,
    monthly: (businesses * averagePrice) / 12,
    perBusiness: averagePrice
  };
}

// Revenue projection: 5,000 businesses × R500/year = R2.5M annual revenue
