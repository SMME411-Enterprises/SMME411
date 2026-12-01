import React from 'react';
import { ROLE_NAVIGATION, UserRole, RoleNavigationConfig } from '../../lib/navigation/role-navigation';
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
  
  // Secondary navigation - role-based
  secondary: {
    entrepreneur: [
      { id: 'directory_search', label: 'Directory & Sector Search', icon: '🔍' },
      { id: 'crm', label: 'CRM & Sales Pipeline', icon: '📇' },
      { id: 'growth_journey', label: 'Growth Journey', icon: '🚀' },
      { id: 'ecosystem_ports', label: 'Ecosystem Ports', icon: '🏛️' },
      { id: 'ai_advisor', label: 'AI Advisors & Agents', icon: '🤖' },
      { id: 'executive_briefing', label: 'Executive Briefing', icon: '🌅' },
      { id: 'knowledge_hub', label: 'Knowledge Hub', icon: '📖' },
      { id: 'onboarding', label: 'Get Started Onboarding', icon: '🧭' },
      { id: 'tiers', label: 'System Settings', icon: '⚙️' }
    ],
    partner: [
      { id: 'partners', label: 'Partner Network', icon: '💼' }
    ],
    municipality: [
      { id: 'procure', label: 'Municipality OS', icon: '🏢' }
    ],
    investor: [
      { id: 'investor', label: 'Investor Hub', icon: '📊' }
    ],
    agent: [
      { id: 'agent', label: 'Agent Dashboard', icon: '🛡️' }
    ],
    admin: [
      { id: 'admin', label: 'Admin Centre', icon: '⚙️' }
    ],
  },
};

// Get navigation config for a specific role
export function getRoleNavConfig(role: UserRole = 'entrepreneur'): RoleNavigationConfig {
  return ROLE_NAVIGATION[role] || ROLE_NAVIGATION.entrepreneur;
}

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

