/**
 * Unit tests for cache utilities
 */
import {
  generateCacheKey,
  getCache,
  setCache,
  clearCache,
  clearCacheByPattern,
  isCacheValid,
} from '../cache';
import type { CacheEntry, FetchResponse } from '../../types';
import { beforeEach, describe, expect, it } from 'vitest';

const mockResponse = (
  data: unknown
): FetchResponse<unknown> =>
  ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {},
  }) as FetchResponse<unknown>;

describe('cache utilities', () => {
  describe('generateCacheKey', () => {
    it('should generate key from URL only', () => {
      expect(generateCacheKey('/posts')).toBe('/posts:');
    });

    it('should generate key from URL and params', () => {
      const key = generateCacheKey('/posts', { userId: 1, page: 2 });
      expect(key).toContain('/posts');
      expect(key).toContain('userId');
      expect(key).toContain('page');
    });

    it('should use custom cache key when provided', () => {
      expect(
        generateCacheKey('/posts', { userId: 1 }, 'custom-key')
      ).toBe('custom-key');
    });

    it('should handle undefined params', () => {
      expect(generateCacheKey('/posts', undefined as unknown as Record<string, unknown>)).toBe('/posts:');
    });

    it('should handle empty params object', () => {
      expect(generateCacheKey('/posts', {})).toBe('/posts:{}');
    });

    it('should produce consistent key for same URL and params (same object)', () => {
      const params = { a: 1, b: 2 };
      const key1 = generateCacheKey('/api', params);
      const key2 = generateCacheKey('/api', params);
      expect(key1).toBe(key2);
    });
  });

  describe('isCacheValid', () => {
    it('should return true when entry is within TTL', () => {
      const entry: CacheEntry<unknown> = {
        data: {},
        timestamp: Date.now(),
        response: mockResponse({}),
      };
      expect(isCacheValid(entry, 60000)).toBe(true);
    });

    it('should return false when entry is expired', () => {
      const entry: CacheEntry<unknown> = {
        data: {},
        timestamp: Date.now() - 120000,
        response: mockResponse({}),
      };
      expect(isCacheValid(entry, 60000)).toBe(false);
    });

    it('should return false for undefined entry', () => {
      expect(isCacheValid(undefined, 60000)).toBe(false);
    });
  });

  describe('setCache and getCache', () => {
    let cache: Map<string, CacheEntry<unknown>>;

    beforeEach(() => {
      cache = new Map();
    });

    it('should set and get cached data within TTL', () => {
      const data = { id: 1, name: 'Test' };
      setCache(cache, 'key1', data, mockResponse(data));

      const entry = getCache(cache, 'key1', 60000);
      expect(entry).not.toBeNull();
      expect(entry!.data).toEqual(data);
      expect(entry!.response).toBeDefined();
      expect(entry!.timestamp).toBeDefined();
    });

    it('should return null for non-existent key', () => {
      expect(getCache(cache, 'missing', 60000)).toBeNull();
    });

    it('should return null and remove entry when expired', () => {
      const data = { id: 1 };
      setCache(cache, 'key1', data, mockResponse(data));
      const entry = cache.get('key1')!;
      entry.timestamp = Date.now() - 120000;

      expect(getCache(cache, 'key1', 60000)).toBeNull();
      expect(cache.has('key1')).toBe(false);
    });
  });

  describe('clearCache', () => {
    it('should remove all entries', () => {
      const cache = new Map<string, CacheEntry<unknown>>();
      setCache(cache, 'a', {}, mockResponse({}));
      setCache(cache, 'b', {}, mockResponse({}));

      clearCache(cache);

      expect(cache.size).toBe(0);
    });
  });

  describe('clearCacheByPattern', () => {
    it('should remove entries matching string pattern (regex)', () => {
      const cache = new Map<string, CacheEntry<unknown>>();
      setCache(cache, '/posts/1', {}, mockResponse({}));
      setCache(cache, '/posts/2', {}, mockResponse({}));
      setCache(cache, '/users/1', {}, mockResponse({}));

      clearCacheByPattern(cache, '^/posts');

      expect(cache.has('/posts/1')).toBe(false);
      expect(cache.has('/posts/2')).toBe(false);
      expect(cache.has('/users/1')).toBe(true);
    });

    it('should remove entries matching RegExp', () => {
      const cache = new Map<string, CacheEntry<unknown>>();
      setCache(cache, 'user-1', {}, mockResponse({}));
      setCache(cache, 'user-2', {}, mockResponse({}));
      setCache(cache, 'post-1', {}, mockResponse({}));

      clearCacheByPattern(cache, /^user-/);

      expect(cache.has('user-1')).toBe(false);
      expect(cache.has('user-2')).toBe(false);
      expect(cache.has('post-1')).toBe(true);
    });
  });
});
