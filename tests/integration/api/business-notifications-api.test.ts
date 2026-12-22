/** @jest-environment node */
// tests/integration/api/business-notifications-api.test.ts
//
// GET/PUT /api/business/notifications (backend/routes/business.js) are the
// real backend routes over the real `notifications` table
// (004_tenant_isolation.sql) -- the table's own RLS policy only ever
// matches a dead `app.current_tenant` session setting nothing in this app
// sets, so a browser client could never read a row from it directly. These
// routes go through the service-role client instead, scoped to the
// caller's own business the same way GET/DELETE /ledger already are.
import request from 'supertest';

const notificationRows: Record<string, any> = {};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'notif-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'notifications') {
        return {
          select: () => ({
            eq: (_col: string, businessId: string) => ({
              order: () => ({
                limit: async () => ({
                  data: Object.values(notificationRows)
                    .filter((r: any) => r.business_id === businessId)
                    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at)),
                  error: null
                })
              })
            })
          }),
          update: (patch: any) => ({
            eq: (_col1: string, id: string) => ({
              eq: (_col2: string, businessId: string) => {
                const row = notificationRows[id];
                if (row && row.business_id === businessId) Object.assign(row, patch);
                return { then: (resolve: any) => resolve({ data: null, error: null }) };
              }
            })
          })
        };
      }
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
        insert: async () => ({ data: null, error: null })
      };
    })
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockImplementation(async (userId: string) => {
    if (userId !== 'notif-test-user-1') throw new Error('unexpected user id');
    return { id: 'biz-notif-test-1', name: 'Notification Test Biz' };
  })
}));

import { app } from '../../../backend/server.js';

describe('GET /api/business/notifications', () => {
  beforeEach(() => {
    for (const key of Object.keys(notificationRows)) delete notificationRows[key];
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).get('/api/business/notifications').expect(401);
  });

  test('returns only the caller\'s own business notifications', async () => {
    notificationRows['n-1'] = { id: 'n-1', business_id: 'biz-notif-test-1', type: 'certificate_expiry', message: 'Expires in 7 days', read: false, created_at: '2026-12-01T00:00:00.000Z' };
    notificationRows['n-2'] = { id: 'n-2', business_id: 'some-other-business', type: 'certificate_expiry', message: 'Not yours', read: false, created_at: '2026-12-01T00:00:00.000Z' };

    const res = await request(app)
      .get('/api/business/notifications')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.notifications).toHaveLength(1);
    expect(res.body.notifications[0].id).toBe('n-1');
  });
});

describe('PUT /api/business/notifications/:id/read', () => {
  beforeEach(() => {
    for (const key of Object.keys(notificationRows)) delete notificationRows[key];
  });

  test('marks the caller\'s own notification read', async () => {
    notificationRows['n-3'] = { id: 'n-3', business_id: 'biz-notif-test-1', type: 'certificate_expiry', message: 'Expires soon', read: false, created_at: '2026-12-01T00:00:00.000Z' };

    await request(app)
      .put('/api/business/notifications/n-3/read')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    expect(notificationRows['n-3'].read).toBe(true);
  });

  test('cannot mark another business\'s notification read', async () => {
    notificationRows['n-4'] = { id: 'n-4', business_id: 'some-other-business', type: 'certificate_expiry', message: 'Not yours', read: false, created_at: '2026-12-01T00:00:00.000Z' };

    await request(app)
      .put('/api/business/notifications/n-4/read')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    expect(notificationRows['n-4'].read).toBe(false);
  });
});
