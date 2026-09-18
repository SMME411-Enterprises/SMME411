// src/middleware/request-id.ts

export interface TracedRequest {
  url: string;
  ip: string;
  traceId: string;
  headers: Record<string, string>;
  method: string;
}

/**
 * Tracing Middleware injecting automated request-level correlation IDs.
 * Aligns trace logs seamlessly across network, database, and telemetry barriers.
 */
export function traceRequestMiddleware(
  req: Omit<TracedRequest, 'traceId'>
): TracedRequest {
  const hexValues = '0123456780abcdef';
  let randomTraceId = '';
  for (let i = 0; i < 32; i++) {
    randomTraceId += hexValues[Math.floor(Math.random() * 16)];
  }

  return {
    ...req,
    traceId: `tr-${randomTraceId}`,
    headers: {
      ...req.headers,
      'X-Request-Id': `tr-${randomTraceId}`
    }
  };
}
