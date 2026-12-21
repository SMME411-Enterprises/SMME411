/** @jest-environment node */
// tests/integration/api/agents-daily-operations-api.test.ts
//
// Verifies POST /api/agents/daily-operations (backend/routes/agents.js ->
// AgentOrchestrator.runDailyOperations() -> MorningOperations/
// AfternoonOperations) no longer returns the fabricated constants it used
// to (revenue: 12500, newUsers/registrations: 42, growth: 18.4,
// activeUsers: 480, a fake "2 CIPC verification API timeouts" incident,
// sales-outreach call counts that were never real) -- it now reflects
// real (here: empty) table state honestly.
import request from 'supertest';
import { app } from '../../../backend/server.js';

function makeChain() {
  const chain: any = {
    select: () => chain,
    eq: () => chain,
    gte: () => chain,
    in: () => chain,
    order: () => chain,
    limit: () => Promise.resolve({ data: [], error: null }),
    insert: () => Promise.resolve({ data: null, error: null }),
    then: (resolve: any) => resolve({ data: [], error: null, count: 0 }),
  };
  return chain;
}

jest.mock('../../../src/lib/supabase/serverClient.ts', () => ({
  createServerSupabaseClient: () => ({
    from: jest.fn(() => makeChain()),
  }),
}));

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: value === 'admin-user-1' ? { role: 'admin' } : null, error: null })
            })
          })
        };
      }
      return makeChain();
    })
  }
}));

describe('Real daily-operations report (backend/routes/agents.js POST /daily-operations)', () => {
  test('rejects a non-admin request', async () => {
    await request(app).post('/api/agents/daily-operations').expect(401);
  });

  test('returns an honest (non-fabricated) report for an admin', async () => {
    const res = await request(app)
      .post('/api/agents/daily-operations')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({})
      .expect(200);

    expect(res.body.success).toBe(true);
    // Previously these were hardcoded fabricated constants regardless of
    // real platform state -- with an empty mocked DB they must now be 0,
    // not the old fixed numbers.
    expect(res.body.revenue).toBe(0);
    expect(res.body.registrations).toBe(0);
    expect(res.body.activeUsers).toBe(0);
    expect(res.body.verifications).toBe(0);
    expect(res.body.certificates).toBe(0);
    // The fabricated incident no longer appears.
    expect(res.body.issues).toEqual([]);
  });
});

describe('Real weekly-operations report (backend/routes/agents.js POST /weekly-operations)', () => {
  // WeeklyOperations previously sat instantiated but never called anywhere
  // -- every one of its metrics was a hardcoded literal (a fake R78,500
  // weekly revenue, a fake "100% ISO 27001 compliance audit passed" claim).
  // This just verifies the route is real, admin-gated, and returns
  // today's themed report shape rather than throwing or 404ing.
  test('rejects a non-admin request', async () => {
    await request(app).post('/api/agents/weekly-operations').expect(401);
  });

  test('returns a real themed weekly report for an admin', async () => {
    const res = await request(app)
      .post('/api/agents/weekly-operations')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({})
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']).toContain(res.body.day);
    expect(res.body.report).toBeDefined();
  });
});

describe('Real agent operations log (backend/routes/agents.js GET /operations-log)', () => {
  test('rejects a non-admin request', async () => {
    await request(app).get('/api/agents/operations-log').expect(401);
  });

  test('returns the (empty, mocked) real log for an admin', async () => {
    const res = await request(app)
      .get('/api/agents/operations-log')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.log)).toBe(true);
  });
});
