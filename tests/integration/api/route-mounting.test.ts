/** @jest-environment node */
// tests/integration/api/route-mounting.test.ts
//
// backend/server.js mounts several sub-routers at bare /api/<path> URLs
// in addition to their own dedicated /api/<router-name>/<path> prefix,
// because real callers (frontend fetches, documented public API
// contracts, external webhook configs like Ozow's) still use the bare
// form. This used to work by mounting the whole combined trustRoutes
// (and a redundant second verificationRoutes) at bare /api and relying
// on Express falling through unmatched prefixed mounts to find them --
// invisible without tracing router composition across 3 files, and
// exactly the kind of thing a future "simplify this" refactor could
// silently break. This pins down every bare path confirmed (via
// docs/api.md, DeveloperDocsPage.tsx, and real frontend callers) to be
// load-bearing, plus the one path (/api/register) that a stray
// catch-all route used to shadow.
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
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        // A plain trader, not an agent/admin -- if business.js's
        // requireFieldAgentRole-gated /register were still reached (the
        // old shadowing bug), this role would make it 403.
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'trader' }, error: null }) }) }) };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import request from 'supertest';
import { app } from '../../../backend/server.js';

const TRADER_AUTH = { Authorization: 'Bearer valid_trader_token' };

describe('bare /api/<path> mounts (backend/server.js)', () => {
  test.each([
    ['get', '/api/verification/logs'],
    ['post', '/api/financial/recommendations/dismiss'],
    ['post', '/api/financial/recommendations/complete'],
    ['post', '/api/payments/ozow/notify'],
    ['post', '/api/verify'],
    ['post', '/api/verify/manual'],
    ['post', '/api/verify/smile-identity'],
  ])('%s %s resolves to a real route, not a 404', async (method, path) => {
    const res = await (request(app) as any)[method as 'get' | 'post'](path).send({});
    expect(res.status).not.toBe(404);
  });

  test('/api/register reaches core-legacy.js\'s requireAuthenticatedUser handler, not business.js\'s field-agent-only one', async () => {
    // business.js's catch-all GET /:id and GET / used to be bare-mounted
    // too, which shadowed this path entirely (business.js's own
    // requireFieldAgentRole-gated POST /register always won on mount
    // order). A plain trader hits requireAuthenticatedUser (any signed-in
    // user) fine, then core-legacy.js's own "businessName/ownerName/phone
    // required" validation 400s on a body that only has `name` --
    // business.js's /register only requires `name` and would have
    // either 403'd (wrong role) or succeeded outright with a completely
    // different response shape if it were still the one reached.
    const res = await request(app)
      .post('/api/register')
      .set(TRADER_AUTH)
      .send({ name: 'Test Biz' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/missing required fields/i);
  });
});
