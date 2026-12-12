// tests/unit/offline/offline-first.test.ts
//
// src/lib/offline-first.ts's queue used to live only in localStorage (a
// synchronous, ~5-10MB string blob with no real indexing). It now
// persists to IndexedDB, with a synchronous in-memory cache in front so
// every existing call site (several use getQueue() inline in render or in
// a useState lazy initializer) keeps working unchanged. These tests
// confirm the part that's actually new: the data survives across engine
// instances (i.e. really is in a database, not just in memory), and the
// pre-existing priority ordering still holds once a request is backed by
// IndexedDB instead of localStorage.
// fake-indexeddb internally calls the global structuredClone() when writing
// values; Jest's jsdom test environment doesn't expose it as a global
// (unlike the underlying Node runtime), so writes silently fail without
// this polyfill.
if (typeof structuredClone === 'undefined') {
  (global as any).structuredClone = (obj: any) => JSON.parse(JSON.stringify(obj));
}
import 'fake-indexeddb/auto';

describe('OfflineFirstEngine (src/lib/offline-first.ts) -- IndexedDB-backed queue', () => {
  beforeEach(() => {
    jest.resetModules();
    window.localStorage.clear();
  });

  test('queueAction persists to IndexedDB: a fresh engine instance (simulating a reload) sees the same item', async () => {
    const mod1 = await import('../../../src/lib/offline-first');
    const item = await mod1.offlineFirstEngine.queueAction('stock', { product: 'Maize Meal' }, 'high');
    await mod1.offlineFirstEngine.whenReady();

    // Give the fire-and-forget IndexedDB write a tick to land.
    await new Promise((r) => setTimeout(r, 50));

    jest.resetModules();
    const mod2 = await import('../../../src/lib/offline-first');
    await mod2.offlineFirstEngine.whenReady();

    const reloaded = mod2.offlineFirstEngine.getQueue();
    expect(reloaded.some((q: any) => q.id === item.id && q.data.product === 'Maize Meal')).toBe(true);
  });

  test('audit log entries persist to IndexedDB across engine instances', async () => {
    const mod1 = await import('../../../src/lib/offline-first');
    await mod1.offlineFirstEngine.whenReady();
    mod1.offlineFirstEngine.addAuditEntry({
      queueItemId: 'off-test-1',
      action: 'stock',
      status: 'SUCCESS',
      timestamp: new Date().toISOString()
    });

    await new Promise((r) => setTimeout(r, 50));

    jest.resetModules();
    const mod2 = await import('../../../src/lib/offline-first');
    await mod2.offlineFirstEngine.whenReady();

    const logs = mod2.offlineFirstEngine.getAuditLogs();
    expect(logs.some((l: any) => l.queueItemId === 'off-test-1')).toBe(true);
  });

  test('syncNow processes high-priority items before low-priority items', async () => {
    const originalFetch = global.fetch;
    const originalOnLine = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');
    const callOrder: string[] = [];
    global.fetch = jest.fn().mockImplementation((_url: string, init: any) => {
      const body = JSON.parse(init.body);
      callOrder.push(body.text);
      return Promise.resolve({ ok: true, status: 200 } as Response);
    }) as any;

    try {
      const mod = await import('../../../src/lib/offline-first');
      await mod.offlineFirstEngine.whenReady();

      // queueAction auto-syncs immediately when online, which would sync
      // each item the instant it's queued (before the other one even
      // exists) and defeat this test. Go offline for the enqueue step so
      // both land in the queue together, then sync them in one explicit
      // pass to observe relative order.
      Object.defineProperty(window.navigator, 'onLine', { value: false, configurable: true });
      await mod.offlineFirstEngine.queueAction('order', { product: 'low-item', qty: 1 }, 'low');
      await mod.offlineFirstEngine.queueAction('order', { product: 'high-item', qty: 1 }, 'high');

      await mod.offlineFirstEngine.syncNow({ force: true });

      const highIndex = callOrder.findIndex((c) => c.includes('high-item'));
      const lowIndex = callOrder.findIndex((c) => c.includes('low-item'));
      expect(highIndex).toBeGreaterThanOrEqual(0);
      expect(lowIndex).toBeGreaterThanOrEqual(0);
      expect(highIndex).toBeLessThan(lowIndex);
    } finally {
      global.fetch = originalFetch;
      if (originalOnLine) Object.defineProperty(window.navigator, 'onLine', originalOnLine);
    }
  });
});
