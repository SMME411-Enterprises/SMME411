/** @jest-environment node */
// tests/integration/api/whatsapp-api.test.ts
import request from 'supertest';
import crypto from 'crypto';
import { app } from '../../../backend/server.js';
import { whatsappRoutes } from '../../../backend/routes/whatsapp';

// Mock dependencies
jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      insert: jest.fn().mockResolvedValue({ error: null })
    }))
  }
}));

jest.mock('../../../src/lib/whatsapp/session-service.js', () => {
  const mockSaveSession = jest.fn().mockResolvedValue({ success: true });
  const mockGetSession = jest.fn().mockResolvedValue({
    phone_number: '+27768883000',
    session_data: {},
    step: 'none',
    auth_verified: false,
    trust_score: 45,
    sales_total: 0,
    sales_count: 0
  });

  return {
    getWhatsAppSessionService: jest.fn().mockImplementation(() => ({
      getSession: mockGetSession,
      saveSession: mockSaveSession,
      getGlobalState: jest.fn().mockResolvedValue({
        trustScore: 65,
        salesCount: 12,
        salesTotal: 4500
      }),
      getActiveSessions: jest.fn().mockResolvedValue([
        { phone_number: '+27768883000', step: 'complete' }
      ])
    }))
  };
});

describe('WhatsApp Inbound Webhook Endpoints Integration', () => {
  test('WhatsApp routes module export should be valid', () => {
    expect(whatsappRoutes).toBeDefined();
  });

  test('GET /api/whatsapp/health should return health status from main app server', async () => {
    const res = await request(app)
      .get('/api/whatsapp/health')
      .expect(200);

    expect(res.body.status).toBe('healthy');
    expect(res.body.whatsapp).toBe('ready');
  });

  test('POST /api/whatsapp/webhook should successfully simulate webhook message processing on main app server', async () => {
    const payload = {
      from: '+27768883000',
      text: 'start'
    };
    const secret = process.env.WHATSAPP_WEBHOOK_SECRET || 'dev_whatsapp_secret_fallback_smme411';
    const rawBody = JSON.stringify(payload);
    const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

    const res = await request(app)
      .post('/api/whatsapp/webhook')
      .set('x-hub-signature-256', signature)
      .send(payload)
      .expect(200);

    expect(res.body.status).toBe('success');
    expect(res.body.reply).toContain('Welcome to SMME411');
    expect(res.body.scoreInfo.score).toBe(65);
  });

  test('GET /api/whatsapp/sessions should list active sessions from main app server', async () => {
    const res = await request(app)
      .get('/api/whatsapp/sessions')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.sessions).toHaveLength(1);
    expect(res.body.sessions[0].phone_number).toBe('+27768883000');
  });
});

