import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

// Command Centre routes are gated by backend/middleware/adminAuth.js, which
// verifies a Supabase JWT via supabase.auth.getUser() and then checks
// profiles.role === 'admin' using the same shared client. Mock both so the
// tests can exercise the real allow/deny logic without a live Supabase
// project, following the pattern already used in
// tests/security/webhook-security.test.ts.
const profileRoleByUserId: Record<string, string> = {
  'admin-user-1': 'admin',
  'trader-user-1': 'trader'
};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => ({
      select: () => ({
        eq: (_field: string, value: string) => ({
          maybeSingle: async () => {
            if (table !== 'profiles') return { data: null, error: null };
            const role = profileRoleByUserId[value];
            return { data: role ? { role } : null, error: null };
          }
        }),
        // backend/routes/automation.js's real GET /list queries
        // make_event_subscriptions with .select('*').order(...) -- no
        // rows configured for this test, same empty-table shape the real
        // backend/shared.js mock-DB fallback uses for an unseeded table.
        order: () => Promise.resolve({ data: [], error: null })
      })
    }))
  }
}));

import express from 'express';
import request from 'supertest';
import commandCentreRouter from '../../../backend/routes/command-centre.js';
import automationRouter from '../../../backend/routes/automation.js';

describe('Command Centre backend routes require a verified admin session', () => {
  let app: express.Express;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/command-centre', commandCentreRouter);
    app.use('/api/automation', automationRouter);
  });

  test('Rejects requests with no bearer token', async () => {
    const res = await request(app).get('/api/command-centre/health');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Rejects requests with an invalid/expired token', async () => {
    const res = await request(app)
      .get('/api/command-centre/health')
      .set('Authorization', 'Bearer garbage_token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Rejects a verified user whose profile role is not admin', async () => {
    const res = await request(app)
      .get('/api/command-centre/health')
      .set('Authorization', 'Bearer valid_trader_token');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('Allows a verified user whose profile role is admin', async () => {
    const res = await request(app)
      .get('/api/command-centre/health')
      .set('Authorization', 'Bearer valid_admin_token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.systemHealth.api.status).toBe('healthy');
  });

  test('Also gates mutating routes like agent toggle', async () => {
    const unauthorized = await request(app).post('/api/command-centre/agent/toggle').send({ id: 'bot-1' });
    expect(unauthorized.status).toBe(401);

    const authorized = await request(app)
      .post('/api/command-centre/agent/toggle')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ id: 'bot-1' });
    expect(authorized.status).toBe(200);
    expect(authorized.body.success).toBe(true);
  });

  test('Backend Automation Engine list endpoint rejects unauthenticated requests', async () => {
    const unauthorized = await request(app).get('/api/automation/list');
    expect(unauthorized.status).toBe(401);
  });

  test('Backend Automation Engine list endpoint responds for an admin session', async () => {
    const res = await request(app)
      .get('/api/automation/list')
      .set('Authorization', 'Bearer valid_admin_token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.subscriptions)).toBe(true);
  });

  test('Integrations status reflects real config presence rather than a hardcoded "connected" list', async () => {
    const originalToken = process.env.WHATSAPP_TOKEN;
    const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
    delete process.env.WHATSAPP_TOKEN;
    delete process.env.WHATSAPP_PHONE_ID;
    delete process.env.WHATCHIMP_API_KEY;
    delete process.env.WHATCHIMP_PHONE_NUMBER_ID;

    try {
      const res = await request(app)
        .get('/api/command-centre/integrations/status')
        .set('Authorization', 'Bearer valid_admin_token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.integrations)).toBe(true);

      const whatsapp = res.body.integrations.find((i: any) => i.id === 'whatsapp');
      expect(whatsapp.status).toBe('not_configured');

      const kazang = res.body.integrations.find((i: any) => i.id === 'kazang');
      expect(kazang.status).toBe('sandbox');

      const calendar = res.body.integrations.find((i: any) => i.id === 'calendar');
      expect(calendar.status).toBe('not_implemented');
    } finally {
      if (originalToken !== undefined) process.env.WHATSAPP_TOKEN = originalToken;
      if (originalPhoneId !== undefined) process.env.WHATSAPP_PHONE_ID = originalPhoneId;
    }
  });

  test('Integrations status endpoint requires an admin session', async () => {
    const res = await request(app).get('/api/command-centre/integrations/status');
    expect(res.status).toBe(401);
  });
});
