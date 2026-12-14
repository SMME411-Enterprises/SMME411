// tests/unit/whatsapp/session-service.test.ts

// Set fake environment variables so the WhatsAppSessionService initializes without throwing an error
process.env.SUPABASE_URL = 'https://actual-sub.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.actual-key';

// Mock database session state, shaped like the real whatsapp_sessions row
// (supabase/migrations/018_whatsapp_sessions.sql: phone/data/status/
// last_activity) -- not the imagined flat-column shape this file used to
// mock, which matched neither the real table nor the service's own
// pre-fix code (the mismatch was invisible precisely because this mock
// accepted any shape).
let mockRow: any = {
  phone: '+27768883000',
  data: { step: 'cipc_pending', trust_score: 45, auth_otp: null, auth_verified: false },
  status: 'pending',
  last_activity: new Date().toISOString()
};

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockImplementation(() => {
        return Promise.resolve({
          data: mockRow,
          error: null
        });
      }),
      upsert: jest.fn().mockImplementation((payload) => {
        mockRow = { ...mockRow, ...payload, data: { ...mockRow.data, ...payload.data } };
        return Promise.resolve({ error: null });
      })
    }))
  }))
}));

import { getWhatsAppSessionService } from '../../../src/lib/whatsapp/session-service';

describe('WhatsApp Session Service', () => {
  const service = getWhatsAppSessionService();

  test('should generate and verify 6-digit OTP codes securely', async () => {
    const phone = '+27768883000';
    const otp = await service.generateOTP(phone);
    expect(otp).toMatch(/^\d{6}$/);

    const isVerified = await service.verifyOTP(phone, otp);
    expect(isVerified).toBe(true);
  });

  test('should load and store active WhatsApp sessions', async () => {
    const session = await service.getSession('+27768883000');
    expect(session).toBeDefined();
    expect(session?.step).toBe('cipc_pending');
  });
});
