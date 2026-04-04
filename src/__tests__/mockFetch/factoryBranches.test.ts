/**
 * Branch-focused tests for factory.ts (useGet / mutations / request pipeline).
 */
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../../factory';
import type { CacheAdapter } from '../../cache/types';
import {
  setMockFetch,
  jsonResponse,
  emptyResponse,
  installMockFetch,
  restoreFetch,
  createMockResponse,
} from '../mockFetch.setup';

beforeAll(installMockFetch);
afterAll(restoreFetch);

const baseURL = 'https://api.example.com';

describe('factory branch coverage', () => {
  describe('request / handleFetchError / HTTP errors', () => {
    it('uses status-based message when response is not ok and statusText is empty', async () => {
      setMockFetch(async () => emptyResponse(404, ''));

      const client = createFetchClient({ baseURL });

      await expect(client.get('/missing')).rejects.toMatchObject({
        code: 'ERR_HTTP_404',
      });
    });

    it('wraps non-Error throw from fetch as ERR_NETWORK with default message', async () => {
      setMockFetch(async () => {
        throw 'plain-string-failure';
      });

      const client = createFetchClient({ baseURL });

      await expect(client.get('/x')).rejects.toMatchObject({
        code: 'ERR_NETWORK',
        message: 'Network request failed',
      });
    });

    it('uses Error message for ERR_NETWORK when fetch throws Error', async () => {
      setMockFetch(async () => {
        throw new Error('tunnel collapsed');
      });

      const client = createFetchClient({ baseURL });

      await expect(client.get('/x')).rejects.toMatchObject({
        code: 'ERR_NETWORK',
        message: 'tunnel collapsed',
      });
    });

    it('parses body as text when Content-Type is not JSON', async () => {
      setMockFetch(async () => createMockResponse('hello', 200, 'OK', 'text/plain'));

      const client = createFetchClient({ baseURL });
      const res = await client.get('/plain');

      expect(res.data).toBe('hello');
    });

    it('invokes onResponse and uses the returned response object', async () => {
      setMockFetch(async () => jsonResponse({ n: 1 }));

      const onResponse = vi.fn((r) => ({
        ...r,
        data: { n: 2 },
      }));

      const client = createFetchClient({ baseURL, onResponse });
      const res = await client.get('/x');

      expect(onResponse).toHaveBeenCalled();
      expect(res.data).toEqual({ n: 2 });
    });
  });

  describe('useGet network-first without cache fallback', () => {
    it('exposes error when network-first fails and cache is empty', async () => {
      setMockFetch(async () => emptyResponse(503, 'Down'));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() =>
        useGet('/nf-empty', {
          immediate: false,
          cachePolicy: 'network-first',
          cacheTTL: 60_000,
        })
      );

      await act(async () => {
        await result.current.execute();
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.data).toBeNull();
    });
  });

  describe('useGet cache adapter write', () => {
    it('swallows rejection from async cache set on success', async () => {
      const flakyCache: CacheAdapter = {
        get: () => null,
        set: () => Promise.reject(new Error('persist failed')),
        delete: () => {},
      };

      setMockFetch(async () => jsonResponse({ ok: 1 }));

      const client = createFetchClient({ baseURL, cache: flakyCache });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() =>
        useGet('/persist', { cachePolicy: 'network-only', cacheTTL: 60_000 })
      );

      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.data).toEqual({ ok: 1 });
    });
  });

  describe('useGet network-only cache write', () => {
    it('writes cache so a later cache-first hook can read it without fetching', async () => {
      let calls = 0;
      setMockFetch(async () => {
        calls++;
        return jsonResponse({ id: calls });
      });

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result: netOnly } = renderHook(() =>
        useGet('/shared-nwo', {
          cachePolicy: 'network-only',
          cacheTTL: 60_000,
        })
      );

      await waitFor(() => expect(netOnly.current.loading).toBe(false));
      expect(netOnly.current.data).toEqual({ id: 1 });
      expect(calls).toBe(1);

      const { result: cacheFirst } = renderHook(() =>
        useGet('/shared-nwo', {
          immediate: false,
          cachePolicy: 'cache-first',
          cacheTTL: 60_000,
        })
      );

      await act(async () => {
        await cacheFirst.current.execute();
      });

      expect(cacheFirst.current.data).toEqual({ id: 1 });
      expect(calls).toBe(1);
    });
  });

  describe('useGet execute / abort with unmount', () => {
    it('execute skips loading when hook is already unmounted', async () => {
      setMockFetch(async () => jsonResponse({ ok: true }));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result, unmount } = renderHook(() => useGet('/unmounted-exec', { immediate: false }));

      const run = result.current.execute;
      unmount();

      await act(async () => {
        await run();
      });
    });

    it('uses override url from execute() for cache policy resolution', async () => {
      let calls = 0;
      setMockFetch(async () => {
        calls++;
        return jsonResponse({ which: calls });
      });

      const client = createFetchClient({
        baseURL,
        cachePolicies: { '/alt': 'cache-first' },
        defaultCacheTTL: 60_000,
      });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/primary', { immediate: false }));

      await act(async () => {
        await result.current.execute({ url: '/alt' });
      });
      expect(result.current.data).toEqual({ which: 1 });

      await act(async () => {
        await result.current.execute({ url: '/alt' });
      });
      expect(result.current.data).toEqual({ which: 1 });
      expect(calls).toBe(1);
    });

    it('handles execute override with url undefined (coerced to empty for policy)', async () => {
      setMockFetch(async () => jsonResponse({ emptyKey: true }));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/fallback', { immediate: false }));

      await act(async () => {
        await result.current.execute({
          url: undefined as unknown as string,
        });
      });

      expect(result.current.data).toEqual({ emptyKey: true });
    });

    it('abort is a no-op for state after unmount', async () => {
      setMockFetch(async () => jsonResponse({}));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result, unmount } = renderHook(() => useGet('/abort-unmount'));

      await waitFor(() => expect(result.current.loading).toBe(false));

      const abort = result.current.abort;
      unmount();

      expect(() => act(() => abort())).not.toThrow();
    });
  });

  describe('useGet abort option shapes', () => {
    it('abort() with no argument clears state (default clear)', async () => {
      setMockFetch(async () => jsonResponse({ a: 1 }));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/z'));

      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.data).toEqual({ a: 1 });

      act(() => {
        result.current.abort();
      });

      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
    });

    it('abort({ reason }) clears and passes reason to AbortController', async () => {
      setMockFetch(async () => jsonResponse({}));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/z'));

      await waitFor(() => expect(result.current.loading).toBe(false));

      act(() => {
        result.current.abort({ reason: 'navigate-away' });
      });

      expect(result.current.data).toBeNull();
    });
  });

  describe('useGet responseType', () => {
    it('parses response as blob when responseType is blob', async () => {
      setMockFetch(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: {
          get: () => 'application/octet-stream',
          forEach: () => {},
        },
        text: () => Promise.resolve(''),
        blob: () => Promise.resolve(new Blob(['bin'])),
      }));

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/file', { responseType: 'blob' }));

      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.data).toBeInstanceOf(Blob);
    });
  });

  describe('executeRetryLoop cancel + retry', () => {
    it('stops loading on abort error while retry is enabled', async () => {
      setMockFetch(async (_input, init) => {
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, 200);
          init?.signal?.addEventListener?.('abort', () => {
            clearTimeout(t);
            resolve();
          });
        });
        if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/slow', { retry: 2, retryDelay: 5 }));

      expect(result.current.loading).toBe(true);

      await act(async () => {
        result.current.abort();
      });

      expect(result.current.loading).toBe(false);
    });

    it('retries then succeeds (executeRetryLoop continue + success)', async () => {
      let n = 0;
      setMockFetch(async () => {
        n++;
        if (n < 2) return emptyResponse(503, 'Retry');
        return jsonResponse({ ok: true });
      });

      const client = createFetchClient({ baseURL });
      const { usePost } = createFetchHooks(client);

      const { result } = renderHook(() => usePost('/mut', { retry: 2, retryDelay: 5 }));

      await act(async () => {
        await result.current.mutate({ x: 1 });
      });

      expect(result.current.data).toEqual({ ok: true });
      expect(result.current.error).toBeNull();
      expect(n).toBe(2);
    });
  });

  describe('mutations', () => {
    it('mutate without onMutate still succeeds', async () => {
      setMockFetch(async () => jsonResponse({ id: 1, name: 'x' }, 201));

      const client = createFetchClient({ baseURL });
      const { usePut } = createFetchHooks(client);

      const { result } = renderHook(() =>
        usePut<{ id: number; name: string }, { name: string }>('/items/1')
      );

      await act(async () => {
        await result.current.mutate({ name: 'x' });
      });

      expect(result.current.data).toEqual(expect.objectContaining({ name: 'x' }));
    });

    it('applies transform on mutation success', async () => {
      setMockFetch(async () => jsonResponse({ value: 10 }, 200));

      const client = createFetchClient({ baseURL });
      const { usePatch } = createFetchHooks(client);

      const { result } = renderHook(() =>
        usePatch<number, Record<string, never>>('/n', {
          transform: (d) => (d as { value: number }).value * 2,
        })
      );

      await act(async () => {
        await result.current.mutate({});
      });

      expect(result.current.data).toBe(20);
    });

    it('reset after unmount does not throw (mountedRef false)', async () => {
      setMockFetch(async () => jsonResponse({}));

      const client = createFetchClient({ baseURL });
      const { useDelete } = createFetchHooks(client);

      const { result, unmount } = renderHook(() => useDelete('/d/1'));

      await waitFor(() => expect(result.current.loading).toBe(false));

      const reset = result.current.reset;
      unmount();

      expect(() => act(() => reset())).not.toThrow();
    });

    it('includes responseType on mutation request config when set', async () => {
      setMockFetch(async (_input, init) => {
        expect(init?.method).toBe('POST');
        return createMockResponse('plain', 200, 'OK', 'text/plain');
      });

      const client = createFetchClient({ baseURL });
      const { usePost } = createFetchHooks(client);

      const { result } = renderHook(() =>
        usePost<string, { q: string }>('/echo', { responseType: 'text' })
      );

      await act(async () => {
        await result.current.mutate({ q: '1' });
      });

      expect(result.current.data).toBe('plain');
    });

    it('does not update state when mutate completes after unmount', async () => {
      let finish!: () => void;
      const barrier = new Promise<void>((r) => {
        finish = r;
      });

      setMockFetch(async () => {
        await barrier;
        return jsonResponse({ late: true }, 201);
      });

      const client = createFetchClient({ baseURL });
      const { usePost } = createFetchHooks(client);

      const { result, unmount } = renderHook(() => usePost('/late'));

      let p: Promise<unknown>;
      act(() => {
        p = result.current.mutate({ a: 1 });
      });

      expect(result.current.loading).toBe(true);
      unmount();

      act(() => finish());

      await act(async () => {
        await p!;
      });

      // No crash; unmounted hook must not surface updates in RTL result
    });
  });

  describe('useGet default cache policy from client', () => {
    it('uses client defaultCachePolicy for cache reads when hook omits cachePolicy', async () => {
      let calls = 0;
      setMockFetch(async () => {
        calls++;
        return jsonResponse({ v: calls });
      });

      const client = createFetchClient({
        baseURL,
        defaultCachePolicy: 'cache-first',
        defaultCacheTTL: 60_000,
      });
      const { useGet } = createFetchHooks(client);

      const { result } = renderHook(() => useGet('/defaults'));

      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.data).toEqual({ v: 1 });
      expect(calls).toBe(1);

      await act(async () => {
        await result.current.execute();
      });

      expect(result.current.data).toEqual({ v: 1 });
      expect(calls).toBe(1);
    });
  });

  describe('stale execute result', () => {
    it('returns null from an earlier execute when a newer execute superseded it', async () => {
      vi.useFakeTimers();
      try {
        let started = 0;
        setMockFetch(async () => {
          started += 1;
          await vi.advanceTimersByTimeAsync(10);
          // Ignore signal.aborted so the first in-flight request can finish after the second execute().
          return jsonResponse({ n: started });
        });

        const client = createFetchClient({ baseURL });
        const { useGet } = createFetchHooks(client);

        const { result } = renderHook(() => useGet('/race', { immediate: false }));

        let out1: unknown;
        let out2: unknown;
        await act(async () => {
          const p1 = result.current.execute();
          const p2 = result.current.execute();
          await vi.runAllTimersAsync();
          out1 = await p1;
          out2 = await p2;
        });

        expect(out1).toBeNull();
        expect(out2).toEqual(expect.objectContaining({ n: expect.any(Number) }));
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
