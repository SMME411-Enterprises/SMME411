// src/lib/milestones/milestone-tracker.ts

export interface Milestone {
  id: string;
  icon: string;
  title: string;
  points: number;
}

export const MILESTONES: Milestone[] = [
  { id: 'first-sale', icon: '🎉', title: 'First Sale Recorded on Ledger', points: 10 },
  { id: '100-customers', icon: '🏆', title: '100 Unique Trade Customers Logged', points: 20 },
  { id: 'trust-700', icon: '⭐', title: 'Achieved 700+ Trust DNA Score', points: 30 },
  { id: 'funding-approved', icon: '💰', title: 'SEFA / NEF Funding Approved', points: 40 },
  { id: 'vat-registered', icon: '📋', title: 'SARS Tax Clearance Active', points: 15 },
  { id: '1-year-member', icon: '🎂', title: '1 Year Verified SMME Member', points: 10 },
  { id: 'first-employee', icon: '👤', title: 'First Employee Registered on Payroll', points: 25 },
  { id: 'verified', icon: '✅', title: 'CIPC Business Verification Completed', points: 20 },
  { id: 'certificate-gold', icon: '🥇', title: 'Gold Trust Passport Earned', points: 30 },
  { id: 'marketplace-sale', icon: '🛒', title: 'First B2B Group Procurement Order', points: 15 },
];

export function calculateMilestoneProgress(business: any): { achieved: Milestone[]; next?: Milestone } {
  const achievedIds: string[] = business?.milestones || [
    'first-sale',
    'trust-700',
    'vat-registered',
    'verified',
    'certificate-gold'
  ];

  const achieved = MILESTONES.filter((m) => achievedIds.includes(m.id));
  const next = MILESTONES.find((m) => !achievedIds.includes(m.id));

  return { achieved, next };
}
