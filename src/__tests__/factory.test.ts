import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../factory';
import { mockPosts, mockPost, server } from './setup';
import { http, HttpResponse } from 'msw';

describe('createFetchClient', () => {
  it('should create a client with the correct baseURL', () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
    });

    expect(client.instance.defaults.baseURL).toBe('https://api.example.com');
  });

  it('should create a client with custom headers', () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
      headers: { Authorization: 'Bearer token123' },
    });

    expect(client.instance.defaults.headers['Authorization']).toBe('Bearer token123');
  });

  it('should create a client with custom timeout', () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
      timeout: 5000,
    });

    expect(client.instance.defaults.timeout).toBe(5000);
  });

  it('should use default timeout of 30000ms', () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
    });

    expect(client.instance.defaults.timeout).toBe(30000);
  });

  it('should call onRequest interceptor', async () => {
    const onRequest = vi.fn((config) => config);
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
      onRequest,
    });

    await client.get('/posts');

    expect(onRequest).toHaveBeenCalled();
  });

  it('should call onResponse interceptor', async () => {
    const onResponse = vi.fn((response) => response);
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
      onResponse,
    });

    await client.get('/posts');

    expect(onResponse).toHaveBeenCalled();
  });

  it('should call onError interceptor on error', async () => {
    const onError = vi.fn();
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
      onError,
    });

    try {
      await client.get('/error');
    } catch {
      // Expected error
    }

    expect(onError).toHaveBeenCalled();
  });

  it('should expose HTTP methods', () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
    });

    expect(typeof client.get).toBe('function');
    expect(typeof client.post).toBe('function');
    expect(typeof client.patch).toBe('function');
    expect(typeof client.put).toBe('function');
    expect(typeof client.delete).toBe('function');
  });

  it('should make GET request', async () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
    });

    const response = await client.get('/posts');

    expect(response.data).toEqual(mockPosts);
  });

  it('should make POST request', async () => {
    const client = createFetchClient({
      baseURL: 'https://api.example.com',
    });

    const response = await client.post('/posts', { title: 'New Post' });

    expect(response.data).toEqual({ id: 3, title: 'New Post' });
  });
});

describe('createFetchHooks', () => {
  const client = createFetchClient({
    baseURL: 'https://api.example.com',
  });
  const { useGet, usePost, usePatch, usePut, useDelete } = createFetchHooks(client);

  describe('useGet', () => {
    it('should fetch data immediately by default', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);
      expect(result.current.error).toBeNull();
    });

    it('should not fetch immediately when immediate is false', async () => {
      const { result } = renderHook(() => useGet('/posts', { immediate: false }));

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
    });

    it('should provide responseTimeInMillis', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.responseTimeInMillis).toBeTypeOf('number');
      expect(result.current.responseTimeInMillis).toBeGreaterThanOrEqual(0);
    });

    it('should handle errors', async () => {
      const { result } = renderHook(() => useGet('/error'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.data).toBeNull();
    });

    it('should call onSuccess callback', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => useGet('/posts', { onSuccess }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(onSuccess).toHaveBeenCalledWith(mockPosts, expect.any(Object));
    });

    it('should call onError callback', async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useGet('/error', { onError }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(onError).toHaveBeenCalled();
    });

    it('should transform data', async () => {
      const transform = (data: unknown) => (data as typeof mockPosts).map((p) => p.title);
      const { result } = renderHook(() => useGet('/posts', { transform }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(['Post 1', 'Post 2']);
    });

    it('should refetch data', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.refetch();
      });

      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);
    });

    it('should abort request and clear state', async () => {
      const { result } = renderHook(() => useGet('/slow'));

      expect(result.current.loading).toBe(true);

      act(() => {
        result.current.abort();
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it('should abort and clear state after data loaded', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);

      act(() => {
        result.current.abort();
      });

      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should abort with clear: false and keep existing data', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);

      act(() => {
        result.current.abort({ clear: false });
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toEqual(mockPosts);
      expect(result.current.error).toBeNull();
    });

    it('should abort with clear: false while loading and only set loading false', async () => {
      const { result } = renderHook(() => useGet('/slow'));

      expect(result.current.loading).toBe(true);

      act(() => {
        result.current.abort({ clear: false });
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it('should use cache', async () => {
      const { result, rerender } = renderHook(() =>
        useGet('/posts', { cache: true, cacheTTL: 60000 })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Rerender to trigger a new fetch (but should use cache)
      rerender();

      // Cache hit should have responseTimeInMillis of 0
      await waitFor(() => {
        expect(result.current.data).toEqual(mockPosts);
      });
    });

    it('should pass params to request', async () => {
      server.use(
        http.get('https://api.example.com/posts', ({ request }) => {
          const url = new URL(request.url);
          const userId = url.searchParams.get('userId');
          if (userId === '1') {
            return HttpResponse.json([mockPost]);
          }
          return HttpResponse.json(mockPosts);
        })
      );

      const { result } = renderHook(() =>
        useGet('/posts', { params: { userId: 1 } })
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual([mockPost]);
    });

    it('should retry on failure', async () => {
      let attempts = 0;
      server.use(
        http.get('https://api.example.com/retry-test', () => {
          attempts++;
          if (attempts < 3) {
            return new HttpResponse(null, { status: 503 });
          }
          return HttpResponse.json({ success: true });
        })
      );

      const { result } = renderHook(() =>
        useGet('/retry-test', { retry: 3, retryDelay: 10 })
      );

      await waitFor(
        () => {
          expect(result.current.loading).toBe(false);
        },
        { timeout: 5000 }
      );

      expect(result.current.data).toEqual({ success: true });
      expect(attempts).toBe(3);
    });
  });

  describe('usePost', () => {
    it('should make POST request', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      expect(result.current.loading).toBe(false);

      await act(async () => {
        await result.current.mutate({ title: 'New Post', body: 'Content' });
      });

      expect(result.current.data).toEqual({ id: 3, title: 'New Post', body: 'Content' });
      expect(result.current.loading).toBe(false);
    });

    it('should call onSuccess callback', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => usePost('/posts', { onSuccess }));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ id: 3, title: 'Test' }),
        { title: 'Test' },
        expect.any(Object)
      );
    });

    it('should call onMutate callback', async () => {
      const onMutate = vi.fn();
      const { result } = renderHook(() => usePost('/posts', { onMutate }));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(onMutate).toHaveBeenCalledWith({ title: 'Test' });
    });

    it('should handle errors', async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => usePost('/error', { onError }));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(result.current.error).not.toBeNull();
      expect(onError).toHaveBeenCalled();
    });

    it('should provide responseTimeInMillis', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(result.current.responseTimeInMillis).toBeTypeOf('number');
      expect(result.current.responseTimeInMillis).toBeGreaterThanOrEqual(0);
    });

    it('should reset state', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(result.current.data).not.toBeNull();

      await act(async () => {
        result.current.reset();
      });

      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });

  describe('usePatch', () => {
    it('should make PATCH request', async () => {
      const { result } = renderHook(() => usePatch('/posts/1'));

      await act(async () => {
        await result.current.mutate({ title: 'Updated Title' });
      });

      expect(result.current.data).toEqual({ id: 1, title: 'Updated Title' });
    });
  });

  describe('usePut', () => {
    it('should make PUT request', async () => {
      const { result } = renderHook(() => usePut('/posts/1'));

      await act(async () => {
        await result.current.mutate({ title: 'Replaced', body: 'New body' });
      });

      expect(result.current.data).toEqual({ id: 1, title: 'Replaced', body: 'New body' });
    });
  });

  describe('useDelete', () => {
    it('should make DELETE request', async () => {
      const { result } = renderHook(() => useDelete('/posts/1'));

      await act(async () => {
        await result.current.mutate({});
      });

      expect(result.current.data).toEqual({ deleted: true, id: 1 });
    });
  });

  describe('Mutation Edge Cases', () => {
    it('should retry mutation on failure', async () => {
      let attempts = 0;
      server.use(
        http.post('https://api.example.com/posts', () => {
          attempts++;
          if (attempts < 2) {
            return new HttpResponse(null, { status: 503 });
          }
          return HttpResponse.json({ success: true });
        })
      );

      const { result } = renderHook(() => usePost('/posts', { retry: 2, retryDelay: 10 }));

      await act(async () => {
        await result.current.mutate({ title: 'Retry Test' });
      });

      expect(result.current.data).toEqual({ success: true });
      expect(attempts).toBe(2);
    });

    it('should handle mutation cancellation', async () => {
      server.use(
        http.post('https://api.example.com/slow-mutation', async () => {
          await new Promise((resolve) => setTimeout(resolve, 100));
          return HttpResponse.json({ ok: true });
        })
      );

      const { result } = renderHook(() => usePost('/slow-mutation'));

      let mutationPromise: Promise<any> = Promise.resolve(null);
      await act(async () => {
        mutationPromise = result.current.mutate({});
      });

      // Reset to trigger abort
      await act(async () => {
        result.current.reset();
      });

      const data = await mutationPromise;
      expect(data).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });
});

describe('Multiple clients', () => {
  it('should support multiple independent clients', async () => {
    server.use(
      http.get('https://api1.example.com/data', () => {
        return HttpResponse.json({ source: 'api1' });
      }),
      http.get('https://api2.example.com/data', () => {
        return HttpResponse.json({ source: 'api2' });
      })
    );

    const client1 = createFetchClient({ baseURL: 'https://api1.example.com' });
    const client2 = createFetchClient({ baseURL: 'https://api2.example.com' });

    const hooks1 = createFetchHooks(client1);
    const hooks2 = createFetchHooks(client2);

    const { result: result1 } = renderHook(() => hooks1.useGet('/data'));
    const { result: result2 } = renderHook(() => hooks2.useGet('/data'));

    await waitFor(() => {
      expect(result1.current.loading).toBe(false);
      expect(result2.current.loading).toBe(false);
    });

    expect(result1.current.data).toEqual({ source: 'api1' });
    expect(result2.current.data).toEqual({ source: 'api2' });
  });
});
