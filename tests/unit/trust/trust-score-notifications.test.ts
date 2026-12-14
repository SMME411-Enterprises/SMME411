/** @jest-environment node */
// tests/unit/trust/trust-score-notifications.test.ts
//
// trustScoreUpdate (backend/config/email-templates.js) was built but never
// called by the real trust-score recalculation flow -- docs/email_plan.md
// Phase 5.1. backend/lib/trust-score-notifications.js's
// maybeSendTrustScoreUpdateEmail is that trigger, called from every real
// TrustScoreEngine.addPoints() caller (backend/routes/business.js,
// kazang.js, trust/scoring.js). This locks in: it only fires on an actual
// upgrade (never a downgrade), it falls back to the owning Supabase Auth
// user's email when the business row has none, and it no-ops cleanly when
// there's nothing to notify.
import { emailQueue } from '../../../backend/config/email.js';

// The real query (backend/lib/trust-score-notifications.js) only ever
// selects `business_name, user_id` from `businesses` -- never `name`, so
// this mock's shape matches that rather than including a `name` field no
// real row load would ever populate.
type BusinessRow = {
  business_name: string | null;
  email: string | null;
  user_id: string | null;
};

let businessRow: BusinessRow | null = null;
let authUserEmail: string | null = null;

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      admin: {
        getUserById: jest.fn().mockImplementation(async () => ({
          data: { user: authUserEmail ? { email: authUserEmail } : null },
          error: null
        }))
      }
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'businesses') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: businessRow, error: null })
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

import { maybeSendTrustScoreUpdateEmail } from '../../../backend/lib/trust-score-notifications.js';

describe('maybeSendTrustScoreUpdateEmail (backend/lib/trust-score-notifications.js)', () => {
  beforeEach(() => {
    businessRow = null;
    authUserEmail = null;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sends trustScoreUpdate on a real upgrade, using the business row email', async () => {
    businessRow = { business_name: 'Gugulethu Spaza', email: 'owner@realdomain.co.za', user_id: 'user-1' };
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await maybeSendTrustScoreUpdateEmail('biz-1', { levelChanged: true, previousScore: 580, overall: 620, level: 'SILVER' });

    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    const queued = enqueueSpy.mock.calls[0][0] as any;
    expect(queued.to).toBe('owner@realdomain.co.za');
    expect(queued.html).toContain('Gugulethu Spaza');
    expect(queued.html).toContain('620');
  });

  test('falls back to the owning Supabase Auth user email when the business row has none', async () => {
    businessRow = { business_name: 'My New Business', email: null, user_id: 'user-2' };
    authUserEmail = 'trader@realdomain.co.za';
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await maybeSendTrustScoreUpdateEmail('biz-2', { levelChanged: true, previousScore: 580, overall: 620, level: 'SILVER' });

    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    expect((enqueueSpy.mock.calls[0][0] as any).to).toBe('trader@realdomain.co.za');
  });

  test('does not send when the level did not actually change', async () => {
    businessRow = { business_name: 'Steady Biz', email: 'owner@realdomain.co.za', user_id: 'user-3' };
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await maybeSendTrustScoreUpdateEmail('biz-3', { levelChanged: false, overall: 620, level: 'SILVER' });

    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('does not send on a downgrade (e.g. a reversed/voided ledger entry)', async () => {
    businessRow = { business_name: 'Reversed Biz', email: 'owner@realdomain.co.za', user_id: 'user-4' };
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await maybeSendTrustScoreUpdateEmail('biz-4', { levelChanged: true, previousScore: 620, overall: 580, level: 'BRONZE' });

    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  test('does not send when neither the business nor its owner has a resolvable email', async () => {
    businessRow = { business_name: 'No Email Biz', email: null, user_id: 'user-5' };
    authUserEmail = null;
    const enqueueSpy = jest.spyOn(emailQueue, 'enqueue').mockResolvedValue({ id: 'q' } as any);

    await maybeSendTrustScoreUpdateEmail('biz-5', { levelChanged: true, previousScore: 580, overall: 620, level: 'SILVER' });

    expect(enqueueSpy).not.toHaveBeenCalled();
  });
});
