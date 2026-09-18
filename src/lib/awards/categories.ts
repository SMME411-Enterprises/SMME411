export interface AwardCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  criteria: {
    trustScore?: number;
    growth?: number;
    revenue?: number;
    engagement?: string;
    impact?: string;
    age?: number;
    womenOwned?: boolean;
    location?: string;
    employees?: number;
    innovation?: string;
    story?: string;
  };
  frequency: 'annual' | 'quarterly' | 'monthly';
  prize: {
    value: number;
    description: string;
  };
}

export const AWARD_CATEGORIES: Record<string, AwardCategory> = {
  'business-of-the-year': {
    id: 'business-of-the-year',
    name: 'Business of the Year',
    description: 'The most outstanding business on SMME411 across all township regions',
    icon: '🏆',
    color: 'gold',
    criteria: {
      trustScore: 900,
      growth: 50,
      revenue: 100000,
      engagement: 'active',
      impact: 'significant',
    },
    frequency: 'annual',
    prize: {
      value: 25000,
      description: 'R25,000 cash + PR package + Year of free premium membership',
    },
  },

  'young-entrepreneur': {
    id: 'young-entrepreneur',
    name: 'Young Entrepreneur of the Year',
    description: 'Outstanding township entrepreneur under 35 years old',
    icon: '🌟',
    color: 'blue',
    criteria: {
      age: 35,
      trustScore: 800,
      growth: 40,
      revenue: 50000,
      innovation: 'high',
    },
    frequency: 'annual',
    prize: {
      value: 15000,
      description: 'R15,000 cash + Mentorship program + Free membership',
    },
  },

  'women-owned': {
    id: 'women-owned',
    name: 'Women-Owned Business of the Year',
    description: 'Outstanding women-owned township enterprise driving economic empowerment',
    icon: '👩‍💼',
    color: 'purple',
    criteria: {
      womenOwned: true,
      trustScore: 800,
      growth: 40,
      revenue: 50000,
      impact: 'high',
    },
    frequency: 'annual',
    prize: {
      value: 15000,
      description: 'R15,000 cash + Business coaching + Free membership',
    },
  },

  'township-innovation': {
    id: 'township-innovation',
    name: 'Township Innovation Award',
    description: 'Most innovative technology, digital payment, or logistics solution in local trade',
    icon: '💡',
    color: 'orange',
    criteria: {
      location: 'township',
      innovation: 'high',
      trustScore: 750,
      growth: 30,
      impact: 'high',
    },
    frequency: 'annual',
    prize: {
      value: 10000,
      description: 'R10,000 cash + Innovation support + Free membership',
    },
  },

  'growth-champion': {
    id: 'growth-champion',
    name: 'Growth Champion of the Year',
    description: 'Fastest growing township business measured by verified ledger expansion',
    icon: '📈',
    color: 'green',
    criteria: {
      growth: 100,
      trustScore: 750,
      revenue: 30000,
      employees: 5,
    },
    frequency: 'annual',
    prize: {
      value: 10000,
      description: 'R10,000 cash + Growth coaching + Free membership',
    },
  },

  'community-impact': {
    id: 'community-impact',
    name: 'Community Impact Award',
    description: 'Business making the biggest local employment and social upliftment impact',
    icon: '🤝',
    color: 'teal',
    criteria: {
      impact: 'significant',
      trustScore: 750,
      employees: 5,
      engagement: 'active',
    },
    frequency: 'annual',
    prize: {
      value: 10000,
      description: 'R10,000 cash + Community project support + Free membership',
    },
  },

  // Quarterly Awards
  'quarterly-growth': {
    id: 'quarterly-growth',
    name: 'Quarterly Growth Leader',
    description: 'Best quarter-on-quarter growth performance',
    icon: '🚀',
    color: 'emerald',
    criteria: {
      growth: 30,
      trustScore: 700,
      revenue: 20000,
    },
    frequency: 'quarterly',
    prize: {
      value: 5000,
      description: 'R5,000 cash + Free membership for 3 months',
    },
  },

  'quarterly-innovation': {
    id: 'quarterly-innovation',
    name: 'Quarterly Innovation Award',
    description: 'Most innovative operational improvement this quarter',
    icon: '🔬',
    color: 'indigo',
    criteria: {
      innovation: 'high',
      trustScore: 700,
      engagement: 'active',
    },
    frequency: 'quarterly',
    prize: {
      value: 5000,
      description: 'R5,000 cash + Innovation spotlight',
    },
  },

  // Monthly Awards
  'monthly-featured': {
    id: 'monthly-featured',
    name: 'Business of the Month',
    description: 'Featured business of the month on SMME411 national portal',
    icon: '⭐',
    color: 'gold',
    criteria: {
      trustScore: 750,
      engagement: 'active',
      story: 'inspiring',
    },
    frequency: 'monthly',
    prize: {
      value: 2500,
      description: 'R2,500 cash + Featured profile + Social media promotion',
    },
  },

  'monthly-stories': {
    id: 'monthly-stories',
    name: 'Growth Story of the Month',
    description: 'Most inspiring township resilience and growth story',
    icon: '📖',
    color: 'amber',
    criteria: {
      story: 'inspiring',
      growth: 20,
      trustScore: 700,
    },
    frequency: 'monthly',
    prize: {
      value: 2500,
      description: 'R2,500 cash + Featured story + Media coverage',
    },
  },
};
