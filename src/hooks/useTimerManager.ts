// src/hooks/useTimerManager.ts
import { useEffect, useRef, useCallback } from 'react';

export function useTimerManager() {
  const timeoutsRef = useRef<Set<NodeJS.Timeout | number>>(new Set());
  const intervalsRef = useRef<Set<NodeJS.Timeout | number>>(new Set());

  const safeSetTimeout = useCallback((callback: () => void, delay: number): number => {
    const timerId = window.setTimeout(() => {
      timeoutsRef.current.delete(timerId);
      callback();
    }, delay);
    timeoutsRef.current.add(timerId);
    return timerId;
  }, []);

  const safeSetInterval = useCallback((callback: () => void, delay: number): number => {
    const timerId = window.setInterval(callback, delay);
    intervalsRef.current.add(timerId);
    return timerId;
  }, []);

  const clearSafeTimeout = useCallback((timerId: number | null | undefined) => {
    if (timerId != null) {
      window.clearTimeout(timerId);
      timeoutsRef.current.delete(timerId);
    }
  }, []);

  const clearSafeInterval = useCallback((timerId: number | null | undefined) => {
    if (timerId != null) {
      window.clearInterval(timerId);
      intervalsRef.current.delete(timerId);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    timeoutsRef.current.forEach(id => window.clearTimeout(id));
    timeoutsRef.current.clear();

    intervalsRef.current.forEach(id => window.clearInterval(id));
    intervalsRef.current.clear();
  }, []);

  // Cleanup all managed timers on component unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  return {
    safeSetTimeout,
    safeSetInterval,
    clearSafeTimeout,
    clearSafeInterval,
    clearAllTimers,
  };
}
