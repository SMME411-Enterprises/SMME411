import { TextEncoder, TextDecoder } from 'util';
const vi = jest;
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

const createMockChain = () => {
  const chain: any = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    update: vi.fn(() => chain),
    insert: vi.fn(() => chain),
    upsert: vi.fn(() => chain),
    delete: vi.fn(() => chain),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    then: (resolve: any) => resolve({ data: [], error: null })
  };
  return chain;
};

vi.mock('../../backend/shared.js', () => ({
  ...jest.requireActual('../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: vi.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'smoke-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'businesses') {
        const bizChain: any = {
          select: vi.fn(() => bizChain),
          eq: vi.fn(() => bizChain),
          is: vi.fn(() => bizChain),
          order: vi.fn(() => bizChain),
          limit: vi.fn(() => bizChain),
          maybeSingle: vi.fn().mockResolvedValue({
            data: { id: 'b-smoke-test', user_id: 'smoke-test-user-1', business_name: 'Smoke Test Business' },
            error: null
          })
        };
        return bizChain;
      }
      return createMockChain();
    })
  }
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: jest.fn() }
  }))
}));

import request from 'supertest';
import crypto from 'crypto';
import { app } from '../../backend/server.js';

describe('Real App Server Integration Smoke Test', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('1. Server Health & Basic Boot Check', () => {
    test('GET /api/health should boot and return 200 OK with real server status', async () => {
      // /health now performs a real DB connectivity check (backend/routes/
      // health.js) instead of returning a fixed 'healthy' -- this test
      // doesn't mock `pool`, so the result legitimately depends on whether
      // a real Postgres connection is reachable in this environment; what
      // matters here is that the server boots and reports its real state.
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(['healthy', 'degraded']).toContain(res.body.status);
      expect(res.body).toHaveProperty('database');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('errorReporting');
    });

    test('GET /api/banking/accounts should return simulated accounts array', async () => {
      const res = await request(app)
        .get('/api/banking/accounts')
        .set('Authorization', 'Bearer valid_test_token');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('2. CORS Behavior Directly Against Express App', () => {
    test('should reflect allowed origin http://localhost:3000 and enable credentials', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:3000');

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    test('should allow Cloud Run .run.app origins', async () => {
      const runOrigin = 'https://ais-dev-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app';
      const res = await request(app)
        .get('/api/health')
        .set('Origin', runOrigin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(runOrigin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    test('OPTIONS preflight request should respond with CORS permissions', async () => {
      const res = await request(app)
        .options('/api/health')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'POST');

      expect([200, 204]).toContain(res.status);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    });

    // localhost/127.0.0.1 used to be hardcoded into the unconditional
    // defaultAllowedOrigins array, so they stayed CORS-trusted even in
    // production -- only the regex fallback (used above, in dev) was
    // actually gated by NODE_ENV. Locks in that a production request
    // from localhost is now rejected like any other untrusted origin.
    test('rejects localhost/127.0.0.1 origins in production', async () => {
      const originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const localhostRes = await request(app).get('/api/health').set('Origin', 'http://localhost:3000');
        expect(localhostRes.headers['access-control-allow-origin']).toBeUndefined();

        const loopbackRes = await request(app).get('/api/health').set('Origin', 'http://127.0.0.1:5173');
        expect(loopbackRes.headers['access-control-allow-origin']).toBeUndefined();

        // The real production domain must still be trusted.
        const prodRes = await request(app).get('/api/health').set('Origin', 'https://smme411.biz');
        expect(prodRes.headers['access-control-allow-origin']).toBe('https://smme411.biz');
      } finally {
        process.env.NODE_ENV = originalNodeEnv;
      }
    });
  });

  describe('3. Webhook Integration & Security Verification', () => {
    test('GET /api/whatsapp/webhook should handle verification challenge', async () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = 'smoke_test_wa_secret_123';
      const res = await request(app)
        .get('/api/whatsapp/webhook')
        .query({
          'hub.mode': 'subscribe',
          'hub.verify_token': 'smoke_test_wa_secret_123',
          'hub.challenge': '987654321'
        });

      expect(res.status).toBe(200);
      expect(res.text).toBe('987654321');
    });

    test('POST /api/make/webhook should enforce HMAC signature verification', async () => {
      const secret = 'smoke_test_make_secret_789';
      process.env.MAKE_WEBHOOK_SECRET = secret;

      // Unsigned request should be rejected with 401
      const unsignedRes = await request(app)
        .post('/api/make/webhook')
        .send({ event: 'test_event' });

      expect(unsignedRes.status).toBe(401);
      expect(unsignedRes.body.error).toContain('Missing x-make-signature');

      // Valid signed request should pass middleware
      const payload = JSON.stringify({ event: 'test_event' });
      const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      const signedRes = await request(app)
        .post('/api/make/webhook')
        .set('x-make-signature', `sha256=${signature}`)
        .send({ event: 'test_event' });

      expect(signedRes.status).toBe(200);
      expect(signedRes.body).toHaveProperty('success', true);
    });

    test('POST /api/kazang/webhook should enforce HMAC signature verification', async () => {
      const secret = 'smoke_test_kazang_secret_456';
      process.env.KAZANG_WEBHOOK_SECRET = secret;

      const body = {
        transaction_id: 'kt-smoke-123',
        status: 'success',
        amount: 100,
        customer_cell: '0821234567'
      };

      // Unsigned request should be rejected
      const unsignedRes = await request(app)
        .post('/api/kazang/webhook')
        .send(body);

      expect(unsignedRes.status).toBe(401);
      expect(unsignedRes.body.success).toBe(false);

      // Valid signed request should pass
      const payload = JSON.stringify(body);
      const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      const signedRes = await request(app)
        .post('/api/kazang/webhook')
        .set('x-kazang-signature', signature)
        .send(body);

      // This smoke test's purpose is proving HMAC enforcement, not full
      // transaction-completion semantics (covered by
      // tests/unit/kazang/kazang-service.test.ts and
      // tests/integration/api/kazang-api.test.ts) -- a valid signature must
      // be accepted (not rejected as unauthorized/forbidden). The generic
      // mock Supabase client here has no matching kazang_transactions row
      // for 'kt-smoke-123', so completeKazangTransaction correctly fails
      // closed (500) rather than fabricating a fake completed sale for an
      // unrecognized transaction id -- asserting success:true here used to
      // only pass because of that exact fabrication bug.
      expect(signedRes.status).not.toBe(401);
      expect(signedRes.status).not.toBe(403);
    });
  });

  describe('4. Rate Limiting Behavior Directly Against Express Routes', () => {
    test('should include rate limit headers on API requests', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.headers).toHaveProperty('ratelimit-limit');
      expect(res.headers).toHaveProperty('ratelimit-remaining');
    });

    test('should pass through apiRateLimiter sliding-window middleware without throwing', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('x-forwarded-for', '192.168.1.100');

      expect(res.status).toBe(200);
    });
  });
});
