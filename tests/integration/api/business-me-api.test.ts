/** @jest-environment node */
// tests/integration/api/business-me-api.test.ts
//
// GET /api/business/me -- added so standalone frontend routes outside
// HomePortal's prop-drilled businessInfo (LegalHub's POPIA/data-subject-
// rights tabs) have a real way to resolve "my own business id" instead of
// hardcoding a demo id like 'b-gugulethu-trader' for every signed-in user.
import request from 'supertest';

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    }
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockImplementation(async (userId: string) => {
    if (userId !== 'trader-user-1') throw new Error('unexpected user id');
    return { id: 'biz-me-test-1', name: 'Test Trader Biz' };
  })
}));

import { app } from '../../../backend/server.js';

describe('GET /api/business/me', () => {
  test('rejects an unauthenticated request', async () => {
    await request(app).get('/api/business/me').expect(401);
  });

  test('resolves the signed-in caller\'s own business id server-side, never a client-supplied one', async () => {
    const res = await request(app)
      .get('/api/business/me')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.id).toBe('biz-me-test-1');
    expect(res.body.name).toBe('Test Trader Biz');
  });

  test('a literal "/me" request is never swallowed by the /:id param route below it', async () => {
    const res = await request(app)
      .get('/api/business/me')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    // The /:id route's shape (success + business) is distinct from /me's
    // (success + id + name) -- confirms the right handler matched.
    expect(res.body.business).toBeUndefined();
  });
});
