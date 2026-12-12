/** @jest-environment node */
// tests/integration/api/business-agent-register-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';
import { emailQueue } from '../../../backend/config/email.js';

const profiles: Record<string, { role: string }> = {
  'agent-user-1': { role: 'agent' },
  'admin-user-1': { role: 'admin' },
  'trader-user-1': { role: 'trader' }
};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        const map: Record<string, { id: string; email: string }> = {
          valid_agent_token: { id: 'agent-user-1', email: 'agent@smme411.co.za' },
          valid_admin_token: { id: 'admin-user-1', email: 'admin@smme411.co.za' },
          valid_trader_token: { id: 'trader-user-1', email: 'trader@smme411.co.za' }
        };
        const user = map[token];
        if (!user) return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
        return { data: { user }, error: null };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: profiles[value] || null, error: null })
            })
          })
        };
      }
      // businesses insert -- real backend write path, no-op success for this test
      return {
        insert: jest.fn().mockResolvedValue({ data: null, error: null })
      };
    })
  }
}));

describe('Real field-agent registration rail (backend/routes/business.js POST /register)', () => {
  test('rejects an unauthenticated request', async () => {
    await request(app)
      .post('/api/business/register')
      .send({ name: 'New Spaza' })
      .expect(401);
  });

  test('rejects a signed-in trader with no agent/admin role', async () => {
    await request(app)
      .post('/api/business/register')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ name: 'New Spaza' })
      .expect(403);
  });

  test('a real field agent can register a new business on behalf of someone else', async () => {
    const res = await request(app)
      .post('/api/business/register')
      .set('Authorization', 'Bearer valid_agent_token')
      .send({ name: 'Gugulethu Spaza', owner_name: 'Thabo Mokoena', phone: '+27821234567', province: 'Soweto' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.business.owner_name).toBe('Thabo Mokoena');
    expect(res.body.business.onboarded_by_agent_id).toBe('agent-user-1');
    // No fabricated default trust score/tier for a brand-new, unverified registration.
    expect(res.body.business.trust_score).toBe(0);
    expect(res.body.business.trust_level).toBe('UNRANKED');
  });

  test('an admin may also register a business (agent role is not required to be exclusive)', async () => {
    const res = await request(app)
      .post('/api/business/register')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ name: 'Admin Registered Biz' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.business.onboarded_by_agent_id).toBe('admin-user-1');
  });

  test('requires a business name', async () => {
    await request(app)
      .post('/api/business/register')
      .set('Authorization', 'Bearer valid_agent_token')
      .send({})
      .expect(400);
  });

  // welcomeBusiness (backend/config/email-templates.js) was built but never
  // called by a real trigger -- docs/email_plan.md Phase 5.1. This locks in
  // that POST /register is now that trigger, queued (not awaited) so a
  // slow/failed send can never affect this response.
  describe('welcome email trigger', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    test('queues a welcomeBusiness email when the agent captured a real email', async () => {
      const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

      await request(app)
        .post('/api/business/register')
        .set('Authorization', 'Bearer valid_agent_token')
        .send({ name: 'Khayelitsha Spaza', email: 'owner@realdomain.co.za' })
        .expect(200);

      expect(enqueueSpy).toHaveBeenCalledTimes(1);
      const queued = enqueueSpy.mock.calls[0][0] as any;
      expect(queued.to).toBe('owner@realdomain.co.za');
      expect(queued.html).toContain('Khayelitsha Spaza');
    });

    test('does not queue a welcome email when no email was captured', async () => {
      const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

      await request(app)
        .post('/api/business/register')
        .set('Authorization', 'Bearer valid_agent_token')
        .send({ name: 'No Email Spaza' })
        .expect(200);

      expect(enqueueSpy).not.toHaveBeenCalled();
    });

    test('does not queue a welcome email for the placeholder default address', async () => {
      const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'queue_test' } as any);

      await request(app)
        .post('/api/business/register')
        .set('Authorization', 'Bearer valid_agent_token')
        .send({ name: 'Placeholder Spaza', email: 'contact@smme.co.za' })
        .expect(200);

      expect(enqueueSpy).not.toHaveBeenCalled();
    });
  });
});
