import { describe, it, expect } from 'vitest';
import { resolveCachePolicy, resolveCacheTTL } from '../cachePolicy';

describe('resolveCachePolicy', () => {
  it('returns undefined when policies is undefined', () => {
    expect(resolveCachePolicy('https://api.example.com/a', undefined)).toBeUndefined();
  });

  it('returns exact URL match', () => {
    const policies = {
      'https://api.example.com/foo': 'network-only' as const,
      'https://api.example.com/*': 'cache-first' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/foo', policies)).toBe('network-only');
  });

  it('matches wildcard patterns and prefers longer pattern', () => {
    const policies = {
      'https://api.example.com/*': 'cache-first' as const,
      'https://api.example.com/v1/*': 'network-only' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/v1/users', policies)).toBe('network-only');
  });

  it('matches * in the middle of pattern', () => {
    const policies = {
      'https://*.example.com/path': 'network-first' as const,
    };
    expect(resolveCachePolicy('https://cdn.example.com/path', policies)).toBe('network-first');
  });

  it('escapes regex metacharacters outside wildcards', () => {
    const policies = {
      'https://api.example.com/(special)*': 'cache-first' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/(special)tail', policies)).toBe(
      'cache-first'
    );
    expect(resolveCachePolicy('https://api.example.com/other', policies)).toBeUndefined();
  });

  it('ignores non-matching wildcard patterns', () => {
    const policies = {
      'https://other.com/*': 'cache-first' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/x', policies)).toBeUndefined();
  });

  it('ignores map entries without * that are not an exact URL match', () => {
    const policies = {
      'https://api.example.com/other-path': 'network-only' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/users', policies)).toBeUndefined();
  });

  it('keeps the longest matching wildcard when a shorter wildcard also matches', () => {
    const policies = {
      'https://api.example.com/v1/*': 'network-only' as const,
      'https://api.example.com/*': 'cache-first' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/v1/items', policies)).toBe('network-only');
  });

  it('skips wildcard policy entries whose pattern does not match the url', () => {
    const policies = {
      'https://wrong.net/*': 'network-only' as const,
      'https://api.example.com/a/*': 'cache-first' as const,
    };
    expect(resolveCachePolicy('https://api.example.com/a/b', policies)).toBe('cache-first');
  });
});

describe('resolveCacheTTL', () => {
  it('returns undefined when ttls is undefined', () => {
    expect(resolveCacheTTL('https://api.example.com/a', undefined)).toBeUndefined();
  });

  it('returns exact URL ttl', () => {
    const ttls = { 'https://api.example.com/foo': 5000, 'https://api.example.com/*': 1000 };
    expect(resolveCacheTTL('https://api.example.com/foo', ttls)).toBe(5000);
  });

  it('matches wildcard ttls and prefers longer pattern', () => {
    const ttls = {
      'https://api.example.com/*': 1000,
      'https://api.example.com/v1/*': 5000,
    };
    expect(resolveCacheTTL('https://api.example.com/v1/items', ttls)).toBe(5000);
  });

  it('skips wildcard entries with non-number ttl', () => {
    const ttls = {
      'https://api.example.com/*': 'oops' as unknown as number,
      'https://api.example.com/v1/*': 3000,
    };
    expect(resolveCacheTTL('https://api.example.com/v1/x', ttls)).toBe(3000);
  });

  it('ignores exact key with non-number value when scanning wildcards only', () => {
    const ttls = {
      'https://api.example.com/exact': 'bad' as unknown as number,
    };
    expect(resolveCacheTTL('https://api.example.com/exact', ttls)).toBeUndefined();
  });

  it('ignores ttl map entries without * that are not an exact URL match', () => {
    const ttls = { 'https://api.example.com/other': 5000 };
    expect(resolveCacheTTL('https://api.example.com/x', ttls)).toBeUndefined();
  });

  it('keeps the longest matching wildcard ttl when a shorter wildcard also matches', () => {
    const ttls = {
      'https://api.example.com/v1/*': 9000,
      'https://api.example.com/*': 1000,
    };
    expect(resolveCacheTTL('https://api.example.com/v1/items', ttls)).toBe(9000);
  });

  it('skips wildcard ttl entries whose pattern does not match the url', () => {
    const ttls = {
      'https://other.com/*': 9999,
      'https://api.example.com/v1/*': 4000,
    };
    expect(resolveCacheTTL('https://api.example.com/v1/x', ttls)).toBe(4000);
  });
});
