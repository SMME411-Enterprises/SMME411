export interface FeatureRevealUser {
  id?: string;
  isIdentityVerified?: boolean;
  isBusinessVerified?: boolean;
  isBankVerified?: boolean;
  trustScore?: number;
  isFundingReady?: boolean;
  userLevel?: number;
  [key: string]: any;
}

export const FEATURE_REVEAL: Record<number, { visible: string[]; hidden: string[] }> = {
  // Level 0: New user - just registered
  0: {
    visible: ['dashboard', 'business-profile', 'identity-verification'],
    hidden: ['funding', 'marketplace', 'academy', 'community', 'certificates', 'analytics'],
  },
  // Level 1: Identity verified
  1: {
    visible: ['dashboard', 'business-profile', 'identity-verification', 'business-verification'],
    hidden: ['funding', 'marketplace', 'academy', 'community', 'certificates', 'analytics'],
  },
  // Level 2: Business verified
  2: {
    visible: ['dashboard', 'business-profile', 'identity-verification', 'business-verification', 'bank-verification'],
    hidden: ['funding', 'marketplace', 'academy', 'community', 'certificates'],
  },
  // Level 3: Bank verified
  3: {
    visible: ['dashboard', 'business-profile', 'verification', 'trust', 'funding-readiness'],
    hidden: ['marketplace', 'academy', 'community', 'certificates'],
  },
  // Level 4: Trust Score > 700
  4: {
    visible: ['dashboard', 'business-profile', 'verification', 'trust', 'funding', 'certificates'],
    hidden: ['marketplace', 'academy', 'community'],
  },
  // Level 5: Funding Ready
  5: {
    visible: ['dashboard', 'business-profile', 'verification', 'trust', 'funding', 'certificates', 'marketplace'],
    hidden: ['academy', 'community'],
  },
  // Level 6: Full Access
  6: {
    visible: ['dashboard', 'business-profile', 'verification', 'trust', 'funding', 'certificates', 'marketplace', 'academy', 'community'],
    hidden: [],
  },
};

export function calculateUserLevel(user?: FeatureRevealUser | null): number {
  if (!user) return 0;
  if (user.userLevel !== undefined) return user.userLevel;

  let level = 0;
  if (user.isIdentityVerified) level = 1;
  if (user.isIdentityVerified && user.isBusinessVerified) level = 2;
  if (user.isIdentityVerified && user.isBusinessVerified && user.isBankVerified) level = 3;
  if (level >= 3 && (user.trustScore || 0) >= 700) level = 4;
  if (level >= 4 && user.isFundingReady) level = 5;
  if (level >= 5) level = 6;

  return level;
}

// Progressive disclosure based on journey
export function getVisibleFeatures(user?: FeatureRevealUser | null): string[] {
  const level = calculateUserLevel(user);
  return FEATURE_REVEAL[level]?.visible || FEATURE_REVEAL[0].visible;
}
