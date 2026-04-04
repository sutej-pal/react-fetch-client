import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSessionStorageCache } from '../sessionStorageCache';

// ---------- sessionStorage mock ----------
const store: Record<string, string> = {};

const sessionStorageMock: Storage = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => {
    store[key] = value;
  }),
  removeItem: vi.fn((key: string) => {
    delete store[key];
  }),
  clear: vi.fn(() => {
    for (const k of Object.keys(store)) delete store[k];
  }),
  get length() {
    return Object.keys(store).length;
  },
  key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
};

Object.defineProperty(globalThis, 'sessionStorage', { value: sessionStorageMock, writable: true });

describe('createSessionStorageCache', () => {
  let cache: ReturnType<typeof createSessionStorageCache<string>>;

  beforeEach(() => {
    sessionStorageMock.clear();
    vi.clearAllMocks();
    cache = createSessionStorageCache<string>('test:');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should return null for a missing key', () => {
    expect(cache.get('missing')).toBeNull();
  });

  it('should store and retrieve a value', () => {
    cache.set('k', 'hello');
    expect(cache.get('k')).toBe('hello');
  });

  it('should use the prefix for sessionStorage keys', () => {
    cache.set('k', 'hello');
    expect(sessionStorageMock.setItem).toHaveBeenCalledWith('test:k', expect.any(String));
  });

  it('should delete a key', () => {
    cache.set('k', 'hello');
    cache.delete('k');
    expect(cache.get('k')).toBeNull();
  });

  it('should clear only prefixed keys', () => {
    cache.set('a', '1');
    cache.set('b', '2');
    // Manually add a non-prefixed key
    store['other'] = 'stay';

    cache.clear!();

    expect(cache.get('a')).toBeNull();
    expect(cache.get('b')).toBeNull();
    expect(store['other']).toBe('stay');
  });

  describe('TTL support', () => {
    it('should return value when within TTL', () => {
      cache.set('k', 'value', { ttl: 60_000 });
      expect(cache.get('k')).toBe('value');
    });

    it('should return null and remove entry when TTL expired', () => {
      vi.useFakeTimers();
      cache.set('k', 'value', { ttl: 1000 });
      vi.advanceTimersByTime(1001);
      expect(cache.get('k')).toBeNull();
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('test:k');
    });

    it('should not expire entries without TTL', () => {
      vi.useFakeTimers();
      cache.set('k', 'value');
      vi.advanceTimersByTime(999_999_999);
      expect(cache.get('k')).toBe('value');
    });
  });

  it('should handle corrupted JSON gracefully', () => {
    store['test:bad'] = 'not-json{{{';
    expect(cache.get('bad')).toBeNull();
    expect(store['test:bad']).toBeUndefined();
  });

  it('should ignore setItem failures (e.g. quota)', () => {
    const spy = vi.spyOn(sessionStorageMock, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    try {
      expect(() => cache.set('k', 'v')).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});
