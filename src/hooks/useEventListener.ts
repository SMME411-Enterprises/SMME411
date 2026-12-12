// src/hooks/useEventListener.ts
import { useEffect, useRef } from 'react';

export function useEventListener<K extends keyof WindowEventMap>(
  eventName: K,
  handler: (event: WindowEventMap[K]) => void,
  element: Window | HTMLElement | null = typeof window !== 'undefined' ? window : null,
  options?: boolean | AddEventListenerOptions
) {
  const savedHandler = useRef(handler);

  useEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!element || !element.addEventListener) return;

    const eventListener: typeof handler = (event) => savedHandler.current(event);

    element.addEventListener(eventName, eventListener as EventListener, options);

    return () => {
      element.removeEventListener(eventName, eventListener as EventListener, options);
    };
  }, [eventName, element, options]);
}
