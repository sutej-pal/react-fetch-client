import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateCacheKey,
  isCacheValid,
  setCache,
  getCache,
  clearCache,
  clearCacheByPattern,
} from '../cache';
import type { CacheEntry, FetchResponse } from '../../types';

function mockResponse<T>(data: T): FetchResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { url: '/items' },
  };
}

describe('generateCacheKey', () => {
  it('returns customKey when provided', () => {
    expect(generateCacheKey('/a', { x: 1 }, 'my-key')).toBe('my-key');
  });

  it('sorts params for stable keys', () => {
    const a = generateCacheKey('/items', { b: 2, a: 1 });
    const b = generateCacheKey('/items', { a: 1, b: 2 });
    expect(a).toBe(b);
    expect(a).toBe('/items:{"a":1,"b":2}');
  });
});

describe('cache map helpers', () => {
  let cache: Map<string, CacheEntry<unknown>>;

  beforeEach(() => {
    cache = new Map();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and retrieves valid entries', () => {
    setCache(cache, 'k', { id: 1 }, mockResponse({ id: 1 }));
    const entry = getCache<{ id: number }>(cache, 'k', 60_000);
    expect(entry?.data).toEqual({ id: 1 });
  });

  it('returns null and deletes stale entries', () => {
    setCache(cache, 'k', 'v', mockResponse('v'));
    vi.advanceTimersByTime(1001);
    expect(isCacheValid(cache.get('k'), 1000)).toBe(false);
    expect(getCache(cache, 'k', 1000)).toBeNull();
    expect(cache.has('k')).toBe(false);
  });

  it('clearCache removes all entries', () => {
    setCache(cache, 'a', 1, mockResponse(1));
    setCache(cache, 'b', 2, mockResponse(2));
    clearCache(cache);
    expect(cache.size).toBe(0);
  });

  it('clearCacheByPattern removes matching keys', () => {
    setCache(cache, '/users:1', 1, mockResponse(1));
    setCache(cache, '/users:2', 2, mockResponse(2));
    setCache(cache, '/posts:1', 3, mockResponse(3));
    clearCacheByPattern(cache, /^\/users:/);
    expect(cache.has('/users:1')).toBe(false);
    expect(cache.has('/users:2')).toBe(false);
    expect(cache.has('/posts:1')).toBe(true);
  });
});
