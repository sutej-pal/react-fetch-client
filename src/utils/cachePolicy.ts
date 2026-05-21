import type { CachePolicy } from 'react-fetch-client';

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function patternToRegExp(pattern: string): RegExp {
  // Convert '*' wildcards to '.*' while escaping other regex characters.
  const parts = pattern.split('*').map(escapeRegExp);
  return new RegExp(`^${parts.join('.*')}$`);
}

/**
 * Resolve a cache policy for a URL based on a map of patterns.
 * - Exact matches win
 * - Otherwise wildcard patterns ('*') are supported
 * - If multiple wildcard patterns match, the "most specific" (longest pattern string) wins
 */
export function resolveCachePolicy(
  url: string,
  policies?: Record<string, CachePolicy>
): CachePolicy | undefined {
  if (!policies) return undefined;
  if (policies[url]) return policies[url];

  let winner: { pattern: string; policy: CachePolicy } | undefined;

  for (const [pattern, policy] of Object.entries(policies)) {
    if (!pattern.includes('*')) continue;
    const re = patternToRegExp(pattern);
    if (!re.test(url)) continue;
    if (!winner || pattern.length > winner.pattern.length) {
      winner = { pattern, policy };
    }
  }

  return winner?.policy;
}

/**
 * Resolve a cache TTL (ms) for a URL based on a map of patterns.
 * Uses the same matching rules as `resolveCachePolicy`.
 */
export function resolveCacheTTL(url: string, ttls?: Record<string, number>): number | undefined {
  if (!ttls) return undefined;
  if (typeof ttls[url] === 'number') return ttls[url];

  let winner: { pattern: string; ttl: number } | undefined;

  for (const [pattern, ttl] of Object.entries(ttls)) {
    if (!pattern.includes('*')) continue;
    if (typeof ttl !== 'number') continue;
    const re = patternToRegExp(pattern);
    if (!re.test(url)) continue;
    if (!winner || pattern.length > winner.pattern.length) {
      winner = { pattern, ttl };
    }
  }

  return winner?.ttl;
}
