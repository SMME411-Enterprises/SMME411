/** @jest-environment node */
// tests/integration/api/email-admin-api.test.ts
//
// backend/routes/email.js's GET /stats returns the full in-memory log of
// every email this server process has sent (real recipient addresses,
// subjects, delivery status) and used to have no authentication at all --
// anyone could call it directly, no login required. clear-logs/send-test/
// enqueue were already admin-gated; this suite locks in that /stats now
// requires the same requireAdminRole check, and that the other three still
// do, against a mocked Supabase auth/profiles lookup (mirrors
// tests/integration/api/sponsors-admin-api.test.ts).
import request from 'supertest';

const ORIGINAL_ENV = { ...process.env };

describe('Email admin endpoints (backend/routes/email.js)', () => {
  let app: any;

  beforeAll(async () => {
    process.env.SUPABASE_URL = 'https://real-test-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'real-test-service-role-key';
    delete process.env.SENDGRID_API_KEY;
    delete process.env.SMTP_USERNAME;
    delete process.env.SMTP_PASSWORD;
    delete process.env.ACTIVE_EMAIL_PROVIDER;

    jest.resetModules();
    jest.doMock('../../../backend/shared.js', () => ({
      ...jest.requireActual('../../../backend/shared.js'),
      supabase: {
        auth: {
          getUser: jest.fn().mockImplementation(async (token: string) => {
            if (token === 'admin-token') {
              return { data: { user: { id: 'admin-1', email: 'admin@smme411.biz' } }, error: null };
            }
            if (token === 'trader-token') {
              return { data: { user: { id: 'trader-1', email: 'trader@example.co.za' } }, error: null };
            }
            return { data: { user: null }, error: { message: 'invalid token' } };
          })
        },
        from: jest.fn().mockImplementation((tableName: string) => {
          if (tableName === 'profiles') {
            return {
              select: () => ({
                eq: (_field: string, value: string) => ({
                  maybeSingle: async () => ({
                    data: value === 'admin-1' ? { role: 'admin' } : { role: 'business_owner' },
                    error: null
                  })
                })
              })
            };
          }
          return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
        })
      }
    }));

    const serverModule = require('../../../backend/server.js');
    app = serverModule.app;
  });

  afterAll(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.dontMock('../../../backend/shared.js');
  });

  test('GET /stats rejects an unauthenticated request', async () => {
    await request(app).get('/api/email/stats').expect(401);
  });

  test('GET /stats rejects a signed-in non-admin', async () => {
    await request(app).get('/api/email/stats').set('Authorization', 'Bearer trader-token').expect(403);
  });

  test('GET /stats succeeds for a real admin and never leaks logs to anyone else', async () => {
    const res = await request(app).get('/api/email/stats').set('Authorization', 'Bearer admin-token').expect(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.stats.logs)).toBe(true);
  });

  test('POST /send-test rejects an unauthenticated request', async () => {
    await request(app)
      .post('/api/email/send-test')
      .send({ to: 'x@example.com', subject: 'hi', templateName: 'otpVerification' })
      .expect(401);
  });

  test('POST /send-test rejects a signed-in non-admin', async () => {
    await request(app)
      .post('/api/email/send-test')
      .set('Authorization', 'Bearer trader-token')
      .send({ to: 'x@example.com', subject: 'hi', templateName: 'otpVerification' })
      .expect(403);
  });

  test('POST /send-test simulates (no real provider configured) for a real admin', async () => {
    const res = await request(app)
      .post('/api/email/send-test')
      .set('Authorization', 'Bearer admin-token')
      .send({ to: 'x@example.com', subject: 'hi', templateName: 'otpVerification' })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.simulated).toBe(true);
  });

  test('POST /enqueue rejects an unauthenticated request', async () => {
    await request(app)
      .post('/api/email/enqueue')
      .send({ to: 'x@example.com', subject: 'hi', templateName: 'otpVerification' })
      .expect(401);
  });

  test('POST /clear-logs rejects an unauthenticated request', async () => {
    await request(app).post('/api/email/clear-logs').expect(401);
  });

  test('POST /clear-logs succeeds for a real admin', async () => {
    await request(app).post('/api/email/clear-logs').set('Authorization', 'Bearer admin-token').expect(200);
  });

  test('GET /preview-template stays public (static sample HTML, no real data)', async () => {
    const res = await request(app).get('/api/email/preview-template/otpVerification').expect(200);
    expect(res.text).toContain('Verify Your Account');
  });

  // GET /api/email itself (no further path) does NOT resolve inside
  // emailRoutes (no route matches the empty remainder) -- it falls
  // through to backend/routes/health.js's GET /email handler, which is
  // mounted bare under /api. That's the real email health-check path
  // docs/email_plan.md's monitoring section documents; a few earlier
  // frontend callers assumed /api/health/email instead, which 404s.
  test('GET /api/email (health check) is public and reports both flat and nested usage', async () => {
    const res = await request(app).get('/api/email').expect(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.provider).toBe('GoDaddy Pro Plus');
    expect(typeof res.body.dailyUsed).toBe('number');
    expect(res.body.daily).toEqual({ used: res.body.dailyUsed, limit: res.body.dailyLimit, remaining: res.body.remaining });
    expect(res.body.hourly).toEqual({ used: res.body.hourlyUsed, limit: res.body.hourlyLimit, remaining: res.body.hourlyLimit - res.body.hourlyUsed });
  });
});
