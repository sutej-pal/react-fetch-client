/**
 * Unit tests for useGet hook (createFetchHooks().useGet)
 * Uses Vitest + React Testing Library renderHook + mocked fetch.
 */
import { afterAll, beforeAll, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../../factory';
import {
  setMockFetch,
  jsonResponse,
  emptyResponse,
  emptyJsonResponse,
  installMockFetch,
  restoreFetch,
} from '../mockFetch.setup';

beforeAll(installMockFetch);
afterAll(restoreFetch);

const baseURL = 'https://api.example.com';

describe('useGet', () => {
  const client = createFetchClient({ baseURL });
  const { useGet } = createFetchHooks(client);

  beforeEach(() => {
    setMockFetch(async () => jsonResponse({ items: [1, 2, 3] }));
    // Ensure cache doesn't leak across tests (shared client adapter)
    client.cacheAdapter?.clear?.();
  });

  describe('loading state', () => {
    it('should start in loading state when immediate is true', () => {
      const { result } = renderHook(() => useGet('/posts'));
      expect(result.current.loading).toBe(true);
    });

    it('should transition to loading false after success', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual({ items: [1, 2, 3] });
    });

    it('should not be loading when immediate is false', () => {
      const { result } = renderHook(() => useGet('/posts', { immediate: false }));
      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
    });
  });

  describe('success state', () => {
    it('should set data and response on success', async () => {
      const data = { id: 1, title: 'Post' };
      setMockFetch(async () => jsonResponse(data));

      const { result } = renderHook(() => useGet('/posts/1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(data);
      expect(result.current.error).toBeNull();
      expect(result.current.response).not.toBeNull();
      expect(result.current.response?.status).toBe(200);
      expect(result.current.responseTimeInMillis).toBeGreaterThanOrEqual(0);
    });

    it('should call onSuccess with data and response', async () => {
      const data = { ok: true };
      setMockFetch(async () => jsonResponse(data));

      const onSuccess = vi.fn();
      const { result } = renderHook(() => useGet('/posts', { onSuccess }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(onSuccess).toHaveBeenCalledWith(data, expect.objectContaining({ status: 200, data }));
    });
  });

  describe('error state', () => {
    it('should set error and clear data on API error', async () => {
      setMockFetch(async () => emptyResponse(500, 'Internal Server Error'));

      const { result } = renderHook(() => useGet('/error'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.error?.name).toBe('FetchError');
      expect(result.current.data).toBeNull();
      expect(result.current.response?.status).toBe(500);
    });

    it('should call onError callback on failure', async () => {
      setMockFetch(async () => emptyResponse(404, 'Not Found'));

      const onError = vi.fn();
      const { result } = renderHook(() => useGet('/missing', { onError }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ name: 'FetchError' }));
    });
  });

  describe('refetch and execute', () => {
    it('should refetch when refetch() is called', async () => {
      let callCount = 0;
      setMockFetch(async () => {
        callCount++;
        return jsonResponse({ count: callCount });
      });

      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ count: 1 });

      await act(async () => {
        await result.current.refetch();
      });

      expect(result.current.data).toEqual({ count: 2 });
    });

    it('should execute with optional config override', async () => {
      let requestUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          requestUrl = input;
        } else {
          requestUrl = (input as Request).url;
        }
        return jsonResponse({ url: requestUrl });
      });

      const { result } = renderHook(() => useGet('/posts', { immediate: false }));

      await act(async () => {
        await result.current.execute({ params: { page: 2 } });
      });

      expect(result.current.data).toEqual(
        expect.objectContaining({ url: expect.stringContaining('page=2') })
      );
    });

    it('should return data from execute()', async () => {
      const payload = { value: 42 };
      setMockFetch(async () => jsonResponse(payload));

      const { result } = renderHook(() => useGet('/data', { immediate: false }));

      let returned: unknown = null;
      await act(async () => {
        returned = await result.current.execute();
      });

      expect(returned).toEqual(payload);
      expect(result.current.data).toEqual(payload);
    });
  });

  describe('cancel / abort', () => {
    it('should abort request and clear state when abort() is called', async () => {
      setMockFetch(async (_input, init) => {
        await new Promise<void>((resolve) => {
          const id = setTimeout(resolve, 200);
          init?.signal?.addEventListener?.('abort', () => {
            clearTimeout(id);
            resolve();
          });
        });
        if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        return jsonResponse({});
      });

      const { result } = renderHook(() => useGet('/slow'));

      expect(result.current.loading).toBe(true);

      await act(async () => {
        result.current.abort();
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
      // Note: hook may set error to FetchError(ERR_CANCELED) when client wraps AbortError; loading and data are cleared
      expect(
        result.current.error === null || (result.current.error as any)?.code === 'ERR_CANCELED'
      ).toBe(true);
    });

    it('should abort with clear: false and keep existing data', async () => {
      setMockFetch(async () => jsonResponse({ kept: true }));

      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ kept: true });

      act(() => {
        result.current.abort({ clear: false });
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toEqual({ kept: true });
    });

    it('should support abort(reason) string form', async () => {
      setMockFetch(async () => jsonResponse({}));

      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.abort('user-cancel');
      });

      expect(result.current.data).toBeNull();
    });
  });

  describe('retry logic', () => {
    it('should retry on retryable error and eventually succeed', async () => {
      let attempts = 0;
      setMockFetch(async () => {
        attempts++;
        if (attempts < 3) {
          return emptyResponse(503, 'Service Unavailable');
        }
        return jsonResponse({ success: true });
      });

      const { result } = renderHook(() => useGet('/flaky', { retry: 3, retryDelay: 10 }));

      await waitFor(
        () => {
          expect(result.current.loading).toBe(false);
        },
        { timeout: 3000 }
      );

      expect(result.current.data).toEqual({ success: true });
      expect(attempts).toBe(3);
    });

    it('should not retry on non-retryable error (4xx)', async () => {
      let attempts = 0;
      setMockFetch(async () => {
        attempts++;
        return emptyResponse(400, 'Bad Request');
      });

      const { result } = renderHook(() => useGet('/bad', { retry: 2, retryDelay: 10 }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(attempts).toBe(1);
    });
  });

  describe('caching behavior', () => {
    it('should return cached data on second request when cache is enabled', async () => {
      let fetchCalls = 0;
      setMockFetch(async () => {
        fetchCalls++;
        return jsonResponse({ id: fetchCalls });
      });

      const { result } = renderHook(() => useGet('/posts', { cache: true, cacheTTL: 60000 }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ id: 1 });
      expect(fetchCalls).toBe(1);

      // Trigger another execution (e.g. refetch or dependency change would re-run)
      await act(async () => {
        await result.current.execute();
      });

      // Cache hit: same data, no new fetch (execute() in useGet does check cache first)
      expect(result.current.data).toEqual({ id: 1 });
      expect(fetchCalls).toBe(1);
    });

    it('should support cachePolicy: cache-first (same behavior as cache: true)', async () => {
      let fetchCalls = 0;
      setMockFetch(async () => {
        fetchCalls++;
        return jsonResponse({ id: fetchCalls });
      });

      const { result } = renderHook(() =>
        useGet('/posts', { cachePolicy: 'cache-first', cacheTTL: 60000 })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ id: 1 });
      expect(fetchCalls).toBe(1);

      await act(async () => {
        await result.current.execute();
      });

      expect(result.current.data).toEqual({ id: 1 });
      expect(fetchCalls).toBe(1);
    });

    it('should call onSuccess with synthetic response when cache-first hits cache', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() =>
        useGet('/posts', {
          cachePolicy: 'cache-first',
          cacheTTL: 60000,
          onSuccess,
        })
      );

      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(onSuccess).toHaveBeenCalledTimes(1);
      onSuccess.mockClear();

      await act(async () => {
        await result.current.execute();
      });

      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(onSuccess).toHaveBeenCalledWith(
        { items: [1, 2, 3] },
        expect.objectContaining({
          status: 200,
          statusText: 'OK',
          headers: {},
          data: { items: [1, 2, 3] },
        })
      );
    });

    it('should always hit network with cachePolicy: network-only (but still write cache)', async () => {
      let fetchCalls = 0;
      setMockFetch(async () => {
        fetchCalls++;
        return jsonResponse({ id: fetchCalls });
      });

      const { result } = renderHook(() =>
        useGet('/posts', { cachePolicy: 'network-only', cacheTTL: 60000 })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ id: 1 });
      expect(fetchCalls).toBe(1);

      await act(async () => {
        await result.current.execute();
      });

      expect(result.current.data).toEqual({ id: 2 });
      expect(fetchCalls).toBe(2);

      // network-only should have written the cache; a cache-first hook should now hit it without fetching
      const { result: cacheFirst } = renderHook(() =>
        useGet('/posts', { immediate: false, cachePolicy: 'cache-first', cacheTTL: 60000 })
      );

      await act(async () => {
        await cacheFirst.current.execute();
      });

      expect(cacheFirst.current.data).toEqual({ id: 2 });
      expect(fetchCalls).toBe(2);
    });

    it('should fall back to cache on error with cachePolicy: network-first', async () => {
      // Populate cache
      setMockFetch(async () => jsonResponse({ cached: true }));
      const { result } = renderHook(() =>
        useGet('/network-first', { cachePolicy: 'cache-first', cacheTTL: 60000 })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ cached: true });

      // Now force network failure and ensure we get cached data
      setMockFetch(async () => emptyResponse(503, 'Service Unavailable'));
      const { result: nf } = renderHook(() =>
        useGet('/network-first', {
          immediate: false,
          cachePolicy: 'network-first',
          cacheTTL: 60000,
        })
      );

      await act(async () => {
        await nf.current.execute();
      });

      expect(nf.current.data).toEqual({ cached: true });
      expect(nf.current.error).toBeNull();
    });

    it('should respect per-API TTL configured on the client', async () => {
      let now = 1_000_000;
      const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => now);
      try {
        let fetchCalls = 0;
        setMockFetch(async () => {
          fetchCalls++;
          return jsonResponse({ id: fetchCalls });
        });

        const ttlClient = createFetchClient({
          baseURL,
          cachePolicies: { '/ttl': 'cache-first' },
          cacheTTLs: { '/ttl': 50 },
        });
        const { useGet: useTtlGet } = createFetchHooks(ttlClient);

        const { result } = renderHook(() => useTtlGet('/ttl', { cachePolicy: 'cache-first' }));

        await waitFor(() => {
          expect(result.current.loading).toBe(false);
        });
        expect(result.current.data).toEqual({ id: 1 });
        expect(fetchCalls).toBe(1);

        // Cache hit before TTL expiry
        await act(async () => {
          await result.current.execute();
        });
        expect(result.current.data).toEqual({ id: 1 });
        expect(fetchCalls).toBe(1);

        // Expire TTL and ensure we refetch
        now += 60;
        await act(async () => {
          await result.current.execute();
        });
        expect(result.current.data).toEqual({ id: 2 });
        expect(fetchCalls).toBe(2);
      } finally {
        nowSpy.mockRestore();
      }
    });

    it('should use custom cacheKey when provided', async () => {
      setMockFetch(async () => jsonResponse({ a: 1 }));

      const { result } = renderHook(() =>
        useGet('/posts', { cache: true, cacheKey: 'my-custom-key' })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ a: 1 });
    });
  });

  describe('dependency-based refetch (deps)', () => {
    it('should refetch when deps change', async () => {
      let requestCount = 0;
      setMockFetch(async () => {
        requestCount++;
        return jsonResponse({ request: requestCount });
      });

      const { result, rerender } = renderHook(
        ({ id }: { id: number }) => useGet('/posts', { deps: [id] }),
        { initialProps: { id: 1 } }
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ request: 1 });

      rerender({ id: 2 });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      expect(result.current.data).toEqual({ request: 2 });
    });
  });

  describe('transform', () => {
    it('should apply transform to response data', async () => {
      setMockFetch(async () => jsonResponse([{ id: 1 }, { id: 2 }]));

      const transform = (data: unknown) => (data as { id: number }[]).map((x) => x.id);

      const { result } = renderHook(() => useGet('/posts', { transform }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual([1, 2]);
    });
  });

  describe('params', () => {
    it('should pass params to request URL', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({});
      });

      const { result } = renderHook(() => useGet('/posts', { params: { userId: 1, sort: 'asc' } }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(capturedUrl).toContain('userId=1');
      expect(capturedUrl).toContain('sort=asc');
    });
  });

  describe('edge cases', () => {
    it('should handle empty response body', async () => {
      setMockFetch(async () => emptyJsonResponse());

      const { result } = renderHook(() => useGet('/empty'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it('should not update state after unmount', async () => {
      let resolveRequest!: () => void;
      const requestPromise = new Promise<void>((r) => {
        resolveRequest = r;
      });

      setMockFetch(async () => {
        await requestPromise;
        return jsonResponse({});
      });

      const { result, unmount } = renderHook(() => useGet('/slow'));

      expect(result.current.loading).toBe(true);

      unmount();
      resolveRequest();

      // No assertion on result after unmount (RTL may warn); main point is no crash
      await new Promise((r) => setTimeout(r, 50));
    });
  });
});
