/** @jest-environment node */
// tests/integration/api/verification-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { verificationRoutes } from '../../../backend/routes/verification.js';

// Mock dependencies of the verification routes. These routes now require a
// verified session (backend/middleware/adminAuth.js's
// requireAuthenticatedUser) and the /banking/* routes derive the caller's
// own business via backend/lib/business-ownership.js's
// getOrCreateOwnBusiness -- mock both so real requests can reach the route
// handlers being tested (same pattern as tests/integration/api/trust-api.test.ts).
const TEST_BUSINESS = { id: 'b-gugulethu-trader', user_id: 'verification-test-user-1', business_name: 'Test Business' };

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  pool: {
    query: jest.fn().mockResolvedValue({ rows: [] })
  },
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'verification-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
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
      if (table === 'bank_accounts') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockResolvedValue({ data: [], error: null })
        };
      }
      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
        select: jest.fn().mockImplementation(() => ({
          eq: jest.fn().mockImplementation(() => ({
            single: jest.fn().mockResolvedValue({ data: null, error: null })
          }))
        }))
      };
    })
  }
}));

jest.mock('../../../src/lib/trust/trust-stack-service.js', () => {
  return {
    TrustStackService: jest.fn().mockImplementation(() => ({
      verifyElement: jest.fn().mockResolvedValue({ success: true, points_added: 20, new_score: 520 })
    }))
  };
});

describe('Verification Pipeline REST Endpoints Integration', () => {
  test('Verification routes export should be defined', () => {
    expect(verificationRoutes).toBeDefined();
  });

  test('POST /api/trust/verify/cipc should verify CIPC registration on main server', async () => {
    const res = await request(app)
      .post('/api/trust/verify/cipc')
      .set('Authorization', 'Bearer valid_test_token')
      .send({
        businessId: 'b-gugulethu-trader',
        registrationNumber: '2021/123456/07',
        companyName: 'Gugulethu Trader (Pty) Ltd'
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.points_added).toBe(20);
    expect(res.body.new_score).toBe(520);
  });

  test('POST /api/trust/verify/sars should verify SARS tax compliance on main server', async () => {
    const res = await request(app)
      .post('/api/trust/verify/sars')
      .set('Authorization', 'Bearer valid_test_token')
      .send({
        businessId: 'b-gugulethu-trader',
        taxNumber: '9123456789',
        tradingName: 'Gugulethu Spaza'
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.points_added).toBe(20);
    expect(res.body.new_score).toBe(520);
  });

  test('GET /api/trust/banking/requests should return banking requests list on main server', async () => {
    const res = await request(app)
      .get('/api/trust/banking/requests')
      .set('Authorization', 'Bearer valid_test_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.requests)).toBe(true);
  });

  describe('POST /api/verify/smile-identity Biometric Fail-Closed Security Tests', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      jest.resetModules();
      process.env = { ...originalEnv };
    });

    afterAll(() => {
      process.env = originalEnv;
    });

    test('should fail closed with 503 when no valid SMILE_ID_API_KEY or IIDENTIFII_API_KEY is configured or placeholder key used', async () => {
      process.env.SMILE_ID_API_KEY = 'placeholder_key_test';
      process.env.IIDENTIFII_API_KEY = '';

      const res = await request(app)
        .post('/api/verify/smile-identity')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          businessId: 'b-gugulethu-trader',
          idNumber: '8804125089083',
          selfie: 'data:image/png;base64,mockselfiedata'
        })
        .expect(503);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/unconfigured provider credentials|not configured for production/);
    });

    test('should return 422 and award no points when live provider rejects biometric match', async () => {
      process.env.SMILE_ID_API_KEY = 'smile_live_prod_key_998877665544';
      process.env.SMILE_ID_PARTNER_ID = 'partner_9988';

      // Mock global fetch for failed Smile ID response
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ResultCode: 'Failed',
          ResultText: 'Face mismatch below confidence threshold',
          ConfidenceScore: 32.1
        })
      }) as any;

      const res = await request(app)
        .post('/api/verify/smile-identity')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          businessId: 'b-gugulethu-trader',
          idNumber: '8804125089083',
          selfie: 'data:image/png;base64,mockselfiedata'
        })
        .expect(422);

      expect(res.body.success).toBe(false);
      expect(res.body.verified).toBe(false);
      expect(res.body.error).toContain('rejected');

      global.fetch = originalFetch;
    });

    test('should return 200 and award points when live provider approves biometric match', async () => {
      process.env.SMILE_ID_API_KEY = 'smile_live_prod_key_998877665544';
      process.env.SMILE_ID_PARTNER_ID = 'partner_9988';

      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ResultCode: '1012',
          ResultText: 'Verification Passed',
          ConfidenceScore: 98.6,
          FullNames: 'Sipho Zulu',
          DhaStatus: 'ALIVE'
        })
      }) as any;

      const res = await request(app)
        .post('/api/verify/smile-identity')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          businessId: 'b-gugulethu-trader',
          idNumber: '8804125089083',
          selfie: 'data:image/png;base64,mockselfiedata'
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.verified).toBe(true);
      expect(res.body.dhaRecord.fullName).toBe('Sipho Zulu');

      global.fetch = originalFetch;
    });
  });
});
