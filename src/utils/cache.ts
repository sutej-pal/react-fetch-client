import type { FetchResponse, CacheEntry } from '../types';

/**
 * Generate a cache key from request config
 */
export function generateCacheKey(
  url: string,
  params?: Record<string, unknown>,
  customKey?: string
): string {
  if (customKey) return customKey;

  let paramString = '';
  if (params) {
    paramString = JSON.stringify(
      params,
      Object.keys(params).sort((a, b) => a.localeCompare(b))
    );
  }
  return `${url}:${paramString}`;
}

/**
 * Check if a cache entry is still valid
 */
export function isCacheValid<T>(entry: CacheEntry<T> | undefined, ttl: number): boolean {
  if (!entry) return false;
  return Date.now() - entry.timestamp < ttl;
}

/**
 * Set a cache entry
 */
export function setCache<T>(
  cache: Map<string, CacheEntry<unknown>>,
  key: string,
  data: T,
  response: FetchResponse<T>
): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    response,
  });
}

/**
 * Get a cache entry
 */
export function getCache<T>(
  cache: Map<string, CacheEntry<unknown>>,
  key: string,
  ttl: number
): CacheEntry<T> | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (isCacheValid(entry, ttl)) {
    return entry!;
  }
  // Remove stale entry
  if (entry) {
    cache.delete(key);
  }
  return null;
}

/**
 * Clear all cache entries
 */
export function clearCache(cache: Map<string, CacheEntry<unknown>>): void {
  cache.clear();
}

/**
 * Clear cache entries matching a pattern
 */
export function clearCacheByPattern(
  cache: Map<string, CacheEntry<unknown>>,
  pattern: string | RegExp
): void {
  let regex: RegExp;
  if (typeof pattern === 'string') {
    regex = new RegExp(pattern);
  } else {
    regex = pattern;
  }
  for (const key of cache.keys()) {
    if (regex.test(key)) {
      cache.delete(key);
    }
  }
}
