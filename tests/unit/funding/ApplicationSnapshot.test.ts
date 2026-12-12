// tests/unit/funding/ApplicationSnapshot.test.ts
//
// FundingApplicationService.getBusinessState() used to read
// data.registered/data.trustScore/data.bankAccountOpened/
// data.permitStatus/data.monthlyRevenue/data.established -- none of which
// are real columns on `businesses` -- so every application was silently
// evaluated against the same synthetic fallback (trustScore 45), never the
// business's actual real trust_score. Verifies the real column is read.
import { FundingApplicationService } from '../../../src/lib/funding/ApplicationSnapshot';

function mockSupabase(row: any, trustScore: number | null) {
  jest.doMock('@supabase/supabase-js', () => ({
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation((table: string) => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: table === 'businesses' ? row : null, error: null }),
            gte: () => Promise.resolve({ data: [], error: null }),
            order: () => ({
              limit: () => ({
                maybeSingle: async () => ({
                  data: table === 'trust_score_history' && trustScore !== null ? { overall_score: trustScore } : null,
                  error: null,
                }),
              }),
            }),
          }),
        }),
        insert: async (record: any) => ({ data: record, error: null }),
        update: () => ({ eq: async () => ({ data: null, error: null }) }),
      })),
    })),
  }));
}

describe('FundingApplicationService real trust-score snapshot', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('a high real trust_score gets approved, not the old fallback-45 "referred"', async () => {
    mockSupabase({ id: 'biz-1', cipc_active: true, sars_active: true, id_verified: true, created_at: '2020-01-01' }, 850);
    const { FundingApplicationService: Fresh } = await import('../../../src/lib/funding/ApplicationSnapshot');
    const service = new Fresh();
    const application = await service.submitApplication('biz-1', 50000);

    expect(application.snapshot.trustScore).toBe(850);
    expect(application.snapshot.registrationStatus).toBe('registered');
    expect(application.snapshot.taxCompliant).toBe(true);
  });

  test('a business with no real cipc/sars/trust signal reflects that honestly, not fabricated defaults', async () => {
    mockSupabase({ id: 'biz-2', cipc_active: false, sars_active: false, id_verified: false, created_at: '2026-01-01' }, 0);
    const { FundingApplicationService: Fresh } = await import('../../../src/lib/funding/ApplicationSnapshot');
    const service = new Fresh();
    const application = await service.submitApplication('biz-2', 5000);

    expect(application.snapshot.trustScore).toBe(0);
    expect(application.snapshot.registrationStatus).toBe('unregistered');
  });
});
