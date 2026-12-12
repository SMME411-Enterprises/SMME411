export const PRIZE_STRUCTURE = {
  // Annual Awards - Major Prizes
  'business-of-the-year': {
    winner: {
      cash: 25000,
      membership: 'premium',
      duration: 365,
      marketingPackage: 'full',
      coaching: 12,
      prPackage: 'comprehensive',
    },
    runnersUp: {
      cash: 5000,
      membership: 'premium',
      duration: 180,
      marketingPackage: 'standard',
    },
  },

  'young-entrepreneur': {
    winner: {
      cash: 15000,
      membership: 'premium',
      duration: 365,
      coaching: 12,
      mentoring: true,
    },
    runnersUp: {
      cash: 2500,
      membership: 'premium',
      duration: 90,
    },
  },

  'women-owned': {
    winner: {
      cash: 15000,
      membership: 'premium',
      duration: 365,
      coaching: 12,
      network: 'women-in-business',
    },
    runnersUp: {
      cash: 2500,
      membership: 'premium',
      duration: 90,
    },
  },

  'township-innovation': {
    winner: {
      cash: 10000,
      membership: 'premium',
      duration: 365,
      innovationSupport: true,
      ecosystemAccess: true,
    },
    runnersUp: {
      cash: 2000,
      membership: 'premium',
      duration: 90,
    },
  },

  'growth-champion': {
    winner: {
      cash: 10000,
      membership: 'premium',
      duration: 365,
      growthCoaching: 12,
      acceleratorAccess: true,
    },
    runnersUp: {
      cash: 2000,
      membership: 'premium',
      duration: 90,
    },
  },

  'community-impact': {
    winner: {
      cash: 10000,
      membership: 'premium',
      duration: 365,
      communityProject: 5000,
      visibility: 'high',
    },
    runnersUp: {
      cash: 2000,
      membership: 'premium',
      duration: 90,
    },
  },

  // Quarterly Awards
  'quarterly-growth': {
    winner: {
      cash: 5000,
      membership: 'premium',
      duration: 90,
      visibility: 'medium',
    },
  },

  'quarterly-innovation': {
    winner: {
      cash: 5000,
      membership: 'premium',
      duration: 90,
      innovationSpotlight: true,
    },
  },

  // Monthly Awards
  'monthly-featured': {
    winner: {
      cash: 2500,
      membership: 'standard',
      duration: 30,
      featuredProfile: true,
      socialPromotion: 'full',
    },
  },

  'monthly-stories': {
    winner: {
      cash: 2500,
      membership: 'standard',
      duration: 30,
      storyFeature: true,
      mediaCoverage: true,
    },
  },
};

// Non-cash incentives
export const NON_CASH_INCENTIVES = {
  'featured-profile': {
    description: 'Featured profile on SMME411 homepage & directory hero spot',
    value: 5000,
  },
  'social-promotion': {
    description: 'Social media spotlight across 50,000+ township business followers',
    value: 3000,
  },
  'press-release': {
    description: 'National news press release distributed to business media outlets',
    value: 5000,
  },
  'coaching-session': {
    description: '1-on-1 executive coaching with accredited enterprise development coach',
    value: 2000,
  },
  'mentorship-program': {
    description: '3-month executive mentorship program with industry leaders',
    value: 10000,
  },
  'accelerator-access': {
    description: 'Direct fast-track entry into SEFA & corporate ESD accelerator cohorts',
    value: 15000,
  },
  'community-project': {
    description: 'Direct grant funding for local township youth employment project',
    value: 5000,
  },
};
