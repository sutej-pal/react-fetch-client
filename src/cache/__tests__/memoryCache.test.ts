import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMemoryCache } from '../memoryCache';

describe('createMemoryCache', () => {
  let cache: ReturnType<typeof createMemoryCache<string>>;

  beforeEach(() => {
    cache = createMemoryCache<string>();
  });

  it('should return null for a missing key', () => {
    expect(cache.get('missing')).toBeNull();
  });

  it('should store and retrieve a value', () => {
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');
  });

  it('should overwrite an existing key', () => {
    cache.set('key1', 'first');
    cache.set('key1', 'second');
    expect(cache.get('key1')).toBe('second');
  });

  it('should delete a key', () => {
    cache.set('key1', 'value');
    cache.delete('key1');
    expect(cache.get('key1')).toBeNull();
  });

  it('should clear all entries', () => {
    cache.set('a', '1');
    cache.set('b', '2');
    cache.clear!();
    expect(cache.get('a')).toBeNull();
    expect(cache.get('b')).toBeNull();
  });

  describe('TTL support', () => {
    it('should return value when within TTL', () => {
      cache.set('key1', 'value', { ttl: 60_000 });
      expect(cache.get('key1')).toBe('value');
    });

    it('should return null when TTL has expired', () => {
      vi.useFakeTimers();
      try {
        cache.set('key1', 'value', { ttl: 1000 });
        vi.advanceTimersByTime(1001);
        expect(cache.get('key1')).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('should not expire entries set without TTL', () => {
      vi.useFakeTimers();
      try {
        cache.set('key1', 'value');
        vi.advanceTimersByTime(999_999_999);
        expect(cache.get('key1')).toBe('value');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('should handle complex value types', () => {
    const objCache = createMemoryCache<{ id: number; name: string }>();
    const val = { id: 1, name: 'Alice' };
    objCache.set('user', val);
    expect(objCache.get('user')).toEqual(val);
  });
});
