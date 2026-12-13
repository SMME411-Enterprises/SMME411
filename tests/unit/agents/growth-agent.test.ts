// tests/unit/agents/growth-agent.test.ts
//
// GrowthAgent.scanOpportunities() used to also return 5 hardcoded fake
// listings (a named grant, tender, competition, and supplier/retail deals
// attributed to real companies) regardless of businessId or trust score.
// Verifies only the real, trust-score-driven funding result comes back now.
import { GrowthAgent } from '../../../src/lib/agents/growth-agent';

let mockTrustScore = 0;

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'trust_score_history') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockImplementation(async () => ({
            data: { overall_score: mockTrustScore },
            error: null,
          })),
        };
      }
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockImplementation(async () => ({
          data: { id: 'biz', name: 'Test Biz', sector: 'Retail' },
          error: null,
        })),
      };
    }),
  })),
}));

describe('GrowthAgent.scanOpportunities', () => {
  test('returns only the real funding-tier opportunity, never a fabricated named grant/tender/competition', async () => {
    mockTrustScore = 750; // above FUNDING_READY_SCORE (700) on the real 0-1000 scale
    const agent = new GrowthAgent();
    const opportunities = await agent.scanOpportunities('biz-1');

    expect(opportunities).toHaveLength(1);
    expect(opportunities[0].type).toBe('funding');
    const types = opportunities.map(o => o.type);
    expect(types).not.toContain('grant');
    expect(types).not.toContain('tender');
    expect(types).not.toContain('competition');
    expect(types).not.toContain('supplier');
    expect(types).not.toContain('retail');
    // Previously present regardless of this business's data -- named a real
    // company as the "provider" of a fabricated offer.
    const providers = opportunities.map(o => o.provider);
    expect(providers).not.toContain('SAB Foundation');
    expect(providers).not.toContain('Kazang Wholesalers');
    expect(providers).not.toContain('Kazang Connect');
  });

  test('low trust score gets the funding-readiness prompt, not a fabricated offer', async () => {
    mockTrustScore = 200; // below TRUST_SCORE_BASELINE (450) on the real 0-1000 scale
    const agent = new GrowthAgent();
    const opportunities = await agent.scanOpportunities('biz-2');

    expect(opportunities).toHaveLength(1);
    expect(opportunities[0].name).toBe('Funding readiness');
  });
});
