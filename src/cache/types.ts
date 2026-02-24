/**
 * Pluggable cache adapter interface.
 *
 * Implement this to provide a custom storage backend (localStorage,
 * IndexedDB, Redis, etc.).  Both synchronous and asynchronous
 * implementations are supported — every method may return its value
 * directly or wrapped in a Promise.
 *
 * @typeParam T — the type of cached values
 */
export interface CacheAdapter<T = unknown> {
  /** Retrieve a cached value by key. Return `null` when the key is missing or expired. */
  get(key: string): T | null | Promise<T | null>;

  /** Store a value under the given key. `options.ttl` is the time-to-live in milliseconds. */
  set(key: string, value: T, options?: { ttl?: number }): void | Promise<void>;

  /** Remove a single entry. */
  delete(key: string): void | Promise<void>;

  /** Remove **all** entries. Optional — omit if the backend does not support bulk deletion. */
  clear?(): void | Promise<void>;
}
