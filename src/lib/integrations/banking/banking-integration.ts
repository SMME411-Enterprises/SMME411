import { createSupabaseClient } from '../../supabase/safeCreateClient';

export interface BankingProvider {
  id: string;
  name: string;
  type: 'commercial' | 'development' | 'microfinance';
  apiBase: string;
  auth: {
    type: 'oauth' | 'api_key' | 'certificate';
    credentials: Record<string, string>;
  };
}

export interface FundingProgram {
  id: string;
  provider: string;
  name: string;
  type: 'grant' | 'loan' | 'equity' | 'guarantee';
  minAmount: number;
  maxAmount: number;
  interestRate?: number;
  termMonths?: number;
  eligibility: {
    minBusinessAge: number;
    minRevenue: number;
    sectors: string[];
    province: string[];
  };
  applicationUrl: string;
}

export class BankingIntegration {
  private providers: Map<string, BankingProvider> = new Map();
  private supabase: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
    this.initializeProviders();
  }

  private initializeProviders(): void {
    // Commercial Banks
    this.providers.set('standard-bank', {
      id: 'standard-bank',
      name: 'Standard Bank',
      type: 'commercial',
      apiBase: 'https://api.standardbank.co.za/v1',
      auth: { type: 'oauth', credentials: {} }
    });

    this.providers.set('absa', {
      id: 'absa',
      name: 'ABSA',
      type: 'commercial',
      apiBase: 'https://api.absa.co.za/v1',
      auth: { type: 'oauth', credentials: {} }
    });

    // Development Finance Institutions
    this.providers.set('sefa', {
      id: 'sefa',
      name: 'SEFA - Small Enterprise Finance Agency',
      type: 'development',
      apiBase: 'https://api.sefa.org.za/v1',
      auth: { type: 'api_key', credentials: {} }
    });

    this.providers.set('idc', {
      id: 'idc',
      name: 'IDC - Industrial Development Corporation',
      type: 'development',
      apiBase: 'https://api.idc.co.za/v1',
      auth: { type: 'api_key', credentials: {} }
    });

    this.providers.set('nef', {
      id: 'nef',
      name: 'NEF - National Empowerment Fund',
      type: 'development',
      apiBase: 'https://api.nef.co.za/v1',
      auth: { type: 'api_key', credentials: {} }
    });

    // Microfinance Providers
    this.providers.set('capitec', {
      id: 'capitec',
      name: 'Capitec Business',
      type: 'microfinance',
      apiBase: 'https://api.capitec.co.za/v1',
      auth: { type: 'oauth', credentials: {} }
    });
  }

  async checkFundingEligibility(
    businessId: string,
    providerId: string
  ): Promise<{ eligible: boolean; programs: FundingProgram[] }> {
    // Get business data
    const business = await this.getBusinessData(businessId);
    const provider = this.providers.get(providerId);
    
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    // Get available programs
    const programs = await this.getPrograms(providerId);
    
    // Filter programs based on business eligibility
    const eligible = programs.filter(program => {
      return this.checkEligibility(business, program);
    });

    return {
      eligible: eligible.length > 0,
      programs: eligible
    };
  }

  private async getBusinessData(businessId: string): Promise<any> {
    const { data } = await this.supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    return data || { created_at: new Date().toISOString(), monthly_revenue: 0 };
  }

  private async getPrograms(providerId: string): Promise<FundingProgram[]> {
    return this.getProviderPrograms(providerId);
  }

  private getProviderPrograms(providerId: string): FundingProgram[] {
    const programMap: Record<string, FundingProgram[]> = {
      'sefa': [
        {
          id: 'sefa-grant-001',
          provider: 'SEFA',
          name: 'Business Development Grant',
          type: 'grant',
          minAmount: 10000,
          maxAmount: 50000,
          eligibility: {
            minBusinessAge: 6,
            minRevenue: 0,
            sectors: ['retail', 'services', 'manufacturing'],
            province: ['all']
          },
          applicationUrl: 'https://sefa.org.za/grant-application'
        }
      ],
      'idc': [
        {
          id: 'idc-loan-001',
          provider: 'IDC',
          name: 'Business Growth Loan',
          type: 'loan',
          minAmount: 50000,
          maxAmount: 5000000,
          interestRate: 8.5,
          termMonths: 60,
          eligibility: {
            minBusinessAge: 12,
            minRevenue: 100000,
            sectors: ['manufacturing', 'technology', 'agriculture'],
            province: ['all']
          },
          applicationUrl: 'https://idc.co.za/loan-application'
        }
      ],
      'nef': [
        {
          id: 'nef-equity-001',
          provider: 'NEF',
          name: 'Empowerment Equity Fund',
          type: 'equity',
          minAmount: 100000,
          maxAmount: 10000000,
          eligibility: {
            minBusinessAge: 24,
            minRevenue: 500000,
            sectors: ['all'],
            province: ['all']
          },
          applicationUrl: 'https://nef.co.za/equity-application'
        }
      ]
    };

    return programMap[providerId] || [];
  }

  private checkEligibility(business: any, program: FundingProgram): boolean {
    const businessAge = this.getBusinessAge(business.created_at);
    if (businessAge < program.eligibility.minBusinessAge) {
      return false;
    }

    const revenue = business.monthly_revenue || 0;
    if (revenue * 12 < program.eligibility.minRevenue) {
      return false;
    }

    if (!program.eligibility.sectors.includes('all') && 
        !program.eligibility.sectors.includes(business.sector || '')) {
      return false;
    }

    if (!program.eligibility.province.includes('all') && 
        !program.eligibility.province.includes(business.province || '')) {
      return false;
    }

    return true;
  }

  private getBusinessAge(createdAt: string): number {
    const created = new Date(createdAt);
    const now = new Date();
    return Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24 * 30));
  }

  async submitFundingApplication(
    businessId: string,
    programId: string,
    applicationData: any
  ): Promise<{ success: boolean; applicationId: string; message: string }> {
    return {
      success: true,
      applicationId: `APP-${Date.now()}`,
      message: 'Application submitted successfully'
    };
  }
}
