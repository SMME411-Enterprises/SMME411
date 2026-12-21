/** @jest-environment node */
// tests/unit/certificates/certificate-expiry-reminders.test.ts
//
// complianceAlert (backend/config/email-templates.js) was built but never
// called -- docs/email_plan.md Phase 5.1. backend/lib/
// certificate-expiry-reminders.js's sendCertificateExpiryReminders() is
// the real trigger: it checks the real `certifications` table's real
// expiry_date and sends a reminder at exactly 30/14/7 days out. This
// locks in: it fires only on those exact day counts, resolves the
// recipient email with the same business-row-then-owner fallback as the
// other notification helpers, and skips cleanly when there's nothing to
// send.
import { emailQueue } from '../../../backend/config/email.js';

type CertRow = { id: string; business_id: string; level: string; expiry_date: string };
// The real query (backend/lib/certificate-expiry-reminders.js) only ever
// selects `business_name, user_id` from `businesses` -- never `name`, so
// this mock's shape matches that rather than including a `name` field no
// real row load would ever populate.
type BusinessRow = { business_name: string | null; email: string | null; user_id: string | null };

let certifications: CertRow[] = [];
let claimedReminders: Set<string> = new Set();
const businesses: Record<string, BusinessRow> = {
  'biz-1': { business_name: 'Gugulethu Spaza', email: 'owner@realdomain.co.za', user_id: 'user-1' }
};

function daysFromNowISODate(days: number): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'certifications') {
        return {
          select: () => ({
            eq: () => ({
              gte: () => ({
                lte: () => ({
                  range: async (from: number, to: number) => ({ data: certifications.slice(from, to + 1), error: null })
                })
              })
            })
          })
        };
      }
      if (tableName === 'businesses') {
        return {
          select: () => ({
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: businesses[value] || null, error: null })
            })
          })
        };
      }
      if (tableName === 'certificate_expiry_reminders_sent') {
        return {
          insert: async (row: { certification_id: string; reminder_days: number }) => {
            const key = `${row.certification_id}:${row.reminder_days}`;
            if (claimedReminders.has(key)) {
              return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
            }
            claimedReminders.add(key);
            return { data: null, error: null };
          }
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

// The 7-day checkpoint also calls quietAIEngine.notifyIfAppropriate(),
// which uses its own separate Supabase client (src/lib/supabase/
// serverClient.ts), not backend/shared.js's -- without this mock it falls
// through to a real network call against the placeholder URL
// (src/lib/supabase/serverClient.ts's getServerSupabaseUrl() fallback) and
// times out. Mirrors tests/unit/ai/quiet-ai-engine.test.ts's own mock.
jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          gte: async () => ({ count: 0, error: null }),
          order: () => ({ limit: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) })
        })
      }),
      insert: async () => ({ error: null })
    })
  })
}));

import { sendCertificateExpiryReminders } from '../../../backend/lib/certificate-expiry-reminders.js';

describe('sendCertificateExpiryReminders (backend/lib/certificate-expiry-reminders.js)', () => {
  beforeEach(() => {
    certifications = [];
    claimedReminders = new Set();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends complianceAlert for a certification expiring in exactly 30 days', async () => {
    certifications = [{ id: 'cert-1', business_id: 'biz-1', level: 'verified', expiry_date: daysFromNowISODate(30) }];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendCertificateExpiryReminders();

    expect(result.sent).toBe(1);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.to).toBe('owner@realdomain.co.za');
    expect(queued.html).toContain('Gugulethu Spaza');
    expect(queued.html).toContain('30 days');
  });

  test('does not send for a certification expiring in 29 or 15 days (off the exact 30/14/7 checkpoints)', async () => {
    certifications = [
      { id: 'cert-2', business_id: 'biz-1', level: 'verified', expiry_date: daysFromNowISODate(29) },
      { id: 'cert-3', business_id: 'biz-1', level: 'verified', expiry_date: daysFromNowISODate(15) }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendCertificateExpiryReminders();

    expect(result.sent).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('sends for 14-day and 7-day checkpoints too', async () => {
    certifications = [
      { id: 'cert-4', business_id: 'biz-1', level: 'trusted', expiry_date: daysFromNowISODate(14) },
      { id: 'cert-5', business_id: 'biz-1', level: 'elite', expiry_date: daysFromNowISODate(7) }
    ];
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendCertificateExpiryReminders();

    expect(result.sent).toBe(2);
    expect(enqueueSpy).toHaveBeenCalledTimes(2);
  });

  test('does not re-send a reminder already claimed for the same (certification, day) pair', async () => {
    certifications = [{ id: 'cert-7', business_id: 'biz-1', level: 'verified', expiry_date: daysFromNowISODate(30) }];
    claimedReminders.add('cert-7:30');
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendCertificateExpiryReminders();

    expect(result.sent).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('skips a certification whose business has no resolvable email', async () => {
    certifications = [{ id: 'cert-6', business_id: 'biz-no-email', level: 'member', expiry_date: daysFromNowISODate(7) }];
    businesses['biz-no-email'] = { business_name: 'No Email Biz', email: null, user_id: null };
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    const result = await sendCertificateExpiryReminders();

    expect(result.sent).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();
  });
});
