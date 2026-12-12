// src/lib/banking/bank-operating-layer.ts

import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface BankUnderwritingData {
  businessId: string;
  businessName: string;
  trustScore: number;
  businessDNA: {
    industry: string;
    ageMonths: number;
    employees: number;
    revenue: number;
  };
  verification: {
    identity: boolean;
    cipc: boolean;
    sars: boolean;
    bank: boolean;
    address: boolean;
  };
  financialHealth: {
    cashFlowConsistency: number;
    avgBalance: number;
    monthlyTurnover: number;
    paymentHistory: number;
  };
  compliance: {
    taxCompliant: boolean;
    cipcCompliant: boolean;
    beeLevel: string;
  };
  // No real repayment tracking exists yet (funding_applications has no
  // amount-repaid/on-time field), so repaymentRate is always 0 -- an
  // honest "not tracked" rather than a fabricated percentage.
  fundingHistory: {
    totalReceived: number;
    repaymentRate: number;
    applications: number;
  };
}

export class BankOperatingLayer {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  async getUnderwritingData(businessId: string): Promise<BankUnderwritingData> {
    const [business, trust, verifications, financial, funding] = await Promise.all([
      this.getBusiness(businessId),
      this.getTrustScore(businessId),
      this.getVerifications(businessId),
      this.getFinancialHealth(businessId),
      this.getFundingHistory(businessId)
    ]);

    return {
      businessId,
      businessName: business?.business_name || 'Unverified Business',
      trustScore: trust?.overall_score ?? TRUST_SCORE_BASELINE,
      businessDNA: {
        industry: business?.sector || 'Unclassified',
        ageMonths: this.calculateAgeMonths(business?.created_at || new Date().toISOString()),
        employees: business?.employee_count ?? 0,
        revenue: business?.monthly_turnover ?? 0
      },
      // Unverified unless a real record says otherwise -- these used to fall back
      // to `true` on any missing/false value via `||`, which silently marked an
      // unverified business as fully verified to a credit-scoring caller.
      verification: {
        identity: verifications?.id_verified ?? false,
        cipc: verifications?.cipc_verified ?? false,
        sars: verifications?.tax_verified ?? false,
        bank: verifications?.bank_verified ?? false,
        address: verifications?.address_verified ?? false
      },
      financialHealth: {
        cashFlowConsistency: financial?.cash_flow_consistency ?? 0,
        avgBalance: financial?.avg_balance ?? 0,
        monthlyTurnover: financial?.monthly_turnover ?? 0,
        paymentHistory: financial?.payment_history_score ?? 0
      },
      compliance: {
        taxCompliant: business?.sars_active ?? false,
        cipcCompliant: business?.cipc_active ?? false,
        beeLevel: business?.bbbee_level != null ? `Level ${business.bbbee_level}` : 'Not Assessed'
      },
      fundingHistory: {
        totalReceived: funding.totalReceived,
        repaymentRate: funding.repaymentRate,
        applications: funding.applications
      }
    };
  }

  async generateCreditScore(businessId: string): Promise<{
    score: number;
    rating: 'A' | 'B' | 'C' | 'D' | 'F';
    riskLevel: 'low' | 'medium' | 'high';
    maxLoanAmount: number;
    recommendation: string;
  }> {
    const data = await this.getUnderwritingData(businessId);

    // Scoring model (out of 100). Weights are the original trust/financial/
    // verification/businessDNA split (30/25/20/15), rescaled to 100 after
    // dropping a fifth "community" dimension (reputation/customer/supplier/
    // testimonial counts) that had zero real tables behind it -- scoring it
    // as a flat 0 for every business silently subtracted 10 points for
    // "no community", when the truth was "never measured".
    let score = 0;

    // Trust score (33%)
    score += (data.trustScore / 1000) * 33;

    // Financial health (28%)
    const financialScore = this.calculateFinancialScore(data.financialHealth);
    score += financialScore * 28;

    // Verification (22%)
    const verificationScore = this.calculateVerificationScore(data.verification);
    score += verificationScore * 22;

    // Business DNA (17%)
    const dnaScore = this.calculateDNAScore(data.businessDNA);
    score += dnaScore * 17;

    const finalScore = Math.round(score);

    return {
      score: finalScore,
      rating: this.getRating(finalScore),
      riskLevel: this.getRiskLevel(finalScore),
      maxLoanAmount: this.calculateMaxLoan(data),
      recommendation: this.generateRecommendation(finalScore, data)
    };
  }

  private calculateFinancialScore(financial: any): number {
    let score = 0;
    if (financial.cashFlowConsistency > 50) score += 25;
    if (financial.avgBalance > 5000) score += 25;
    if (financial.monthlyTurnover > 10000) score += 25;
    if (financial.paymentHistory > 50) score += 25;
    return score / 100;
  }

  private calculateVerificationScore(verification: any): number {
    const keys = Object.keys(verification);
    if (keys.length === 0) return 1;
    const count = Object.values(verification).filter(v => v).length;
    return count / keys.length;
  }

  private calculateDNAScore(dna: any): number {
    let score = 0;
    if (dna.ageMonths > 12) score += 33;
    if (dna.employees >= 3) score += 33;
    if (dna.revenue > 15000) score += 34;
    return score / 100;
  }

  private getRating(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 80) return 'A';
    if (score >= 60) return 'B';
    if (score >= 40) return 'C';
    if (score >= 20) return 'D';
    return 'F';
  }

  private getRiskLevel(score: number): 'low' | 'medium' | 'high' {
    if (score >= 60) return 'low';
    if (score >= 30) return 'medium';
    return 'high';
  }

  private calculateMaxLoan(data: BankUnderwritingData): number {
    const revenue = data.businessDNA.revenue;
    const trust = data.trustScore / 1000;
    const employees = data.businessDNA.employees;
    
    return Math.round(revenue * 3 * trust * (1 + employees / 10));
  }

  private generateRecommendation(score: number, data: BankUnderwritingData): string {
    if (score >= 60) {
      return '✅ Strong credit profile. Recommended for lending up to R' + 
        this.calculateMaxLoan(data).toLocaleString();
    } else if (score >= 30) {
      const missing = [];
      if (!data.verification.bank) missing.push('bank verification');
      if (!data.verification.sars) missing.push('SARS compliance');
      if (data.financialHealth.cashFlowConsistency <= 50) missing.push('improve cash flow consistency');

      return `⚠️ Moderate risk. Improve: ${missing.join(', ')}`;
    } else {
      return '❌ High risk. Need to establish business history and verification.';
    }
  }

  // Helper methods
  private async getBusiness(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data;
    } catch (e) {
      return null;
    }
  }

  // business_trust_scores holds only the live component breakdown
  // (business_id, component_scores JSONB) -- it has no overall_score
  // column. The real current/historical overall score lives in
  // trust_score_history, written by TrustScoreEngine.ts on every
  // recalculation (same table backend/lib/monthly-performance-reports.js
  // reads for the identical "latest overall score" lookup).
  private async getTrustScore(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('trust_score_history')
        .select('overall_score, level')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    } catch (e) {
      return null;
    }
  }

  private async getVerifications(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('business_verifications')
        .select('*')
        .eq('business_id', businessId)
        .single();
      return data;
    } catch (e) {
      return null;
    }
  }

  private async getFinancialHealth(businessId: string): Promise<any> {
    // Best-effort recalculation first, matching
    // FinancialTrustCentreService.getFinancialHealth's pattern -- most
    // businesses never trigger this RPC themselves (today it's only
    // invoked from backend/routes/kazang.js on a Kazang transaction
    // event), so without this the row is often simply missing rather
    // than stale.
    try {
      await this.supabase.rpc('calculate_financial_health', { p_business_id: businessId });
    } catch (e) {
      // Non-fatal -- fall through to whatever row (if any) already exists.
    }

    try {
      const { data } = await this.supabase
        .from('financial_health_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      return data;
    } catch (e) {
      return null;
    }
  }

  // funding_history, customers, suppliers, testimonials, and
  // inventory_metrics do not exist as real tables anywhere in this
  // schema (confirmed by a full repo/migration search) -- funding
  // history is computed below from the real funding_applications table
  // instead; the other four had no real replacement, so the dimensions
  // that depended on them (inventory, community) were removed rather
  // than kept as permanently-zero fabricated signals.
  private async getFundingHistory(businessId: string): Promise<{ totalReceived: number; repaymentRate: number; applications: number }> {
    try {
      const { data } = await this.supabase
        .from('funding_applications')
        .select('amount, status')
        .eq('business_id', businessId);

      const applications = data || [];
      const totalReceived = applications
        .filter((a: any) => a.status === 'disbursed')
        .reduce((sum: number, a: any) => sum + (Number(a.amount) || 0), 0);

      return {
        totalReceived,
        // No real repayment tracking exists yet (no amount-repaid/on-time
        // column on funding_applications) -- honest 0, not a fabricated rate.
        repaymentRate: 0,
        applications: applications.length
      };
    } catch (e) {
      return { totalReceived: 0, repaymentRate: 0, applications: 0 };
    }
  }

  private calculateAgeMonths(createdAt: string): number {
    const created = new Date(createdAt);
    const now = new Date();
    return Math.max(1, Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24 * 30)));
  }
}
