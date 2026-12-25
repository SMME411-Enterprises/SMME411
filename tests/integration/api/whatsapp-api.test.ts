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

// Mock dependencies. whatsapp_delivery_queue gets a real in-memory store
// (supabase/migrations/508_whatsapp_delivery_retry_queue.sql) so the
// resilience tests below can verify a failed send is actually queued, and
// that the cron drain route (POST /delivery-retry/run) reads/updates it --
// every other table keeps the old insert-only, always-succeeds behavior
// the existing tests above rely on.
let mockDeliveryQueueRows: any[] = [];

function mockDeliveryQueueSelectChain(): any {
  return {
    eq: jest.fn(() => mockDeliveryQueueSelectChain()),
    lte: jest.fn(() => mockDeliveryQueueSelectChain()),
    order: jest.fn(() => mockDeliveryQueueSelectChain()),
    limit: jest.fn(() => Promise.resolve({
      data: mockDeliveryQueueRows.filter((r) => r.status === 'pending'),
      error: null
    }))
  };
}

function mockDeliveryQueueFrom(table: string): any {
  if (table !== 'whatsapp_delivery_queue') {
    return { insert: jest.fn().mockResolvedValue({ error: null }) };
  }
  return {
    insert: jest.fn((row: any) => {
      mockDeliveryQueueRows.push({
        id: `row-${mockDeliveryQueueRows.length}`,
        attempts: 0,
        max_attempts: 5,
        status: 'pending',
        created_at: new Date().toISOString(),
        ...row
      });
      return Promise.resolve({ error: null });
    }),
    select: jest.fn(() => mockDeliveryQueueSelectChain()),
    update: jest.fn((patch: any) => ({
      eq: jest.fn((_col: string, id: string) => {
        const row = mockDeliveryQueueRows.find((r) => r.id === id);
        if (row) Object.assign(row, patch);
        return Promise.resolve({ error: null });
      })
    }))
  };
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((table: string) => mockDeliveryQueueFrom(table))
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
  beforeEach(() => {
    mockDeliveryQueueRows = [];
  });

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

  // Resilience: a reply that was already computed but failed to send
  // (supabase/migrations/508_whatsapp_delivery_retry_queue.sql) must be
  // queued for retry, not just logged and dropped.
  test('POST /api/whatsapp/webhook queues the reply for retry when the Meta send fails', async () => {
    const originalToken = process.env.WHATSAPP_TOKEN;
    const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
    const originalFetch = global.fetch;
    process.env.WHATSAPP_TOKEN = 'test-meta-token';
    process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
    global.fetch = jest.fn().mockRejectedValue(new Error('fetch failed')) as any;

    try {
      const payload = { from: '+27768883010', text: 'hi' };
      const secret = process.env.WHATSAPP_WEBHOOK_SECRET || 'dev_whatsapp_secret_fallback_smme411';
      const rawBody = JSON.stringify(payload);
      const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

      const res = await request(app)
        .post('/api/whatsapp/webhook')
        .set('x-hub-signature-256', signature)
        .send(payload)
        .expect(200);

      expect(res.body.outgoingDispatch).toEqual({ sent: false, reason: 'send_failed' });
      expect(mockDeliveryQueueRows).toHaveLength(1);
      expect(mockDeliveryQueueRows[0]).toMatchObject({
        provider: 'meta',
        phone: '+27768883010',
        message_text: res.body.reply,
        status: 'pending',
        attempts: 0
      });
    } finally {
      global.fetch = originalFetch;
      process.env.WHATSAPP_TOKEN = originalToken;
      process.env.WHATSAPP_PHONE_ID = originalPhoneId;
    }
  });

  describe('POST /api/whatsapp/delivery-retry/run (cron secret only)', () => {
    const ORIGINAL_CRON_SECRET = process.env.CRON_SECRET;

    afterEach(() => {
      process.env.CRON_SECRET = ORIGINAL_CRON_SECRET;
    });

    test('fails closed when CRON_SECRET is not configured on the server', async () => {
      delete process.env.CRON_SECRET;
      await request(app)
        .post('/api/whatsapp/delivery-retry/run')
        .set('x-cron-secret', 'anything')
        .expect(503);
    });

    test('rejects a missing or wrong cron secret', async () => {
      process.env.CRON_SECRET = 'the-real-secret';
      await request(app).post('/api/whatsapp/delivery-retry/run').expect(401);
      await request(app)
        .post('/api/whatsapp/delivery-retry/run')
        .set('x-cron-secret', 'wrong-secret')
        .expect(401);
    });

    test('resends a queued message and marks it completed on success', async () => {
      process.env.CRON_SECRET = 'the-real-secret';
      mockDeliveryQueueRows.push({
        id: 'queued-1',
        provider: 'meta',
        phone: '+27768883011',
        message_text: 'Your funding decision: approved.',
        status: 'pending',
        attempts: 0,
        max_attempts: 5,
        created_at: new Date().toISOString()
      });

      const originalToken = process.env.WHATSAPP_TOKEN;
      const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
      const originalFetch = global.fetch;
      process.env.WHATSAPP_TOKEN = 'test-meta-token';
      process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ messages: [{ id: 'wamid.retry' }] })
      }) as any;

      try {
        const res = await request(app)
          .post('/api/whatsapp/delivery-retry/run')
          .set('x-cron-secret', 'the-real-secret')
          .expect(200);

        expect(res.body).toMatchObject({ success: true, attempted: 1, completed: 1, failed: 0, stillPending: 0 });
        expect(mockDeliveryQueueRows[0].status).toBe('completed');
        expect(mockDeliveryQueueRows[0].attempts).toBe(1);
      } finally {
        global.fetch = originalFetch;
        process.env.WHATSAPP_TOKEN = originalToken;
        process.env.WHATSAPP_PHONE_ID = originalPhoneId;
      }
    });

    test('backs off (without permanently failing) on a retry that fails again but has attempts left', async () => {
      process.env.CRON_SECRET = 'the-real-secret';
      mockDeliveryQueueRows.push({
        id: 'queued-2',
        provider: 'meta',
        phone: '+27768883012',
        message_text: 'Your funding decision: approved.',
        status: 'pending',
        attempts: 2,
        max_attempts: 5,
        created_at: new Date().toISOString()
      });

      const originalToken = process.env.WHATSAPP_TOKEN;
      const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
      const originalFetch = global.fetch;
      process.env.WHATSAPP_TOKEN = 'test-meta-token';
      process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
      global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'still down' }) }) as any;

      try {
        const res = await request(app)
          .post('/api/whatsapp/delivery-retry/run')
          .set('x-cron-secret', 'the-real-secret')
          .expect(200);

        expect(res.body).toMatchObject({ success: true, attempted: 1, completed: 0, failed: 0, stillPending: 1 });
        expect(mockDeliveryQueueRows[0].status).toBe('pending');
        expect(mockDeliveryQueueRows[0].attempts).toBe(3);
        expect(new Date(mockDeliveryQueueRows[0].next_attempt_at).getTime()).toBeGreaterThan(Date.now());
      } finally {
        global.fetch = originalFetch;
        process.env.WHATSAPP_TOKEN = originalToken;
        process.env.WHATSAPP_PHONE_ID = originalPhoneId;
      }
    });

    test('gives up and marks permanently failed once max_attempts is reached', async () => {
      process.env.CRON_SECRET = 'the-real-secret';
      mockDeliveryQueueRows.push({
        id: 'queued-3',
        provider: 'meta',
        phone: '+27768883013',
        message_text: 'Your funding decision: approved.',
        status: 'pending',
        attempts: 4,
        max_attempts: 5,
        created_at: new Date().toISOString()
      });

      const originalToken = process.env.WHATSAPP_TOKEN;
      const originalPhoneId = process.env.WHATSAPP_PHONE_ID;
      const originalFetch = global.fetch;
      process.env.WHATSAPP_TOKEN = 'test-meta-token';
      process.env.WHATSAPP_PHONE_ID = 'test-phone-id';
      global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'still down' }) }) as any;

      try {
        const res = await request(app)
          .post('/api/whatsapp/delivery-retry/run')
          .set('x-cron-secret', 'the-real-secret')
          .expect(200);

        expect(res.body).toMatchObject({ success: true, attempted: 1, completed: 0, failed: 1, stillPending: 0 });
        expect(mockDeliveryQueueRows[0].status).toBe('failed');
        expect(mockDeliveryQueueRows[0].attempts).toBe(5);
      } finally {
        global.fetch = originalFetch;
        process.env.WHATSAPP_TOKEN = originalToken;
        process.env.WHATSAPP_PHONE_ID = originalPhoneId;
      }
    });
  });
});

