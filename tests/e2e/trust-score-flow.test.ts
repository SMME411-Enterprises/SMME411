// tests/e2e/trust-score-flow.test.ts
import { TrustScoreEngine } from '../../src/lib/trust/TrustScoreEngine';

// Mock Supabase to ensure the test runs super fast and offline
jest.mock('@supabase/supabase-js', () => {
  return {
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation(() => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            component_scores: {
              identityVerification: 60,
              businessVerification: 50,
              compliance: 40,
              bankingVerification: 30,
              fundingReadiness: 20,
              certification: 10,
              platformActivity: 10
            }
          },
          error: null
        }),
        upsert: jest.fn().mockResolvedValue({ error: null }),
        insert: jest.fn().mockResolvedValue({ error: null })
      }))
    }))
  };
});

// Also mock the local db module just in case
jest.mock('../../src/lib/db/supabase', () => {
  return {
    supabase: {
      from: jest.fn().mockImplementation(() => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            component_scores: {
              identityVerification: 60,
              businessVerification: 50,
              compliance: 40,
              bankingVerification: 30,
              fundingReadiness: 20,
              certification: 10,
              platformActivity: 10
            }
          },
          error: null
        }),
        upsert: jest.fn().mockResolvedValue({ error: null }),
        insert: jest.fn().mockResolvedValue({ error: null })
      }))
    }
  };
});

describe('E2E Trust Score Flow Simulation', () => {
  let engine: TrustScoreEngine;

  beforeEach(() => {
    engine = new TrustScoreEngine();
  });

  test('business should start with component scores and calculate overall level successfully', async () => {
    const scores = await engine.getComponentScores('test-biz-id');
    expect(scores).toBeDefined();
    expect(scores.identityVerification).toBe(60);

    const result = await engine.calculateOverallScore('test-biz-id');
    expect(result).toBeDefined();
    expect(result.overall).toBeGreaterThan(0);
    expect(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND']).toContain(result.level);
  });
});
