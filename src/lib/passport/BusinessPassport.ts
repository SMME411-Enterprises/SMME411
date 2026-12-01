// src/lib/passport/BusinessPassport.ts
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, trustScorePercent } from '../score/trustScale';

export interface BusinessPassportVersion {
  version: number;
  snapshotDate: Date;
  trustScore: number;
  complianceScore: number;
}

export interface BusinessPassport {
  version: number;
  businessId: string;
  businessName: string;
  registrationNumber?: string;
  taxNumber?: string;
  
  // Core Scores
  trustScore: number;
  complianceScore: number;
  fundingReadiness: number; // core numeric score
  supplierRating: number;
  
  // Status
  registrationStatus: 'unregistered' | 'pending' | 'registered' | 'verified';
  complianceStatus: {
    cipc: boolean;
    tax: boolean;
    popia: boolean;
    bbbee?: number;
  };
  
  // History
  salesHistory: {
    monthly: number[];
    average: number;
    growth: number;
  };
  
  bookkeepingStatus: {
    lastUpdated: Date;
    pendingEntries: number;
    vatFiled: boolean;
  };
  
  // Custom name to resolve duplicate field key compilation error
  fundingReadinessDetails?: {
    eligible: boolean;
    maxAmount: number;
    recommendedProducts: string[];
  };
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  versionHistory: BusinessPassportVersion[];
}

// business_passports (supabase/migrations/452_business_passports.sql) is
// snake_case, matching every other real table in this schema; this type
// is the camelCase shape the rest of the app works with. These two
// functions are the only place the mapping happens.
function toRow(passport: BusinessPassport): Record<string, any> {
  return {
    version: passport.version,
    business_id: passport.businessId,
    business_name: passport.businessName,
    registration_number: passport.registrationNumber ?? null,
    tax_number: passport.taxNumber ?? null,
    trust_score: passport.trustScore,
    compliance_score: passport.complianceScore,
    funding_readiness: passport.fundingReadiness,
    supplier_rating: passport.supplierRating,
    registration_status: passport.registrationStatus,
    compliance_status: passport.complianceStatus,
    sales_history: passport.salesHistory,
    bookkeeping_status: passport.bookkeepingStatus,
    funding_readiness_details: passport.fundingReadinessDetails ?? null,
    version_history: passport.versionHistory,
    created_at: passport.createdAt.toISOString(),
    updated_at: passport.updatedAt.toISOString()
  };
}

function fromRow(row: any): BusinessPassport {
  return {
    version: row.version,
    businessId: row.business_id,
    businessName: row.business_name,
    registrationNumber: row.registration_number ?? undefined,
    taxNumber: row.tax_number ?? undefined,
    trustScore: row.trust_score,
    complianceScore: row.compliance_score,
    fundingReadiness: row.funding_readiness,
    supplierRating: row.supplier_rating,
    registrationStatus: row.registration_status,
    complianceStatus: row.compliance_status,
    salesHistory: row.sales_history,
    bookkeepingStatus: row.bookkeeping_status,
    fundingReadinessDetails: row.funding_readiness_details ?? undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    versionHistory: (row.version_history || []).map((v: any) => ({
      ...v,
      snapshotDate: new Date(v.snapshotDate)
    }))
  };
}

export class BusinessPassportService {

  async getPassport(businessId: string): Promise<BusinessPassport> {
    // Fetch latest version
    const { data } = await supabase
      .from('business_passports')
      .select('*')
      .eq('business_id', businessId)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    if (!data) {
      // If none exists yet, generate initial baseline passport
      return await this.generateSnapshot(businessId);
    }

    return fromRow(data);
  }

  async getAllSnapshots(businessId: string): Promise<BusinessPassport[]> {
    const { data } = await supabase
      .from('business_passports')
      .select('*')
      .eq('business_id', businessId)
      .order('version', { ascending: false });
    return (data || []).map(fromRow);
  }

  async generateSnapshot(businessId: string): Promise<BusinessPassport> {
    const current = await this.getCurrentState(businessId);
    const nextVer = await this.getNextVersion(businessId);
    const history = await this.getVersionHistoryList(businessId);

    const passport: BusinessPassport = {
      version: nextVer,
      businessId,
      businessName: current.name,
      registrationNumber: current.cipcNumber === 'None' ? undefined : current.cipcNumber,
      taxNumber: current.sarsNumber,
      trustScore: current.trustScore,
      complianceScore: current.complianceScore,
      fundingReadiness: current.fundingReadiness,
      supplierRating: current.supplierRating,
      registrationStatus: current.registrationStatus,
      complianceStatus: current.complianceStatus,
      salesHistory: current.salesHistory,
      bookkeepingStatus: current.bookkeepingStatus,
      fundingReadinessDetails: current.fundingReadinessDetails,
      createdAt: new Date(),
      updatedAt: new Date(),
      versionHistory: history
    };

    const { error } = await supabase.from('business_passports').insert(toRow(passport));
    if (error) {
      console.error('BusinessPassportService: failed to persist snapshot', error);
    }

    return passport;
  }

  private async getNextVersion(businessId: string): Promise<number> {
    const { data } = await supabase
      .from('business_passports')
      .select('version')
      .eq('business_id', businessId)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    if (!data) return 1;
    return (data.version || 0) + 1;
  }

  private async getVersionHistoryList(businessId: string): Promise<BusinessPassportVersion[]> {
    const { data } = await supabase
      .from('business_passports')
      .select('version, created_at, trust_score, compliance_score')
      .eq('business_id', businessId)
      .order('version', { ascending: true });

    if (!data) return [];
    return data.map((d: any) => ({
      version: d.version,
      snapshotDate: new Date(d.created_at || Date.now()),
      trustScore: d.trust_score,
      complianceScore: d.compliance_score
    }));
  }

  private async getCurrentState(businessId: string) {
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    // This used to read camelCase fields (result.name, result.cipcNumber,
    // result.registered, result.bankAccountOpened, result.monthlyRevenue)
    // that only exist on the offline localStorage mock's shape -- against
    // a real Supabase project every one of those was `undefined` even for
    // a business with real data, so this silently fell through to defaults
    // every time. The real columns (001_initial_schema.sql, 402_fix_business
    // _ownership.sql, 030_bank_verification.sql) are snake_case.
    const result = data || {
      business_name: "Unverified Business",
      registration_number: null,
      cipc_active: false,
      trust_score: TRUST_SCORE_BASELINE,
      employee_count: 0,
      monthly_turnover: 0
    };

    const trustScoreVal = result.trust_score || TRUST_SCORE_BASELINE;
    const isReg = !!result.cipc_active;

    // Derived compliance score (no real permit-status column on businesses
    // -- permit approval lives in licence_applications, a separate
    // per-application table, so it isn't folded into this quick heuristic)
    let compScore = 15;
    if (isReg) compScore += 35;
    if (result.bank_account_opened) compScore += 25;
    if (result.sars_active) compScore += 25;

    // Derived registration state
    let regState: 'unregistered' | 'pending' | 'registered' | 'verified' = 'unregistered';
    if (isReg) regState = 'registered';
    if (isReg && result.bank_account_opened) regState = 'verified';

    return {
      name: result.business_name || "Unverified Business",
      cipcNumber: result.registration_number || "None",
      sarsNumber: result.sars_number || undefined,
      registered: isReg,
      trustScore: trustScoreVal,
      complianceScore: compScore,
      fundingReadiness: Math.min(100, Math.floor(trustScorePercent(trustScoreVal) * 1.1)),
      supplierRating: isReg ? 4.8 : 3.2,
      registrationStatus: regState,
      complianceStatus: {
        cipc: isReg,
        tax: !!result.sars_active,
        popia: true,
        bbbee: isReg ? 1 : undefined
      },
      salesHistory: {
        monthly: [result.monthly_turnover || 0],
        average: result.monthly_turnover || 0,
        growth: 0
      },
      bookkeepingStatus: {
        lastUpdated: new Date(),
        pendingEntries: 0,
        vatFiled: isReg
      },
      fundingReadinessDetails: {
        eligible: trustScoreVal >= 600,
        maxAmount: trustScoreVal * 250,
        recommendedProducts: trustScoreVal >= 800
          ? ['NEF Growth Facility', 'SEFA Merchant credit']
          : trustScoreVal >= 600
          ? ['SEFA Micro-Credit Scheme']
          : ['Ubuntu Township Growth Grant']
      }
    };
  }
}

export const businessPassportService = new BusinessPassportService();
