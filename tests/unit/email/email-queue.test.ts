// tests/unit/email/email-queue.test.ts
//
// EmailQueue.process() used to always operate on queue[0], and on a
// failure it held `isProcessing` (blocking ANY other queued email) for
// the entire retry backoff delay (5s/15s/30s) before even looking at the
// rest of the queue. One slow/failing recipient could add up to ~50s of
// pure delay to every unrelated email queued behind it. process() now
// scans for the first item that's actually ready to send, so a failing
// item's backoff no longer blocks the rest of the queue.
import { emailQueue } from '../../../backend/config/email.js';

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => {
      // update(...).eq('id', id) is awaited directly by
      // removeQueueItemFromDb, and chained further with .in().select()
      // by claimQueueItem's atomic claim -- this builder supports both:
      // thenable at .eq() (resolves { error: null }), and .select()
      // resolves a real row so every claim succeeds (single-worker test,
      // no concurrent claimant to simulate here).
      const updateBuilder: any = {
        eq: () => updateBuilder,
        in: () => updateBuilder,
        select: async () => ({ data: [{ id: 'mock-claim' }], error: null }),
        then: (resolve: any) => resolve({ error: null }),
      };
      return {
        select: () => ({ in: () => ({ order: async () => ({ data: [], error: null }) }) }),
        insert: async () => ({ error: null }),
        update: () => updateBuilder,
        upsert: async () => ({ error: null })
      };
    })
  }
}));

describe('EmailQueue head-of-line blocking (backend/config/email.js)', () => {
  beforeEach(() => {
    // Drain any state left over from a previous test/module load.
    emailQueue.queue.length = 0;
  });

  test('a failing item in retry backoff does not block a later, unrelated email from sending', async () => {
    const sendSpy = jest.spyOn(emailQueue.emailService, 'sendEmail').mockImplementation(async (to: string) => {
      if (to === 'fails@example.co.za') {
        throw new Error('simulated SMTP failure');
      }
      return { messageId: `msg-${to}`, simulated: false };
    });

    await emailQueue.enqueue({ to: 'fails@example.co.za', subject: 'A', html: '<p>A</p>' });
    await emailQueue.enqueue({ to: 'succeeds@example.co.za', subject: 'B', html: '<p>B</p>' });

    // The failing item's first retry delay is 5000ms. If head-of-line
    // blocking still existed, the second (succeeding) email would not be
    // attempted until after that delay. Give the queue a short, bounded
    // window well under 5s to actually get to it.
    await new Promise((resolve) => setTimeout(resolve, 400));

    const succeedingCalls = sendSpy.mock.calls.filter(([to]) => to === 'succeeds@example.co.za');
    expect(succeedingCalls.length).toBeGreaterThan(0);

    // The failing item should still be sitting in the queue, in backoff,
    // not yet exhausted its retries.
    const stillQueued = emailQueue.queue.find((item: any) => item.to === 'fails@example.co.za');
    expect(stillQueued).toBeDefined();
    expect(stillQueued.status).toBe('retry_pending');

    sendSpy.mockRestore();
  }, 10000);
});
