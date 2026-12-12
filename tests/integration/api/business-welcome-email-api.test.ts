/** @jest-environment node */
// tests/integration/api/business-welcome-email-api.test.ts
//
// backend/routes/business.js's POST /welcome-email is the self-service
// trader sign-up counterpart to POST /register's welcome email -- called
// from src/lib/AuthContext.tsx's onAuthStateChange listener on every real
// SIGNED_IN event. profiles.welcome_email_sent_at makes every call after
// the first a no-op; this suite locks in auth gating, the first-send path,
// the already-sent no-op, and the non-trader no-op.
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { emailQueue } from '../../../backend/config/email.js';

type ProfileRow = {
  role: string;
  full_name: string | null;
  business_name: string | null;
  welcome_email_sent_at: string | null;
};

const profiles: Record<string, ProfileRow> = {
  'new-trader-1': { role: 'trader', full_name: 'Thandi Nkosi', business_name: 'Thandi Hair Studio', welcome_email_sent_at: null },
  'welcomed-trader-1': { role: 'trader', full_name: 'Sipho Dlamini', business_name: null, welcome_email_sent_at: '2026-01-01T00:00:00.000Z' },
  'admin-user-1': { role: 'admin', full_name: 'Admin', business_name: null, welcome_email_sent_at: null }
};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        const map: Record<string, { id: string; email: string }> = {
          new_trader_token: { id: 'new-trader-1', email: 'thandi@realdomain.co.za' },
          welcomed_trader_token: { id: 'welcomed-trader-1', email: 'sipho@realdomain.co.za' },
          admin_token: { id: 'admin-user-1', email: 'admin@smme411.co.za' }
        };
        const user = map[token];
        if (!user) return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
        return { data: { user }, error: null };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: (_cols: string) => ({
            eq: (_field: string, value: string) => ({
              maybeSingle: async () => ({ data: profiles[value] ? { ...profiles[value] } : null, error: null })
            })
          }),
          update: (patch: Partial<ProfileRow>) => ({
            eq: (_field: string, value: string) => ({
              is: (_field2: string, _nullValue: null) => ({
                select: async (_cols2: string) => {
                  const row = profiles[value];
                  if (!row || row.welcome_email_sent_at) {
                    return { data: [], error: null };
                  }
                  row.welcome_email_sent_at = patch.welcome_email_sent_at as string;
                  return { data: [{ id: value }], error: null };
                }
              })
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

describe('Self-service trader welcome email (backend/routes/business.js POST /welcome-email)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).post('/api/business/welcome-email').expect(401);
  });

  test('queues welcomeBusiness for a brand-new trader and claims welcome_email_sent_at', async () => {
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

    const res = await request(app)
      .post('/api/business/welcome-email')
      .set('Authorization', 'Bearer new_trader_token')
      .expect(200);

    expect(res.body).toEqual({ success: true, sent: true });
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.to).toBe('thandi@realdomain.co.za');
    expect(queued.html).toContain('Thandi Hair Studio');
    expect(profiles['new-trader-1'].welcome_email_sent_at).toBeTruthy();
  });

  test('is a no-op for a trader whose welcome email already went out', async () => {
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

    const res = await request(app)
      .post('/api/business/welcome-email')
      .set('Authorization', 'Bearer welcomed_trader_token')
      .expect(200);

    expect(res.body).toEqual({ success: true, sent: false, reason: 'already sent' });
    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('is a no-op for a non-trader role (e.g. an account later promoted to admin)', async () => {
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

    const res = await request(app)
      .post('/api/business/welcome-email')
      .set('Authorization', 'Bearer admin_token')
      .expect(200);

    expect(res.body).toEqual({ success: true, sent: false, reason: 'not a trader account' });
    expect(enqueueSpy).not.toHaveBeenCalled();
  });
});
