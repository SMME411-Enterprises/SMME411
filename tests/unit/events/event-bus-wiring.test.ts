// tests/unit/events/event-bus-wiring.test.ts
//
// src/lib/events/EventBus.ts was a fully-built pub/sub implementation with
// zero real triggers anywhere in the app -- EventTracker.track() (src/lib/
// intelligence/event-tracker.ts) now emits through it alongside its real
// business_events write. This locks in that wiring: a track() call reaches
// a real subscriber on the real bus, with the real event-type string and
// aggregateId.
import { api } from '../../../src/lib/api/APIClient';
import { eventBus } from '../../../src/lib/events/EventBus';

jest.mock('../../../src/lib/api/APIClient', () => ({
  api: { post: jest.fn() }
}));

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => Promise.resolve({ data: [] })
        })
      }),
      insert: () => Promise.resolve({ data: null, error: null })
    })
  }
}));

import { EventTracker } from '../../../src/lib/intelligence/event-tracker';

describe('EventTracker -> real EventBus wiring (src/lib/intelligence/event-tracker.ts)', () => {
  beforeEach(() => {
    (api.post as jest.Mock).mockReset();
    (api.post as jest.Mock).mockResolvedValue({ success: true, eventId: 'evt-123' });
  });

  test('track() reaches a real subscriber on the real event bus with the right event type and aggregateId', async () => {
    const handler = jest.fn();
    eventBus.subscribe('business_registered', handler);

    await EventTracker.trackBusinessRegistered('biz-42', { name: 'Test Trader' });

    expect(api.post).toHaveBeenCalledWith('/intelligence/events', expect.objectContaining({
      businessId: 'biz-42',
      eventType: 'business_registered'
    }));

    expect(handler).toHaveBeenCalledTimes(1);
    const emitted = handler.mock.calls[0][0];
    expect(emitted.eventType).toBe('business_registered');
    expect(emitted.aggregateId).toBe('biz-42');
    expect(emitted.aggregateType).toBe('business');
  });

  test('a subscriber on a different event type is not fired', async () => {
    const handler = jest.fn();
    eventBus.subscribe('funding_approved', handler);

    await EventTracker.trackBusinessRegistered('biz-43', {});

    expect(handler).not.toHaveBeenCalled();
  });

  test('an eventBus failure never breaks the real business_events write', async () => {
    const throwingHandler = jest.fn(() => {
      throw new Error('subscriber exploded');
    });
    eventBus.subscribe('certificate_earned', throwingHandler);

    const eventId = await EventTracker.trackCertificateEarned('biz-44', { level: 'member' });

    expect(eventId).toBe('evt-123');
    expect(api.post).toHaveBeenCalledWith('/intelligence/events', expect.objectContaining({
      businessId: 'biz-44',
      eventType: 'certificate_earned'
    }));
  });
});
