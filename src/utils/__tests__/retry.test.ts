/**
 * Unit tests for retry utilities
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { isRetryableError, calculateRetryDelay, sleep } from '../retry';
import { FetchError } from '../../types';

describe('retry utilities', () => {
  const responseWithStatus = (status: number) =>
    ({ status, data: null, statusText: '', headers: {}, config: {} }) as any;

  describe('isRetryableError', () => {
    it('should return true for errors with no response (network)', () => {
      const err = new FetchError('Network failed', undefined, undefined, 'ERR_NETWORK');
      expect(isRetryableError(err)).toBe(true);
    });

    it('should return true for 5xx status', () => {
      const err = new FetchError('Server Error', undefined, responseWithStatus(500), undefined);
      expect(isRetryableError(err)).toBe(true);

      const err503 = new FetchError('Unavailable', undefined, responseWithStatus(503), undefined);
      expect(isRetryableError(err503)).toBe(true);
    });

    it('should return true for 429 Too Many Requests', () => {
      const err = new FetchError('Rate limited', undefined, responseWithStatus(429), undefined);
      expect(isRetryableError(err)).toBe(true);
    });

    it('should return true for 408 Request Timeout', () => {
      const err = new FetchError('Timeout', undefined, responseWithStatus(408), undefined);
      expect(isRetryableError(err)).toBe(true);
    });

    it('should return false for 4xx client errors (except 408/429)', () => {
      const err400 = new FetchError('Bad Request', undefined, responseWithStatus(400), undefined);
      expect(isRetryableError(err400)).toBe(false);

      const err404 = new FetchError('Not Found', undefined, responseWithStatus(404), undefined);
      expect(isRetryableError(err404)).toBe(false);
    });
  });

  describe('calculateRetryDelay', () => {
    it('should return at least baseDelay for attempt 1', () => {
      const delay = calculateRetryDelay(1, 1000);
      expect(delay).toBeGreaterThanOrEqual(1000);
    });

    it('should increase delay with attempt (exponential)', () => {
      const d1 = calculateRetryDelay(1, 1000);
      const d2 = calculateRetryDelay(2, 1000);
      const d3 = calculateRetryDelay(3, 1000);
      expect(d2).toBeGreaterThanOrEqual(d1);
      expect(d3).toBeGreaterThanOrEqual(d2);
    });

    it('should cap delay at maxDelay default (30000)', () => {
      const delay = calculateRetryDelay(20, 10000);
      expect(delay).toBeLessThanOrEqual(30000);
    });

    it('should respect custom maxDelay', () => {
      const delay = calculateRetryDelay(20, 10000, 5000);
      expect(delay).toBeLessThanOrEqual(5000);
    });

    it('should return deterministic delay with custom jitterFn', () => {
      const noJitter = () => 0;
      const d1 = calculateRetryDelay(1, 1000, 30000, noJitter);
      const d2 = calculateRetryDelay(2, 1000, 30000, noJitter);
      const d3 = calculateRetryDelay(3, 1000, 30000, noJitter);
      // Without jitter: baseDelay * 2^(attempt-1)
      expect(d1).toBe(1000);  // 1000 * 2^0
      expect(d2).toBe(2000);  // 1000 * 2^1
      expect(d3).toBe(4000);  // 1000 * 2^2
    });
  });

  describe('sleep', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should resolve after given ms', async () => {
      const p = sleep(1000);

      vi.advanceTimersByTime(1000);

      await expect(p).resolves.toBeUndefined();
    });

    it('should not resolve before time has passed', async () => {
      let resolved = false;
      const p = sleep(1000).then(() => {
        resolved = true;
      });

      vi.advanceTimersByTime(500);
      expect(resolved).toBe(false);

      vi.advanceTimersByTime(500);
      await p;
      expect(resolved).toBe(true);
    });
  });
});
