/** @jest-environment node */
// tests/integration/api/kazang-api.test.ts
import express from 'express';
import request from 'supertest';
import { kazangRoutes } from '../../../backend/routes/kazang';

const TEST_BUSINESS = { id: 'b-gugulethu-trader', user_id: 'kazang-test-user-1', business_name: 'Test Spaza' };

// A Supabase query-builder chain that supports BOTH a terminal .maybeSingle()
// (used by completeKazangTransaction's lookup-by-id) and being awaited
// directly after further .eq() chaining with no terminal call (used by
// updateKazangDailySummary's "select completed transactions" read) --
// real supabase-js's PostgrestFilterBuilder is itself a thenable, so a
// bare `await ...eq(...).eq(...)` resolves without ever calling .single().
function kazangTransactionSelectChain() {
  const chain: any = {};
  chain.eq = jest.fn(() => chain);
  chain.order = jest.fn(() => chain);
  chain.maybeSingle = jest.fn().mockResolvedValue({
    data: {
      id: 'kt-test-123',
      business_id: 'b-gugulethu-trader',
      amount: 100.0,
      transaction_type: 'airtime',
      status: 'pending'
    },
    error: null
  });
  chain.then = (resolve: any, reject: any) => Promise.resolve({ data: [], error: null }).then(resolve, reject);
  return chain;
}

// Stateful mock of kazang_wallets.balance for apply_kazang_wallet_balance_delta
// (471/473_kazang_wallet_atomic_balance.sql) -- backend/routes/kazang.js now
// debits/credits this wallet exclusively through that RPC (atomic,
// row-locked), never via a plain .from('kazang_wallets').update(), so the
// mock has to actually track a running balance across calls within a test
// (e.g. a simulated VAS sale debits then credits commission in the same
// request) and reject a debit that would take it below zero exactly the
// way the real Postgres function raises 'insufficient_funds'. Reset to the
// same 500.00 the static kazang_wallets .maybeSingle() mock below reports,
// so both stay consistent for the "insufficient funds" error message path
// (which still reads the wallet row directly to report "Available: R...").
let mockKazangWalletBalance = 500.0;

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'kazang-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    rpc: jest.fn().mockImplementation(async (fnName: string, params: any) => {
      if (fnName === 'apply_kazang_wallet_balance_delta') {
        const nextBalance = mockKazangWalletBalance + Number(params.p_amount);
        if (!params.p_allow_negative && nextBalance < 0) {
          // Same shape as the real RPC's RAISE EXCEPTION 'insufficient_funds'
          // surfacing through supabase-js as { data: null, error }.
          return { data: null, error: { message: 'insufficient_funds' } };
        }
        mockKazangWalletBalance = nextBalance;
        return { data: mockKazangWalletBalance, error: null };
      }
      return { data: null, error: null };
    }),
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'businesses') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          is: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: TEST_BUSINESS, error: null })
        };
      }
      if (table === 'kazang_transactions') {
        return {
          select: jest.fn().mockImplementation(() => kazangTransactionSelectChain()),
          // completeKazangTransaction's completion write is now a
          // conditional claim: .update(...).eq('id', ...).neq('status',
          // 'completed').select('id') -- resolves once .select() is
          // called, same as real supabase-js, and reports the row as
          // successfully claimed (not already processed by a concurrent
          // delivery).
          update: jest.fn().mockImplementation(() => {
            const chain: any = {};
            chain.eq = jest.fn(() => chain);
            chain.neq = jest.fn(() => chain);
            chain.select = jest.fn().mockResolvedValue({ data: [{ id: 'kt-test-123' }], error: null });
            return chain;
          }),
          insert: jest.fn().mockImplementation(() => ({
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: { id: 'tx-test-vas-1', business_id: TEST_BUSINESS.id },
              error: null
            })
          }))
        };
      }
      if (table === 'kazang_wallets') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({
            data: { business_id: TEST_BUSINESS.id, balance: 500.0, pending_balance: 0 },
            error: null
          }),
          update: jest.fn().mockImplementation(() => ({ eq: jest.fn().mockResolvedValue({ error: null }) })),
          insert: jest.fn().mockResolvedValue({ error: null })
        };
      }
      if (table === 'kazang_merchants') {
        return {
          upsert: jest.fn().mockImplementation((payload: any) => ({
            select: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({ data: { ...payload, id: 'merchant-test-1' }, error: null })
          }))
        };
      }
      // kazang_daily_summary and anything else -- plain resolved defaults.
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        order: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockResolvedValue({ data: null, error: null }),
        insert: jest.fn().mockResolvedValue({ data: null, error: null }),
        update: jest.fn().mockImplementation(() => ({ eq: jest.fn().mockResolvedValue({ error: null }) }))
      };
    })
  }
}));

// Mock TrustScoreEngine so it doesn't try to call real DB in webhook / vas-sell
jest.mock('../../../src/lib/trust/TrustScoreEngine', () => {
  return {
    TrustScoreEngine: jest.fn().mockImplementation(() => ({
      addPoints: jest.fn().mockResolvedValue({ success: true, new_score: 550 })
    }))
  };
});

// A completed Kazang transaction should mirror into financial_transactions
// (src/lib/financial/financial-trust-centre.ts, which uses this real
// server-side client, not backend/shared.js's). Captured here so tests can
// assert the real insert happened, not just that nothing threw.
const financialTransactionInserts: any[] = [];
jest.mock('../../../src/lib/supabase/serverClient.ts', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'financial_transactions') {
        return {
          insert: jest.fn().mockImplementation((row: any) => {
            financialTransactionInserts.push(row);
            return Promise.resolve({ data: null, error: null });
          })
        };
      }
      return {
        select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) }) }),
        insert: () => Promise.resolve({ data: null, error: null }),
        update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) })
      };
    },
    rpc: jest.fn().mockResolvedValue({ data: null, error: null })
  })
}));

describe('Kazang Payment Gateway API Integration', () => {
  let app: express.Express;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/kazang', kazangRoutes);
  });

  beforeEach(() => {
    financialTransactionInserts.length = 0;
    mockKazangWalletBalance = 500.0;
  });

  test('GET /api/kazang/pay should render the mock terminal page successfully', async () => {
    const res = await request(app)
      .get('/api/kazang/pay?id=kt-test-123&amount=100.00&desc=Airtime')
      .expect('Content-Type', /html/)
      .expect(200);

    expect(res.text).toContain('Terminal Authorization');
    expect(res.text).toContain('kt-test-123');
    expect(res.text).toContain('100.00');
  });

  test('POST /api/kazang/webhook should process transaction status callback and update wallet', async () => {
    process.env.KAZANG_WEBHOOK_SECRET = 'kazang_api_test_secret';
    const body = {
      transaction_id: 'kt-test-123',
      status: 'success',
      customer_cell: '0825550192',
      customer_network: 'MTN',
      kazang_ref: 'KZG-123456',
      amount: 100.00
    };
    const crypto = await import('crypto');
    const signature = crypto.createHmac('sha256', process.env.KAZANG_WEBHOOK_SECRET).update(JSON.stringify(body)).digest('hex');

    const res = await request(app)
      .post('/api/kazang/webhook')
      .set('x-kazang-signature', signature)
      .send(body)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('processed');

    // Banking Intelligence's calculate_financial_health had zero real data
    // to compute over -- this completed transaction should now mirror into
    // financial_transactions, giving it a real row for this business.
    expect(financialTransactionInserts).toHaveLength(1);
    expect(financialTransactionInserts[0]).toMatchObject({
      business_id: 'b-gugulethu-trader',
      transaction_type: 'credit',
      category: 'kazang'
    });
  });

  test('POST /api/kazang/webhook should reject an unsigned request', async () => {
    process.env.KAZANG_WEBHOOK_SECRET = 'kazang_api_test_secret';
    const res = await request(app)
      .post('/api/kazang/webhook')
      .send({
        transaction_id: 'kt-test-123',
        status: 'success',
        amount: 100.00
      })
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  test('POST /api/kazang/webhook should return 400 if transaction_id is missing', async () => {
    const res = await request(app)
      .post('/api/kazang/webhook')
      .send({
        status: 'success',
        amount: 100.00
      })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('Missing transaction_id');
  });

  describe('POST /api/kazang/terminal/link', () => {
    test('rejects an unauthenticated request', async () => {
      await request(app)
        .post('/api/kazang/terminal/link')
        .send({ merchantCode: 'KZG-1', terminalId: 'TML-1', terminalType: 'vas' })
        .expect(401);
    });

    test('rejects a missing merchantCode/terminalId', async () => {
      const res = await request(app)
        .post('/api/kazang/terminal/link')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ merchantCode: '', terminalId: 'TML-1', terminalType: 'vas' })
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    test('links a terminal to the caller\'s own business, never a client-supplied api_key_hash', async () => {
      const res = await request(app)
        .post('/api/kazang/terminal/link')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ merchantCode: 'KZG-90234', terminalId: 'TML-9923', terminalType: 'vas' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.merchant.business_id).toBe(TEST_BUSINESS.id);
      expect(res.body.merchant.api_key_hash).toBeNull();
    });
  });

  describe('POST /api/kazang/vas/sell', () => {
    test('rejects an unauthenticated request', async () => {
      await request(app)
        .post('/api/kazang/vas/sell')
        .send({ serviceType: 'airtime', amount: 50, customerCell: '0825550192' })
        .expect(401);
    });

    test('rejects an invalid service type', async () => {
      const res = await request(app)
        .post('/api/kazang/vas/sell')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ serviceType: 'bogus', amount: 50, customerCell: '0825550192' })
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    test('rejects a sale amount exceeding the mocked R500 wallet balance', async () => {
      const res = await request(app)
        .post('/api/kazang/vas/sell')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ serviceType: 'airtime', amount: 600, customerCell: '0825550192' })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Insufficient wallet balance');
    });

    test('completes a simulated sale (no KAZANG_API_KEY configured) and awards commission + trust points', async () => {
      delete process.env.KAZANG_API_KEY;

      const res = await request(app)
        .post('/api/kazang/vas/sell')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ serviceType: 'airtime', amount: 50, customerCell: '0825550192', details: { network: 'MTN' } })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.simulated).toBe(true);
      expect(res.body.commissionEarned).toBe(2.5);
      // Debited 500 - 50 = 450, then credited +2.5 commission = 452.5
      expect(res.body.newBalance).toBe(452.5);

      expect(financialTransactionInserts).toHaveLength(1);
      expect(financialTransactionInserts[0]).toMatchObject({
        business_id: TEST_BUSINESS.id,
        amount: 2.5,
        transaction_type: 'credit',
        category: 'kazang'
      });
    });
  });
});
