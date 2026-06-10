// src/lib/investment/tracks/index.ts

export interface UseOfFundsItem {
  category: string;
  amount: number;
  percentage: number;
  detail?: string;
}

export interface RevenueStream {
  name: string;
  amount?: number;
  rate?: number;
  perFranchisee?: boolean;
  perMerchant?: boolean;
  perDevice?: boolean;
  perReplacement?: boolean;
  monthly?: boolean;
  perPartner?: boolean;
  description?: string;
}

export interface InvestmentTrack {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  color: string;
  
  minInvestment: number;
  maxInvestment: number;
  targetIRR: number;
  targetMOIC: number;
  timeHorizon: number;
  riskProfile: string;
  
  description: string;
  
  useOfFunds: UseOfFundsItem[];
  
  revenueStreams: RevenueStream[];
  
  returns: {
    [key: string]: number;
  };
}

export const investmentTracks: InvestmentTrack[] = [
  {
    id: 'spaza_franchise',
    name: 'Spaza Franchise Project',
    tagline: 'Activate 200 formal spaza shops',
    icon: '🏪',
    color: 'emerald',
    
    minInvestment: 500000,
    maxInvestment: 5000000,
    targetIRR: 35,
    targetMOIC: 3.5,
    timeHorizon: 10,
    riskProfile: 'medium',
    
    description: `
      Transform informal spaza shops into formal franchise assets.
      200 franchisees. R 5,000 activation. R 1,000/month for 10 years.
      Franchisee owns business after 10 years (sellable asset).
    `,
    
    useOfFunds: [
      { category: 'Franchisee Training & Support', amount: 1500000, percentage: 30 },
      { category: 'Marketing & Recruitment', amount: 1000000, percentage: 20 },
      { category: 'Inventory & Setup Costs', amount: 1500000, percentage: 30 },
      { category: 'Tech Platform Development', amount: 500000, percentage: 10 },
      { category: 'Working Capital', amount: 500000, percentage: 10 }
    ],
    
    revenueStreams: [
      { name: 'Management Fees', amount: 120000, perFranchisee: true },
      { name: 'Royalties', amount: 54000, perFranchisee: true },
      { name: 'Activation Fees', amount: 5000, perFranchisee: true }
    ],
    
    returns: {
      'Year 1': 2400000,
      'Year 2': 2760000,
      'Year 3': 3174000,
      'Year 4': 3650000,
      'Year 5': 4197500,
      'Year 10': 13000000
    }
  },
  
  {
    id: 'payment_gateway',
    name: 'Payment Gateway Development',
    tagline: 'Build the software infrastructure',
    icon: '💻',
    color: 'blue',
    
    minInvestment: 500000,
    maxInvestment: 2500000,
    targetIRR: 28,
    targetMOIC: 2.8,
    timeHorizon: 5,
    riskProfile: 'medium-low',
    
    description: `
      Build the payment processing software that powers township digital payments.
      Includes: API gateway, reconciliation engine, merchant dashboard, fraud detection.
      Software-only. No hardware costs.
    `,
    
    useOfFunds: [
      { category: 'API Gateway Development', amount: 800000, percentage: 32 },
      { category: 'Reconciliation Engine', amount: 500000, percentage: 20 },
      { category: 'Merchant Dashboard', amount: 400000, percentage: 16 },
      { category: 'Fraud Detection System', amount: 400000, percentage: 16 },
      { category: 'PCI Compliance', amount: 200000, percentage: 8 },
      { category: 'Testing & Deployment', amount: 200000, percentage: 8 }
    ],
    
    revenueStreams: [
      { name: 'API Fees', amount: 5000, perMerchant: true },
      { name: 'Transaction Fees', rate: 0.01, description: '1% of volume' },
      { name: 'Gateway Licensing', amount: 50000, perPartner: true }
    ],
    
    returns: {
      'Year 1': 1000000,
      'Year 2': 2000000,
      'Year 3': 3500000,
      'Year 4': 5000000,
      'Year 5': 7000000
    }
  },
  
  {
    id: 'speedpoint_devices',
    name: 'Speedpoint Devices',
    tagline: 'Deploy 5,000 card payment machines',
    icon: '💳',
    color: 'amber',
    
    minInvestment: 500000,
    maxInvestment: 2500000,
    targetIRR: 28,
    targetMOIC: 2.8,
    timeHorizon: 5,
    riskProfile: 'medium',
    
    description: `
      Purchase and deploy 5,000 Speedpoint card payment devices to spaza shops.
      Hardware-only. Devices rented to merchants for monthly fee.
      Includes device management, replacements, and support.
    `,
    
    useOfFunds: [
      { category: 'Speedpoint Devices (5,000 units)', amount: 1750000, percentage: 70, detail: 'R 350 per device (bulk discount)' },
      { category: 'Device Management System', amount: 300000, percentage: 12 },
      { category: 'Inventory & Logistics', amount: 200000, percentage: 8 },
      { category: 'Support & Replacements', amount: 150000, percentage: 6 },
      { category: 'Training & Onboarding', amount: 100000, percentage: 4 }
    ],
    
    revenueStreams: [
      { name: 'Device Rental', amount: 99, perDevice: true, monthly: true },
      { name: 'Replacement Fees', amount: 350, perReplacement: true },
      { name: 'Bulk Purchase Discounts', description: 'Margins on device procurement' }
    ],
    
    returns: {
      'Year 1': 1188000,
      'Year 2': 2376000,
      'Year 3': 3564000,
      'Year 4': 4752000,
      'Year 5': 5940000
    }
  },
  
  {
    id: 'full_ecosystem',
    name: 'Full Ecosystem',
    tagline: 'Franchise + Gateway + Devices',
    icon: '🌍',
    color: 'purple',
    
    minInvestment: 2500000,
    maxInvestment: 10000000,
    targetIRR: 32,
    targetMOIC: 3.2,
    timeHorizon: 7,
    riskProfile: 'diversified',
    
    description: `
      Complete township commerce infrastructure.
      Includes: Spaza Franchise (200 shops) + Payment Gateway (software) + Speedpoint Devices (5,000 units)
      All three tracks combined for maximum impact and returns.
    `,
    
    useOfFunds: [
      { category: 'Spaza Franchise Project', amount: 5000000, percentage: 50 },
      { category: 'Payment Gateway Development', amount: 2500000, percentage: 25 },
      { category: 'Speedpoint Devices', amount: 2500000, percentage: 25 }
    ],
    
    revenueStreams: [
      { name: 'Franchise Management Fees', amount: 120000, perFranchisee: true },
      { name: 'Franchise Royalties', amount: 54000, perFranchisee: true },
      { name: 'Device Rental', amount: 99, perDevice: true, monthly: true },
      { name: 'Transaction Fees', rate: 0.015, description: '1.5% of volume' },
      { name: 'Gateway API Fees', amount: 5000, perMerchant: true }
    ],
    
    returns: {
      'Year 1': 4588000,
      'Year 2': 7136000,
      'Year 3': 10238000,
      'Year 4': 13402000,
      'Year 5': 17131500,
      'Year 7': 25000000
    }
  }
];
