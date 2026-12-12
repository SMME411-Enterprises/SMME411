/** @jest-environment node */
// tests/unit/trust/funder-portfolio-report.test.ts
//
// backend/lib/funder-portfolio-report.js's sendFunderPortfolioReports()
// is the funder-side counterpart to monthly-performance-reports.js.
// Locks in: it sends one report per active, emailable funder, computing
// real counts/amounts from that funder's own funding_applications rows
// at send time (never a cached counter), only counts a 'disbursed'
// application as real money moved, computes average decision time only
// from applications with a real decisionDate, claims the send before
// enqueueing (no double-send on a retried run), and skips an inactive
// or emailless funder entirely.
import { emailQueue } from '../../../backend/config/email.js';

type FunderRow = { id: string; name: string; email: string | null; subscription_active: boolean };
type ApplicationRow = { amount: number; status: string; created_at: string; funder_decision: any };

let funders: FunderRow[] = [];
let claimedReports: Set<string> = new Set();
const applicationsByFunder: Record<string, ApplicationRow[]> = {};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'funder_profiles') {
        return {
          select: () => ({
            eq: () => ({
              not: async () => ({
                data: funders.filter(f => f.subscription_active),
                error: null
              })
            })
          })
        };
      }
      if (tableName === 'funder_portfolio_reports_sent') {
        return {
          insert: async (row: { funder_id: string; period: string }) => {
            const key = `${row.funder_id}:${row.period}`;
            if (claimedReports.has(key)) {
              return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
            }
            claimedReports.add(key);
            return { data: null, error: null };
          }
        };
      }
      if (tableName === 'funding_applications') {
        return {
          select: () => ({
            eq: (_f: string, funderId: string) => Promise.resolve({ data: applicationsByFunder[funderId] || [], error: null })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import { sendFunderPortfolioReports } from '../../../backend/lib/funder-portfolio-report.js';

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}

describe('sendFunderPortfolioReports (backend/lib/funder-portfolio-report.js)', () => {
  beforeEach(() => {
    funders = [];
    claimedReports = new Set();
    Object.keys(applicationsByFunder).forEach(k => delete applicationsByFunder[k]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends a report per active funder with real application counts and amounts', async () => {
    funders = [{ id: 'funder-1', name: 'SEFA', email: 'portfolio@sefa.example', subscription_active: true }];
    applicationsByFunder['funder-1'] = [
      { amount: 50000, status: 'disbursed', created_at: daysAgo(10), funder_decision: { decisionDate: daysAgo(8) } },
      { amount: 20000, status: 'approved', created_at: daysAgo(5), funder_decision: { decisionDate: daysAgo(3) } },
      { amount: 15000, status: 'rejected', created_at: daysAgo(20), funder_decision: { decisionDate: daysAgo(18) } },
      { amount: 10000, status: 'pending', created_at: daysAgo(2), funder_decision: null }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendFunderPortfolioReports();

    expect(result.sent).toBe(1);
    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.to).toBe('portfolio@sefa.example');
    expect(queued.html).toContain('SEFA');
    expect(queued.html).toContain('R50,000'); // total disbursed
    expect(queued.html).toContain('R20,000'); // approved, not yet disbursed
    expect(queued.html).toContain('R10,000'); // pending amount
    expect(queued.isMarketing).toBe(true);
  });

  test('computes average decision time only from applications with a real decisionDate', async () => {
    funders = [{ id: 'funder-2', name: 'Lender Co', email: 'reports@lender.example', subscription_active: true }];
    applicationsByFunder['funder-2'] = [
      { amount: 10000, status: 'approved', created_at: daysAgo(10), funder_decision: { decisionDate: daysAgo(5) } }, // 5 days
      { amount: 10000, status: 'pending', created_at: daysAgo(1), funder_decision: null } // never decided -- excluded
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await sendFunderPortfolioReports();

    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.html).toContain('5 day(s)');
  });

  test('does not re-send to the same funder for the same period on a retried run', async () => {
    funders = [{ id: 'funder-3', name: 'Retry Lender', email: 'retry@lender.example', subscription_active: true }];
    applicationsByFunder['funder-3'] = [];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const first = await sendFunderPortfolioReports();
    const second = await sendFunderPortfolioReports();

    expect(first.sent).toBe(1);
    expect(second.sent).toBe(0);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
  });

  test('skips an inactive funder and a funder with no email', async () => {
    funders = [
      { id: 'funder-4', name: 'Inactive Lender', email: 'inactive@lender.example', subscription_active: false },
      { id: 'funder-5', name: 'No Email Lender', email: null, subscription_active: true }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendFunderPortfolioReports();

    expect(result.sent).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });
});
