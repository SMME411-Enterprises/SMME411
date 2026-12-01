/** @jest-environment node */
// tests/integration/api/pos-transactions-api.test.ts
//
// backend/routes/pos-transactions.js -- the real backend behind
// src/lib/commerce/POSEngine.ts. POSEngine used to keep every sale in
// browser localStorage only, so a trader using two devices got two
// separate sales histories with no server-side recovery. These tests
// cover creating a real, server-computed (VAT included) transaction,
// listing only the caller's own business's transactions, and scoping
// the gateway-payment-id update to the owning business.
import request from 'supertest';

const posTxStore = new Map<string, any>();
const businesses: Record<string, any> = {
  'pos-test-user-1': { id: 'biz-pos-tx-test-1', user_id: 'pos-test-user-1', name: 'Test Spaza' },
  'pos-test-user-2': { id: 'biz-pos-tx-test-2', user_id: 'pos-test-user-2', name: 'Other Spaza' }
};

function makeChain() {
  const chain: any = {
    __filters: {} as Record<string, any>,
    select: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters[field] = value;
      return chain;
    }),
    order: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    insert: jest.fn((payload: any) => {
      posTxStore.set(payload.id, { ...payload });
      chain.__insertedId = payload.id;
      return chain;
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    single: jest.fn(async () => ({ data: posTxStore.get(chain.__insertedId) || null, error: null })),
    maybeSingle: jest.fn(async () => {
      const matched = [...posTxStore.values()].filter((t) => Object.entries(chain.__filters).every(([f, v]) => t[f] === v));
      if (chain.__updatePayload && matched.length > 0) {
        Object.assign(matched[0], chain.__updatePayload);
      }
      return { data: matched[0] || null, error: null };
    }),
    then: (resolve: any) => {
      const rows = [...posTxStore.values()].filter((t) => Object.entries(chain.__filters).every(([f, v]) => t[f] === v));
      return resolve({ data: rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)), error: null });
    }
  };
  return chain;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') return { data: { user: { id: 'pos-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        if (token === 'valid_other_token') return { data: { user: { id: 'pos-test-user-2', email: 'other@smme411.co.za' } }, error: null };
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'businesses') {
        return {
          select: () => ({
            eq: (_f: string, userId: string) => ({
              is: () => ({
                order: () => ({
                  limit: () => ({ maybeSingle: async () => ({ data: businesses[userId] || null, error: null }) })
                })
              })
            })
          })
        };
      }
      return makeChain();
    })
  }
}));

import { app } from '../../../backend/server.js';

describe('Real POS Transactions Backend (backend/routes/pos-transactions.js)', () => {
  beforeEach(() => {
    posTxStore.clear();
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).get('/api/pos-transactions').expect(401);
  });

  test('refuses an empty basket', async () => {
    await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ items: [], paymentMethod: 'cash' })
      .expect(400);
  });

  test('creates a real transaction with server-computed 15% VAT', async () => {
    const res = await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_test_token')
      .send({
        items: [{ productId: 'p1', productName: 'Maize Meal', quantity: 2, unitPrice: 50, totalPrice: 100 }],
        paymentMethod: 'cash',
        customerName: 'Walk-In'
      })
      .expect(200);

    expect(res.body.transaction.subtotal).toBe(100);
    expect(res.body.transaction.tax).toBe(15);
    expect(res.body.transaction.total).toBe(115);
    expect(res.body.transaction.paymentStatus).toBe('completed');
  });

  test('a gateway_link transaction stays pending (no external channel to defer to)', async () => {
    const res = await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_test_token')
      .send({
        items: [{ productId: 'p1', productName: 'Maize Meal', quantity: 1, unitPrice: 50, totalPrice: 50 }],
        paymentMethod: 'gateway_link'
      })
      .expect(200);

    expect(res.body.transaction.paymentStatus).toBe('pending');
    expect(res.body.transaction.completedAt).toBeUndefined();
  });

  test('a trader only sees their own business\'s transactions, never another business\'s', async () => {
    await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ items: [{ productId: 'p1', productName: 'Bread', quantity: 1, unitPrice: 20, totalPrice: 20 }], paymentMethod: 'cash' })
      .expect(200);
    await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_other_token')
      .send({ items: [{ productId: 'p2', productName: 'Milk', quantity: 1, unitPrice: 30, totalPrice: 30 }], paymentMethod: 'cash' })
      .expect(200);

    const res = await request(app).get('/api/pos-transactions').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(res.body.transactions).toHaveLength(1);
    expect(res.body.transactions[0].items[0].productName).toBe('Bread');
  });

  test('setting a gateway payment id is scoped to the owning business', async () => {
    const createRes = await request(app)
      .post('/api/pos-transactions')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ items: [{ productId: 'p1', productName: 'Rice', quantity: 1, unitPrice: 80, totalPrice: 80 }], paymentMethod: 'gateway_link' })
      .expect(200);
    const txId = createRes.body.transaction.id;

    // A different business cannot attach a gateway payment id to this transaction.
    await request(app)
      .post(`/api/pos-transactions/${txId}/gateway-payment-id`)
      .set('Authorization', 'Bearer valid_other_token')
      .send({ gatewayPaymentId: 'pos-pay-999' })
      .expect(404);

    const res = await request(app)
      .post(`/api/pos-transactions/${txId}/gateway-payment-id`)
      .set('Authorization', 'Bearer valid_test_token')
      .send({ gatewayPaymentId: 'pos-pay-123' })
      .expect(200);
    expect(res.body.transaction.gatewayPaymentId).toBe('pos-pay-123');
  });
});
