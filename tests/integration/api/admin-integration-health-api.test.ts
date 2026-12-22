/** @jest-environment node */
// tests/integration/api/admin-integration-health-api.test.ts
//
// backend/routes/admin/integration-health.js -- the real circuit-breaker
// panel backend, replacing the previous pure-demo CircuitBreakerManager.ts
// data. Checks the admin-auth gate, that real recorded health (src/lib/
// resilience/integrationHealth.ts) comes back as-is, and that the DLQ
// list/replay endpoints read and mutate a real whatsapp_delivery_queue
// row rather than sample data.
import request from 'supertest';

const mockDeliveryQueueRows: any[] = [];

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
            eq: () => ({
              maybeSingle: async () => ({ data: { role: 'admin' }, error: null })
            })
          })
        };
      }
      if (tableName === 'whatsapp_delivery_queue') {
        const chain: any = {
          select: () => chain,
          order: () => chain,
          limit: () => Promise.resolve({ data: [...mockDeliveryQueueRows], error: null }),
          eq: (_col: string, id: string) => ({
            maybeSingle: async () => ({ data: mockDeliveryQueueRows.find((r) => r.id === id) || null, error: null })
          }),
          update: (patch: any) => ({
            eq: (_col: string, id: string) => {
              const row = mockDeliveryQueueRows.find((r) => r.id === id);
              if (row) Object.assign(row, patch);
              return Promise.resolve({ error: null });
            }
          })
        };
        return chain;
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import { app } from '../../../backend/server.js';
import { integrationHealth } from '../../../src/lib/resilience/integrationHealth';

const AUTH = { Authorization: 'Bearer valid_admin_token' };

describe('GET /api/admin/integration-health (admin auth only)', () => {
  beforeEach(() => {
    mockDeliveryQueueRows.length = 0;
  });

  test('rejects unauthenticated requests', async () => {
    await request(app).get('/api/admin/integration-health').expect(401);
  });

  test('returns real recorded health for every tracked integration, not fake uptime numbers', async () => {
    integrationHealth.recordSuccess('kazang', 120);
    integrationHealth.recordFailure('whatsapp_meta', new Error('WhatsApp Business API rejected the message'));

    const res = await request(app).get('/api/admin/integration-health').set(AUTH).expect(200);
    expect(res.body.success).toBe(true);
    const kazang = res.body.integrations.find((i: any) => i.key === 'kazang');
    expect(kazang.state).toBe('healthy');
    expect(kazang.successCount).toBeGreaterThanOrEqual(1);
    expect(kazang.avgLatencyMs).toBe(120);

    const meta = res.body.integrations.find((i: any) => i.key === 'whatsapp_meta');
    expect(meta.failureCount).toBeGreaterThanOrEqual(1);
    expect(meta.lastErrorMessage).toContain('rejected the message');

    // CIPC/SARS have no live registry connection anywhere in this codebase
    // (format validation only) -- must read as not_configured, never a
    // fabricated uptime percentage.
    const cipc = res.body.integrations.find((i: any) => i.key === 'cipc_registry');
    expect(cipc.state).toBe('not_configured');
  });

  test('reflects a sustained failure streak as "down", not just "degraded"', async () => {
    integrationHealth.recordFailure('gemini_ai', new Error('timeout'));
    integrationHealth.recordFailure('gemini_ai', new Error('timeout'));
    integrationHealth.recordFailure('gemini_ai', new Error('timeout'));

    const res = await request(app).get('/api/admin/integration-health').set(AUTH).expect(200);
    const gemini = res.body.integrations.find((i: any) => i.key === 'gemini_ai');
    expect(gemini.state).toBe('down');
    expect(gemini.consecutiveFailures).toBe(3);
  });
});

describe('GET /api/admin/integration-health/dlq (real whatsapp_delivery_queue rows)', () => {
  beforeEach(() => {
    mockDeliveryQueueRows.length = 0;
  });

  test('rejects unauthenticated requests', async () => {
    await request(app).get('/api/admin/integration-health/dlq').expect(401);
  });

  test('lists real queued/failed/completed rows, newest first query', async () => {
    mockDeliveryQueueRows.push(
      { id: 'row-1', provider: 'meta', phone: '+27821111111', message_text: 'hi', status: 'pending', attempts: 1, max_attempts: 5, last_error: 'timeout', created_at: new Date().toISOString() }
    );
    const res = await request(app).get('/api/admin/integration-health/dlq').set(AUTH).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].phone).toBe('+27821111111');
  });
});

describe('POST /api/admin/integration-health/dlq/:id/replay', () => {
  beforeEach(() => {
    mockDeliveryQueueRows.length = 0;
  });

  test('rejects unauthenticated requests', async () => {
    await request(app).post('/api/admin/integration-health/dlq/row-1/replay').expect(401);
  });

  test('returns 404 for a non-existent queue item', async () => {
    await request(app).post('/api/admin/integration-health/dlq/does-not-exist/replay').set(AUTH).expect(404);
  });

  test('refuses to replay a row that is not pending', async () => {
    mockDeliveryQueueRows.push({ id: 'row-done', provider: 'meta', phone: '+27821111111', message_text: 'hi', status: 'completed', attempts: 1, max_attempts: 5 });
    await request(app).post('/api/admin/integration-health/dlq/row-done/replay').set(AUTH).expect(400);
  });

  test('actually resends via the real send function and marks the row completed on success', async () => {
    mockDeliveryQueueRows.push({ id: 'row-pending', provider: 'meta', phone: '+27821111111', message_text: 'Your funding decision: approved.', status: 'pending', attempts: 0, max_attempts: 5 });

    const originalToken = process.env.WHATSAPP_TOKEN;
    const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
    const originalFetch = global.fetch;
    process.env.WHATSAPP_TOKEN = 'test-meta-token';
    process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ messages: [{ id: 'wamid.replay' }] }) }) as any;

    try {
      const res = await request(app).post('/api/admin/integration-health/dlq/row-pending/replay').set(AUTH).expect(200);
      expect(res.body.success).toBe(true);
      expect(res.body.result.status).toBe('completed');
      expect(mockDeliveryQueueRows[0].status).toBe('completed');
    } finally {
      global.fetch = originalFetch;
      process.env.WHATSAPP_TOKEN = originalToken;
      process.env.WHATSAPP_PHONE_ID = originalPhoneId;
    }
  });
});
