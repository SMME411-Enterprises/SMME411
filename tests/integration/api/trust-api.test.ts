/** @jest-environment node */
// tests/integration/api/trust-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { trustRoutes } from '../../../backend/routes/trust.js';

// Mock the dependencies of the routes
jest.mock('../../../backend/shared.js', () => ({
  pool: {
    query: jest.fn().mockResolvedValue({ rows: [] })
  },
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockImplementation(() => ({
        eq: jest.fn().mockImplementation(() => ({
          single: jest.fn().mockResolvedValue({ data: null, error: null }),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockResolvedValue({ data: [], error: null })
        })),
        order: jest.fn().mockReturnThis()
      }))
    }))
  }
}));

jest.mock('../../../src/lib/trust/trust-stack-service.js', () => {
  return {
    TrustStackService: jest.fn().mockImplementation(() => ({
      getTrustScore: jest.fn().mockResolvedValue(685),
      getVerificationStatus: jest.fn().mockResolvedValue({ cipc: 'verified', sars: 'pending' }),
      getTrustScoreHistory: jest.fn().mockResolvedValue([
        { score: 680, date: '2026-07-01' },
        { score: 685, date: '2026-07-15' }
      ]),
      getTrustScoreAudit: jest.fn().mockResolvedValue([
        { component: 'cipc', points: 100, reason: 'Verified' }
      ])
    }))
  };
});

describe('Trust Scoring API Integration', () => {
  test('Trust routes module export should be valid', () => {
    expect(trustRoutes).toBeDefined();
  });

  test('GET /api/health should confirm active routes including trust and verification', async () => {
    const res = await request(app)
      .get('/api/health')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.status).toBe('healthy');
    expect(res.body.routes).toBeDefined();
    expect(res.body.routes.trust).toBe(true);
    expect(res.body.routes.verification).toBe(true);
  });

  test('GET /api/trust/score/:businessId should return trust score details from server app', async () => {
    const res = await request(app)
      .get('/api/trust/score/b-gugulethu-trader')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.score).toBe(685);
    expect(res.body.verifications).toHaveProperty('cipc', 'verified');
    expect(res.body.history).toHaveLength(2);
    expect(res.body.audit).toHaveLength(1);
  });

  test('GET /api/trust/history/:businessId should return score history from server app', async () => {
    const res = await request(app)
      .get('/api/trust/history/b-gugulethu-trader?limit=5')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.history).toHaveLength(2);
  });
});
