/** @jest-environment node */
// tests/integration/api/scheduled-emails-api.test.ts
//
// backend/routes/scheduled-emails.js -- the cron-facing routes wiring
// complianceAlert and monthlyPerformance (docs/email_plan.md Phase 5.1)
// to real scheduled jobs for the first time. Checks the shared
// requireCronSecret gate (backend/middleware/cronAuth.js); the actual
// send logic is covered separately by tests/unit/certificates/
// certificate-expiry-reminders.test.ts and tests/unit/trust/
// monthly-performance-reports.test.ts.
import request from 'supertest';

const mockSendCertificateExpiryReminders = jest.fn().mockResolvedValue({ sent: 2, checked: 5 });
const mockSendMonthlyPerformanceReports = jest.fn().mockResolvedValue({ sent: 10, checked: 12 });

jest.mock('../../../backend/lib/certificate-expiry-reminders.js', () => ({
  sendCertificateExpiryReminders: mockSendCertificateExpiryReminders
}));

jest.mock('../../../backend/lib/monthly-performance-reports.js', () => ({
  sendMonthlyPerformanceReports: mockSendMonthlyPerformanceReports
}));

import { app } from '../../../backend/server.js';

const ORIGINAL_CRON_SECRET = process.env.CRON_SECRET;

afterEach(() => {
  process.env.CRON_SECRET = ORIGINAL_CRON_SECRET;
  mockSendCertificateExpiryReminders.mockClear();
  mockSendMonthlyPerformanceReports.mockClear();
});

describe('POST /api/scheduled-emails/certificate-expiry-reminders (cron secret only)', () => {
  test('fails closed when CRON_SECRET is not configured on the server', async () => {
    delete process.env.CRON_SECRET;
    await request(app)
      .post('/api/scheduled-emails/certificate-expiry-reminders')
      .set('x-cron-secret', 'anything')
      .expect(503);
  });

  test('rejects a missing or wrong cron secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    await request(app).post('/api/scheduled-emails/certificate-expiry-reminders').expect(401);
    await request(app)
      .post('/api/scheduled-emails/certificate-expiry-reminders')
      .set('x-cron-secret', 'wrong-secret')
      .expect(401);
  });

  test('runs the real reminder job with the correct secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    const res = await request(app)
      .post('/api/scheduled-emails/certificate-expiry-reminders')
      .set('x-cron-secret', 'the-real-secret')
      .expect(200);

    expect(res.body).toEqual({ success: true, sent: 2, checked: 5 });
    expect(mockSendCertificateExpiryReminders).toHaveBeenCalledTimes(1);
  });
});

describe('POST /api/scheduled-emails/monthly-performance-reports (cron secret only)', () => {
  test('rejects an unauthenticated request', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    await request(app).post('/api/scheduled-emails/monthly-performance-reports').expect(401);
  });

  test('runs the real monthly report job with the correct secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    const res = await request(app)
      .post('/api/scheduled-emails/monthly-performance-reports')
      .set('x-cron-secret', 'the-real-secret')
      .expect(200);

    expect(res.body).toEqual({ success: true, sent: 10, checked: 12 });
    expect(mockSendMonthlyPerformanceReports).toHaveBeenCalledTimes(1);
  });
});
