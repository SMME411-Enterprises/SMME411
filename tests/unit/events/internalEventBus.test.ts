// tests/unit/events/internalEventBus.test.ts
import { internalEventBus } from '../../../src/lib/events/internalEventBus';

describe('internalEventBus', () => {
  test('delivers a published event to a subscriber', () => {
    const handler = jest.fn();
    const unsubscribe = internalEventBus.subscribe('trust_score_updated', handler);
    try {
      internalEventBus.publish('trust_score_updated', {
        businessId: 'biz-1',
        newScore: 820,
        tier: 'gold',
        source: 'web'
      });
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ businessId: 'biz-1', newScore: 820, tier: 'gold', source: 'web' });
    } finally {
      unsubscribe();
    }
  });

  test('delivers to multiple independent subscribers', () => {
    const a = jest.fn();
    const b = jest.fn();
    const unsubA = internalEventBus.subscribe('funding_decision', a);
    const unsubB = internalEventBus.subscribe('funding_decision', b);
    try {
      internalEventBus.publish('funding_decision', { businessId: 'biz-2', decision: 'approved', source: 'whatsapp' });
      expect(a).toHaveBeenCalledTimes(1);
      expect(b).toHaveBeenCalledTimes(1);
    } finally {
      unsubA();
      unsubB();
    }
  });

  test('unsubscribe stops further delivery to that handler only', () => {
    const handler = jest.fn();
    const unsubscribe = internalEventBus.subscribe('integration_down', handler);
    internalEventBus.publish('integration_down', { key: 'kazang', at: new Date().toISOString() });
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    internalEventBus.publish('integration_down', { key: 'kazang', at: new Date().toISOString() });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test('an event with no subscribers does not throw', () => {
    expect(() => internalEventBus.publish('integration_recovered', { key: 'email', at: new Date().toISOString() })).not.toThrow();
  });
});
