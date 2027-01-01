/** @jest-environment node */
// tests/integration/api/verification-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { verificationRoutes } from '../../../backend/routes/verification.js';

// Mock dependencies of the verification routes. These routes now require a
// verified session (backend/middleware/adminAuth.js's
// requireAuthenticatedUser) -- mock supabase.auth.getUser so requests
// carrying a valid bearer token can reach the route handlers being tested.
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
      if (table === 'verification_requests') {
        return {
          insert: jest.fn().mockImplementation((row: any) => ({
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: { id: 'vr-test-1', ...row }, error: null })
          }))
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

// Mocked so bank-statement/upload tests control Tigris's configured/
// unconfigured state directly rather than depending on ambient env vars
// (which would make the "not configured" fail-closed test fragile if a
// real TIGRIS_* var were ever set in the test environment).
const mockTigrisIsConfigured = jest.fn().mockReturnValue(false);
const mockTigrisUploadDocument = jest.fn();
jest.mock('../../../backend/lib/tigris-storage.js', () => ({
  isConfigured: () => mockTigrisIsConfigured(),
  uploadDocument: (...args: any[]) => mockTigrisUploadDocument(...args),
  getPresignedDownloadUrl: jest.fn()
}));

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

  describe('POST /api/verification/bank-statement/upload', () => {
    beforeEach(() => {
      mockTigrisIsConfigured.mockReturnValue(false);
      mockTigrisUploadDocument.mockReset();
    });

    test('rejects a request with no file', async () => {
      const res = await request(app)
        .post('/api/verification/bank-statement/upload')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ fileName: 'statement.pdf', mimeType: 'application/pdf' })
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    test('rejects an unsupported file type', async () => {
      const res = await request(app)
        .post('/api/verification/bank-statement/upload')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ file: 'data:text/plain;base64,aGVsbG8=', fileName: 'statement.exe', mimeType: 'application/x-msdownload' })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/Invalid file format/);
    });

    test('fails closed with 503 and does not fabricate a saved document when Tigris is not configured', async () => {
      const res = await request(app)
        .post('/api/verification/bank-statement/upload')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ file: 'data:application/pdf;base64,aGVsbG8gd29ybGQ=', fileName: 'statement.pdf', mimeType: 'application/pdf' })
        .expect(503);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/storage is not configured/);
      expect(mockTigrisUploadDocument).not.toHaveBeenCalled();
    });

    test('uploads to Tigris and stores the returned object key (not raw file bytes) when configured', async () => {
      mockTigrisIsConfigured.mockReturnValue(true);
      mockTigrisUploadDocument.mockResolvedValue('bank-statements/b-gugulethu-trader/123-statement.pdf');

      const res = await request(app)
        .post('/api/verification/bank-statement/upload')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ file: 'data:application/pdf;base64,aGVsbG8gd29ybGQ=', fileName: 'statement.pdf', mimeType: 'application/pdf' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.document_urls).toHaveLength(1);
      expect(res.body.data.document_urls[0]).toMatch(/^bank-statements\/b-gugulethu-trader\/\d+-statement\.pdf$/);

      expect(mockTigrisUploadDocument).toHaveBeenCalledTimes(1);
      const uploadArgs = mockTigrisUploadDocument.mock.calls[0][0];
      expect(uploadArgs.contentType).toBe('application/pdf');
      expect(Buffer.isBuffer(uploadArgs.buffer)).toBe(true);
      expect(uploadArgs.buffer.toString('utf8')).toBe('hello world');
      expect(uploadArgs.key).toMatch(/^bank-statements\/b-gugulethu-trader\//);
    });
  });
});
