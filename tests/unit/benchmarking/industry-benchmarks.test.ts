// tests/unit/benchmarking/industry-benchmarks.test.ts
//
// Covers the two real additions in src/lib/benchmarking/IndustryBenchmarks.ts
// from supabase/migrations/457_benchmark_snapshots_and_region_scoping.sql:
// (1) region-scoped peer matching passed through from getBenchmarks() to the
// get_peer_benchmarks() RPC, including the honest fallback-to-nationwide
// behavior when real region-scoped peers would be fewer than 3, and (2) the
// real month-over-month percentile trend read from benchmark_snapshots.

const mockRpc = jest.fn();
const mockFrom = jest.fn();

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
    from: (...args: any[]) => mockFrom(...args)
  }
}));

import { BenchmarkingEngine } from '../../../src/lib/benchmarking/IndustryBenchmarks';

function mockBusinessRow(overrides: Record<string, any> = {}) {
  return {
    id: 'biz-1',
    business_name: 'Test Spaza',
    location: 'Khayelitsha, Western Cape',
    cipc_active: true,
    registration_number: 'K2024/123456/07',
    bbbee_level: 1,
    vat_number: '4123456789',
    created_at: '2023-01-01T00:00:00Z',
    employee_count: 2,
    trust_score: 72,
    monthly_turnover: 15000,
    industry: 'Retail',
    business_type: 'Spaza Shop',
    sars_number: '1234567890',
    ...overrides
  };
}

describe('BenchmarkingEngine.getBenchmarks() region scoping', () => {
  let engine: BenchmarkingEngine;

  beforeEach(() => {
    engine = new BenchmarkingEngine();
    mockRpc.mockReset();
    mockFrom.mockReset();
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: mockBusinessRow(), error: null })
        })
      })
    }));
  });

  test('passes the business region through to get_peer_benchmarks() and surfaces regionScoped=true when the RPC found enough regional peers', async () => {
    mockRpc.mockResolvedValue({
      data: {
        peerGroupSize: 5,
        regionScoped: true,
        trustScore: { peerAverage: 60, top10Percent: 90, top25Percent: 80, percentile: 70 },
        monthlyRevenue: { peerAverage: 12000, top10Percent: 20000, top25Percent: 16000, percentile: 65 },
        complianceScore: { peerAverage: 80, top10Percent: 100, top25Percent: 100, percentile: 60 }
      },
      error: null
    });

    const result = await engine.getBenchmarks('biz-1');

    expect(mockRpc).toHaveBeenCalledWith('get_peer_benchmarks', { p_business_id: 'biz-1', p_region: 'Khayelitsha' });
    expect(result.regionScoped).toBe(true);
    expect(result.region).toBe('Khayelitsha');
    expect(result.peerGroupSize).toBe(5);
    expect(result.insufficientData).toBe(false);
  });

  test('surfaces regionScoped=false (the honest nationwide fallback) when the RPC reports it fell back for too few regional peers', async () => {
    mockRpc.mockResolvedValue({
      data: {
        peerGroupSize: 12,
        regionScoped: false,
        trustScore: { peerAverage: 55, top10Percent: 88, top25Percent: 75, percentile: 68 },
        monthlyRevenue: { peerAverage: 11000, top10Percent: 19000, top25Percent: 15000, percentile: 62 },
        complianceScore: { peerAverage: 78, top10Percent: 100, top25Percent: 100, percentile: 60 }
      },
      error: null
    });

    const result = await engine.getBenchmarks('biz-1');

    expect(result.regionScoped).toBe(false);
    expect(result.peerGroupSize).toBe(12);
  });

  test('treats a missing/mock RPC response (no real Supabase project configured) as honest zero data, not a crash', async () => {
    mockRpc.mockResolvedValue({ data: true, error: null });

    const result = await engine.getBenchmarks('biz-1');

    expect(result.regionScoped).toBe(false);
    expect(result.peerGroupSize).toBe(0);
    expect(result.insufficientData).toBe(true);
    expect(result.benchmarks.trustScore.peerAverage).toBe(0);
  });

  test('a business with no location falls back to the honest default region (getBusiness() defaults location to "South Africa") rather than throwing', async () => {
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: mockBusinessRow({ location: null }), error: null })
        })
      })
    }));
    mockRpc.mockResolvedValue({
      data: {
        peerGroupSize: 0,
        regionScoped: false,
        trustScore: { peerAverage: 0, top10Percent: 0, top25Percent: 0, percentile: null },
        monthlyRevenue: { peerAverage: 0, top10Percent: 0, top25Percent: 0, percentile: null },
        complianceScore: { peerAverage: 0, top10Percent: 0, top25Percent: 0, percentile: null }
      },
      error: null
    });

    const result = await engine.getBenchmarks('biz-1');

    expect(mockRpc).toHaveBeenCalledWith('get_peer_benchmarks', { p_business_id: 'biz-1', p_region: 'South Africa' });
    expect(result.region).toBe('South Africa');
  });
});

describe('BenchmarkingEngine.getPercentileTrend()', () => {
  let engine: BenchmarkingEngine;

  beforeEach(() => {
    engine = new BenchmarkingEngine();
    mockFrom.mockReset();
  });

  test('maps real benchmark_snapshots rows into PercentileTrendPoint objects in order', async () => {
    const rows = [
      { snapshot_date: '2026-09-01', trust_score_percentile: 55.5, revenue_percentile: 40.2, compliance_percentile: 60.0 },
      { snapshot_date: '2026-10-01', trust_score_percentile: 61.0, revenue_percentile: 45.8, compliance_percentile: 60.0 }
    ];
    const limitFn = jest.fn().mockResolvedValue({ data: rows, error: null });
    const orderFn = jest.fn(() => ({ limit: limitFn }));
    const eqFn = jest.fn(() => ({ order: orderFn }));
    const selectFn = jest.fn(() => ({ eq: eqFn }));
    mockFrom.mockImplementation(() => ({ select: selectFn }));

    const trend = await engine.getPercentileTrend('biz-1', 12);

    expect(mockFrom).toHaveBeenCalledWith('benchmark_snapshots');
    expect(eqFn).toHaveBeenCalledWith('business_id', 'biz-1');
    expect(orderFn).toHaveBeenCalledWith('snapshot_date', { ascending: true });
    expect(limitFn).toHaveBeenCalledWith(12);
    expect(trend).toEqual([
      { date: '2026-09-01', trustScorePercentile: 55.5, revenuePercentile: 40.2, compliancePercentile: 60.0 },
      { date: '2026-10-01', trustScorePercentile: 61.0, revenuePercentile: 45.8, compliancePercentile: 60.0 }
    ]);
  });

  test('maps a null percentile column to null rather than inventing a value', async () => {
    const rows = [
      { snapshot_date: '2026-09-01', trust_score_percentile: null, revenue_percentile: 40.2, compliance_percentile: null }
    ];
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: () => Promise.resolve({ data: rows, error: null })
          })
        })
      })
    }));

    const trend = await engine.getPercentileTrend('biz-1');

    expect(trend).toEqual([
      { date: '2026-09-01', trustScorePercentile: null, revenuePercentile: 40.2, compliancePercentile: null }
    ]);
  });

  test('returns an empty array (never a fabricated trend) on a Supabase error', async () => {
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: () => Promise.resolve({ data: null, error: { message: 'relation does not exist' } })
          })
        })
      })
    }));

    const trend = await engine.getPercentileTrend('biz-1');

    expect(trend).toEqual([]);
  });

  test('returns an empty array when no snapshot has been captured yet', async () => {
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: () => Promise.resolve({ data: [], error: null })
          })
        })
      })
    }));

    const trend = await engine.getPercentileTrend('biz-1');

    expect(trend).toEqual([]);
  });
});
