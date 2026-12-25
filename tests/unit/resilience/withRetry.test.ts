// tests/unit/resilience/withRetry.test.ts
import { withRetry, isTransientInfraError } from '../../../src/lib/resilience/withRetry';

describe('isTransientInfraError', () => {
  test('recognizes common connection error codes', () => {
    expect(isTransientInfraError({ code: 'ECONNREFUSED' })).toBe(true);
    expect(isTransientInfraError({ code: 'ETIMEDOUT' })).toBe(true);
    expect(isTransientInfraError({ code: 'CONNECTION_ERROR' })).toBe(true);
  });

  test('recognizes a fetch/network-shaped error message', () => {
    expect(isTransientInfraError(new Error('fetch failed'))).toBe(true);
    expect(isTransientInfraError(new Error('Network error reaching WhatChimp: timeout'))).toBe(true);
  });

  test('does NOT treat a genuine application error as retryable', () => {
    expect(isTransientInfraError(new TypeError('Cannot read properties of undefined'))).toBe(false);
    expect(isTransientInfraError(new Error('Insufficient funds'))).toBe(false);
  });

  test('handles null/undefined safely', () => {
    expect(isTransientInfraError(null)).toBe(false);
    expect(isTransientInfraError(undefined)).toBe(false);
  });
});

describe('withRetry', () => {
  test('returns the result on first success without retrying', async () => {
    const fn = jest.fn().mockResolvedValue('ok');
    const result = await withRetry(fn, { delaysMs: [1, 1] });
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test('retries a transient error and eventually succeeds', async () => {
    const fn = jest.fn()
      .mockRejectedValueOnce(Object.assign(new Error('fetch failed'), { code: 'ECONNREFUSED' }))
      .mockResolvedValueOnce('recovered');

    const result = await withRetry(fn, { delaysMs: [1, 1] });
    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  test('gives up after exhausting retries and throws the last error', async () => {
    const persistentError = Object.assign(new Error('still down'), { code: 'ETIMEDOUT' });
    const fn = jest.fn().mockRejectedValue(persistentError);

    await expect(withRetry(fn, { delaysMs: [1, 1] })).rejects.toThrow('still down');
    // 1 initial attempt + 2 retries (delaysMs.length) = 3 total calls.
    expect(fn).toHaveBeenCalledTimes(3);
  });

  test('never retries a non-retryable (genuine bug) error', async () => {
    const fn = jest.fn().mockRejectedValue(new TypeError('boom'));
    await expect(withRetry(fn, { delaysMs: [1, 1] })).rejects.toThrow('boom');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test('respects a custom isRetryable predicate', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('custom retryable reason'));
    await expect(
      withRetry(fn, { delaysMs: [1], isRetryable: (err) => (err as Error).message === 'custom retryable reason' })
    ).rejects.toThrow('custom retryable reason');
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
