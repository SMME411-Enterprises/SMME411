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
    growthRate: number;
  };
  verification: {
    identity: boolean;
    cipc: boolean;
    sars: boolean;
    bank: boolean;
    address: boolean;
  };
  financialHealth: {
    cashFlow: number;
    avgBalance: number;
    monthlyTurnover: number;
    transactionCount: number;
    overdraftCount: number;
    paymentHistory: number;
  };
  inventory: {
    totalValue: number;
    turnoverRate: number;
    stockouts: number;
  };
  compliance: {
    taxCompliant: boolean;
    cipcCompliant: boolean;
    beeLevel: string;
  };
  community: {
    reputation: number;
    customerCount: number;
    supplierCount: number;
    testimonials: number;
  };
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
    const [business, trust, verifications, financial, inventory, funding] = await Promise.all([
      this.getBusiness(businessId),
      this.getTrustScore(businessId),
      this.getVerifications(businessId),
      this.getFinancialHealth(businessId),
      this.getInventory(businessId),
      this.getFundingHistory(businessId)
    ]);

    return {
      businessId,
      businessName: business?.business_name || 'Unverified Business',
      trustScore: trust?.overall_score ?? TRUST_SCORE_BASELINE,
      businessDNA: {
        industry: business?.sector || 'Unclassified',
        ageMonths: this.calculateAgeMonths(business?.created_at || new Date().toISOString()),
        employees: business?.employees ?? 0,
        revenue: business?.monthly_revenue ?? 0,
        growthRate: business?.growth_rate ?? 0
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
        cashFlow: financial?.cash_flow ?? 0,
        avgBalance: financial?.avg_balance ?? 0,
        monthlyTurnover: financial?.monthly_turnover ?? 0,
        transactionCount: financial?.transaction_count ?? 0,
        overdraftCount: financial?.overdraft_count ?? 0,
        paymentHistory: financial?.payment_history_score ?? 0
      },
      inventory: {
        totalValue: inventory?.total_value ?? 0,
        turnoverRate: inventory?.turnover_rate ?? 0,
        stockouts: inventory?.stockouts ?? 0
      },
      compliance: {
        taxCompliant: business?.sars_active ?? false,
        cipcCompliant: business?.cipc_active ?? false,
        beeLevel: business?.bee_level || 'Not Assessed'
      },
      community: {
        reputation: await this.getReputation(businessId),
        customerCount: await this.getCustomerCount(businessId),
        supplierCount: await this.getSupplierCount(businessId),
        testimonials: await this.getTestimonialCount(businessId)
      },
      fundingHistory: {
        totalReceived: funding?.total_received ?? 0,
        repaymentRate: funding?.repayment_rate ?? 0,
        applications: funding?.application_count ?? 0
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
    
    // Scoring model (out of 100)
    let score = 0;
    
    // Trust score (30%)
    score += (data.trustScore / 1000) * 30;
    
    // Financial health (25%)
    const financialScore = this.calculateFinancialScore(data.financialHealth);
    score += financialScore * 25;
    
    // Verification (20%)
    const verificationScore = this.calculateVerificationScore(data.verification);
    score += verificationScore * 20;
    
    // Business DNA (15%)
    const dnaScore = this.calculateDNAScore(data.businessDNA);
    score += dnaScore * 15;
    
    // Community (10%)
    const communityScore = this.calculateCommunityScore(data.community);
    score += communityScore * 10;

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
    if (financial.cashFlow > 0) score += 25;
    if (financial.avgBalance > 5000) score += 25;
    if (financial.monthlyTurnover > 10000) score += 25;
    if (financial.overdraftCount < 2) score += 25;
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
    if (dna.ageMonths > 12) score += 25;
    if (dna.employees >= 3) score += 25;
    if (dna.revenue > 15000) score += 25;
    if (dna.growthRate > 5) score += 25;
    return score / 100;
  }

  private calculateCommunityScore(community: any): number {
    let score = 0;
    if (community.reputation > 70) score += 33;
    if (community.customerCount > 30) score += 33;
    if (community.supplierCount >= 2) score += 34;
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
      if (data.financialHealth.overdraftCount > 3) missing.push('reduce overdrafts');
      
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

  private async getTrustScore(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('business_trust_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();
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

  private async getInventory(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('inventory_metrics')
        .select('*')
        .eq('business_id', businessId)
        .single();
      return data;
    } catch (e) {
      return null;
    }
  }

  private async getFundingHistory(businessId: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('funding_history')
        .select('*')
        .eq('business_id', businessId)
        .single();
      return data;
    } catch (e) {
      return null;
    }
  }

  private async getReputation(businessId: string): Promise<number> {
    // No real reputation/review signal exists for a business yet -- an honest
    // 0 (not a fabricated "Sandbox Default" of 75) until one is built.
    return 0;
  }

  private async getCustomerCount(businessId: string): Promise<number> {
    try {
      const { count } = await this.supabase
        .from('customers')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', businessId);
      return count ?? 0;
    } catch (e) {
      return 0;
    }
  }

  private async getSupplierCount(businessId: string): Promise<number> {
    try {
      const { count } = await this.supabase
        .from('suppliers')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', businessId);
      return count ?? 0;
    } catch (e) {
      return 0;
    }
  }

  private async getTestimonialCount(businessId: string): Promise<number> {
    try {
      const { count } = await this.supabase
        .from('testimonials')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', businessId);
      return count ?? 0;
    } catch (e) {
      return 0;
    }
  }

  private calculateAgeMonths(createdAt: string): number {
    const created = new Date(createdAt);
    const now = new Date();
    return Math.max(1, Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24 * 30)));
  }
}
