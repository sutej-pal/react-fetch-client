import type { CacheAdapter } from './types';

interface StoredEntry<T> {
  data: T;
  /** Absolute timestamp (ms) when this entry expires. `0` = never. */
  expiry: number;
}

/**
 * Create a `localStorage`-backed cache adapter.
 *
 * Values are JSON-serialized; keys are optionally prefixed so multiple
 * cache instances can co-exist in the same origin.
 *
 * @param prefix — key prefix added to every storage key (default `"rfc:"`)
 *
 * @example
 * ```ts
 * import { createLocalStorageCache } from 'react-fetch-client';
 *
 * const client = createFetchClient({
 *   baseURL: '/api',
 *   cache: createLocalStorageCache('myapp:'),
 * });
 * ```
 */
export function createLocalStorageCache<T = unknown>(prefix: string = 'rfc:'): CacheAdapter<T> {
  function prefixedKey(key: string): string {
    return `${prefix}${key}`;
  }

  return {
    get(key: string): T | null {
      try {
        const raw = localStorage.getItem(prefixedKey(key));
        if (raw === null) return null;

        const entry: StoredEntry<T> = JSON.parse(raw);
        if (entry.expiry !== 0 && Date.now() > entry.expiry) {
          localStorage.removeItem(prefixedKey(key));
          return null;
        }
        return entry.data;
      } catch {
        // Corrupted entry — remove and return miss
        localStorage.removeItem(prefixedKey(key));
        return null;
      }
    },

    set(key: string, value: T, options?: { ttl?: number }): void {
      let expiry = 0;
      if (options?.ttl) {
        expiry = Date.now() + options.ttl;
      }
      const entry: StoredEntry<T> = {
        data: value,
        expiry,
      };
      try {
        localStorage.setItem(prefixedKey(key), JSON.stringify(entry));
      } catch {
        // Storage full or unavailable — silently fail
      }
    },

    delete(key: string): void {
      localStorage.removeItem(prefixedKey(key));
    },

    clear(): void {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(prefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    },
  };
}
