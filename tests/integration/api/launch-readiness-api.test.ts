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

// checkSupportQueue() in src/lib/launch-readiness.ts makes its own real
// Supabase call (independent of backend/shared.js's mocked client below,
// since it needs to run from a server-only lib with no backend/ import)
// to check whether whatsapp_handoff_tickets is reachable. Without this
// mock, that test environment would otherwise either need a real Supabase
// project or hang against the test env's placeholder-looking credentials
// until launch-readiness.ts's own 3s internal timeout -- mock it the same
// way the rest of this suite avoids hitting real external services.
jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        limit: async () => ({ data: null, error: { message: 'mocked: no real Supabase project in tests' } }),
      }),
    }),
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

    // Without any of the relevant env vars set, performance items must
    // honestly report unverified -- previously these were hardcoded true
    // regardless of configuration.
    const perfNames = ['Lighthouse scores meet the CI floor on all checked pages', 'Database queries optimized'];
    for (const name of perfNames) {
      const item = checklist.performance.items.find((i: any) => i.name === name);
      expect(item.verified).toBe(false);
    }

    // Support queue depends on a real reachable Supabase project (mocked
    // to fail above), so it's honestly unverified here. Onboarding docs,
    // the dispute process, and the knowledge base now have real checks
    // (see src/lib/launch-readiness.ts) that read real files off disk --
    // all three correctly report verified, so this test asserts that
    // rather than insisting on a blanket false that would no longer be true.
    const stillUnverified = ['Technical support queue set up'];
    for (const name of stillUnverified) {
      const item = checklist.support.items.find((i: any) => i.name === name);
      expect(item.verified).toBe(false);
    }
    const nowVerified = ['Onboarding documentation published', 'Verification dispute process defined', 'Knowledge base articles published'];
    for (const name of nowVerified) {
      const item = checklist.support.items.find((i: any) => i.name === name);
      expect(item.verified).toBe(true);
    }
    expect(checklist.support.status).toBe('pending');
  });
});
