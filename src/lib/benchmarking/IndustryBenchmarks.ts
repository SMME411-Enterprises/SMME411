// src/lib/benchmarking/IndustryBenchmarks.ts

import { supabase } from '../db/supabase';
import { BusinessInfo } from '../../types';

export interface BenchmarkData {
  metric: string;
  userValue: number;
  peerAverage: number;
  top10Percent: number;
  top25Percent: number;
  targetValue: number;
  percentile: number;
  gap: number;
}

export interface IndustryBenchmark {
  industry: string;
  subIndustry?: string;
  region: string;
  businessSize: 'micro' | 'small' | 'medium';
  peerGroupSize: number;
  benchmarks: {
    trustScore: BenchmarkData;
    monthlyRevenue: BenchmarkData;
    complianceScore: BenchmarkData;
    fundingReadiness: BenchmarkData;
    inventoryTurnover: BenchmarkData;
    customerRetention: BenchmarkData;
  };
}

export class BenchmarkingEngine {
  
  // Used to fall back to an arbitrary OTHER business in the table (or, with
  // none, a fully fabricated "Gugulethu Spaza Traders" demo business) when
  // the requested businessId wasn't found -- meaning a lookup failure could
  // silently show one real user someone else's real business data, or
  // invented data presented as if it were the caller's own. Honest failure
  // instead: the caller (BenchmarkRoute) already resolves a real
  // businessId for the signed-in user, so a miss here is a real error, not
  // something to paper over with someone else's data.
  //
  // Also used to just `return data` here -- the raw `businesses` row,
  // which is snake_case (business_name, trust_score, cipc_active,
  // monthly_turnover, employee_count, ...) -- against a BusinessInfo
  // return type this whole file reads as camelCase (business.trustScore,
  // business.monthlyRevenue, business.registered, business.employees).
  // Before the /benchmark routing fix (BenchmarkRoute.tsx), businessId was
  // always undefined, so this lookup always missed and fell through to the
  // fabricated fallback -- meaning this mismatch, though already present,
  // was never actually reachable. With a real businessId now reaching this
  // query, it would resolve and silently read undefined for every real
  // field, producing NaN/undefined benchmarks. Mapped to the real columns,
  // the same mapping HomePortal.tsx uses for its own real-business load.
  async getBusiness(businessId: string): Promise<BusinessInfo> {
    const { data, error } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (error || !data) {
      throw new Error('Business not found for benchmarking.');
    }
    return {
      id: data.id,
      name: data.business_name || 'Registered Business',
      owner: 'Business Owner',
      location: data.location || 'South Africa',
      registered: !!data.cipc_active,
      cipcNumber: data.registration_number || 'None',
      beeLevel: data.bbbee_level ? `Level ${data.bbbee_level}` : 'None',
      vatRegistered: !!data.vat_number,
      established: data.created_at ? String(new Date(data.created_at).getFullYear()) : 'Unknown',
      employees: Number(data.employee_count) || 1,
      trustScore: Number(data.trust_score) || 0,
      stage: data.cipc_active ? 'registered' : 'informal',
      bankAccountOpened: false,
      monthlyRevenue: Number(data.monthly_turnover) || 0,
      hasSLA: false,
      permitStatus: 'none',
      industry: data.industry,
      businessType: data.business_type,
      sarsNumber: data.sars_number
    };
  }

  async getPeerGroup(business: BusinessInfo): Promise<BusinessInfo[]> {
    // Create 15 realistic simulated peer businesses in the same sector/location
    const peers: BusinessInfo[] = [];
    const baseRevenue = business.monthlyRevenue || 15000;
    const baseScore = business.trustScore || 45;
    
    for (let i = 1; i <= 15; i++) {
      const scale = 0.5 + (i * 0.12); // spreads revenue and score nicely
      peers.push({
        name: `Township Enterprise #${i}`,
        owner: `Merchant ${i}`,
        location: business.location,
        registered: i > 4, // some registered, some not
        cipcNumber: i > 4 ? `K2022091${i}` : 'None',
        beeLevel: i > 4 ? 'Level 1' : 'None',
        vatRegistered: i > 10,
        established: '2022',
        employees: Math.max(1, (i % 4) + 1),
        trustScore: Math.min(100, Math.max(30, Math.round(baseScore * (0.6 + (i * 0.08))))),
        stage: i > 10 ? 'compliant' : (i > 5 ? 'registered' : 'informal'),
        bankAccountOpened: i > 3,
        monthlyRevenue: Math.round(baseRevenue * scale),
        hasSLA: i % 3 === 0,
        permitStatus: i % 3 === 0 ? 'approved' : 'none'
      });
    }
    return peers;
  }
  
  async getBenchmarks(businessId: string): Promise<IndustryBenchmark> {
    const business = await this.getBusiness(businessId);
    const peerGroup = await this.getPeerGroup(business);
    
    // Helper to extract nested or computed values from business & peer groups
    const userCompliance = business.registered ? 80 : 35;
    const userReadiness = business.trustScore >= 70 ? 85 : Math.round((business.trustScore / 100) * 80);
    const userTurnover = business.stage === 'idea' ? 1.5 : (business.stage === 'informal' ? 2.8 : 4.2);
    const userRetention = 62; // 62% starting retention

    // Gather corresponding peer array vectors
    const peerTrustScores = peerGroup.map(p => p.trustScore);
    const peerRevenues = peerGroup.map(p => p.monthlyRevenue);
    
    const peerComplianceScores = peerGroup.map(p => p.registered ? 80 : 35);
    const peerFundingReadiness = peerGroup.map(p => p.trustScore >= 70 ? 85 : Math.round((p.trustScore / 100) * 80));
    
    const peerInventoryTurnover = peerGroup.map((p, idx) => {
      const base = p.registered ? 3.5 : 2.0;
      return base + ((idx % 5) * 0.6);
    });
    
    const peerCustomerRetention = peerGroup.map((p, idx) => {
      return 50 + ((idx % 6) * 6);
    });

    const benchmarks = {
      trustScore: this.calculateBenchmark(
        'Trust Score',
        business.trustScore,
        peerTrustScores
      ),
      monthlyRevenue: this.calculateBenchmark(
        'Monthly Revenue',
        business.monthlyRevenue,
        peerRevenues
      ),
      complianceScore: this.calculateBenchmark(
        'Compliance',
        userCompliance,
        peerComplianceScores
      ),
      fundingReadiness: this.calculateBenchmark(
        'Funding Ready',
        userReadiness,
        peerFundingReadiness
      ),
      inventoryTurnover: this.calculateBenchmark(
        'Stock Turnover',
        userTurnover,
        peerInventoryTurnover
      ),
      customerRetention: this.calculateBenchmark(
        'Customer Retention',
        userRetention,
        peerCustomerRetention
      )
    };
    
    const sizeCategory = business.employees <= 3 ? 'micro' : (business.employees <= 10 ? 'small' : 'medium');
    
    return {
      industry: 'Township Retail & Services',
      region: business.location.split(',')[0] || 'Gugulethu',
      businessSize: sizeCategory,
      peerGroupSize: peerGroup.length,
      benchmarks
    };
  }
  
  private calculateBenchmark(metricName: string, userValue: number, peerValues: number[]): BenchmarkData {
    const sorted = [...peerValues].sort((a, b) => a - b);
    const countLessThan = sorted.filter(v => v < userValue).length;
    const percentile = sorted.length > 0 ? (countLessThan / sorted.length) * 100 : 50;
    
    const top10PercentIndex = Math.max(0, Math.floor(sorted.length * 0.9));
    const top25PercentIndex = Math.max(0, Math.floor(sorted.length * 0.75));
    
    const top10Percent = sorted[top10PercentIndex] || userValue;
    const top25Percent = sorted[top25PercentIndex] || userValue;
    
    const peerAverage = sorted.length > 0 
      ? sorted.reduce((a, b) => a + b, 0) / sorted.length 
      : userValue;
    
    const targetValue = top25Percent;
    const gap = targetValue - userValue;
    
    return {
      metric: metricName,
      userValue,
      peerAverage,
      top10Percent,
      top25Percent,
      targetValue,
      percentile,
      gap
    };
  }
}

export const benchmarkingEngine = new BenchmarkingEngine();
