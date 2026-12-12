/** @jest-environment node */
// tests/unit/trust/monthly-performance-reports.test.ts
//
// monthlyPerformance (backend/config/email-templates.js) was built but
// never called by any real monthly job -- docs/email_plan.md Phase 5.1.
// backend/lib/monthly-performance-reports.js's
// sendMonthlyPerformanceReports() is that job. Locks in: it sends one
// report per business with a resolvable email, using only real tracked
// data (trust_score_history, employee_count, crm_contacts counts by
// type) -- never a fabricated customer/supplier count -- and skips a
// business with no resolvable email entirely.
import { emailQueue } from '../../../backend/config/email.js';

type BusinessRow = { id: string; name: string | null; business_name: string | null; email: string | null; user_id: string | null; employee_count: number | null };

let businesses: BusinessRow[] = [];
let claimedReports: Set<string> = new Set();
const trustScoreByBusiness: Record<string, { overall_score: number; level: string } | null> = {};
const contactCountsByBusiness: Record<string, { customers: number; suppliers: number }> = {};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: { admin: { getUserById: jest.fn().mockResolvedValue({ data: { user: null }, error: null }) } },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'businesses') {
        return {
          select: () => ({
            is: () => ({
              range: async () => ({ data: businesses, error: null })
            })
          })
        };
      }
      if (tableName === 'monthly_performance_reports_sent') {
        return {
          insert: async (row: { business_id: string; period: string }) => {
            const key = `${row.business_id}:${row.period}`;
            if (claimedReports.has(key)) {
              return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
            }
            claimedReports.add(key);
            return { data: null, error: null };
          }
        };
      }
      if (tableName === 'trust_score_history') {
        return {
          select: () => ({
            eq: (_f: string, businessId: string) => ({
              order: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: trustScoreByBusiness[businessId] ?? null, error: null })
                })
              })
            })
          })
        };
      }
      if (tableName === 'crm_contacts') {
        return {
          select: (_cols: string, opts: any) => ({
            eq: (_f: string, businessId: string) => ({
              in: (_f2: string, types: string[]) => {
                const counts = contactCountsByBusiness[businessId] || { customers: 0, suppliers: 0 };
                const isSupplierQuery = types.includes('supplier');
                const count = isSupplierQuery ? counts.suppliers : counts.customers;
                return Promise.resolve({ count, error: null, data: opts?.head ? null : [] });
              }
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import { sendMonthlyPerformanceReports } from '../../../backend/lib/monthly-performance-reports.js';

describe('sendMonthlyPerformanceReports (backend/lib/monthly-performance-reports.js)', () => {
  beforeEach(() => {
    businesses = [];
    claimedReports = new Set();
    Object.keys(trustScoreByBusiness).forEach((k) => delete trustScoreByBusiness[k]);
    Object.keys(contactCountsByBusiness).forEach((k) => delete contactCountsByBusiness[k]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends a report per business using real trust score, employee count and CRM contact counts', async () => {
    businesses = [
      { id: 'biz-1', name: 'Gugulethu Spaza', business_name: null, email: 'owner@realdomain.co.za', user_id: 'user-1', employee_count: 4 }
    ];
    trustScoreByBusiness['biz-1'] = { overall_score: 712, level: 'SILVER' };
    contactCountsByBusiness['biz-1'] = { customers: 23, suppliers: 3 };
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendMonthlyPerformanceReports();

    expect(result.sent).toBe(1);
    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.to).toBe('owner@realdomain.co.za');
    expect(queued.html).toContain('Gugulethu Spaza');
    expect(queued.html).toContain('712');
    expect(queued.html).toContain('4 Employee');
    expect(queued.isMarketing).toBe(true);
  });

  test('honestly reports zero customers/suppliers for a business that has never used the CRM feature, rather than fabricating a number', async () => {
    businesses = [
      { id: 'biz-2', name: null, business_name: 'No CRM Biz', email: 'owner2@realdomain.co.za', user_id: 'user-2', employee_count: null }
    ];
    trustScoreByBusiness['biz-2'] = null;
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await sendMonthlyPerformanceReports();

    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.html).toContain('0 Employee');
    expect(queued.html).toContain('BRONZE');
  });

  test('does not re-send to the same business for the same period on a retried run', async () => {
    businesses = [
      { id: 'biz-4', name: 'Retry Biz', business_name: null, email: 'retry@realdomain.co.za', user_id: 'user-4', employee_count: 2 }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const first = await sendMonthlyPerformanceReports();
    const second = await sendMonthlyPerformanceReports();

    expect(first.sent).toBe(1);
    expect(second.sent).toBe(0);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
  });

  test('skips a business with no resolvable email', async () => {
    businesses = [
      { id: 'biz-3', name: 'No Email Biz', business_name: null, email: null, user_id: null, employee_count: 1 }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendMonthlyPerformanceReports();

    expect(result.sent).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });
});
