// src/lib/navigation/role-navigation.ts

export interface RoleNavigationSection {
  id: string;
  label: string;
}

export interface RoleDashboardConfig {
  name: string;
  icon: string;
  sections: RoleNavigationSection[];
}

export interface RoleNavigationConfig {
  dashboard: RoleDashboardConfig;
  primaryAction: string;
}

export type UserRole = 'entrepreneur' | 'investor' | 'municipality' | 'partner' | 'agent' | 'admin';

export const ROLE_NAVIGATION: Record<UserRole, RoleNavigationConfig> = {
  // Entrepreneur - The primary user
  entrepreneur: {
    dashboard: {
      name: 'Home',
      icon: '🏠',
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'business', label: 'My Business' },
        { id: 'trust', label: 'Trust' },
        { id: 'funding', label: 'Funding' },
        { id: 'marketplace', label: 'Marketplace' },
        { id: 'community', label: 'Community' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'View Trust Score',
  },
  
  // Investor - Funders and investors
  investor: {
    dashboard: {
      name: 'Investor Hub',
      icon: '📊',
      sections: [
        { id: 'portfolio', label: 'Portfolio' },
        { id: 'opportunities', label: 'Opportunities' },
        { id: 'cohorts', label: 'Cohorts' },
        { id: 'analytics', label: 'Analytics' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'View Opportunities',
  },
  
  // Municipality - Government and municipal users
  municipality: {
    dashboard: {
      name: 'Municipality OS',
      icon: '🏛️',
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'businesses', label: 'Businesses' },
        { id: 'impact', label: 'Impact' },
        { id: 'reports', label: 'Reports' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'View Impact Report',
  },
  
  // Partner - Agency and partner users
  partner: {
    dashboard: {
      name: 'Partner Portal',
      icon: '🤝',
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'referrals', label: 'Referrals' },
        { id: 'businesses', label: 'Businesses' },
        { id: 'earnings', label: 'Earnings' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'Refer a Business',
  },
  
  // Agent - Field agents
  agent: {
    dashboard: {
      name: 'Agent Dashboard',
      icon: '🛡️',
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'visits', label: 'Visits' },
        { id: 'businesses', label: 'Businesses' },
        { id: 'earnings', label: 'Earnings' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'Start Visit',
  },
  
  // Admin - System administrators
  admin: {
    dashboard: {
      name: 'Admin Centre',
      icon: '⚙️',
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'users', label: 'Users' },
        { id: 'businesses', label: 'Businesses' },
        { id: 'verifications', label: 'Verifications' },
        { id: 'reports', label: 'Reports' },
        { id: 'settings', label: 'Settings' },
      ],
    },
    primaryAction: 'View Dashboard',
  },
};
