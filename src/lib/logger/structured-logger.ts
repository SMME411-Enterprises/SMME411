// Browser-compatible structured logging facility that mimics Winston interface
export const logger = {
  level: 'info',
  info: (message: string, data?: any) => {
    console.info(`[SYSTEM] INFO: ${message}`, data || '');
  },
  error: (message: string, data?: any) => {
    console.error(`[SYSTEM] ERROR: ${message}`, data || '');
  },
  warn: (message: string, data?: any) => {
    console.warn(`[SYSTEM] WARN: ${message}`, data || '');
  },
  debug: (message: string, data?: any) => {
    console.debug(`[SYSTEM] DEBUG: ${message}`, data || '');
  }
};

// Context-aware logger generator
export function createLogger(context: string) {
  return {
    info: (message: string, data?: any) => {
      logger.info(`[${context}] ${message}`, data);
    },
    error: (message: string, error?: any, data?: any) => {
      console.error(`🔴 [${context}] ERROR: ${message}`, {
        error: error?.message || error,
        stack: error?.stack,
        ...data
      });
    },
    warn: (message: string, data?: any) => {
      logger.warn(`[${context}] ${message}`, data);
    },
    debug: (message: string, data?: any) => {
      logger.debug(`[${context}] ${message}`, data);
    },
  };
}
