// src/lib/funders/FunderTypes.ts

export enum FunderTier {
  MICRO_LENDER = 'micro_lender',    // R 5k - R 50k
  BANK = 'bank',                     // R 50k - R 500k
  DFI = 'dfi',                       // R 500k - R 5M
  IMPACT_FUND = 'impact_fund',       // R 1M - R 10M
  CORPORATE = 'corporate'            // Strategic partnerships
}

export interface FunderProfile {
  id: string;
  name: string;
  tier: FunderTier;
  registrationNumber: string;
  ncrRegistration?: string;  // National Credit Regulator
  contactPerson: string;
  email: string;
  phone: string;
  
  // Lending parameters
  minLoan: number;
  maxLoan: number;
  interestRateRange: { min: number; max: number };
  termRange: { min: number; max: number };
  preferredSectors: string[];
  preferredLocations: string[];
  
  // Verification status
  kycStatus: 'pending' | 'verified' | 'failed';
  agreementSigned: boolean;
  subscriptionActive: boolean;
  subscriptionEndDate: string;
  
  // Performance metrics
  applicationsReceived: number;
  applicationsApproved: number;
  totalDisbursed: number;
  defaultRate: number;
  avgResponseTime: number; // hours
  
  createdAt: string;
  updatedAt: string;
}

export interface FunderTransaction {
  id: string;
  funderId: string;
  amount: number;
  type: 'success_fee' | 'subscription' | 'other';
  description: string;
  createdAt: string;
}

export interface FunderApplication {
  id: string;
  businessId: string;
  businessName: string;
  funderId: string;
  amount: number;
  termMonths: number;
  interestRate: number;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed';
  businessSnapshot: {
    trustScore: number;
    monthlyRevenue: number;
    businessAge: number;
    complianceScore: number;
    registrationStatus: string;
    coursesFinished?: number;
    // Only present on applications submitted via FundingApplicationService
    // (ApplicationSnapshot.ts) -- see AlternativeCreditFile.ts. Absent on
    // applications submitted via the older AutomatedApplicationProcessor
    // path in this same file's module.
    alternativeCreditFile?: import('../funding/AlternativeCreditFile').AlternativeCreditFile;
  };
  funderDecision?: {
    approvedAmount?: number;
    approvedRate?: number;
    approvedTerm?: number;
    rejectionReason?: string;
    decisionDate: string;
  };
  repaymentSchedule?: RepaymentScheduleItem[];
  nextPaymentDate?: string;
  totalRemaining?: number;
  createdAt: string;
}

export interface RepaymentScheduleItem {
  month: number;
  dueDate: string;
  totalPayment: number;
  principalPayment: number;
  interestPayment: number;
  remainingBalance: number;
}

export const funderTierPricing = {
  [FunderTier.MICRO_LENDER]: { annualFee: 5000, perApplicationFee: 50, successFee: 0.005 },
  [FunderTier.BANK]: { annualFee: 15000, perApplicationFee: 100, successFee: 0.01 },
  [FunderTier.DFI]: { annualFee: 25000, perApplicationFee: 250, successFee: 0.015 },
  [FunderTier.IMPACT_FUND]: { annualFee: 35000, perApplicationFee: 250, successFee: 0.02 },
  [FunderTier.CORPORATE]: { annualFee: 50000, perApplicationFee: 500, successFee: 0.02 }
};
