/** @jest-environment node */
// tests/unit/trust/investor-weekly-report.test.ts
//
// backend/lib/investor-weekly-report.js's sendInvestorWeeklyReports() had
// no claim-then-send dedup at all, unlike its three sibling cron email
// jobs (funder-portfolio-report.js, monthly-performance-reports.js,
// certificate-expiry-reminders.js) -- a retried curl call or a manually
// re-triggered run would re-send that week's report to every subscriber
// a second time. Locks in the fix: claims (email, week_ending) via
// investor_weekly_reports_sent before enqueueing, skipping a retried send.
import { emailQueue } from '../../../backend/config/email.js';

type SubscriberRow = { email: string; name: string | null; active: boolean };

let subscribers: SubscriberRow[] = [];
let claimedReports: Set<string> = new Set();

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'investor_report_subscriptions') {
        return {
          select: () => ({
            eq: async () => ({ data: subscribers.filter((s) => s.active), error: null })
          })
        };
      }
      if (tableName === 'investor_weekly_reports_sent') {
        return {
          insert: async (row: { email: string; week_ending: string }) => {
            const key = `${row.email}:${row.week_ending}`;
            if (claimedReports.has(key)) {
              return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
            }
            claimedReports.add(key);
            return { data: null, error: null };
          }
        };
      }
      if (tableName === 'businesses' || tableName === 'certificate_audit_logs') {
        return {
          select: () => ({
            gte: async () => ({ count: 0, data: [], error: null }),
            then: (resolve: any) => Promise.resolve({ count: 0, data: [], error: null }).then(resolve)
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import { sendInvestorWeeklyReports } from '../../../backend/lib/investor-weekly-report.js';

describe('sendInvestorWeeklyReports (backend/lib/investor-weekly-report.js)', () => {
  beforeEach(() => {
    subscribers = [];
    claimedReports = new Set();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends a report per active subscriber', async () => {
    subscribers = [{ email: 'investor@fund.example', name: 'Gauteng Fund', active: true }];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendInvestorWeeklyReports();

    expect(result.sent).toBe(1);
    expect(result.checked).toBe(1);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    expect(enqueueSpy.mock.calls[0][0]).toMatchObject({ to: 'investor@fund.example' });
  });

  test('skips an inactive subscriber', async () => {
    subscribers = [{ email: 'gone@fund.example', name: 'Inactive Fund', active: false }];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendInvestorWeeklyReports();

    expect(result.sent).toBe(0);
    expect(result.checked).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('does not re-send to the same subscriber for the same week on a retried run', async () => {
    subscribers = [{ email: 'retry@fund.example', name: 'Retry Fund', active: true }];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const first = await sendInvestorWeeklyReports();
    const second = await sendInvestorWeeklyReports();

    expect(first.sent).toBe(1);
    expect(second.sent).toBe(0);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
  });
});
