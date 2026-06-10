// src/lib/logger.ts
import pino from 'pino';

// Create a robust pino logger that is browser-compatible and works in all contexts
export const logger = pino({
  level: 'info',
  base: { app: 'smme411', version: '1.0.0' },
});

export function logInfo(message: string, meta?: any) {
  logger.info({ ...meta, message });
}

export function logError(error: any, meta?: any) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;
  logger.error({
    error: errorMessage,
    stack: errorStack,
    ...meta,
  });
}

export function logApiCall(req: { method: string; url: string }, duration: number) {
  logger.info({
    type: 'api',
    method: req.method,
    url: req.url,
    duration,
  });
}
