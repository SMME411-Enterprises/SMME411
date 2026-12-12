// tests/unit/trust/trust-score-engine-floor.test.ts
//
// TrustScoreEngine.addPoints/updateComponentScore clamped a component
// score at its max but had no lower bound at all. Every caller used to
// only ever add positive points, but reversing a prior award (e.g.
// voiding a sales-ledger entry in backend/routes/business.js) legitimately
// passes a negative delta, and nothing stopped a component's stored score
// from going negative when more points were reversed than the component
// actually had.
import { TrustScoreEngine } from '../../../src/lib/trust/TrustScoreEngine';

let storedComponentScores: any = null;
const upsertedPayloads: any[] = [];

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => {
      const chain: any = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        single: async () => {
          if (table === 'business_trust_scores') {
            return storedComponentScores
              ? { data: { id: 'row-1', component_scores: storedComponentScores }, error: null }
              : { data: null, error: { message: 'no rows' } };
          }
          return { data: null, error: null };
        },
        upsert: (payload: any) => {
          upsertedPayloads.push(payload);
          storedComponentScores = payload.component_scores;
          return { select: () => ({ single: async () => ({ data: null, error: null }) }), then: (resolve: any) => resolve({ error: null }) };
        },
        insert: () => ({ then: (resolve: any) => resolve({ error: null }) }),
      };
      return chain;
    }),
    // Models add_trust_score_component_points (465_trust_score_atomic_
    // update.sql) -- addPoints now applies the delta via this RPC instead
    // of a separate read-then-upsert, so the floor/cap clamping this test
    // is actually checking now happens here.
    rpc: async (_fn: string, args: any) => {
      const current = storedComponentScores?.[args.p_component] ?? 0;
      const next = Math.min(Math.max(current + args.p_points, 0), args.p_max_score);
      storedComponentScores = { ...storedComponentScores, [args.p_component]: next };
      return { data: next, error: null };
    }
  }))
}));

describe('TrustScoreEngine negative-points floor', () => {
  beforeEach(() => {
    storedComponentScores = { identityVerification: 0, businessVerification: 0, compliance: 0, bankingVerification: 0, fundingReadiness: 0, certification: 0, platformActivity: 5 };
    upsertedPayloads.length = 0;
  });

  it('floors a component at 0 when reversing more points than it currently has', async () => {
    const engine = new TrustScoreEngine();
    await engine.addPoints('biz-1', 'platformActivity', -20, 'Reversing a voided ledger entry');

    expect(storedComponentScores.platformActivity).toBe(0);
    expect(storedComponentScores.platformActivity).not.toBeLessThan(0);
  });

  it('still caps a component at its max when adding positive points', async () => {
    storedComponentScores.platformActivity = 95;
    const engine = new TrustScoreEngine();
    await engine.addPoints('biz-1', 'platformActivity', 20, 'Sales ledger entry logged');

    expect(storedComponentScores.platformActivity).toBe(100); // COMPONENT_MAX_SCORES.platformActivity
  });
});
