/** @jest-environment node */
// tests/integration/api/kazang-api.test.ts
import express from 'express';
import request from 'supertest';
import { kazangRoutes } from '../../../backend/routes/kazang';

// Mock supabase client used in the router
const mockChain: any = {};
mockChain.eq = jest.fn().mockImplementation(() => mockChain);
mockChain.maybeSingle = jest.fn().mockResolvedValue({
  data: {
    id: 'kt-test-123',
    business_id: 'b-gugulethu-trader',
    amount: 100.0,
    transaction_type: 'airtime'
  },
  error: null
});
mockChain.select = jest.fn().mockImplementation(() => mockChain);

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      select: () => mockChain,
      update: jest.fn().mockImplementation(() => ({
        eq: jest.fn().mockResolvedValue({ error: null })
      })),
      insert: jest.fn().mockResolvedValue({ error: null })
    }))
  }
}));

// Mock TrustScoreEngine so it doesn't try to call real DB in webhook
jest.mock('../../../src/lib/trust/TrustScoreEngine', () => {
  return {
    TrustScoreEngine: jest.fn().mockImplementation(() => ({
      addPoints: jest.fn().mockResolvedValue({ success: true, new_score: 550 })
    }))
  };
});

describe('Kazang Payment Gateway API Integration', () => {
  let app: express.Express;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/kazang', kazangRoutes);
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
});
