// tests/unit/whatchimp-broadcast.test.ts
//
// sendBroadcastCampaign (src/lib/whatsapp/whatchimp-client.ts) used to
// await one recipient at a time -- a broadcast of a few hundred numbers
// meant a few hundred sequential provider round-trips. It now sends up
// to 5 concurrently via a bounded-concurrency helper; this test is the
// regression guard that the per-recipient results array still comes back
// correctly ordered and accounted for (one real failure among several
// successes, under real concurrent execution) rather than relying on
// call order.
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation(() => {
      const builder: any = {
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => ({ data: null, error: null }), // isOptedOut: nobody opted out
        then: (resolve: any) => resolve({ data: [], error: null }),
      };
      return builder;
    }),
  })),
}));

const ORIGINAL_ENV = { ...process.env };

describe('sendBroadcastCampaign concurrency correctness', () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    process.env.WHATCHIMP_API_KEY = 'test-whatchimp-key';
    process.env.WHATCHIMP_PHONE_NUMBER_ID = 'test-phone-id';
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('a mid-batch failure is attributed to the right recipient, not misaligned by concurrency', async () => {
    const { sendBroadcastCampaign } = await import('../../src/lib/whatsapp/whatchimp-client');

    const recipients = Array.from({ length: 8 }, (_, i) => ({
      phone: `+2782000000${i}`,
      variables: ['Test Business'],
    }));

    (global as any).fetch = jest.fn().mockImplementation(async (_url: string, options: any) => {
      const body = JSON.parse(options.body);
      const failing = body.to === recipients[3].phone.replace(/[^0-9+]/g, '');
      // Slightly vary latency so recipients don't resolve in call order --
      // this is exactly the scenario that would expose a misaligned
      // results array if indices were assigned by completion order
      // instead of by the original recipient index.
      await new Promise((r) => setTimeout(r, failing ? 1 : Math.random() * 5));
      if (failing) {
        return { ok: false, status: 500, text: async () => 'provider error' };
      }
      return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.test' }] }) };
    });

    const result = await sendBroadcastCampaign('Test Campaign', 'welcome_business', recipients);

    expect(result.totalRecipients).toBe(8);
    expect(result.successful).toBe(7);
    expect(result.failed).toBe(1);
    expect(result.results).toHaveLength(8);
    // The failure must be recorded against recipients[3] specifically,
    // not whichever recipient happened to finish at that array position.
    expect(result.results[3].phone).toBe(recipients[3].phone.replace(/[^0-9+]/g, ''));
    expect(result.results[3].status).toBe('failed');
    result.results.forEach((r, i) => {
      if (i !== 3) expect(r.status).not.toBe('failed');
    });
  });
});
