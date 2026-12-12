/** @jest-environment node */
// tests/unit/integrations/make-dispatcher.test.ts
//
// Covers the real outbound half of the Make.com event bridge
// (supabase/migrations/462_make_integration.sql): dispatchToMake() must
// never throw regardless of how many subscriptions exist or whether
// delivery succeeds, and must record one make_webhook_deliveries row per
// attempt either way.
//
// isUnsafeWebhookUrl is mocked here (defaulting to "safe") because it
// does a real DNS lookup, which this sandboxed test environment can't
// perform for the fake test hostnames below -- that would make every
// delivery fail closed regardless of the dispatcher logic this file is
// actually testing. Its own SSRF-guard correctness is this function's
// own concern, not the dispatcher's; the "blocks an unsafe URL" test
// near the bottom covers the dispatcher's side of that integration.
import { isUnsafeWebhookUrl } from '../../../backend/lib/webhookAuth.js';
jest.mock('../../../backend/lib/webhookAuth.js', () => ({
  isUnsafeWebhookUrl: jest.fn().mockResolvedValue(false)
}));

import { dispatchToMake, sendTestEvent } from '../../../backend/lib/make-dispatcher.js';

function buildMockSupabase({ subscriptions = [], singleSubscription = null } = {}) {
  const inserted: any[] = [];
  const supabase = {
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'make_event_subscriptions') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => Promise.resolve({ data: subscriptions, error: null }),
              single: async () => (singleSubscription
                ? { data: singleSubscription, error: null }
                : { data: null, error: { message: 'not found' } })
            })
          })
        };
      }
      if (table === 'make_webhook_deliveries') {
        return {
          insert: (row: any) => {
            inserted.push(row);
            return Promise.resolve({ error: null });
          }
        };
      }
      throw new Error(`Unexpected table in test: ${table}`);
    })
  };
  return { supabase, inserted };
}

describe('dispatchToMake', () => {
  const originalFetch = global.fetch;
  const originalSecret = process.env.MAKE_WEBHOOK_SECRET;

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.MAKE_WEBHOOK_SECRET = originalSecret;
    jest.restoreAllMocks();
  });

  test('does nothing and never throws when no subscriptions exist for the event type', async () => {
    const { supabase } = buildMockSupabase({ subscriptions: [] });
    await expect(dispatchToMake(supabase, 'trust_tier_changed', { foo: 'bar' }, 'biz-1')).resolves.toBeUndefined();
  });

  test('refuses to fetch and records a failed delivery when isUnsafeWebhookUrl flags the subscription (SSRF guard)', async () => {
    (isUnsafeWebhookUrl as jest.Mock).mockResolvedValueOnce(true);
    const sub = { id: 'sub-unsafe', webhook_url: 'https://169.254.169.254/latest/meta-data/' };
    const { supabase, inserted } = buildMockSupabase({ subscriptions: [sub] });
    global.fetch = jest.fn();

    await dispatchToMake(supabase, 'cipc_verified', {}, 'biz-unsafe');

    expect(global.fetch).not.toHaveBeenCalled();
    expect(inserted).toHaveLength(1);
    expect(inserted[0].success).toBe(false);
    expect(inserted[0].error).toMatch(/private, loopback, or link-local/);
  });

  test('POSTs a signed payload to each active subscription and records a successful delivery', async () => {
    process.env.MAKE_WEBHOOK_SECRET = 'test-secret';
    const sub = { id: 'sub-1', webhook_url: 'https://hook.make.com/abc' };
    const { supabase, inserted } = buildMockSupabase({ subscriptions: [sub] });

    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });

    await dispatchToMake(supabase, 'cipc_verified', { registration_number: '2026/089452/07' }, 'biz-1');

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options]: [string, any] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://hook.make.com/abc');
    expect(options.method).toBe('POST');
    expect(options.headers['X-SMME411-Signature']).toMatch(/^sha256=/);
    const body = JSON.parse(options.body);
    expect(body.event_type).toBe('cipc_verified');
    expect(body.business_id).toBe('biz-1');
    expect(body.data.registration_number).toBe('2026/089452/07');

    expect(inserted).toHaveLength(1);
    expect(inserted[0].success).toBe(true);
    expect(inserted[0].subscription_id).toBe('sub-1');
  });

  test('records a failed delivery (and does not throw) when the webhook returns a non-2xx', async () => {
    const sub = { id: 'sub-2', webhook_url: 'https://hook.make.com/fails' };
    const { supabase, inserted } = buildMockSupabase({ subscriptions: [sub] });

    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

    await expect(dispatchToMake(supabase, 'funding_decision', {}, 'biz-2')).resolves.toBeUndefined();

    expect(inserted).toHaveLength(1);
    expect(inserted[0].success).toBe(false);
    expect(inserted[0].http_status).toBe(500);
  });

  test('records a failed delivery (and does not throw) when fetch itself rejects', async () => {
    const sub = { id: 'sub-3', webhook_url: 'https://hook.make.com/unreachable' };
    const { supabase, inserted } = buildMockSupabase({ subscriptions: [sub] });

    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

    await expect(dispatchToMake(supabase, 'trust_tier_changed', {}, 'biz-3')).resolves.toBeUndefined();

    expect(inserted).toHaveLength(1);
    expect(inserted[0].success).toBe(false);
    expect(inserted[0].error).toMatch(/network error/);
  });

  test('does not sign the payload when MAKE_WEBHOOK_SECRET is unset', async () => {
    delete process.env.MAKE_WEBHOOK_SECRET;
    const sub = { id: 'sub-4', webhook_url: 'https://hook.make.com/unsigned' };
    const { supabase } = buildMockSupabase({ subscriptions: [sub] });

    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });

    await dispatchToMake(supabase, 'cipc_verified', {}, 'biz-4');

    const [, options]: [string, any] = (global.fetch as jest.Mock).mock.calls[0];
    expect(options.headers['X-SMME411-Signature']).toBeUndefined();
  });
});

describe('sendTestEvent', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('throws when the subscription does not exist', async () => {
    const { supabase } = buildMockSupabase({ singleSubscription: null });
    await expect(sendTestEvent(supabase, 'missing-id')).rejects.toThrow('Subscription not found');
  });

  test('sends a test payload to a real subscription', async () => {
    const sub = { id: 'sub-5', webhook_url: 'https://hook.make.com/test', event_type: 'cipc_verified' };
    const { supabase, inserted } = buildMockSupabase({ singleSubscription: sub });
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });

    await sendTestEvent(supabase, 'sub-5');

    expect(global.fetch).toHaveBeenCalledWith('https://hook.make.com/test', expect.any(Object));
    expect(inserted).toHaveLength(1);
    expect(inserted[0].payload.data.test).toBe(true);
  });
});
