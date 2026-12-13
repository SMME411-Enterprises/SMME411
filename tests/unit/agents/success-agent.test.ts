// tests/unit/agents/success-agent.test.ts
//
// EntrepreneurSuccessAgent.getTrustScore() used to read businesses.trust_score
// (a stale snapshot never kept in sync by TrustScoreEngine.ts) and
// getOpportunities() compared it against leftover 0-100-scale thresholds
// (45/70) from before 427_trust_score_scale_1000.sql rescaled the platform
// to 0-1000 -- so every business, regardless of real verification state,
// trivially cleared both thresholds and was told it qualified for
// fast-tracked subsidized funding. Verifies the real trust_score_history
// value is read and compared against the real FUNDING_READY_SCORE/
// TRUST_SCORE_BASELINE thresholds instead.
import { EntrepreneurSuccessAgent } from '../../../src/lib/agents/success-agent';
import { FUNDING_READY_SCORE, TRUST_SCORE_BASELINE } from '../../../src/lib/score/trustScale';

let mockTrustScore: number | null = null;

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'trust_score_history') {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: () => ({
                  maybeSingle: async () => ({
                    data: mockTrustScore !== null ? { overall_score: mockTrustScore } : null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        };
      }
      return { select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) };
    },
  }),
}));

describe('EntrepreneurSuccessAgent (src/lib/agents/success-agent.ts)', () => {
  const agent: any = new EntrepreneurSuccessAgent();

  beforeEach(() => {
    mockTrustScore = null;
  });

  test('getTrustScore reads the real, continuously-updated trust_score_history value, not businesses.trust_score', async () => {
    mockTrustScore = 820;
    const score = await agent.getTrustScore('biz-1');
    expect(score).toBe(820);
  });

  test('getTrustScore defaults to the real baseline, not 0, when no row exists yet', async () => {
    mockTrustScore = null;
    const score = await agent.getTrustScore('biz-2');
    expect(score).toBe(TRUST_SCORE_BASELINE);
  });

  test('a score at or above FUNDING_READY_SCORE gets the fast-tracked offer', async () => {
    mockTrustScore = FUNDING_READY_SCORE;
    const opportunities = await agent.getOpportunities('biz-3');
    expect(opportunities[0]).toContain('fast-tracked funding');
  });

  test('a score between baseline and FUNDING_READY_SCORE gets the standard-rate offer, not the fast-tracked one', async () => {
    mockTrustScore = TRUST_SCORE_BASELINE + 10;
    const opportunities = await agent.getOpportunities('biz-4');
    expect(opportunities[0]).toContain('standard-rate funding');
  });

  test('a score below baseline gets the funding-readiness prompt, not a fabricated offer', async () => {
    mockTrustScore = 200;
    const opportunities = await agent.getOpportunities('biz-5');
    expect(opportunities[0]).toContain('Complete verification');
  });
});
