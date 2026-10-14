// src/lib/logger.ts
import pino from 'pino';

// Create a robust pino logger that is browser-compatible and works in all contexts
export const logger = pino({
  level: 'info',
  base: { app: 'smme411', version: '1.0.0' },
});

export function logInfo(message: string, ...args: any[]) {
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
    logger.info({ ...args[0], message });
  } else if (args.length > 0) {
    logger.info({ args, message });
  } else {
    logger.info(message);
  }
}

export function logWarn(message: string, ...args: any[]) {
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
    logger.warn({ ...args[0], message });
  } else if (args.length > 0) {
    logger.warn({ args, message });
  } else {
    logger.warn(message);
  }
}

export function logDebug(message: string, ...args: any[]) {
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
    logger.debug({ ...args[0], message });
  } else if (args.length > 0) {
    logger.debug({ args, message });
  } else {
    logger.debug(message);
  }
}

export function logError(error: any, ...args: any[]) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;
  logger.error({
    error: errorMessage,
    stack: errorStack,
    args: args.length > 0 ? args : undefined,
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
