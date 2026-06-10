// src/lib/errors/api-wrapper.ts
import { handleError } from './GlobalErrorHandler';
import { logError } from '../logger';

export async function withErrorHandler<T>(
  handler: () => Promise<T>
): Promise<{ success: boolean; data?: T; error?: string; message?: string; timestamp: string }> {
  try {
    const result = await handler();
    return { 
      success: true, 
      data: result,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    const handled = handleError(error);
    logError(error);
    return {
      success: false,
      error: handled.code,
      message: handled.message,
      timestamp: new Date().toISOString()
    };
  }
}
