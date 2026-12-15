import React from 'react';
import { getTrustTier } from '../../lib/score/trustScale';

export const NAVIGATION = {
  // Primary navigation - always visible (Max 7 items)
  primary: [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'business', label: 'My Business', icon: '📊' },
    { id: 'trust', label: 'Trust', icon: '🛡️' },
    { id: 'funding', label: 'Funding', icon: '💰' },
    { id: 'marketplace', label: 'Marketplace', icon: '🛒' },
    { id: 'learn', label: 'Learn', icon: '📚' },
    { id: 'community', label: 'Community', icon: '🤝' },
  ],
};

// Progressive disclosure by trust tier. This used to have 5 "levels" keyed
// off ad hoc score cutoffs (400/600/700/800) that didn't match the canonical
// tier boundaries in src/lib/score/trustScale.ts, AND level_2/level_3/level_4
// were byte-for-byte identical arrays -- a user's tier badge could advance
// Silver -> Gold -> Platinum while literally nothing here changed. There are
// only 7 primary nav items and all of them are already visible by Silver, so
// there's nothing real left to gate at Gold/Platinum/Diamond -- rather than
// fabricate a 5th tier's worth of fake locks, this now has exactly as many
// distinct levels as there are real unlocks, aligned to the real tier
// thresholds (600 = Silver, 750 = Gold) instead of invented numbers.
export const FEATURE_REVEAL = {
  bronze: ['home', 'business', 'trust', 'learn', 'community'],
  silver: ['home', 'business', 'trust', 'funding', 'learn', 'community'],
  gold: ['home', 'business', 'trust', 'funding', 'marketplace', 'learn', 'community'],
};

// Map a real trust score to its visible feature set via the canonical tier
// (bronze/silver/gold/platinum/diamond) -- platinum and diamond share gold's
// full-unlock set since every primary nav item is already visible from gold.
export function getVisibleFeatures(trustScore: number): string[] {
  const tier = getTrustTier(trustScore).id;
  if (tier === 'bronze') return FEATURE_REVEAL.bronze;
  if (tier === 'silver') return FEATURE_REVEAL.silver;
  return FEATURE_REVEAL.gold;
}

