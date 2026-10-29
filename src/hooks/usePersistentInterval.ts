// src/hooks/usePersistentInterval.ts
import { useEffect, useRef, useCallback, useState } from 'react';
import { offlineFirstEngine } from '../lib/offline-first';

interface EventListenerBinding {
  target?: EventTarget | null;
  type: string;
  listener: EventListener;
  options?: boolean | AddEventListenerOptions;
}

export function usePersistentInterval(
  callback: () => void,
  delay: number | null,
  listeners: EventListenerBinding[] = []
) {
  const savedCallback = useRef(callback);
  const listenersRef = useRef(listeners);

  // Always keep latest callback
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    listenersRef.current = listeners;
  }, [listeners]);

  useEffect(() => {
    // Bind listeners if provided
    const boundListeners: { target: EventTarget; type: string; listener: EventListener; options?: any }[] = [];
    
    listenersRef.current.forEach(({ target = typeof window !== 'undefined' ? window : null, type, listener, options }) => {
      if (target && target.addEventListener) {
        target.addEventListener(type, listener, options);
        boundListeners.push({ target, type, listener, options });
      }
    });

    let intervalId: number | null = null;
    if (delay !== null) {
      intervalId = window.setInterval(() => savedCallback.current(), delay);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
      boundListeners.forEach(({ target, type, listener, options }) => {
        target.removeEventListener(type, listener, options);
      });
    };
  }, [delay]);
}

/**
 * Hook to manage multiple persistent timers and interval dispatches with explicit controls
 */
export function useManagedIntervals() {
  const intervalsRef = useRef<Set<number>>(new Set());

  const startManagedInterval = useCallback((callback: () => void, delay: number): number => {
    const id = window.setInterval(callback, delay);
    intervalsRef.current.add(id);
    return id;
  }, []);

  const clearManagedInterval = useCallback((id: number | null | undefined) => {
    if (id != null) {
      window.clearInterval(id);
      intervalsRef.current.delete(id);
    }
  }, []);

  const clearAllManagedIntervals = useCallback(() => {
    intervalsRef.current.forEach(id => window.clearInterval(id));
    intervalsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllManagedIntervals();
    };
  }, [clearAllManagedIntervals]);

  return {
    startManagedInterval,
    clearManagedInterval,
    clearAllManagedIntervals,
  };
}

/**
 * Global Singleton Background Sync Heartbeat
 */
export interface SyncHeartbeatState {
  status: 'synced' | 'pending' | 'error';
  lastSyncTime: Date | null;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedCount: number;
  lastFailedCount: number;
}

type SyncHeartbeatSubscriber = (state: SyncHeartbeatState) => void;

class GlobalSyncHeartbeatManager {
  private intervalId: number | null = null;
  private subscribers: Set<SyncHeartbeatSubscriber> = new Set();
  private state: SyncHeartbeatState = {
    status: 'synced',
    lastSyncTime: null,
    isSyncing: false,
    pendingCount: 0,
    lastSyncedCount: 0,
    lastFailedCount: 0,
  };
  private intervalMs: number = 300000; // 5 minutes (300,000 ms)

  constructor() {
    if (typeof window !== 'undefined') {
      this.startHeartbeat();
    }
  }

  public startHeartbeat(intervalMs: number = 300000) {
    this.intervalMs = intervalMs;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
    }
    this.intervalId = window.setInterval(() => {
      console.log('[SyncHeartbeatManager] Global 5-minute background sync heartbeat active...');
      // No force: true here on purpose -- an unattended background tick must
      // respect syncNow()'s own backoff cooldown and nonRetryable gate, so an
      // item awaiting manual field-agent correction isn't silently
      // re-submitted against the live backend every 5 minutes.
      this.triggerSync({ criticalOnly: true, isBackground: true });
    }, this.intervalMs);
  }

  public stopHeartbeat() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public subscribe(subscriber: SyncHeartbeatSubscriber) {
    this.subscribers.add(subscriber);
    subscriber({ ...this.state });
    return () => {
      this.subscribers.delete(subscriber);
    };
  }

  private notify() {
    const currentState = { ...this.state };
    this.subscribers.forEach(sub => sub(currentState));
  }

  public getState(): SyncHeartbeatState {
    return { ...this.state };
  }

  public async triggerSync(options: { force?: boolean; criticalOnly?: boolean; isBackground?: boolean } = {}) {
    if (this.state.isSyncing) return;

    this.state = { ...this.state, isSyncing: true };
    this.notify();

    try {
      const res = await offlineFirstEngine.syncNow({
        force: options.force ?? false,
        criticalOnly: options.criticalOnly ?? false,
      });

      const queue = offlineFirstEngine.getQueue();
      const pendingItems = queue.filter(item => !item.synced && !item.failed);
      const failedItems = queue.filter(item => item.failed);

      let newStatus: 'synced' | 'pending' | 'error' = 'synced';
      if (failedItems.length > 0) {
        newStatus = 'error';
      } else if (pendingItems.length > 0) {
        newStatus = 'pending';
      }

      this.state = {
        status: newStatus,
        lastSyncTime: new Date(),
        isSyncing: false,
        pendingCount: pendingItems.length,
        lastSyncedCount: res.syncedCount,
        lastFailedCount: res.failedCount,
      };
    } catch (err) {
      console.error('[SyncHeartbeatManager] Background sync execution failed:', err);
      this.state = {
        ...this.state,
        status: 'error',
        isSyncing: false,
      };
    } finally {
      this.notify();
    }
  }
}

export const globalSyncHeartbeat = new GlobalSyncHeartbeatManager();

export function useGlobalSyncHeartbeat() {
  const [heartbeatState, setHeartbeatState] = useState<SyncHeartbeatState>(globalSyncHeartbeat.getState());

  useEffect(() => {
    const unsubscribe = globalSyncHeartbeat.subscribe(newState => {
      setHeartbeatState(newState);
    });
    return unsubscribe;
  }, []);

  const triggerSync = useCallback((options?: { force?: boolean; criticalOnly?: boolean; isBackground?: boolean }) => {
    return globalSyncHeartbeat.triggerSync(options);
  }, []);

  return {
    heartbeatState,
    triggerSync,
  };
}

