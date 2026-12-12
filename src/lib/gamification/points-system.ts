// src/lib/gamification/points-system.ts

export const POINTS_SYSTEM = {
  actions: {
    register: 50,
    verify_identity: 100,
    verify_business: 200,
    verify_bank: 150,
    verify_sars: 150,
    complete_training: 100,
    first_sale: 200,
    first_supplier: 100,
    first_customer: 150,
    first_certificate: 300,
    first_funding: 500,
  },
  levels: [
    { level: 1, points: 0, title: 'Novice Entrepreneur' },
    { level: 2, points: 500, title: 'Growing Business' },
    { level: 3, points: 1500, title: 'Trusted Business' },
    { level: 4, points: 3000, title: 'Verified Business' },
    { level: 5, points: 5000, title: 'Funding Ready' },
    { level: 6, points: 7500, title: 'Industry Leader' },
    { level: 7, points: 10000, title: 'Business Champion' },
    { level: 8, points: 15000, title: "South Africa's Finest" },
  ],
  badges: [
    { id: 'first-sale', icon: '🏆', title: 'First Sale' },
    { id: 'verified', icon: '✅', title: 'Verified Business' },
    { id: 'funding', icon: '💰', title: 'Funding Received' },
    { id: 'trust-700', icon: '⭐', title: 'Trust Score 700+' },
    { id: 'certificate', icon: '🏅', title: 'Certificate Earned' },
    { id: 'community', icon: '🤝', title: 'Community Builder' },
    { id: 'supplier', icon: '📦', title: 'Supplier Network' },
    { id: 'exporter', icon: '🌍', title: 'Export Ready' },
  ],
};
