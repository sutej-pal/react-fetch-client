import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateCacheKey,
  getCache,
  setCache,
  clearCache,
  clearCacheByPattern,
  isCacheValid,
} from '../utils/cache';
import {
  isRetryableError,
  calculateRetryDelay,
  sleep,
} from '../utils/retry';
import {
  generateRequestKey,
  isPending,
  getPendingRequest,
  setPendingRequest,
  removePendingRequest,
  clearAllPendingRequests,
  getPendingRequestCount,
} from '../utils/deduplication';
import type { CacheEntry } from '../types';
import type { FetchError, FetchResponse } from '../types';

describe('Cache utilities', () => {
  describe('generateCacheKey', () => {
    it('should generate key from URL', () => {
      const key = generateCacheKey('/posts');
      expect(key).toBe('/posts:');
    });

    it('should generate key from URL and params', () => {
      const key = generateCacheKey('/posts', { userId: 1 });
      expect(key).toContain('/posts');
      expect(key).toContain('userId');
      expect(key).toContain('1');
    });

    it('should use custom cache key if provided', () => {
      const key = generateCacheKey('/posts', { userId: 1 }, 'custom-key');
      expect(key).toBe('custom-key');
    });

    it('should handle undefined params', () => {
      const key = generateCacheKey('/posts', undefined);
      expect(key).toBe('/posts:');
    });

    it('should handle empty params', () => {
      const key = generateCacheKey('/posts', {});
      expect(key).toBe('/posts:{}');
    });

    it('should produce identical keys regardless of param key order', () => {
      const key1 = generateCacheKey('/posts', { b: 2, a: 1 });
      const key2 = generateCacheKey('/posts', { a: 1, b: 2 });
      expect(key1).toBe(key2);
    });

    it('should preserve param values when sorting keys', () => {
      const key = generateCacheKey('/posts', { z: 'last', a: 'first', m: 'middle' });
      expect(key).toContain('"a":"first"');
      expect(key).toContain('"m":"middle"');
      expect(key).toContain('"z":"last"');
    });
  });

  describe('setCache and getCache', () => {
    let cache: Map<string, CacheEntry<unknown>>;

    beforeEach(() => {
      cache = new Map();
    });

    it('should set and get cached data', () => {
      const data = { id: 1, name: 'Test' };
      const response = { data, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

      setCache(cache, 'test-key', data, response);
      const cached = getCache(cache, 'test-key', 60000);

      expect(cached).not.toBeNull();
      expect(cached?.data).toEqual(data);
    });

    it('should return null for expired cache', () => {
      const data = { id: 1 };
      const response = { data, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

      setCache(cache, 'test-key', data, response);

      // Manually expire the cache
      const entry = cache.get('test-key')!;
      entry.timestamp = Date.now() - 120000; // 2 minutes ago

      const cached = getCache(cache, 'test-key', 60000); // 1 minute TTL
      expect(cached).toBeNull();
    });

    it('should return null for non-existent key', () => {
      const cached = getCache(cache, 'non-existent', 60000);
      expect(cached).toBeNull();
    });
  });

  describe('clearCache', () => {
    it('should clear all cache entries', () => {
      const cache = new Map<string, CacheEntry<unknown>>();
      const data = { id: 1 };
      const response = { data, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

      setCache(cache, 'key1', data, response);
      setCache(cache, 'key2', data, response);

      clearCache(cache);

      expect(cache.size).toBe(0);
    });
  });

  describe('clearCacheByPattern', () => {
    it('should clear cache entries matching pattern', () => {
      const cache = new Map<string, CacheEntry<unknown>>();
      const data = { id: 1 };
      const response = { data, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

      setCache(cache, '/posts/1', data, response);
      setCache(cache, '/posts/2', data, response);
      setCache(cache, '/users/1', data, response);

      clearCacheByPattern(cache, /^\/posts/);

      expect(cache.has('/posts/1')).toBe(false);
      expect(cache.has('/posts/2')).toBe(false);
      expect(cache.has('/users/1')).toBe(true);
    });
  });

  describe('isCacheValid', () => {
    it('should return true for valid cache', () => {
      const entry: CacheEntry<unknown> = {
        data: {},
        timestamp: Date.now(),
        response: {} as FetchResponse,
      };

      expect(isCacheValid(entry, 60000)).toBe(true);
    });

    it('should return false for expired cache', () => {
      const entry: CacheEntry<unknown> = {
        data: {},
        timestamp: Date.now() - 120000,
        response: {} as FetchResponse,
      };

      expect(isCacheValid(entry, 60000)).toBe(false);
    });
  });
});

describe('Retry utilities', () => {
  describe('isRetryableError', () => {
    it('should return true for 5xx errors', () => {
      const error = {
        response: { status: 500 },
      } as FetchError;

      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for 503 errors', () => {
      const error = {
        response: { status: 503 },
      } as FetchError;

      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for network errors', () => {
      const error = {
        code: 'ECONNABORTED',
      } as FetchError;

      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for timeout errors', () => {
      const error = {
        code: 'ETIMEDOUT',
      } as FetchError;

      expect(isRetryableError(error)).toBe(true);
    });

    it('should return false for 4xx errors', () => {
      const error = {
        response: { status: 400 },
      } as FetchError;

      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for 404 errors', () => {
      const error = {
        response: { status: 404 },
      } as FetchError;

      expect(isRetryableError(error)).toBe(false);
    });
  });

  describe('calculateRetryDelay', () => {
    it('should return delay close to base delay for first attempt (with jitter)', () => {
      const delay = calculateRetryDelay(1, 1000);
      // Base delay is 1000, jitter adds up to 1000
      expect(delay).toBeGreaterThanOrEqual(1000);
      expect(delay).toBeLessThanOrEqual(2000);
    });

    it('should increase delay exponentially', () => {
      // Test multiple times due to jitter randomness
      let delay1Sum = 0;
      let delay2Sum = 0;
      for (let i = 0; i < 10; i++) {
        delay1Sum += calculateRetryDelay(1, 1000);
        delay2Sum += calculateRetryDelay(2, 1000);
      }
      // Average should show exponential increase
      expect(delay2Sum / 10).toBeGreaterThan(delay1Sum / 10);
    });

    it('should cap delay at 30 seconds', () => {
      const delay = calculateRetryDelay(10, 10000);
      expect(delay).toBeLessThanOrEqual(30000);
    });
  });

  describe('sleep', () => {
    it('should delay execution', async () => {
      const start = Date.now();
      await sleep(50);
      const elapsed = Date.now() - start;

      expect(elapsed).toBeGreaterThanOrEqual(45); // Allow some tolerance
    });
  });
});

describe('Deduplication utilities', () => {
  beforeEach(() => {
    clearAllPendingRequests();
  });

  describe('generateRequestKey', () => {
    it('should generate key from method and URL', () => {
      const key = generateRequestKey('GET', '/posts');
      expect(key).toBe('GET:/posts::');
    });

    it('should include params in key', () => {
      const key = generateRequestKey('GET', '/posts', { userId: 1 });
      expect(key).toContain('GET:/posts');
      expect(key).toContain('userId');
    });
  });

  describe('setPendingRequest and getPendingRequest', () => {
    const mockResponse = {
      data: 'test',
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    } as FetchResponse;

    it('should store and retrieve pending request', () => {
      const promise = Promise.resolve(mockResponse);
      setPendingRequest('test-key', promise);

      const retrieved = getPendingRequest('test-key');
      expect(retrieved).toBe(promise);
    });

    it('should return null for non-existent key', () => {
      const retrieved = getPendingRequest('non-existent');
      expect(retrieved).toBeNull();
    });
  });

  describe('isPending', () => {
    const mockResponse = { data: {}, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

    it('should return true for pending request', () => {
      setPendingRequest('test-key', Promise.resolve(mockResponse));
      expect(isPending('test-key')).toBe(true);
    });

    it('should return false for non-pending request', () => {
      expect(isPending('non-existent')).toBe(false);
    });
  });

  describe('removePendingRequest', () => {
    const mockResponse = { data: {}, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

    it('should remove pending request', () => {
      setPendingRequest('test-key', Promise.resolve(mockResponse));
      expect(isPending('test-key')).toBe(true);

      removePendingRequest('test-key');
      expect(isPending('test-key')).toBe(false);
    });
  });

  describe('clearAllPendingRequests', () => {
    const mockResponse = { data: {}, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

    it('should clear all pending requests', () => {
      setPendingRequest('key1', Promise.resolve(mockResponse));
      setPendingRequest('key2', Promise.resolve(mockResponse));

      expect(getPendingRequestCount()).toBe(2);

      clearAllPendingRequests();

      expect(getPendingRequestCount()).toBe(0);
    });
  });

  describe('getPendingRequestCount', () => {
    const mockResponse = { data: {}, status: 200, statusText: 'OK', headers: {}, config: {} } as FetchResponse;

    it('should return correct count', () => {
      expect(getPendingRequestCount()).toBe(0);

      setPendingRequest('key1', Promise.resolve(mockResponse));
      expect(getPendingRequestCount()).toBe(1);

      setPendingRequest('key2', Promise.resolve(mockResponse));
      expect(getPendingRequestCount()).toBe(2);
    });
  });
});
