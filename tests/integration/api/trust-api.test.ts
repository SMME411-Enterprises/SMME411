/** @jest-environment node */
// tests/integration/api/trust-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { trustRoutes } from '../../../backend/routes/trust.js';

// Mock the dependencies of the routes. These trust routes now require a
// verified session (backend/middleware/adminAuth.js's
// requireAuthenticatedUser) and derive the caller's own business via
// backend/lib/business-ownership.js's getOrCreateOwnBusiness -- mock both
// so real requests can reach the route handlers being tested.
const TEST_BUSINESS = { id: 'b-gugulethu-trader', user_id: 'trust-test-user-1', business_name: 'Test Business' };

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  pool: {
    query: jest.fn().mockResolvedValue({ rows: [] })
  },
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'trust-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'businesses') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          is: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: TEST_BUSINESS, error: null })
        };
      }
      return {
        select: jest.fn().mockImplementation(() => ({
          eq: jest.fn().mockImplementation(() => ({
            single: jest.fn().mockResolvedValue({ data: null, error: null }),
            order: jest.fn().mockReturnThis(),
            limit: jest.fn().mockResolvedValue({ data: [], error: null })
          })),
          order: jest.fn().mockReturnThis()
        }))
      };
    })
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

  test('GET /api/health should report a real, DB-checked status', async () => {
    // /health no longer reports fixed, fabricated per-route booleans --
    // it performs a real DB connectivity check (pool.query is mocked to
    // succeed above), so this asserts on what's actually real now.
    const res = await request(app)
      .get('/api/health')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.status).toBe('healthy');
    expect(res.body.database).toBe('healthy');
  });

  test('GET /api/trust/score/:businessId should return trust score details from server app', async () => {
    const res = await request(app)
      .get('/api/trust/score/b-gugulethu-trader')
      .set('Authorization', 'Bearer valid_test_token')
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
      .set('Authorization', 'Bearer valid_test_token')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.history).toHaveLength(2);
  });
});
