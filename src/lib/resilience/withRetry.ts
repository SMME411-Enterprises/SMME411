// src/lib/resilience/withRetry.ts
//
// No shared retry/backoff utility existed anywhere in this codebase before
// this (confirmed by a repo-wide audit of external-integration failure
// handling) -- backend/config/email.js, src/lib/offline-first.ts and
// src/lib/ai/gemini-config.ts each reinvented their own fixed-delay array
// or one-shot fallback. This is the one place new resilience work should
// reach for retry logic instead of adding a fourth bespoke copy.

export interface RetryOptions {
  // Number of retries AFTER the first attempt. Defaults to delaysMs.length.
  retries?: number;
  delaysMs?: number[];
  isRetryable?: (err: unknown) => boolean;
}

const DEFAULT_DELAYS_MS = [300, 900, 2000];

const RETRYABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ENOTFOUND',
  'EPIPE',
  'CONNECTION_ERROR' // backend/shared.js's createSafeSupabaseClient wrapper's own code for this exact class of failure.
]);

// Distinguishes a transient infra failure -- a network/connection problem
// reaching Supabase, Meta, WhatChimp, or any other HTTP dependency -- from
// a genuine application bug (a thrown validation error, a TypeError from a
// code mistake). Retrying the former can self-heal a brief blip; retrying
// the latter only repeats the same failure and delays an honest error.
export function isTransientInfraError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = err as Record<string, any>;
  const code = anyErr.code || anyErr.cause?.code;
  if (code && RETRYABLE_CODES.has(code)) return true;
  const name = anyErr.name || anyErr.cause?.name || '';
  if (name === 'AbortError' || name === 'TimeoutError') return true;
  const message = String(anyErr.message || '');
  return /fetch failed|network error|timed? ?out|socket hang up|ECONNREFUSED|ECONNRESET|ETIMEDOUT/i.test(message);
}

// Retries `fn` on a transient-looking failure with the given backoff,
// re-throwing immediately on a non-retryable error or once attempts are
// exhausted. Keep delaysMs short for anything running inside an inbound
// webhook request (a provider's own ack timeout still applies).
export async function withRetry<T>(fn: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const delays = options.delaysMs ?? DEFAULT_DELAYS_MS;
  const maxAttempts = (options.retries ?? delays.length) + 1;
  const isRetryable = options.isRetryable ?? isTransientInfraError;

  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts - 1 || !isRetryable(err)) {
        throw err;
      }
      const delay = delays[Math.min(attempt, delays.length - 1)];
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
