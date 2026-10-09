// src/lib/benchmarking/IndustryBenchmarks.ts

import { supabase } from '../db/supabase';
import { BusinessInfo } from '../../types';
import { TRUST_SCORE_BASELINE, clampTrustScore, isFundingReady, trustScorePercent } from '../score/trustScale';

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
  
  async getBusiness(businessId: string): Promise<BusinessInfo> {
    const { data } = await supabase.from('businesses').eq('id', businessId).single();
    if (data) return data;
    
    // Fallback if empty or specifically ID not matched
    const all = await supabase.from('businesses');
    if (all.data && all.data.length > 0) {
      return all.data[0];
    }
    
    // Extreme fallback
    return {
      name: "Gugulethu Spaza Traders",
      owner: "Thokozani Nkwanyana",
      location: "Gugulethu, Cape Town, ZA",
      registered: false,
      cipcNumber: "None",
      beeLevel: "None",
      vatRegistered: false,
      established: "2021",
      employees: 4,
      trustScore: TRUST_SCORE_BASELINE,
      stage: "idea",
      bankAccountOpened: false,
      permitStatus: 'none',
      monthlyRevenue: 15000,
      hasSLA: false
    };
  }

  async getPeerGroup(business: BusinessInfo): Promise<BusinessInfo[]> {
    // Create 15 realistic simulated peer businesses in the same sector/location
    const peers: BusinessInfo[] = [];
    const baseRevenue = business.monthlyRevenue || 15000;
    const baseScore = business.trustScore || TRUST_SCORE_BASELINE;
    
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
        trustScore: clampTrustScore(Math.max(300, Math.round(baseScore * (0.6 + (i * 0.08))))),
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
    const userReadiness = isFundingReady(business.trustScore) ? 85 : Math.round((trustScorePercent(business.trustScore) / 100) * 80);
    const userTurnover = business.stage === 'idea' ? 1.5 : (business.stage === 'informal' ? 2.8 : 4.2);
    const userRetention = 62; // 62% starting retention

    // Gather corresponding peer array vectors
    const peerTrustScores = peerGroup.map(p => p.trustScore);
    const peerRevenues = peerGroup.map(p => p.monthlyRevenue);
    
    const peerComplianceScores = peerGroup.map(p => p.registered ? 80 : 35);
    const peerFundingReadiness = peerGroup.map(p => isFundingReady(p.trustScore) ? 85 : Math.round((trustScorePercent(p.trustScore) / 100) * 80));
    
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
