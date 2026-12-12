/** @jest-environment node */
// tests/integration/api/sponsors-admin-api.test.ts
//
// backend/routes/sponsors.js's admin review endpoints (GET
// /admin/listings, POST /admin/listings/:id/set-status) are the missing
// piece from onboarding/pipeline audit item #12: until now, nothing
// could ever list unpaid/stuck sponsor listings or pull a live one down
// outside the Payfast webhook itself. These are admin-gated by
// requireAdminRole, same as every other admin-only backend surface.
import request from 'supertest';

const ORIGINAL_ENV = { ...process.env };

describe('Sponsor admin review endpoints (backend/routes/sponsors.js)', () => {
  let app: any;
  let sponsorTable: Map<string, any>;

  function fakeSponsorQuery() {
    const rows = () => Array.from(sponsorTable.values());
    const query: any = {
      __filter: null as null | { field: string; value: any },
      select: () => query,
      eq: (field: string, value: any) => {
        query.__filter = { field, value };
        return query;
      },
      order: () => query,
      update: (payload: any) => {
        query.__updatePayload = payload;
        return query;
      },
      maybeSingle: async () => {
        if (query.__updatePayload && query.__filter) {
          const row = sponsorTable.get(query.__filter.value);
          if (!row) return { data: null, error: null };
          Object.assign(row, query.__updatePayload);
          return { data: row, error: null };
        }
        const list = query.__filter ? rows().filter((r) => r[query.__filter.field] === query.__filter.value) : rows();
        return { data: list[0] || null, error: null };
      },
      then: (resolve: any) => {
        const list = query.__filter ? rows().filter((r) => r[query.__filter.field] === query.__filter.value) : rows();
        return resolve({ data: list, error: null });
      }
    };
    return query;
  }

  beforeAll(async () => {
    process.env.SUPABASE_URL = 'https://real-test-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'real-test-service-role-key';

    sponsorTable = new Map();

    jest.resetModules();
    jest.doMock('../../../backend/shared.js', () => ({
      ...jest.requireActual('../../../backend/shared.js'),
      supabase: {
        auth: {
          getUser: jest.fn().mockImplementation(async (token: string) => {
            if (token === 'admin-token') {
              return { data: { user: { id: 'admin-1', email: 'admin@smme411.biz' } }, error: null };
            }
            return { data: { user: null }, error: { message: 'invalid token' } };
          })
        },
        from: jest.fn().mockImplementation((tableName: string) => {
          if (tableName === 'profiles') {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: { role: 'admin' }, error: null })
                })
              })
            };
          }
          if (tableName === 'sponsor_listings') {
            return fakeSponsorQuery();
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

  beforeEach(() => {
    sponsorTable.clear();
    sponsorTable.set('sp-pending-1', { id: 'sp-pending-1', name: 'Pending Trader', url: 'https://example.co.za', fee_paid: 299, duration_days: 30, payment_confirmed: false, created_at: new Date().toISOString() });
    sponsorTable.set('sp-live-1', { id: 'sp-live-1', name: 'Live Trader', url: 'https://example2.co.za', fee_paid: 799, duration_days: 90, payment_confirmed: true, created_at: new Date().toISOString() });
  });

  test('rejects an unauthenticated request to list sponsor listings', async () => {
    await request(app).get('/api/sponsor/admin/listings').expect(401);
  });

  test('rejects a non-admin bearer token', async () => {
    await request(app).get('/api/sponsor/admin/listings').set('Authorization', 'Bearer not-admin').expect(401);
  });

  test('an admin can list every sponsor listing, paid and unpaid alike', async () => {
    const res = await request(app).get('/api/sponsor/admin/listings').set('Authorization', 'Bearer admin-token').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.listings).toHaveLength(2);
    const pending = res.body.listings.find((l: any) => l.id === 'sp-pending-1');
    expect(pending.paymentConfirmed).toBe(false);
  });

  test('an admin can take a live listing down', async () => {
    await request(app)
      .post('/api/sponsor/admin/listings/sp-live-1/set-status')
      .set('Authorization', 'Bearer admin-token')
      .send({ confirmed: false })
      .expect(200);
    expect(sponsorTable.get('sp-live-1').payment_confirmed).toBe(false);
  });

  test('an admin can mark a pending listing as paid', async () => {
    await request(app)
      .post('/api/sponsor/admin/listings/sp-pending-1/set-status')
      .set('Authorization', 'Bearer admin-token')
      .send({ confirmed: true })
      .expect(200);
    expect(sponsorTable.get('sp-pending-1').payment_confirmed).toBe(true);
  });

  test('rejects a set-status call without a boolean confirmed field', async () => {
    await request(app)
      .post('/api/sponsor/admin/listings/sp-pending-1/set-status')
      .set('Authorization', 'Bearer admin-token')
      .send({})
      .expect(400);
  });

  test('a non-admin cannot take a listing down', async () => {
    await request(app)
      .post('/api/sponsor/admin/listings/sp-live-1/set-status')
      .set('Authorization', 'Bearer not-admin')
      .send({ confirmed: false })
      .expect(401);
    expect(sponsorTable.get('sp-live-1').payment_confirmed).toBe(true);
  });
});
