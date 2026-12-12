/** @jest-environment node */
// tests/integration/api/whatsapp-api.test.ts
import request from 'supertest';
import crypto from 'crypto';
import { app } from '../../../backend/server.js';
import { whatsappRoutes } from '../../../backend/routes/whatsapp';

let mockVoiceParseResult: any = null;
jest.mock('../../../src/lib/whatsapp/voice-bookkeeping', () => ({
  downloadWhatsAppMedia: jest.fn().mockResolvedValue({ data: Buffer.from('fake-audio'), mimeType: 'audio/ogg' }),
  parseVoiceNoteToSale: jest.fn().mockImplementation(async () => mockVoiceParseResult)
}));

// Mock dependencies
jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      insert: jest.fn().mockResolvedValue({ error: null })
    }))
  }
}));

// POST /webhook now routes through processWhatsAppMessage
// (message-processor.js), which does a real profiles.phone ->
// businesses.user_id lookup via createServerSupabaseClient(). Without this
// mock that lookup is a real network call to the placeholder Supabase URL,
// which hangs rather than failing fast in this sandbox. No profile/business
// is seeded here, matching tests/unit/whatchimp-integration.test.ts's
// "unregistered" case.
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => {
      // profiles is queried as a list (no profile rows -> no match);
      // every other table (whatsapp_opt_outs, businesses, certificates) is
      // queried as a single row, so it must resolve to null, not [] --
      // `!!([])` is true, which would wrongly mark every phone opted out.
      const result = table === 'profiles' ? { data: [], error: null } : { data: null, error: null };
      const builder: any = {
        select: () => builder,
        eq: () => builder,
        not: () => builder,
        is: () => builder,
        order: () => builder,
        limit: () => builder,
        upsert: async () => ({ error: null }),
        delete: () => builder,
        maybeSingle: async () => result,
        single: async () => result,
        then: (resolve: any) => resolve(result)
      };
      return builder;
    })
  }))
}));

// session-service is now only used by GET /sessions -- POST /webhook routes
// through processWhatsAppMessage (message-processor.js), the same real,
// business-lookup-backed pipeline the WhatChimp webhook already uses.
jest.mock('../../../src/lib/whatsapp/session-service.js', () => ({
  getWhatsAppSessionService: jest.fn().mockImplementation(() => ({
    getActiveSessions: jest.fn().mockResolvedValue([
      { phone_number: '+27768883000', step: 'complete' }
    ])
  }))
}));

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

  test('POST /api/whatsapp/webhook should route through the real business-lookup pipeline', async () => {
    const payload = {
      from: '+27768883000',
      text: 'hi'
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
    // No real business is linked to this phone in the test environment
    // (no Supabase credentials configured), so the real pipeline honestly
    // prompts onboarding rather than fabricating an account -- this used
    // to run an entirely separate, disconnected command machine that
    // claimed "Account created!" with a hardcoded trust_score of 600 and
    // returned a fabricated "global" score via scoreInfo.
    expect(res.body.reply).toContain('Welcome to SMME411');
    expect(res.body.reply).toContain('smme411.biz/onboarding');
    expect(res.body.intent).toBe('unregistered');
    expect(res.body.scoreInfo).toBeUndefined();

    // This used to only return `reply` in the JSON body -- correct for the
    // in-app chat simulator, but Meta's real webhook infrastructure never
    // relays an HTTP response body back to the sender's phone, so a real
    // deployment on Meta's native webhook silently never replied to anyone.
    // With WHATSAPP_TOKEN/WHATSAPP_PHONE_ID unset (as in this test env),
    // outgoingDispatch should honestly report that no real send was
    // attempted rather than silently omitting the field.
    expect(res.body.outgoingDispatch).toEqual({
      sent: false,
      simulated: true,
      reason: expect.any(String)
    });
  });

  test('POST /api/whatsapp/webhook actually dispatches the reply via the Meta Graph API when WHATSAPP_TOKEN/WHATSAPP_PHONE_ID are configured', async () => {
    const originalToken = process.env.WHATSAPP_TOKEN;
    const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
    const originalFetch = global.fetch;
    process.env.WHATSAPP_TOKEN = 'test-meta-token';
    process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messages: [{ id: 'wamid.test' }] })
    }) as any;

    try {
      const payload = { from: '+27768883001', text: 'hi' };
      const secret = process.env.WHATSAPP_WEBHOOK_SECRET || 'dev_whatsapp_secret_fallback_smme411';
      const rawBody = JSON.stringify(payload);
      const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

      const res = await request(app)
        .post('/api/whatsapp/webhook')
        .set('x-hub-signature-256', signature)
        .send(payload)
        .expect(200);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const [url, fetchOptions] = (global.fetch as jest.Mock).mock.calls[0];
      expect(url).toBe('https://graph.facebook.com/v17.0/test-phone-id/messages');
      expect(fetchOptions.method).toBe('POST');
      const sentBody = JSON.parse(fetchOptions.body);
      expect(sentBody.to).toBe('+27768883001');
      expect(sentBody.text.body).toBe(res.body.reply);
      expect(res.body.outgoingDispatch).toEqual({ sent: true, simulated: false, data: { messages: [{ id: 'wamid.test' }] } });
    } finally {
      global.fetch = originalFetch;
      process.env.WHATSAPP_TOKEN = originalToken;
      process.env.WHATSAPP_PHONE_ID = originalPhoneId;
    }
  });

  test('POST /api/whatsapp/webhook with a high-confidence voice note logs it through the real text pipeline', async () => {
    mockVoiceParseResult = {
      items: [{ name: 'bread', quantity: 1, price: 20 }],
      total: 40,
      confidence: 90,
      uncertainties: []
    };

    const payload = {
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid.audio1', from: '+27768883002', type: 'audio', audio: { id: 'media-1' } }] } }] }]
    };
    const secret = process.env.WHATSAPP_WEBHOOK_SECRET || 'dev_whatsapp_secret_fallback_smme411';
    const rawBody = JSON.stringify(payload);
    const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

    const res = await request(app)
      .post('/api/whatsapp/webhook')
      .set('x-hub-signature-256', signature)
      .send(payload)
      .expect(200);

    // No real business is linked to this phone in the test environment, so
    // the real pipeline honestly falls through to the same onboarding
    // prompt the text-message test above gets -- what's under test here is
    // that the voice note was recognized, parsed, and prefixed, not the
    // deeper ledger-recording path (already covered by
    // message-processor's own unit tests).
    expect(res.body.reply).toContain('Voice note heard');
    expect(res.body.reply).toContain('bread');
    expect(res.body.reply).toContain('R40');
    expect(res.body.reply).toContain('90% confident');
    expect(res.body.intent).toBe('voice_unregistered');
  });

  test('POST /api/whatsapp/webhook with a low-confidence voice note asks the merchant to confirm instead of silently logging it', async () => {
    mockVoiceParseResult = {
      items: [{ name: 'something', quantity: 1, price: 15 }],
      total: 15,
      confidence: 30,
      uncertainties: ['could not hear the item clearly']
    };

    const payload = {
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid.audio2', from: '+27768883003', type: 'audio', audio: { id: 'media-2' } }] } }] }]
    };
    const secret = process.env.WHATSAPP_WEBHOOK_SECRET || 'dev_whatsapp_secret_fallback_smme411';
    const rawBody = JSON.stringify(payload);
    const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

    const res = await request(app)
      .post('/api/whatsapp/webhook')
      .set('x-hub-signature-256', signature)
      .send(payload)
      .expect(200);

    expect(res.body.reply).toContain("wasn't confident enough to log it automatically");
    expect(res.body.reply).not.toContain('R15'); // never silently logs the uncertain amount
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

