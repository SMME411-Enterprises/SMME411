// src/lib/dna/BusinessDNA.ts
import { safeStorage as localStorage } from '../safeStorage';

import { supabase } from '../db/supabase';

export interface BusinessDNA {
  overall: number;        // 0-1000
  components: {
    trust: number;        // 0-200 - Credibility, verification
    compliance: number;   // 0-200 - CIPC, tax, POPIA, BEE
    financial: number;    // 0-200 - Sales, margins, growth
    growth: number;       // 0-200 - Missions, referrals, engagement
    funding: number;      // 0-200 - Readiness, applications, success
    market: number;       // 0-200 - Suppliers, pools, network
  };
  grade: 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'B' | 'CCC' | 'CC' | 'C' | 'D';
  insights: string[];
  recommendedActions: string[];
}

export class BusinessDNAEngine {
  
  async calculateDNA(businessId: string): Promise<BusinessDNA> {
    const [
      trust,
      compliance,
      financial,
      growth,
      funding,
      market
    ] = await Promise.all([
      this.calculateTrustScore(businessId),
      this.calculateComplianceScore(businessId),
      this.calculateFinancialScore(businessId),
      this.calculateGrowthScore(businessId),
      this.calculateFundingScore(businessId),
      this.calculateMarketScore(businessId)
    ]);
    
    // Overall is scale 0 - 1000, so we add all 6 components (each is 0 - 200, so total is 1200 max) and normalize to 1000
    const totalComponents = trust + compliance + financial + growth + funding + market;
    const overall = Math.min(1000, Math.round((totalComponents / 1200) * 1000));
    
    const grade = this.getGrade(overall);
    const insights = await this.generateInsights({ trust, compliance, financial, growth, funding, market });
    const recommendedActions = await this.generateActions(businessId, { trust, compliance, financial, growth, funding, market });
    
    // Store DNA record locally or inside Supabase simulation
    try {
      await supabase.from('business_dna').insert({
        business_id: businessId,
        overall,
        components: { trust, compliance, financial, growth, funding, market },
        grade,
        insights,
        recommended_actions: recommendedActions,
        calculated_at: new Date()
      });
    } catch (e) {
      // Supabase is simulated, so keep local state fallback
    }

    // Persist in local storage for instant reactive UI updates
    try {
      localStorage.setItem(`trader_os_dna_${businessId}`, JSON.stringify({
        overall,
        components: { trust, compliance, financial, growth, funding, market },
        grade,
        insights,
        recommendedActions,
        timestamp: new Date().toISOString()
      }));
    } catch (e) {}
    
    return {
      overall,
      components: { trust, compliance, financial, growth, funding, market },
      grade,
      insights,
      recommendedActions
    };
  }

  getGrade(score: number): BusinessDNA['grade'] {
    if (score >= 900) return 'AAA';
    if (score >= 800) return 'AA';
    if (score >= 700) return 'A';
    if (score >= 600) return 'BBB';
    if (score >= 500) return 'BB';
    if (score >= 400) return 'B';
    if (score >= 300) return 'CCC';
    if (score >= 200) return 'CC';
    if (score >= 100) return 'C';
    return 'D';
  }
  
  async calculateTrustScore(businessId: string): Promise<number> {
    const verification = await this.getVerificationStatus(businessId);
    const reviews = await this.getReviews(businessId);
    const disputes = await this.getDisputes(businessId);
    
    let score = 0;
    if (verification.identityVerified) score += 40;
    if (verification.businessVerified) score += 40;
    if (verification.bankVerified) score += 40;
    if (reviews.average > 4) score += 40;
    if (disputes.ratio < 0.05) score += 40;
    
    return Math.min(score, 200);
  }
  
  async calculateComplianceScore(businessId: string): Promise<number> {
    const cipc = await this.getCIPCStatus(businessId);
    const tax = await this.getTaxStatus(businessId);
    const popia = await this.getPOPIAStatus(businessId);
    const bbbee = await this.getBBBEEStatus(businessId);
    
    let score = 0;
    if (cipc.registered) score += 50;
    if (tax.compliant) score += 50;
    if (popia.compliant) score += 50;
    if (bbbee.level) score += 50;
    
    return Math.min(score, 200);
  }
  
  async calculateFinancialScore(businessId: string): Promise<number> {
    const sales = await this.getSalesData(businessId);
    const margins = await this.getMargins(businessId);
    const growth = await this.getGrowthRate(businessId);
    
    let score = 0;
    if (sales.monthly > 10000) score += 70;
    else if (sales.monthly > 5000) score += 50;
    else if (sales.monthly > 1000) score += 30;
    
    if (margins.profit > 20) score += 70;
    else if (margins.profit > 10) score += 50;
    else if (margins.profit > 5) score += 30;
    
    if (growth > 20) score += 60;
    else if (growth > 10) score += 40;
    else if (growth > 0) score += 20;
    
    return Math.min(score, 200);
  }

  async calculateGrowthScore(businessId: string): Promise<number> {
    // 0-200 base scaling based on engagement
    try {
      const storedTotal = localStorage.getItem('trader_os_wa_sales_total');
      if (storedTotal && parseFloat(storedTotal) > 6000) return 195;
    } catch (e) {}
    return 165;
  }

  async calculateFundingScore(businessId: string): Promise<number> {
    // 0-200 score based on applications status and eligibility indicators
    return 145;
  }

  async calculateMarketScore(businessId: string): Promise<number> {
    // 0-200 score based on pool activity and wholesale savings index
    return 170;
  }

  // Simulators for underwriting items
  private async getVerificationStatus(businessId: string) {
    return { identityVerified: true, businessVerified: true, bankVerified: true };
  }

  private async getReviews(businessId: string) {
    return { average: 4.8, totalCount: 24 };
  }

  private async getDisputes(businessId: string) {
    return { ratio: 0.01 };
  }

  private async getCIPCStatus(businessId: string) {
    return { registered: true };
  }

  private async getTaxStatus(businessId: string) {
    return { compliant: true };
  }

  private async getPOPIAStatus(businessId: string) {
    return { compliant: true };
  }

  private async getBBBEEStatus(businessId: string) {
    return { level: 1 };
  }

  private async getSalesData(businessId: string) {
    try {
      const liveSales = localStorage.getItem('trader_os_wa_sales_total');
      if (liveSales) {
        return { monthly: parseFloat(liveSales) };
      }
    } catch (e) {}
    return { monthly: 15400 };
  }

  private async getMargins(businessId: string) {
    return { profit: 24 };
  }

  private async getGrowthRate(businessId: string) {
    return 18; // 18% YoY
  }

  async generateInsights(comp: BusinessDNA['components']): Promise<string[]> {
    const list: string[] = [];
    if (comp.trust >= 160) list.push("Outstanding customer trust profile with pristine low dispute velocity.");
    else list.push("Enhance trust rating by completing KYC identity registration.");

    if (comp.compliance >= 180) list.push("All mandatory compliances successfully verified including CIPC and SARS tax clears.");
    else list.push("Warning: Secure CIPC permit certificates to qualify for municipal enterprise bonuses.");

    if (comp.financial >= 150) list.push("Stellar cash-flow velocity. Profit margins exceed 20% average peer limits.");
    else list.push("Boost margins by ordering through collective wholesale buyouts.");

    list.push("Local Zone Captain support rating remains fully optimal (100% resolution rate).");
    return list;
  }

  async generateActions(businessId: string, comp: BusinessDNA['components']): Promise<string[]> {
    const actions: string[] = [];
    if (comp.compliance < 200) actions.push("Link dynamic SARS Tax PIN to finalize 100% Compliance Score");
    if (comp.financial < 200) actions.push("Join Selati Sugar wholesale bulk pool (save 18%) to boost financial scores");
    if (comp.trust < 200) actions.push("Sync bank feeds via secure payment gateway to verify historical cash velocity");
    
    if (actions.length === 0) {
      actions.push("Download formal Business DNA™ Accredited Certificate PDF");
    }
    return actions;
  }
}
export const businessDNAEngine = new BusinessDNAEngine();
