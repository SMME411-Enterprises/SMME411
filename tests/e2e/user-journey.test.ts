// tests/e2e/user-journey.test.ts
process.env.SUPABASE_URL = 'https://actual-sub.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy';

import { getWhatsAppSessionService } from '../../src/lib/whatsapp/session-service';
import { getMerchantWallet, sellVAS } from '../../src/lib/kazang/kazang.service';
import { api } from '../../src/lib/api/APIClient';

// sellVAS is now backend-mediated (backend/routes/kazang.js POST
// /vas/sell) -- kazang_wallets/kazang_transactions only grant
// authenticated users SELECT, writes are service-role only. Mock the API
// client instead of relying on the local Supabase mock below for the
// sale itself.
jest.mock('../../src/lib/api/APIClient', () => ({
  APIError: class APIError extends Error {},
  api: { post: jest.fn(), get: jest.fn() }
}));

// Mock @supabase/supabase-js for absolute speed and offline reliability.
// Shaped like the real whatsapp_sessions row (supabase/migrations/
// 018_whatsapp_sessions.sql: phone/data/status/last_activity) --
// session-service.ts stores its own logical fields (step, trust_score,
// etc.) inside the real `data` JSONB column, not as flat top-level
// columns the real table never had.
jest.mock('@supabase/supabase-js', () => {
  const sessionRow = {
    phone: '+27768883000',
    data: {
      session_data: {},
      step: 'business_name',
      auth_verified: false,
      trust_score: 45,
      sales_total: 0,
      sales_count: 0
    },
    status: 'pending',
    last_activity: new Date().toISOString(),
    balance: 1450.50,
    pending_balance: 250.00
  };
  const mockSingle = jest.fn().mockResolvedValue({
    data: sessionRow,
    error: null
  });
  const mockChain: any = {
    single: mockSingle,
    maybeSingle: jest.fn().mockResolvedValue({
      data: sessionRow,
      error: null
    }),
    order: jest.fn().mockImplementation(() => mockChain)
  };
  mockChain.eq = jest.fn().mockImplementation(() => mockChain);

  return {
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation(() => ({
        select: jest.fn().mockImplementation(() => mockChain),
        update: jest.fn().mockImplementation(() => ({
          eq: jest.fn().mockResolvedValue({ error: null })
        })),
        insert: jest.fn().mockResolvedValue({ error: null }),
        // Actually writes through to sessionRow (replacing its `data`
        // JSONB wholesale, same as a real Postgres upsert would) so a
        // later select reflects what generateOTP()/verifyOTP() just
        // saved, instead of a flat mock that silently discarded the
        // write and left the static fixture's auth_otp permanently
        // unset.
        upsert: jest.fn().mockImplementation((row: any) => {
          sessionRow.data = row.data;
          sessionRow.status = row.status;
          sessionRow.last_activity = row.last_activity;
          return Promise.resolve({ error: null });
        })
      }))
    }))
  };
});

// Mock the local db module too
jest.mock('../../src/lib/db/supabase', () => {
  const walletData = {
    balance: 1450.50,
    pending_balance: 250.00
  };
  const mockSingle = jest.fn().mockResolvedValue({
    data: walletData,
    error: null
  });
  const mockChain: any = {
    single: mockSingle,
    maybeSingle: jest.fn().mockResolvedValue({
      data: walletData,
      error: null
    }),
    order: jest.fn().mockImplementation(() => mockChain)
  };
  mockChain.eq = jest.fn().mockImplementation(() => mockChain);

  return {
    supabase: {
      from: jest.fn().mockImplementation(() => ({
        select: jest.fn().mockImplementation(() => mockChain),
        update: jest.fn().mockImplementation(() => ({
          eq: jest.fn().mockResolvedValue({ error: null })
        })),
        insert: jest.fn().mockResolvedValue({ error: null })
      }))
    }
  };
});

describe('E2E Full SMME User Journey Simulation', () => {
  test('should simulate full user journey from whatsapp onboarding to web-login and Kazang sales', async () => {
    // 1. WhatsApp Onboarding
    const sessionService = getWhatsAppSessionService();
    expect(sessionService).toBeDefined();

    const mockSession = {
      phone_number: '+27768883000',
      session_data: {},
      step: 'business_name',
      auth_verified: false,
      trust_score: 45,
      sales_total: 0,
      sales_count: 0,
      last_active: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    };

    await sessionService.saveSession(mockSession);
    const session = await sessionService.getSession('+27768883000');
    expect(session.step).toBe('business_name');

    // 2. Web OTP Login Simulation
    const otp = await sessionService.generateOTP('+27768883000');
    expect(otp).toHaveLength(6);

    const verified = await sessionService.verifyOTP('+27768883000', otp);
    expect(verified).toBe(true);

    // 3. Kazang Trade Sales & Commission Simulation
    const wallet = await getMerchantWallet('b-gugulethu-trader');
    expect(wallet.balance).toBe(1450.50);

    (api.post as jest.Mock).mockResolvedValueOnce({
      success: true,
      simulated: true,
      transactionId: 'tx-e2e-1',
      kazangRef: 'KZG-100000',
      clientReference: 'REF-TXN-100',
      commissionEarned: 5.00,
      newBalance: 1355.50
    });

    const vasResult = await sellVAS('b-gugulethu-trader', 'airtime', 100.00, '0825550192');
    expect(vasResult.success).toBe(true);
    expect(vasResult.commissionEarned).toBe(5.00);
  });
});
