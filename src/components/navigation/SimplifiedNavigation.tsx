import React from 'react';
import { ROLE_NAVIGATION, UserRole, RoleNavigationConfig } from '../../lib/navigation/role-navigation';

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

// Progressive disclosure by trust score or level
export const FEATURE_REVEAL = {
  level_0: ['home', 'business', 'trust', 'learn', 'community'],
  level_1: ['home', 'business', 'trust', 'funding', 'learn', 'community'],
  level_2: ['home', 'business', 'trust', 'funding', 'marketplace', 'learn', 'community'],
  level_3: ['home', 'business', 'trust', 'funding', 'marketplace', 'learn', 'community'],
  level_4: ['home', 'business', 'trust', 'funding', 'marketplace', 'learn', 'community'],
};

// Map trust level to visible feature arrays
export function getVisibleFeatures(trustScore: number): string[] {
  if (trustScore >= 800) return FEATURE_REVEAL.level_4;
  if (trustScore >= 700) return FEATURE_REVEAL.level_3;
  if (trustScore >= 600) return FEATURE_REVEAL.level_2;
  if (trustScore >= 400) return FEATURE_REVEAL.level_1;
  return FEATURE_REVEAL.level_0;
}

