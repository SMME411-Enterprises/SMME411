// tests/unit/email/email-service.test.ts
//
// backend/config/email.js's sendEmail() used to hardcode marketing sends
// to always "simulate via SendGrid" regardless of configuration -- no real
// SendGrid call existed anywhere, and ACTIVE_EMAIL_PROVIDER was read but
// never branched on. These tests cover the real routing now: a correctly
// configured SendGrid path makes a real v3 Mail Send API call and reports
// simulated: false; an unconfigured one honestly simulates rather than
// silently falling back to a provider the operator didn't select.
import { EmailService } from '../../../backend/config/email.js';

const ORIGINAL_ENV = { ...process.env };

function resetEnv() {
  process.env = { ...ORIGINAL_ENV };
  delete process.env.ACTIVE_EMAIL_PROVIDER;
  delete process.env.SENDGRID_API_KEY;
  delete process.env.SMTP_USERNAME;
  delete process.env.SMTP_PASSWORD;
}

describe('EmailService provider routing (backend/config/email.js)', () => {
  beforeEach(() => {
    resetEnv();
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('ACTIVE_EMAIL_PROVIDER=sendgrid with a real key makes a real SendGrid v3 API call', async () => {
    process.env.ACTIVE_EMAIL_PROVIDER = 'sendgrid';
    process.env.SENDGRID_API_KEY = 'SG.real_test_key_1234';

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 202,
      headers: { get: (name: string) => (name === 'x-message-id' ? 'sg-real-message-id' : null) },
    });
    (global as any).fetch = fetchMock;

    const service = new EmailService();
    const result = await service.sendEmail('trader@example.co.za', 'Welcome', '<p>Hi</p>', 'SMME411 <noreply@smme411.biz>', false);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.sendgrid.com/v3/mail/send');
    expect(options.headers.Authorization).toBe('Bearer SG.real_test_key_1234');
    const body = JSON.parse(options.body);
    expect(body.personalizations[0].to[0].email).toBe('trader@example.co.za');
    expect(body.from.email).toBe('noreply@smme411.biz');
    expect(body.subject).toBe('Welcome');

    expect(result.success).toBe(true);
    expect(result.simulated).toBe(false);
    expect(result.service).toBe('SendGrid (Live)');
    expect(result.messageId).toBe('sg-real-message-id');
  });

  test('a real SendGrid API error propagates rather than reporting a fabricated success', async () => {
    process.env.ACTIVE_EMAIL_PROVIDER = 'sendgrid';
    process.env.SENDGRID_API_KEY = 'SG.real_test_key_1234';

    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'The provided authorization grant is invalid' }] }),
    });

    const service = new EmailService();
    await expect(
      service.sendEmail('trader@example.co.za', 'Welcome', '<p>Hi</p>', undefined, false)
    ).rejects.toThrow(/invalid/i);
  });

  test('ACTIVE_EMAIL_PROVIDER=sendgrid with no key honestly simulates instead of falling back to GoDaddy', async () => {
    process.env.ACTIVE_EMAIL_PROVIDER = 'sendgrid';
    // No SENDGRID_API_KEY set.
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;

    const service = new EmailService();
    const result = await service.sendEmail('trader@example.co.za', 'Welcome', '<p>Hi</p>', undefined, true);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.simulated).toBe(true);
    expect(result.service).toContain('not configured');
  });

  test('a SendGrid key that does not start with "SG." (a placeholder) is treated as not configured', async () => {
    process.env.ACTIVE_EMAIL_PROVIDER = 'sendgrid';
    process.env.SENDGRID_API_KEY = 'your_sendgrid_api_key';
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;

    const service = new EmailService();
    const result = await service.sendEmail('trader@example.co.za', 'Welcome', '<p>Hi</p>', undefined, false);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.simulated).toBe(true);
  });

  test('default ACTIVE_EMAIL_PROVIDER (godaddy) with no SMTP creds simulates, never calls SendGrid', async () => {
    // ACTIVE_EMAIL_PROVIDER unset -> defaults to godaddy.
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;

    const service = new EmailService();
    const result = await service.sendEmail('trader@example.co.za', 'Welcome', '<p>Hi</p>', undefined, false);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.simulated).toBe(true);
    expect(result.service).toContain('GoDaddy');
  });

  test('getStats() reports the real configured state of both providers', () => {
    process.env.ACTIVE_EMAIL_PROVIDER = 'SendGrid'; // mixed case should still normalize
    process.env.SENDGRID_API_KEY = 'SG.real_test_key_1234';
    process.env.SMTP_USERNAME = '';
    process.env.SMTP_PASSWORD = '';

    const service = new EmailService();
    const stats = service.getStats();

    expect(stats.activeProvider).toBe('sendgrid');
    expect(stats.isSendGridConfigured).toBe(true);
  });
});
