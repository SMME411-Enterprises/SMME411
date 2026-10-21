/** @jest-environment node */
// tests/integration/api/awards-api.test.ts
//
// backend/routes/awards.js replaced src/lib/awards/{selection-process,
// prize-delivery,nomination-system}.ts's client-side-only, anon-key
// Supabase calls (which could never actually write -- a string category
// id into a UUID column, with RLS granting no write policy anyway) with
// real, admin-gated server-side judging. These tests cover: real category
// slug -> UUID lookup, self-nomination scoped to the caller's own
// business (never a client-supplied business id or trust score), and
// that winner-selection/prize-delivery are genuinely admin-gated.
import request from 'supertest';

const CATEGORY = { id: 'cat-uuid-1', slug: 'business-of-the-year', name: 'Business of the Year', prize: { value: 25000, description: 'R25,000 cash' } };
const OWN_BUSINESS = { id: 'biz-own-1', user_id: 'nominator-user-1', business_name: 'My Real Business', trust_score: 880, location: 'Gauteng', industry: 'Retail' };

// A chainable mock matching real @supabase-js builders: every filter/
// order method returns the same chain object (so .select().order().eq()
// in any order keeps chaining), and the chain itself is a thenable that
// resolves with whatever `result` was given, so a bare `await query` (no
// terminal .single()/.maybeSingle()) works exactly like the real client.
function chainableResult(result: { data: any; error: any }) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    order: jest.fn(() => chain),
    in: jest.fn(() => chain),
    maybeSingle: jest.fn(async () => result),
    single: jest.fn(async () => result),
    then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_user_token') {
          return { data: { user: { id: 'nominator-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn((field: string, value: string) => ({
            maybeSingle: async () => ({ data: value === 'admin-user-1' ? { role: 'admin' } : null, error: null })
          }))
        };
      }
      if (table === 'award_categories') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: CATEGORY, error: null })
        };
      }
      if (table === 'businesses') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: OWN_BUSINESS, error: null })
        };
      }
      if (table === 'award_nominations') {
        return {
          select: jest.fn(() => chainableResult({
            data: [
              { id: 'nom-1', business_id: OWN_BUSINESS.id, category_id: CATEGORY.id, nomination_type: 'self', reason: 'A genuinely long, detailed nomination reason exceeding thirty characters.', status: 'pending', businesses: { trust_score: 880 } }
            ],
            error: null
          })),
          insert: jest.fn().mockImplementation((payload: any) => chainableResult({ data: { id: 'nom-new-1', ...payload }, error: null })),
          update: jest.fn().mockImplementation(() => ({ eq: jest.fn().mockResolvedValue({ error: null }) }))
        };
      }
      if (table === 'award_winners') {
        return {
          select: jest.fn(() => chainableResult({ data: [], error: null })),
          insert: jest.fn().mockImplementation((payload: any) => chainableResult({ data: { id: 'win-new-1', ...payload }, error: null }))
        };
      }
      if (table === 'prize_deliveries') {
        return {
          select: jest.fn(() => chainableResult({ data: [], error: null })),
          insert: jest.fn().mockImplementation((payload: any) => chainableResult({ data: { id: 'del-new-1', ...payload }, error: null }))
        };
      }
      return chainableResult({ data: null, error: null });
    })
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue(OWN_BUSINESS)
}));

import { app } from '../../../backend/server.js';

describe('Real awards backend (backend/routes/awards.js)', () => {
  test('GET /api/awards/winners is public and needs no auth', async () => {
    const res = await request(app).get('/api/awards/winners?categoryId=business-of-the-year').expect(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.winners)).toBe(true);
  });

  test('POST /api/awards/nominations requires authentication', async () => {
    await request(app)
      .post('/api/awards/nominations')
      .send({ categoryId: 'business-of-the-year', nominationType: 'self', reason: 'Great business' })
      .expect(401);
  });

  test('self-nomination is scoped to the caller\'s own real business, never a client-supplied id', async () => {
    const res = await request(app)
      .post('/api/awards/nominations')
      .set('Authorization', 'Bearer valid_user_token')
      .send({ categoryId: 'business-of-the-year', nominationType: 'self', reason: 'A detailed real nomination reason.' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.nomination.business_id).toBe(OWN_BUSINESS.id);
    // The real, server-looked-up trust score is used -- never a value the
    // client could have supplied.
    expect(res.body.nomination.nomination_data.realTrustScore).toBe(880);
  });

  test('select-winners rejects a non-admin', async () => {
    await request(app)
      .post('/api/awards/categories/business-of-the-year/select-winners')
      .set('Authorization', 'Bearer valid_user_token')
      .expect(403);
  });

  test('select-winners succeeds for an admin and scores by the real trust_score', async () => {
    const res = await request(app)
      .post('/api/awards/categories/business-of-the-year/select-winners')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.winners).toHaveLength(1);
    expect(res.body.winners[0].business_id).toBe(OWN_BUSINESS.id);
    // (880/1000)*70 + 15 (reason > 30 chars) = 61.6 + 15 = 76.6
    expect(res.body.winners[0].score).toBeCloseTo(76.6, 1);
  });

  test('deliver-prize rejects a non-admin', async () => {
    await request(app)
      .post('/api/awards/winners/win-1/deliver-prize')
      .set('Authorization', 'Bearer valid_user_token')
      .expect(403);
  });
});
