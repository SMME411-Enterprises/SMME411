// src/hooks/useOfflineSync.ts
//
// Every consumer of offlineFirstEngine (src/lib/offline-first.ts) -- the one
// offline queue with real production writers -- used to hand-roll the same
// useState + useEffect + window.addEventListener('offline_queue_updated', ...)
// boilerplate to mirror the engine's state into local component state. This
// file is that one shared subscription primitive.
import { useEffect, useRef, useState } from 'react';
import { offlineFirstEngine, OfflineQueueItem } from '../lib/offline-first';

const QUEUE_EVENTS = ['offline_queue_updated', 'db_updated'];

export function useOfflineQueue(): OfflineQueueItem[] {
  const [queue, setQueue] = useState<OfflineQueueItem[]>(() => offlineFirstEngine.getQueue());

  useEffect(() => {
    const refresh = () => setQueue(offlineFirstEngine.getQueue());
    refresh();
    QUEUE_EVENTS.forEach(evt => window.addEventListener(evt, refresh));
    return () => QUEUE_EVENTS.forEach(evt => window.removeEventListener(evt, refresh));
  }, []);

  return queue;
}

// Low-level escape hatch for components that need to react to queue/conflict
// events with their own derivation logic (e.g. scanning the queue for
// duplicate entries) rather than a plain queue mirror. Subscribes once on
// mount, matching every prior hand-rolled implementation's effect semantics,
// but reads the latest callback via a ref so it never captures a stale
// closure the way those implementations' empty-deps effects did.
export function useOfflineSyncEvent(callback: () => void, eventNames: string[] = QUEUE_EVENTS): void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const handler = () => callbackRef.current();
    handler();
    eventNames.forEach(evt => window.addEventListener(evt, handler));
    return () => eventNames.forEach(evt => window.removeEventListener(evt, handler));
    // eventNames is expected to be a stable (module-level or memoized) array
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, eventNames);
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
