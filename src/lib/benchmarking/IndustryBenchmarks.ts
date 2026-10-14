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
  region: string;
  businessSize: 'micro' | 'small' | 'medium';
  peerGroupSize: number;
  // True when there aren't enough other real businesses in this industry
  // yet to compute a meaningful comparison (peerGroupSize < 3). The
  // benchmarks below are still populated but should be treated as
  // low-confidence / not shown as a confident percentile.
  insufficientData: boolean;
  benchmarks: {
    trustScore: BenchmarkData;
    monthlyRevenue: BenchmarkData;
    complianceScore: BenchmarkData;
  };
}

// Real per-metric peer stats returned by the get_peer_benchmarks() RPC
// (supabase/migrations/420_real_peer_benchmarks.sql) -- only aggregates
// (average, 75th/90th percentile, and the caller's own percentile rank),
// never individual peer business data.
interface PeerMetricStats {
  peerAverage: number;
  top10Percent: number;
  top25Percent: number;
  percentile: number | null;
}

interface PeerBenchmarksResponse {
  peerGroupSize: number;
  trustScore: PeerMetricStats;
  monthlyRevenue: PeerMetricStats;
  complianceScore: PeerMetricStats;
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

  // Real peer statistics for this business's industry, computed server-side
  // from other real businesses (see get_peer_benchmarks() in
  // supabase/migrations/420_real_peer_benchmarks.sql). This replaces a
  // function that used to invent 15 "Township Enterprise" peers as a
  // deterministic function of the caller's own numbers -- not real data
  // from any other business.
  private async getPeerStats(businessId: string): Promise<PeerBenchmarksResponse> {
    const { data, error } = await supabase.rpc('get_peer_benchmarks', { p_business_id: businessId });
    // The offline/local mock Supabase client (no real project configured)
    // has no get_peer_benchmarks() function and just echoes back `true` for
    // any RPC call -- treat that as "no real peer data available" rather
    // than crash trying to read fields off a boolean.
    if (error || !data || typeof data !== 'object') {
      const emptyStats: PeerMetricStats = { peerAverage: 0, top10Percent: 0, top25Percent: 0, percentile: null };
      return { peerGroupSize: 0, trustScore: emptyStats, monthlyRevenue: emptyStats, complianceScore: emptyStats };
    }
    return data as PeerBenchmarksResponse;
  }

  async getBenchmarks(businessId: string): Promise<IndustryBenchmark> {
    const business = await this.getBusiness(businessId);
    const peerStats = await this.getPeerStats(businessId);

    const userCompliance = business.registered ? 100 : 0;

    const benchmarks = {
      trustScore: this.toBenchmarkData('Trust Score', business.trustScore, peerStats.trustScore),
      monthlyRevenue: this.toBenchmarkData('Monthly Revenue', business.monthlyRevenue, peerStats.monthlyRevenue),
      complianceScore: this.toBenchmarkData('Compliance', userCompliance, peerStats.complianceScore)
    };

    const sizeCategory = business.employees <= 3 ? 'micro' : (business.employees <= 10 ? 'small' : 'medium');

    return {
      industry: business.industry || 'General',
      region: business.location.split(',')[0]?.trim() || 'Unknown',
      businessSize: sizeCategory,
      peerGroupSize: peerStats.peerGroupSize,
      insufficientData: peerStats.peerGroupSize < 3,
      benchmarks
    };
  }

  private toBenchmarkData(metricName: string, userValue: number, stats: PeerMetricStats): BenchmarkData {
    const targetValue = stats.top25Percent;
    return {
      metric: metricName,
      userValue,
      peerAverage: stats.peerAverage,
      top10Percent: stats.top10Percent,
      top25Percent: stats.top25Percent,
      targetValue,
      percentile: stats.percentile ?? 50,
      gap: targetValue - userValue
    };
  }
}

export const benchmarkingEngine = new BenchmarkingEngine();
