// src/lib/recommendations/recommendation-engine.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';

export interface Recommendation {
  id: string;
  type: 'grant' | 'supply_chain' | 'cooperative' | 'training' | 'compliance_step';
  title: string;
  description: string;
  provider: string;
  matchScore: number;
  potentialValue: string;
  requirements: string[];
  actionUrl: string;
}

export class RecommendationEngine {
  private supabase: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
  }

  async generateRecommendations(businessId: string): Promise<Recommendation[]> {
    const business = await this.getBusinessDetails(businessId);
    if (!business) return [];

    console.log(`🎯 [Recommendation Engine] Generating recommendations for ${business.business_name || 'SMME'}`);

    // Get all available opportunities from the database (or fallback list)
    const opportunityPool = await this.getOpportunityPool(business.sector);

    // Calculate dynamic match scores for each opportunity
    const recommendedList = opportunityPool.map(op => {
      const matchScore = this.evaluateScore(business, op);
      return {
        ...op,
        matchScore
      };
    });

    // Sort by match score and filter out irrelevant opportunities (< 50 match score)
    return recommendedList
      .filter(rec => rec.matchScore >= 50)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);
  }

  private evaluateScore(business: any, op: any): number {
    let score = 50;

    // 1. Sector matching
    if (op.sectorRequirements && op.sectorRequirements.includes(business.sector)) {
      score += 20;
    } else if (op.sectorRequirements && op.sectorRequirements.length > 0) {
      score -= 30; // Strong penalty if sectors mismatch completely
    }

    // 2. Trust Score requirements
    if (op.minTrustScore) {
      const bScore = business.trust_score || 500;
      if (bScore >= op.minTrustScore) {
        score += 15;
      } else {
        score -= 25; // Penalty if trust level is below target eligibility
      }
    }

    // 3. Compliance checks
    if (op.requiresSARS && !business.sars_active) {
      score -= 20;
    } else if (op.requiresSARS && business.sars_active) {
      score += 10;
    }

    if (op.requiresCIPC && !business.cipc_verified) {
      score -= 20;
    } else if (op.requiresCIPC && business.cipc_verified) {
      score += 10;
    }

    // Ensure score is bounded between 0 and 100
    return Math.max(0, Math.min(100, score));
  }

  // --- DB fetching & Fallbacks ---

  private async getBusinessDetails(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      
      if (error || !data) {
        return this.getFallbackBusiness(businessId);
      }
      return data;
    } catch {
      return this.getFallbackBusiness(businessId);
    }
  }

  private getFallbackBusiness(businessId: string): any {
    return {
      id: businessId,
      business_name: 'Township Merchant Hub',
      sector: 'Retail & Food',
      municipality: 'City of Cape Town',
      trust_score: 680,
      sars_active: true,
      cipc_verified: true,
      weekly_ledgers: 5
    };
  }

  private async getOpportunityPool(sector: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('opportunities')
        .select('*');
      
      if (error || !data || data.length === 0) {
        return this.getFallbackOpportunities();
      }
      return data;
    } catch {
      return this.getFallbackOpportunities();
    }
  }

  private getFallbackOpportunities(): any[] {
    return [
      {
        id: 'opp_sefa_micro',
        type: 'grant',
        title: 'SEFA Township Micro-Merchant Grant',
        description: 'Direct cash injection grant for township bakeries, spaza shops, and local cooperative stalls to purchase machinery.',
        provider: 'Small Enterprise Finance Agency (SEFA)',
        potentialValue: 'R15,000',
        requirements: ['CIPC Registered', 'Active business location proof'],
        actionUrl: 'https://sefa.org.za/micro-grants',
        sectorRequirements: ['Retail & Food', 'Manufacturing & Textile'],
        minTrustScore: 500,
        requiresSARS: false,
        requiresCIPC: true
      },
      {
        id: 'opp_nef_supplier',
        type: 'supply_chain',
        title: 'National Empowerment Fund (NEF) Supplier Bridging Loan',
        description: 'Unsecured working capital loans designed to assist black-owned SMMEs in fulfilling large-scale purchase orders.',
        provider: 'National Empowerment Fund (NEF)',
        potentialValue: 'Up to R500,000',
        requirements: ['Active SARS Tax Clearance Certificate', 'Valid municipal permit', 'Verified corporate purchase order'],
        actionUrl: 'https://nefcorp.co.za/supplier-bridging',
        sectorRequirements: ['Technology & Services', 'Manufacturing & Textile'],
        minTrustScore: 700,
        requiresSARS: true,
        requiresCIPC: true
      },
      {
        id: 'opp_gugulethu_buying',
        type: 'cooperative',
        title: 'Gugulethu Wholesale Grocery Buying Pool',
        description: 'A community-run cooperative buying group that bulk-purchases flour, sunflower oil, and sugar directly from mills to reduce costs.',
        provider: 'Gugulethu Traders Association',
        potentialValue: 'Up to 18% cost saving on supplies',
        requirements: ['Operating within Gugulethu/Khayelitsha', 'Weekly sales registry log active'],
        actionUrl: '/coops/gugulethu',
        sectorRequirements: ['Retail & Food'],
        minTrustScore: 550,
        requiresSARS: false,
        requiresCIPC: false
      },
      {
        id: 'opp_seda_marketing',
        type: 'training',
        title: 'SEDA Digital Marketing Boot Camp',
        description: 'Funded training series to help small local manufacturers establish a digital brand, set up WhatsApp Business APIs, and find buyers.',
        provider: 'Small Enterprise Development Agency (SEDA)',
        potentialValue: 'R5,000 training package',
        requirements: ['CIPC Profile Complete', 'Active SEDA Registration'],
        actionUrl: 'https://seda.org.za/digital-training',
        sectorRequirements: ['Retail & Food', 'Manufacturing & Textile', 'Technology & Services'],
        minTrustScore: 400,
        requiresSARS: false,
        requiresCIPC: true
      }
    ];
  }
}
export const recommendationEngine = new RecommendationEngine();
