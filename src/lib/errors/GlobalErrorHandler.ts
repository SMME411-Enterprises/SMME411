// src/lib/errors/GlobalErrorHandler.ts
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public userMessage?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const ErrorCodes = {
  AUTH_INVALID: { code: 'AUTH_001', message: 'Invalid credentials', status: 401 },
  AUTH_EXPIRED: { code: 'AUTH_002', message: 'Session expired', status: 401 },
  NOT_FOUND: { code: 'GEN_001', message: 'Resource not found', status: 404 },
  VALIDATION: { code: 'GEN_002', message: 'Validation failed', status: 400 },
  INSUFFICIENT_FUNDS: { code: 'PAY_001', message: 'Insufficient funds', status: 400 },
  RATE_LIMIT: { code: 'GEN_003', message: 'Too many requests', status: 429 },
};

export function handleError(error: unknown) {
  console.error('Error:', error);
  
  if (error instanceof AppError) {
    return {
      success: false,
      code: error.code,
      message: error.userMessage || error.message,
      status: error.statusCode,
    };
  }
  
  if (error && typeof error === 'object' && 'name' in error && (error as any).name === 'ZodError') {
    const issues = (error as any).issues || [];
    return {
      success: false,
      code: 'VALIDATION_ERROR',
      message: issues.map((e: any) => e.message).join(', '),
      status: 400,
    };
  }
  
  // Unknown error - don't expose internals
  return {
    success: false,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong. Please try again.',
    status: 500,
  };
}
