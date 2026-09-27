/** @jest-environment node */
// tests/unit/observability/sentry.test.ts
describe('backend/lib/sentry.js real Sentry HTTP integration', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = originalEnv;
  });

  test('reports not configured and never calls fetch when SENTRY_DSN is unset', async () => {
    delete process.env.SENTRY_DSN;
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as any;

    const { captureException, isSentryConfigured } = await import('../../../backend/lib/sentry.js');
    expect(isSentryConfigured()).toBe(false);

    const result = await captureException(new Error('boom'));
    expect(result.sent).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('POSTs a real Sentry store-API event with the correct auth header when SENTRY_DSN is configured', async () => {
    process.env.SENTRY_DSN = 'https://testpublickey@o123.ingest.sentry.io/456';
    const fetchSpy = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchSpy as any;

    const { captureException, isSentryConfigured } = await import('../../../backend/lib/sentry.js');
    expect(isSentryConfigured()).toBe(true);

    const result = await captureException(new Error('a real production failure'), { table: 'businesses' });
    expect(result.sent).toBe(true);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://o123.ingest.sentry.io/api/456/store/');
    expect(options.headers['X-Sentry-Auth']).toContain('sentry_key=testpublickey');

    const body = JSON.parse(options.body);
    expect(body.message).toBe('a real production failure');
    expect(body.extra.table).toBe('businesses');
    expect(body.exception.values[0].value).toBe('a real production failure');
  });

  test('falls back to sent:false without throwing when the Sentry endpoint itself errors', async () => {
    process.env.SENTRY_DSN = 'https://testpublickey@o123.ingest.sentry.io/456';
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as any;

    const { captureException } = await import('../../../backend/lib/sentry.js');
    const result = await captureException(new Error('boom'));
    expect(result.sent).toBe(false);
  });
});
