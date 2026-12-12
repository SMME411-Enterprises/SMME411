// src/lib/journey/business-levels.ts

export interface BusinessLevel {
  level: number;
  name: string;
  icon: string;
  requirement: string;
  trustScore: number;
  perks?: string[];
}

export const BUSINESS_LEVELS: BusinessLevel[] = [
  { level: 1, name: 'Dreamer', icon: '💭', requirement: 'Account created', trustScore: 0, perks: ['Basic Ledger', 'Community Directory'] },
  { level: 2, name: 'Registered Business', icon: '📝', requirement: 'Business registered on CIPC', trustScore: 100, perks: ['CIPC Seal', 'WhatsApp Bot Access'] },
  { level: 3, name: 'Verified Business', icon: '🛡️', requirement: 'Identity + Business verified', trustScore: 300, perks: ['Digital Trust Passport', 'B2B Wholesale Discounts'] },
  { level: 4, name: 'Funding Ready', icon: '💰', requirement: 'Trust Score > 700 + Bank verified', trustScore: 700, perks: ['SEFA/NEF Direct Submission', 'Micro-Loan Match'] },
  { level: 5, name: 'Trusted Supplier', icon: '🤝', requirement: '5+ positive reviews + active trade log', trustScore: 750, perks: ['Corporate Procurement Listing', 'Preferred Spaza Rate'] },
  { level: 6, name: 'Growth Business', icon: '📈', requirement: 'Revenue growth + employee logging', trustScore: 800, perks: ['Dedicated Business Coach', 'Equipment Asset Finance'] },
  { level: 7, name: 'Regional Leader', icon: '🏆', requirement: 'Top 10% in province', trustScore: 850, perks: ['Provincial Award Spotlight', 'Zero-Fee Payment Gateway'] },
  { level: 8, name: 'Investor Ready', icon: '💎', requirement: 'Certificate GOLD + Funding match', trustScore: 900, perks: ['Venture Equity Matching', 'White-Label Branding'] },
  { level: 9, name: 'Export Ready', icon: '🌍', requirement: 'International certification + SADC clearance', trustScore: 950, perks: ['SADC Export Permit', 'Global Marketplace Sync'] },
  { level: 10, name: 'National Champion', icon: '👑', requirement: 'Top 1% nationally', trustScore: 980, perks: ['National Presidential SMME Panel', 'Uncapped Grant Access'] },
];

// Returns the highest level a real trust score actually qualifies for,
// instead of every business being shown the same hardcoded level
// regardless of where they actually are.
export function getCurrentBusinessLevel(trustScore: number): number {
  let current = BUSINESS_LEVELS[0].level;
  for (const level of BUSINESS_LEVELS) {
    if (trustScore >= level.trustScore) {
      current = level.level;
    }
  }
  return current;
}
