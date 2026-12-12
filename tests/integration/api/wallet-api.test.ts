/** @jest-environment node */
// tests/integration/api/wallet-api.test.ts
//
// backend/routes/wallet.js -- the real backend behind src/lib/wallet/
// WalletEngine.ts. WalletEngine used to run entirely on browser
// localStorage with no backend table at all, so a trader using two
// devices got two separate, never-reconciled balances. These tests cover
// the real wallet lifecycle (lazy creation, deposit, debit, insufficient
// funds, cash-drawer reconciliation) and the atomic balance update that
// closes the two-devices race.
import request from 'supertest';

const walletStore = new Map<string, any>();
const walletTxStore = new Map<string, any>();
const business = { id: 'biz-wallet-test-1', user_id: 'wallet-test-user-1', name: 'Test Spaza' };

function applyWalletDelta(walletId: string, delta: number, allowNegative: boolean) {
  const wallet = walletStore.get(walletId);
  if (!wallet) throw new Error('wallet_not_found');
  const newBalance = Number(wallet.balance) + delta;
  if (!allowNegative && newBalance < 0) {
    throw new Error('insufficient_funds');
  }
  wallet.balance = newBalance;
  wallet.updated_at = new Date().toISOString();
  return newBalance;
}

function makeChain(tableName: string) {
  const chain: any = {
    __filters: {} as Record<string, any>,
    __insertedId: null as string | null,
    select: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters[field] = value;
      return chain;
    }),
    order: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    insert: jest.fn((payload: any) => {
      if (tableName === 'wallets') {
        if (walletStore.has(payload.id)) {
          return { select: () => ({ single: async () => ({ data: null, error: { code: '23505', message: 'duplicate' } }) }) };
        }
        walletStore.set(payload.id, { id: payload.id, business_id: payload.business_id, balance: 0, currency: 'ZAR', status: 'active', cash_drawer_balance: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
        chain.__insertedId = payload.id;
      }
      if (tableName === 'wallet_transactions') {
        walletTxStore.set(payload.id, payload);
      }
      return { select: () => ({ single: async () => ({ data: walletStore.get(chain.__insertedId), error: null }) }) };
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    maybeSingle: jest.fn(async () => {
      if (tableName === 'wallets') {
        const rows = [...walletStore.values()].filter((w) => Object.entries(chain.__filters).every(([f, v]) => w[f] === v));
        if (chain.__updatePayload && rows.length > 0) {
          Object.assign(rows[0], chain.__updatePayload);
        }
        return { data: rows[0] || null, error: null };
      }
      return { data: null, error: null };
    }),
    then: (resolve: any) => {
      if (tableName === 'wallet_transactions') {
        const rows = [...walletTxStore.values()].filter((t) => Object.entries(chain.__filters).every(([f, v]) => t[f] === v));
        return resolve({ data: rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)), error: null });
      }
      if (tableName === 'wallets' && chain.__updatePayload) {
        const rows = [...walletStore.values()].filter((w) => Object.entries(chain.__filters).every(([f, v]) => w[f] === v));
        for (const row of rows) Object.assign(row, chain.__updatePayload);
        return resolve({ data: rows, error: null });
      }
      return resolve({ data: [], error: null });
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
          return { data: { user: { id: 'wallet-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'businesses') {
        return { select: () => ({ eq: () => ({ is: () => ({ order: () => ({ limit: () => ({ maybeSingle: async () => ({ data: business, error: null }) }) }) }) }) }) };
      }
      return makeChain(tableName);
    }),
    rpc: jest.fn().mockImplementation(async (fn: string, args: any) => {
      if (fn === 'apply_wallet_balance_delta') {
        try {
          const newBalance = applyWalletDelta(args.p_wallet_id, args.p_delta, args.p_allow_negative);
          return { data: newBalance, error: null };
        } catch (err: any) {
          return { data: null, error: { message: err.message } };
        }
      }
      return { data: null, error: { message: 'unknown rpc' } };
    })
  }
}));

import { app } from '../../../backend/server.js';

describe('Real Wallet Backend (backend/routes/wallet.js)', () => {
  beforeEach(() => {
    walletStore.clear();
    walletTxStore.clear();
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).get('/api/wallet').expect(401);
  });

  test('lazily creates a real wallet at zero balance on first use', async () => {
    const res = await request(app).get('/api/wallet').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(res.body.wallet.balance).toBe(0);
    expect(res.body.cashDrawerBalance).toBe(0);
    expect(walletStore.size).toBe(1);
  });

  test('cash deposit credits the balance immediately via the atomic RPC', async () => {
    const res = await request(app)
      .post('/api/wallet/deposit')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 500, method: 'cash' })
      .expect(200);

    expect(res.body.transaction.status).toBe('completed');
    expect(res.body.newBalance).toBe(500);

    const walletRes = await request(app).get('/api/wallet').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(walletRes.body.wallet.balance).toBe(500);
  });

  test('refuses an online gateway deposit instead of fabricating a credit', async () => {
    const res = await request(app)
      .post('/api/wallet/deposit')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 500, method: 'payfast' })
      .expect(200);

    expect(res.body.pending).toBe(true);
    expect(res.body.transaction.status).toBe('failed');

    const walletRes = await request(app).get('/api/wallet').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(walletRes.body.wallet.balance).toBe(0);
  });

  test('debits the wallet when sufficient funds exist', async () => {
    await request(app).post('/api/wallet/deposit').set('Authorization', 'Bearer valid_test_token').send({ amount: 300, method: 'cash' }).expect(200);

    const res = await request(app)
      .post('/api/wallet/debit')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 120, description: 'POS checkout' })
      .expect(200);

    expect(res.body.newBalance).toBe(180);
  });

  test('refuses a debit when the balance is insufficient, atomically', async () => {
    await request(app).post('/api/wallet/deposit').set('Authorization', 'Bearer valid_test_token').send({ amount: 50, method: 'cash' }).expect(200);

    const res = await request(app)
      .post('/api/wallet/debit')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 100, description: 'POS checkout' })
      .expect(400);

    expect(res.body.error).toContain('Insufficient funds');

    const walletRes = await request(app).get('/api/wallet').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(walletRes.body.wallet.balance).toBe(50);
  });

  test('a genuinely concurrent double debit never both succeed against a balance that only covers one', async () => {
    await request(app).post('/api/wallet/deposit').set('Authorization', 'Bearer valid_test_token').send({ amount: 100, method: 'cash' }).expect(200);

    const [res1, res2] = await Promise.all([
      request(app).post('/api/wallet/debit').set('Authorization', 'Bearer valid_test_token').send({ amount: 100, description: 'Device A checkout' }),
      request(app).post('/api/wallet/debit').set('Authorization', 'Bearer valid_test_token').send({ amount: 100, description: 'Device B checkout' })
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const walletRes = await request(app).get('/api/wallet').set('Authorization', 'Bearer valid_test_token').expect(200);
    expect(walletRes.body.wallet.balance).toBe(0);
  });

  test('cash drawer reconciliation records an overage adjustment beyond tolerance', async () => {
    const res = await request(app)
      .post('/api/wallet/reconcile')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ expectedAmount: 1000, actualAmount: 1100 })
      .expect(200);

    expect(res.body.status).toBe('adjusted');
    expect(res.body.difference).toBe(100);
  });

  test('cash drawer reconciliation reports matched within tolerance with no adjustment', async () => {
    const res = await request(app)
      .post('/api/wallet/reconcile')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ expectedAmount: 1000, actualAmount: 1005 })
      .expect(200);

    expect(res.body.status).toBe('matched');
  });
});
