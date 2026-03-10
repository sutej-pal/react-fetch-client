import type { CacheAdapter } from './types';

interface MemoryCacheEntry<T> {
  data: T;
  /** Absolute timestamp (ms) when this entry expires. `0` = never. */
  expiry: number;
}

/**
 * Create an in-memory cache backed by a `Map`.
 *
 * This is the default adapter used when no custom cache is provided.
 * All operations are synchronous.
 *
 * @example
 * ```ts
 * const cache = createMemoryCache<MyData>();
 * cache.set('key', data, { ttl: 60_000 });
 * ```
 */
export function createMemoryCache<T = unknown>(): CacheAdapter<T> {
  const store = new Map<string, MemoryCacheEntry<T>>();

  return {
    get(key: string): T | null {
      const entry = store.get(key);
      if (!entry) return null;
      if (entry.expiry !== 0 && Date.now() > entry.expiry) {
        store.delete(key);
        return null;
      }
      return entry.data;
    },

    set(key: string, value: T, options?: { ttl?: number }): void {
      let expiry = 0;
      if (options?.ttl) {
        expiry = Date.now() + options.ttl;
      }
      store.set(key, { data: value, expiry });
    },

    delete(key: string): void {
      store.delete(key);
    },

    clear(): void {
      store.clear();
    },
  };
}
