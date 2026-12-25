// tests/unit/resilience/integrationHealth.test.ts
import { integrationHealth, withHealthTracking } from '../../../src/lib/resilience/integrationHealth';
import { internalEventBus } from '../../../src/lib/events/internalEventBus';

describe('integrationHealth registry', () => {
  test('an integration with zero calls reads as unknown', () => {
    const snap = integrationHealth.getSnapshot('smile_identity');
    expect(snap.state).toBe('unknown');
    expect(snap.successCount).toBe(0);
    expect(snap.failureCount).toBe(0);
  });

  test('CIPC/SARS, which have no live registry connection anywhere in this app, read as not_configured even with zero calls', () => {
    expect(integrationHealth.getSnapshot('cipc_registry').state).toBe('not_configured');
    expect(integrationHealth.getSnapshot('sars_efiling').state).toBe('not_configured');
  });

  test('a success is recorded and reported healthy', () => {
    integrationHealth.recordSuccess('email', 42);
    const snap = integrationHealth.getSnapshot('email');
    expect(snap.state).toBe('healthy');
    expect(snap.successCount).toBeGreaterThanOrEqual(1);
    expect(snap.avgLatencyMs).toBe(42);
  });

  test('a single failure is degraded, not down', () => {
    integrationHealth.recordFailure('gemini_ai', new Error('one-off timeout'));
    expect(integrationHealth.getSnapshot('gemini_ai').state).toBe('degraded');
    expect(integrationHealth.isDown('gemini_ai')).toBe(false);
  });

  test('three consecutive failures flip the circuit to down and publish integration_down', () => {
    const handler = jest.fn();
    const unsubscribe = internalEventBus.subscribe('integration_down', handler);
    try {
      integrationHealth.recordFailure('kazang', new Error('fail 1'));
      integrationHealth.recordFailure('kazang', new Error('fail 2'));
      expect(integrationHealth.isDown('kazang')).toBe(false);
      integrationHealth.recordFailure('kazang', new Error('fail 3'));
      expect(integrationHealth.isDown('kazang')).toBe(true);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][0]).toMatchObject({ key: 'kazang', error: 'fail 3' });
    } finally {
      unsubscribe();
    }
  });

  test('a success after a down streak clears it and publishes integration_recovered', () => {
    const handler = jest.fn();
    const unsubscribe = internalEventBus.subscribe('integration_recovered', handler);
    try {
      integrationHealth.recordFailure('whatsapp_meta', new Error('1'));
      integrationHealth.recordFailure('whatsapp_meta', new Error('2'));
      integrationHealth.recordFailure('whatsapp_meta', new Error('3'));
      expect(integrationHealth.isDown('whatsapp_meta')).toBe(true);

      integrationHealth.recordSuccess('whatsapp_meta');
      expect(integrationHealth.isDown('whatsapp_meta')).toBe(false);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][0]).toMatchObject({ key: 'whatsapp_meta' });
    } finally {
      unsubscribe();
    }
  });

  test('getAllSnapshots returns one entry per tracked integration key', () => {
    const all = integrationHealth.getAllSnapshots();
    const keys = all.map((s) => s.key);
    expect(keys).toContain('supabase');
    expect(keys).toContain('cipc_registry');
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('withHealthTracking', () => {
  test('records a success and returns the resolved value', async () => {
    const result = await withHealthTracking('whatsapp_whatchimp', async () => 'sent');
    expect(result).toBe('sent');
    expect(integrationHealth.getSnapshot('whatsapp_whatchimp').state).toBe('healthy');
  });

  test('records a failure and still rejects with the original error', async () => {
    await expect(
      withHealthTracking('whatsapp_whatchimp', async () => {
        throw new Error('provider unreachable');
      })
    ).rejects.toThrow('provider unreachable');
    expect(integrationHealth.getSnapshot('whatsapp_whatchimp').lastErrorMessage).toBe('provider unreachable');
  });
});
