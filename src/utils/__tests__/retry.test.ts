import { describe, it, expect } from 'vitest';
import { FetchError } from '../../types';
import { isRetryableError, calculateRetryDelay } from '../retry';

function httpError(status: number): FetchError {
  return new FetchError('failed', undefined, {
    data: null,
    status,
    statusText: 'Error',
    headers: {},
    config: {},
  });
}

describe('isRetryableError', () => {
  it('retries network errors without a response', () => {
    expect(isRetryableError(new FetchError('network'))).toBe(true);
  });

  it('retries 5xx, 429, and 408', () => {
    expect(isRetryableError(httpError(500))).toBe(true);
    expect(isRetryableError(httpError(503))).toBe(true);
    expect(isRetryableError(httpError(429))).toBe(true);
    expect(isRetryableError(httpError(408))).toBe(true);
  });

  it('does not retry other client errors', () => {
    expect(isRetryableError(httpError(400))).toBe(false);
    expect(isRetryableError(httpError(404))).toBe(false);
  });
});

describe('calculateRetryDelay', () => {
  it('applies exponential backoff from baseDelay', () => {
    const delay = calculateRetryDelay(2, 1000, 30_000, () => 0);
    expect(delay).toBe(2000);
  });

  it('caps delay at maxDelay including jitter', () => {
    const delay = calculateRetryDelay(10, 1000, 5000, () => 500);
    expect(delay).toBe(5000);
  });

  it('adds jitter from the provided function', () => {
    const delay = calculateRetryDelay(1, 100, 30_000, () => 250);
    expect(delay).toBe(350);
  });
});
