// tests/unit/agents/executive-briefing.test.ts
//
// ExecutiveBriefingAgent.getTrustScore() used to read businesses.trust_score
// (a stale snapshot never kept in sync by TrustScoreEngine.ts, which only
// writes trust_score_history) -- the one file the earlier trust-score-
// staleness fix round missed (agent-context.ts, compliance-agent.ts,
// weekly-operations.ts, growth-agent.ts and success-agent.ts were already
// fixed). This fed the daily executive briefing's headline score,
// healthScore, and the Gemini commentary prompt with an out-of-sync
// number. Verifies the real trust_score_history value is read instead,
// and that scoreChange reflects a genuine delta between the two most
// recent history rows rather than a hardcoded 0.
import { ExecutiveBriefingAgent } from '../../../src/lib/agents/executive-briefing';
import { TRUST_SCORE_BASELINE } from '../../../src/lib/score/trustScale';

let mockHistoryRows: Array<{ overall_score: number; calculated_at: string }> | null = null;

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'trust_score_history') {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: async () => ({ data: mockHistoryRows, error: null }),
              }),
            }),
          }),
        };
      }
      return { select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) };
    },
  }),
}));

describe('ExecutiveBriefingAgent.getTrustScore (src/lib/agents/executive-briefing.ts)', () => {
  const agent: any = new ExecutiveBriefingAgent();

  beforeEach(() => {
    mockHistoryRows = null;
  });

  test('reads the real, continuously-updated trust_score_history value, not businesses.trust_score', async () => {
    mockHistoryRows = [{ overall_score: 740, calculated_at: '2026-06-02T00:00:00Z' }];
    const { score } = await agent.getTrustScore('biz-1');
    expect(score).toBe(740);
  });

  test('defaults to the real baseline, not 0, when no history row exists yet', async () => {
    mockHistoryRows = [];
    const { score, scoreChange } = await agent.getTrustScore('biz-2');
    expect(score).toBe(TRUST_SCORE_BASELINE);
    expect(scoreChange).toBe(0);
  });

  test('scoreChange reflects a genuine delta between the two most recent history rows', async () => {
    mockHistoryRows = [
      { overall_score: 740, calculated_at: '2026-06-02T00:00:00Z' },
      { overall_score: 700, calculated_at: '2026-06-01T00:00:00Z' },
    ];
    const { score, scoreChange } = await agent.getTrustScore('biz-3');
    expect(score).toBe(740);
    expect(scoreChange).toBe(40);
  });

  test('scoreChange is flat (not a fabricated non-zero value) with only one history row', async () => {
    mockHistoryRows = [{ overall_score: 600, calculated_at: '2026-06-02T00:00:00Z' }];
    const { scoreChange } = await agent.getTrustScore('biz-4');
    expect(scoreChange).toBe(0);
  });
});
