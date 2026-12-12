// src/lib/onboarding/personalized-paths.ts

export const ONBOARDING_PATHS = {
  spaza: {
    steps: ['Register Enterprise', 'Connect Bank Statement', 'Find Suppliers', 'Order FMCG Stock'],
    priority: ['suppliers', 'inventory', 'sales'],
    title: 'Spaza Shop & Micro-Retail'
  },
  construction: {
    steps: ['Register Enterprise', 'Verify CIPC & SARS', 'Find Local Tenders', 'Apply for CIDB Grants'],
    priority: ['compliance', 'certificates', 'tenders'],
    title: 'Building & Construction Enterprise'
  },
  salon: {
    steps: ['Register Enterprise', 'Setup Client Booking', 'Procure Hair Products', 'Run Local Promotions'],
    priority: ['booking', 'products', 'marketing'],
    title: 'Hair, Beauty & Personal Care'
  },
  agriculture: {
    steps: ['Register Farm Co-op', 'Land Permit Verification', 'Agri-Funding Application', 'Connect Wholesale Market'],
    priority: ['land', 'funding', 'market'],
    title: 'Agricultural & Agri-Processing'
  },
};
