/** @jest-environment node */
// tests/integration/api/launch-readiness-api.test.ts
//
// Verifies GET /api/command-centre/launch-readiness (backend/routes/
// command-centre.js -> src/lib/launch-readiness.ts) is admin-gated and
// returns a real, honestly-computed checklist -- not the old hardcoded
// "verified: true" for every performance/support item regardless of
// actual configuration.
import request from 'supertest';
import { app } from '../../../backend/server.js';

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
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

describe('Real launch-readiness checklist (backend/routes/command-centre.js GET /launch-readiness)', () => {
  test('rejects a non-admin request', async () => {
    await request(app).get('/api/command-centre/launch-readiness').expect(401);
  });

  test('returns an honest checklist for an admin', async () => {
    const res = await request(app)
      .get('/api/command-centre/launch-readiness')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    const { checklist } = res.body;
    expect(checklist).toHaveProperty('monitoring');
    expect(checklist).toHaveProperty('database');
    expect(checklist).toHaveProperty('security');
    expect(checklist).toHaveProperty('performance');
    expect(checklist).toHaveProperty('support');

    // Without any of the relevant env vars set, performance/support items
    // must honestly report unverified -- previously these were hardcoded
    // true regardless of configuration.
    const perfNames = ['Lighthouse score >90 on all pages', 'Database queries optimized'];
    for (const name of perfNames) {
      const item = checklist.performance.items.find((i: any) => i.name === name);
      expect(item.verified).toBe(false);
    }
    for (const item of checklist.support.items) {
      expect(item.verified).toBe(false);
    }
    expect(checklist.support.status).toBe('pending');
  });
});
