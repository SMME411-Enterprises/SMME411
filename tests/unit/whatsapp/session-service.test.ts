// tests/unit/whatsapp/session-service.test.ts

// Set fake environment variables so the WhatsAppSessionService initializes without throwing an error
process.env.SUPABASE_URL = 'https://actual-sub.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.actual-key';

// Mock database session state
let mockSession: any = {
  phone_number: '+27768883000',
  step: 'cipc_pending',
  trust_score: 45,
  auth_otp: null,
  auth_verified: false
};

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockImplementation(() => {
        return Promise.resolve({
          data: mockSession,
          error: null
        });
      }),
      upsert: jest.fn().mockImplementation((payload) => {
        mockSession = { ...mockSession, ...payload };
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
