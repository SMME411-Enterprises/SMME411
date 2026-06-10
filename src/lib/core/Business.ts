// src/lib/core/Business.ts

export interface ComplianceStatus {
  cipcRegistered: boolean;
  taxCleared: boolean;
  beeCertified: boolean;
  vatRegistered: boolean;
}

export interface FundingReadiness {
  eligible: boolean;
  preApprovedLimit: number;
  missingItems: string[];
}

export interface Business {
  id: string;
  type: 'spaza' | 'small_business';
  
  // Same for both
  name: string;
  phone: string;
  location: string;
  trustScore: number;
  complianceStatus: ComplianceStatus;
  fundingReadiness: FundingReadiness;
  
  // Spaza-specific (optional)
  spazaDetails?: {
    premisesType: 'standalone' | 'home' | 'shipping_container';
    securitySystem: boolean;
    generator: boolean;
    zoneCaptain?: string;
  };
  
  // Small business-specific (optional)
  smallBusinessDetails?: {
    registrationNumber: string;
    taxNumber: string;
    vatNumber?: string;
    bbbeeLevel?: number;
    employeeCount: number;
  };
  
  // Shared resources (both have access)
  resources: {
    academy: boolean;
    marketplace: boolean;
    funding: boolean;
    compliance: boolean;
    bookkeeping: boolean;
  };
  
  // Tier
  tier: 'tier1' | 'tier2' | 'tier3';
}
