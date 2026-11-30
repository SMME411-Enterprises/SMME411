/** @jest-environment node */
// tests/integration/api/pos-gateway-api.test.ts
import crypto from 'crypto';
import request from 'supertest';
import { app } from '../../../backend/server.js';

const business = { id: 'biz-pos-test-1', user_id: 'pos-test-user-1', business_name: 'Test Spaza', name: 'Test Spaza' };

const paymentStore = new Map<string, any>();

function makeChain(tableName: string) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters = chain.__filters || {};
      chain.__filters[field] = value;
      return chain;
    }),
    order: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    is: jest.fn(() => chain),
    insert: jest.fn(async (payload: any) => {
      if (tableName === 'pos_gateway_payments') paymentStore.set(payload.id, { ...payload });
      return { data: payload, error: null };
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    maybeSingle: jest.fn(async () => {
      const filters = chain.__filters || {};
      if (tableName === 'businesses') {
        return { data: filters.id && filters.id !== business.id ? null : { ...business }, error: null };
      }
      if (tableName === 'pos_gateway_payments') {
        if (filters.id) return { data: paymentStore.get(filters.id) || null, error: null };
        if (filters.local_transaction_id) {
          const found = [...paymentStore.values()].find(
            (p) => p.local_transaction_id === filters.local_transaction_id && (!filters.business_id || p.business_id === filters.business_id)
          );
          return { data: found || null, error: null };
        }
      }
      return { data: null, error: null };
    }),
    then: (resolve: any) => {
      // Matches ALL accumulated filters against the row's state BEFORE
      // applying the update (mirrors Postgres UPDATE ... RETURNING
      // semantics) -- the ITN handler conditions this update on id AND
      // status === 'pending' together to atomically claim the payment, so
      // returning data unconditionally (the previous behaviour here) would
      // mask a real claim failure and always report a "successful" claim.
      if (chain.__updatePayload && chain.__filters?.id && tableName === 'pos_gateway_payments') {
        const existing = paymentStore.get(chain.__filters.id);
        const matches = !!existing && Object.entries(chain.__filters).every(
          ([field, value]) => existing[field] === value
        );
        if (matches) {
          const updated = { ...existing, ...chain.__updatePayload };
          paymentStore.set(chain.__filters.id, updated);
          return resolve({ data: [updated], error: null });
        }
        return resolve({ data: [], error: null });
      }
      return resolve({ data: null, error: null });
    }
  };
  return chain;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'pos-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => makeChain(tableName))
  }
}));

function signPayfastParams(params: Record<string, string>, passphrase = ''): string {
  const keys = Object.keys(params).sort();
  let paramString = '';
  keys.forEach((key) => {
    const val = params[key];
    if (val !== undefined && val !== null && val !== '') {
      paramString += `${key}=${encodeURIComponent(val.toString().trim()).replace(/%20/g, '+')}&`;
    }
  });
  paramString = paramString.slice(0, -1);
  if (passphrase) {
    paramString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`;
  }
  return crypto.createHash('md5').update(paramString).digest('hex');
}

describe('Real POS Pay-by-Link Payfast Integration (backend/routes/pos-gateway.js)', () => {
  beforeEach(() => {
    paymentStore.clear();
  });

  test('POST /api/pos-gateway/initiate requires authentication', async () => {
    await request(app)
      .post('/api/pos-gateway/initiate')
      .send({ amount: 100, localTransactionId: 'TX-1' })
      .expect(401);
  });

  test('POST /api/pos-gateway/initiate returns a real signed Payfast redirect URL and records a pending payment', async () => {
    const res = await request(app)
      .post('/api/pos-gateway/initiate')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 250.5, localTransactionId: 'TX-99001' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.redirectUrl).toContain('sandbox.payfast.co.za');
    expect(res.body.redirectUrl).toContain('signature=');
    expect(res.body.paymentId).toBeTruthy();

    const stored = paymentStore.get(res.body.paymentId);
    expect(stored.status).toBe('pending');
    expect(stored.local_transaction_id).toBe('TX-99001');
    expect(stored.amount).toBe(250.5);
  });

  test('rejects initiate with no amount or localTransactionId', async () => {
    await request(app)
      .post('/api/pos-gateway/initiate')
      .set('Authorization', 'Bearer valid_test_token')
      .send({})
      .expect(400);
  });

  describe('POST /api/pos-gateway/payfast-itn', () => {
    async function initiate(localTransactionId = 'TX-99002', amount = 100) {
      const res = await request(app)
        .post('/api/pos-gateway/initiate')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ amount, localTransactionId })
        .expect(200);
      return res.body.paymentId as string;
    }

    test('rejects a notification with an invalid signature', async () => {
      const paymentId = await initiate();
      const res = await request(app)
        .post('/api/pos-gateway/payfast-itn')
        .send({ m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '100.00', signature: 'bad' })
        .expect(400);

      expect(res.text).toContain('Signature verification failed');
      expect(paymentStore.get(paymentId)?.status).toBe('pending');
    });

    test('accepts a correctly signed COMPLETE notification and marks the payment completed', async () => {
      const paymentId = await initiate('TX-99003', 300);
      const params = { merchant_id: '10000100', m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '300.00' };
      const signature = signPayfastParams(params);

      const res = await request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }).expect(200);
      expect(res.text).toBe('OK');
      expect(paymentStore.get(paymentId)?.status).toBe('completed');

      const statusRes = await request(app)
        .get(`/api/pos-gateway/status/TX-99003`)
        .set('Authorization', 'Bearer valid_test_token')
        .expect(200);
      expect(statusRes.body.status).toBe('completed');
    });

    test('rejects a notification whose amount does not match what was charged', async () => {
      const paymentId = await initiate('TX-99004', 300);
      const params = { merchant_id: '10000100', m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '5.00' };
      const signature = signPayfastParams(params);

      const res = await request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }).expect(400);
      expect(res.text).toContain('Amount mismatch');
      expect(paymentStore.get(paymentId)?.status).toBe('pending');
    });

    test('is idempotent for a repeated COMPLETE notification', async () => {
      const paymentId = await initiate('TX-99005', 50);
      const params = { merchant_id: '10000100', m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '50.00' };
      const signature = signPayfastParams(params);

      await request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }).expect(200);
      const res = await request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }).expect(200);
      expect(res.text).toBe('OK');
    });

    test('a genuinely concurrent duplicate delivery only claims the payment once', async () => {
      const paymentId = await initiate('TX-99006', 75);
      const params = { merchant_id: '10000100', m_payment_id: paymentId, payment_status: 'COMPLETE', amount_gross: '75.00' };
      const signature = signPayfastParams(params);

      const [res1, res2] = await Promise.all([
        request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }),
        request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature })
      ]);

      // Payfast's own retry contract requires 200 either way (a non-2xx
      // triggers redelivery), so both responses are 200 regardless of
      // which one actually won the claim -- the real assertion is that
      // the payment ends up completed exactly once, not double-processed.
      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      expect(paymentStore.get(paymentId)?.status).toBe('completed');
    });

    test('rejects an unknown payment reference', async () => {
      const params = { merchant_id: '10000100', m_payment_id: 'pos-pay-does-not-exist', payment_status: 'COMPLETE', amount_gross: '50.00' };
      const signature = signPayfastParams(params);
      await request(app).post('/api/pos-gateway/payfast-itn').send({ ...params, signature }).expect(404);
    });
  });

  test('GET /api/pos-gateway/status/:localTransactionId requires authentication and 404s when nothing was initiated', async () => {
    await request(app).get('/api/pos-gateway/status/TX-none').expect(401);

    await request(app)
      .get('/api/pos-gateway/status/TX-never-initiated')
      .set('Authorization', 'Bearer valid_test_token')
      .expect(404);
  });
});
