import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createIndexedDBCache } from '../indexedDbCache';

describe('createIndexedDBCache', () => {
  let dbName: string;

  beforeEach(() => {
    // Use a unique DB per test to avoid deleteDatabase() being blocked by open connections.
    dbName = `rfc-cache-test-${Math.random().toString(16).slice(2)}`;
  });

  it('should store and retrieve a value', async () => {
    const cache = createIndexedDBCache<{ a: number }>({ dbName, prefix: 'p:' });
    await cache.set('k', { a: 1 });
    expect(await cache.get('k')).toEqual({ a: 1 });
  });

  it('should return null for missing keys', async () => {
    const cache = createIndexedDBCache<string>({ dbName, prefix: 'p:' });
    expect(await cache.get('missing')).toBeNull();
  });

  it('should delete keys', async () => {
    const cache = createIndexedDBCache<string>({ dbName, prefix: 'p:' });
    await cache.set('k', 'v');
    await cache.delete('k');
    expect(await cache.get('k')).toBeNull();
  });

  it('should respect TTL', async () => {
    let now = 1_000_000;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => now);
    try {
      const cache = createIndexedDBCache<string>({ dbName, prefix: 'p:' });
      await cache.set('k', 'v', { ttl: 50 });
      expect(await cache.get('k')).toBe('v');

      now += 60;
      expect(await cache.get('k')).toBeNull();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('returns null when expired even if expiry delete cleanup fails', async () => {
    let now = 1_000_000;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => now);
    const deleteSpy = vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(() => {
      throw new Error('delete failed');
    });
    try {
      const cache = createIndexedDBCache<string>({ dbName, prefix: 'p:' });
      await cache.set('k', 'v', { ttl: 50 });
      now += 60;
      expect(await cache.get('k')).toBeNull();
    } finally {
      deleteSpy.mockRestore();
      nowSpy.mockRestore();
    }
  });

  it('should clear only prefixed keys', async () => {
    const cacheA = createIndexedDBCache<string>({ dbName, prefix: 'a:' });
    const cacheB = createIndexedDBCache<string>({ dbName, prefix: 'b:' });

    await cacheA.set('x', '1');
    await cacheB.set('x', '2');

    await cacheA.clear?.();

    expect(await cacheA.get('x')).toBeNull();
    expect(await cacheB.get('x')).toBe('2');
  });

  it('reuses an existing object store when the same db is opened again', async () => {
    const sharedName = `rfc-shared-${Math.random().toString(16).slice(2)}`;
    const c1 = createIndexedDBCache<string>({ dbName: sharedName, prefix: 'p1:' });
    await c1.set('k', 'one');
    const c2 = createIndexedDBCache<string>({ dbName: sharedName, prefix: 'p2:' });
    await c2.set('k', 'two');
    expect(await c1.get('k')).toBe('one');
    expect(await c2.get('k')).toBe('two');
  });
});
