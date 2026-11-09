// tests/unit/warehouse/impact-warehouse.test.ts
//
// getInvestorEvidence() previously returned the raw investor_impact_summary
// row verbatim, or an all-zero fallback object with no way to tell "real
// zero" from "query failed"/"not tracked yet" apart. These tests lock in:
// the real view row is mapped through field-by-field (so a partial row
// never silently loses fields), a missing row still returns real zeros
// (not an undefined crash), and jobsCreatedTrackingExists is always false
// (honest disclosure -- nothing in this app yet writes a real
// job-creation event, so jobs_created is always 0 by design, not a bug).
import { ImpactWarehouse } from '../../../src/lib/warehouse/ImpactWarehouse';

function makeSingleQuery(data: any) {
  const chain: any = {
    select: () => chain,
    single: () => Promise.resolve({ data, error: data ? null : { message: 'mocked: no row' } })
  };
  return chain;
}

let mockRow: any = null;

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'investor_impact_summary') {
        return makeSingleQuery(mockRow);
      }
      return { select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) };
    }
  })
}));

describe('ImpactWarehouse.getInvestorEvidence (src/lib/warehouse/ImpactWarehouse.ts)', () => {
  const warehouse = new ImpactWarehouse();

  test('maps a real investor_impact_summary row through field-by-field', async () => {
    mockRow = {
      total_businesses: 42,
      new_businesses_30d: 5,
      total_funding_unlocked: 125000,
      businesses_funded: 3,
      jobs_created: 0,
      compliance_achieved: 8,
      snapshot_date: '2026-01-01T00:00:00.000Z'
    };

    const evidence = await warehouse.getInvestorEvidence();

    expect(evidence.total_businesses).toBe(42);
    expect(evidence.new_businesses_30d).toBe(5);
    expect(evidence.total_funding_unlocked).toBe(125000);
    expect(evidence.businesses_funded).toBe(3);
    expect(evidence.compliance_achieved).toBe(8);
    expect(evidence.snapshot_date).toBe('2026-01-01T00:00:00.000Z');
  });

  test('always reports jobsCreatedTrackingExists: false, regardless of the row', async () => {
    mockRow = { total_businesses: 1, jobs_created: 0, compliance_achieved: 0 };
    const evidence = await warehouse.getInvestorEvidence();
    expect(evidence.jobsCreatedTrackingExists).toBe(false);
  });

  test('falls back to real zeros (not a crash) when no row is returned', async () => {
    mockRow = null;
    const evidence = await warehouse.getInvestorEvidence();
    expect(evidence.total_businesses).toBe(0);
    expect(evidence.new_businesses_30d).toBe(0);
    expect(evidence.total_funding_unlocked).toBe(0);
    expect(evidence.businesses_funded).toBe(0);
    expect(evidence.jobs_created).toBe(0);
    expect(evidence.compliance_achieved).toBe(0);
    expect(evidence.jobsCreatedTrackingExists).toBe(false);
    expect(typeof evidence.snapshot_date).toBe('string');
  });
});
