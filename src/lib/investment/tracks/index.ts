// src/lib/investment/tracks/index.ts
//
// NOTE: src/lib/investor/ is a distinct module -- investor-portal
// utilities (NDA gate, unit economics, portfolio commitments). This
// file holds the investment "tracks" (use-of-funds breakdowns, etc.).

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

// Illustrative only -- not a binding term sheet. `lockupYears` is the
// earliest an exit option may be exercised; it must be <= timeHorizon,
// which is the full/final exit point for the track (enforced by a test in
// tests/unit/investment/investment-tracks.test.ts).
export interface ExitTerms {
  lockupYears: number;
  mechanism: string;
  details: string;
}

// Illustrative only -- not a binding term sheet, same as ExitTerms above.
// These used to be hardcoded twice over (once in FourTrackComparison.tsx's
// "Redeemable Investor Benefits" table, once in InvestmentCalculator.tsx's
// handleCreateTermSheet ternary) with no connection to this file at all --
// the exact drift risk this file's own header comment already warns about
// for IRR/MOIC/term/deployment. Single-sourced here instead.
export interface InvestorBenefits {
  equityPool: number; // percentage of the track's equity pool offered
  directVolumeRevenueShare: string; // free-form: rate structures differ per track
  advisoryBoardThreshold: number; // ZAR investment that qualifies for a board seat
  hurdleRate: number; // percentage preferred return before profit share kicks in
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

  exitTerms: ExitTerms;

  investorBenefits: InvestorBenefits;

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
      Transform informal spaza shops into formal franchise outlets.
      200 franchisees. R 5,000 once-off activation fee, then R 1,000/month
      in franchise fees for up to 10 years. From Year 7, a franchisee may
      buy out their own outlet outright for a fee based on their trailing
      annual payments; any outlet not bought out is sold as part of a
      single investor portfolio sale at the Year 10 full-term exit --
      see Exit Terms below.
    `,
    
    useOfFunds: [
      { category: 'Franchisee Training & Support', amount: 1500000, percentage: 30 },
      { category: 'Marketing & Recruitment', amount: 1000000, percentage: 20 },
      { category: 'Inventory & Setup Costs', amount: 1500000, percentage: 30 },
      { category: 'Tech Platform Development', amount: 500000, percentage: 10 },
      { category: 'Working Capital', amount: 500000, percentage: 10 }
    ],
    
    revenueStreams: [
      { name: 'Management Fees', amount: 12000, perFranchisee: true },
      { name: 'Royalties', amount: 54000, perFranchisee: true },
      { name: 'Activation Fees', amount: 5000, perFranchisee: true }
    ],

    exitTerms: {
      lockupYears: 7,
      mechanism: 'Franchisee Buyout or Portfolio Trade Sale',
      details: 'Franchisees may exercise a buyout option on their own outlet from Year 7, acquiring full ownership at a fixed multiple of trailing annual fees. Any outlets not bought out are sold as a single portfolio at the Year 10 full-term exit.'
    },

    investorBenefits: {
      equityPool: 12,
      directVolumeRevenueShare: '15% on-fees',
      advisoryBoardThreshold: 2000000,
      hurdleRate: 8
    },

    returns: {
      'Year 1': 2400000,
      'Year 2': 2760000,
      'Year 3': 3174000,
      'Year 4': 3650000,
      'Year 5': 4197500,
      // Year 6-9 are undefined -- there is no staged model for the gap
      // between Year 5 and this Year 10 figure. The implied growth rate
      // from Year 1-5 is ~15%/year; reaching 13,000,000 from 4,197,500
      // over the next 5 years would need ~25.3%/year instead, a pace this
      // file gives no basis for (new shops added mid-term? royalties
      // ramping as shops mature? the Year 7 buyout payments landing as a
      // lump sum?). Flagged, not fabricated a fix for -- see the Spaza
      // Shop Franchise model guide's Open Decisions.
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

    exitTerms: {
      lockupYears: 3,
      mechanism: 'SMME411 Buyback or Trade Sale',
      details: 'From Year 3, SMME411 may exercise a buyback option on the gateway equity at a revenue-multiple valuation. Absent a buyback, the gateway business is marketed for trade sale to a payments/fintech acquirer at the Year 5 full-term exit.'
    },

    investorBenefits: {
      equityPool: 8,
      directVolumeRevenueShare: '0.5% volume share',
      advisoryBoardThreshold: 1500000,
      hurdleRate: 10
    },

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

    exitTerms: {
      lockupYears: 5,
      mechanism: 'Device Fleet Resale',
      details: 'Capital is substantially returned via monthly device-rental cash flow across the full 5-year term. Remaining equity is settled through resale/refurbishment of the device fleet\'s residual value at the Year 5 full-term exit -- there is no earlier exit window, since capital stays tied up in rented-out hardware.'
    },

    investorBenefits: {
      equityPool: 8,
      directVolumeRevenueShare: '0.5% volume share',
      advisoryBoardThreshold: 1500000,
      hurdleRate: 10
    },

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
      { name: 'Franchise Management Fees', amount: 12000, perFranchisee: true },
      { name: 'Franchise Royalties', amount: 54000, perFranchisee: true },
      { name: 'Device Rental', amount: 99, perDevice: true, monthly: true },
      { name: 'Transaction Fees', rate: 0.015, description: '1.5% of volume' },
      { name: 'Gateway API Fees', amount: 5000, perMerchant: true }
    ],

    exitTerms: {
      lockupYears: 5,
      mechanism: 'Staged Exit or Consolidated Trade Sale',
      // The franchise component's own exitTerms (above) don't unlock its
      // buyout option until Year 7, two years after this track's own Year
      // 5 lock-up and exactly at its Year 7 full-term exit -- a prior
      // version of this text claimed the franchise leg was already
      // exercisable "from Year 5" alongside the gateway (lockupYears: 3)
      // and device (lockupYears: 5) legs, which was false. Corrected to
      // match the franchise track's actual Year 7 timing.
      details: 'The combined vehicle carries a single 5-year lock-up. From Year 5, investors may elect a staged exit on the gateway and device components, which independently unlock buyback/resale by Year 5 -- but the franchise component\'s own buyout option only opens at Year 7, so a true three-way staged exit isn\'t possible before then. Absent a staged exit, the default is a single consolidated trade sale of the full ecosystem entity at the Year 7 full-term exit.'
    },

    investorBenefits: {
      equityPool: 15,
      directVolumeRevenueShare: '10% + 0.3% volume',
      advisoryBoardThreshold: 2500000,
      hurdleRate: 10
    },

    returns: {
      'Year 1': 4588000,
      'Year 2': 7136000,
      'Year 3': 10238000,
      'Year 4': 13402000,
      'Year 5': 17131500,
      // Unlike every other year above (each an exact sum of the three
      // component tracks' own same-year returns, pinned by a test in
      // tests/unit/investment/investment-tracks.test.ts), this Year 7
      // figure has no such basis: gateway and speedpoint both end at
      // their own Year 5 full-term exit (no Year 6-7 data exists for
      // them), and spaza_franchise has no Year 6-9 data either. Flagged,
      // not fabricated a reconciling model for -- see the Spaza Shop
      // Franchise model guide's Open Decisions.
      'Year 7': 25000000
    }
  }
];
