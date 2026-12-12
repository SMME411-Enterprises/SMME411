/** @jest-environment node */
// tests/integration/api/smmes-api.test.ts
//
// backend/routes/smmes.js's GET / and POST / used to have no authentication
// at all -- any caller could bulk-read every business's name, owner name,
// email, phone and compliance booleans, or write a self-reported compliance
// record straight into the real `businesses` table. This file has no
// legitimate frontend caller and no self-service ownership model (unlike
// business.js's real registration flow), so both routes are now
// requireAdminRole-gated, matching the pre-existing PATCH /:id/compliance.
// Mirrors tests/integration/api/email-admin-api.test.ts's mocked
// Supabase auth/profiles lookup; supabase.from('businesses') is made to
// error so each route falls through to the real in-memory sqlite.js store.
import request from 'supertest';

const ORIGINAL_ENV = { ...process.env };

describe('SMME admin endpoints (backend/routes/smmes.js)', () => {
  let app: any;

  beforeAll(async () => {
    process.env.SUPABASE_URL = 'https://real-test-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'real-test-service-role-key';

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
          if (tableName === 'businesses') {
            // Force the fallback-to-sqlite path on both routes.
            return {
              select: () => ({ order: async () => ({ data: null, error: { message: 'not configured' } }) }),
              insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { message: 'not configured' } }) }) })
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

  test('GET / rejects an unauthenticated request', async () => {
    await request(app).get('/api/smmes').expect(401);
  });

  test('GET / rejects a signed-in non-admin', async () => {
    await request(app).get('/api/smmes').set('Authorization', 'Bearer trader-token').expect(403);
  });

  test('GET / succeeds for a real admin', async () => {
    const res = await request(app).get('/api/smmes').set('Authorization', 'Bearer admin-token').expect(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.smmes)).toBe(true);
  });

  test('POST / rejects an unauthenticated request', async () => {
    await request(app)
      .post('/api/smmes')
      .send({ businessName: 'Test Biz', ownerName: 'Test Owner', email: 'owner@example.co.za' })
      .expect(401);
  });

  test('POST / rejects a signed-in non-admin', async () => {
    await request(app)
      .post('/api/smmes')
      .set('Authorization', 'Bearer trader-token')
      .send({ businessName: 'Test Biz', ownerName: 'Test Owner', email: 'owner@example.co.za' })
      .expect(403);
  });

  test('POST / succeeds for a real admin', async () => {
    const res = await request(app)
      .post('/api/smmes')
      .set('Authorization', 'Bearer admin-token')
      .send({ businessName: 'Test Biz', ownerName: 'Test Owner', email: 'owner@example.co.za' })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.smme.businessName).toBe('Test Biz');
  });

  test('PATCH /:id/compliance still rejects an unauthenticated request', async () => {
    await request(app).patch('/api/smmes/nonexistent/compliance').send({ sarsActive: true }).expect(401);
  });
});
