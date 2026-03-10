import type { CacheAdapter } from './types';

interface StoredEntry<T> {
  data: T;
  /** Absolute timestamp (ms) when this entry expires. `0` = never. */
  expiry: number;
}

/**
 * Create a `sessionStorage`-backed cache adapter.
 *
 * Values are JSON-serialized; keys are optionally prefixed so multiple
 * cache instances can co-exist in the same origin.
 *
 * @param prefix — key prefix added to every storage key (default `"rfc:"`)
 */
export function createSessionStorageCache<T = unknown>(prefix: string = 'rfc:'): CacheAdapter<T> {
  function prefixedKey(key: string): string {
    return `${prefix}${key}`;
  }

  return {
    get(key: string): T | null {
      try {
        const raw = sessionStorage.getItem(prefixedKey(key));
        if (raw === null) return null;

        const entry: StoredEntry<T> = JSON.parse(raw);
        if (entry.expiry !== 0 && Date.now() > entry.expiry) {
          sessionStorage.removeItem(prefixedKey(key));
          return null;
        }
        return entry.data;
      } catch {
        sessionStorage.removeItem(prefixedKey(key));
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
        sessionStorage.setItem(prefixedKey(key), JSON.stringify(entry));
      } catch {
        // Storage full or unavailable — silently fail
      }
    },

    delete(key: string): void {
      sessionStorage.removeItem(prefixedKey(key));
    },

    clear(): void {
      const toRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k?.startsWith(prefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    },
  };
}
