// src/hooks/useWhatsApp.ts - Custom hook for WebSocket management

import { useEffect, useRef } from 'react';

export function useWhatsApp(businessId: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  
  useEffect(() => {
    const connect = () => {
      wsRef.current = new WebSocket(`wss://api.smme411.biz/whatsapp/${businessId}`);
      
      wsRef.current.onopen = () => {
        reconnectAttempts.current = 0;
        console.log('WhatsApp WebSocket connected');
      };
      
      wsRef.current.onclose = () => {
        if (reconnectAttempts.current < 5) {
          setTimeout(connect, 1000 * Math.pow(2, reconnectAttempts.current));
          reconnectAttempts.current++;
        }
      };
    };
    
    connect();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [businessId]);
  
  const sendMessage = (message: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(message);
    }
  };
  
  return { sendMessage };
}
