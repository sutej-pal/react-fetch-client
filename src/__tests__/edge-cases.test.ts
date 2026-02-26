/**
 * Edge-case tests covering scenarios identified in TESTING.md
 *
 * 1. Invalid URLs — predictable error
 * 2. Cache expiration during request — stale cache handled
 * 3. Concurrent execute() — only last response wins
 * 4. Non-JSON response body — text data returned
 * 5. DELETE with no body — correct request shape
 */
import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../factory';
import { server } from './setup';
import { http, HttpResponse } from 'msw';

const client = createFetchClient({ baseURL: 'https://api.example.com' });
const { useGet, useDelete } = createFetchHooks(client);

// ---------------------------------------------------------------------------
// 1. Invalid URLs
// ---------------------------------------------------------------------------
describe('Invalid URLs', () => {
  it('should return an error for a request to an unhandled URL', async () => {
    // MSW will not handle this URL, so we add a handler that returns 400
    server.use(
      http.get('https://api.example.com/invalid-endpoint', () => {
        return new HttpResponse(null, { status: 400 });
      }),
    );

    const { result } = renderHook(() => useGet('/invalid-endpoint'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.data).toBeNull();
  });

  it('should throw FetchError when the URL causes a network failure', async () => {
    server.use(
      http.get('https://api.example.com/network-fail', () => {
        return HttpResponse.error();
      }),
    );

    const { result } = renderHook(() => useGet('/network-fail'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.data).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 2. Cache expiration during request
// ---------------------------------------------------------------------------
describe('Cache expiration during request', () => {
  it('should miss cache after TTL expires and re-fetch from network', async () => {
    let fetchCount = 0;
    server.use(
      http.get('https://api.example.com/cache-expire', () => {
        fetchCount++;
        return HttpResponse.json({ count: fetchCount });
      }),
    );

    // First render — cache miss, hits network
    const { result } = renderHook(() =>
      useGet('/cache-expire', { cache: true, cacheTTL: 100 }),
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.data).toEqual({ count: 1 });
    expect(fetchCount).toBe(1);

    // Wait for cache to expire
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Re-execute — cache expired, should hit network again
    await act(async () => {
      await result.current.execute();
    });

    expect(result.current.data).toEqual({ count: 2 });
    expect(fetchCount).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// 3. Concurrent execute() / refetch()
// ---------------------------------------------------------------------------
describe('Concurrent execute()', () => {
  it('should resolve to the last request when execute() is called twice rapidly', async () => {
    let callCount = 0;
    let resolveFirstRequest!: () => void;
    const firstRequestStarted = new Promise<void>((r) => {
      resolveFirstRequest = r;
    });
    server.use(
      http.get('https://api.example.com/concurrent', async () => {
        callCount++;
        const count = callCount;
        // First request waits so the second can be sent and complete first
        if (count === 1) {
          resolveFirstRequest();
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        return HttpResponse.json({ result: count });
      }),
    );

    const { result } = renderHook(() =>
      useGet('/concurrent', { immediate: false }),
    );

    let result2: unknown;
    await act(async () => {
      const p1 = result.current.execute();
      await firstRequestStarted; // first request has count=1 and is waiting; now send the second
      const p2 = result.current.execute();
      const [, r2] = await Promise.all([p1, p2]);
      result2 = r2;
    });

    expect(result2).toEqual({ result: 2 });
    expect(result.current.data).toEqual({ result: 2 });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 4. Non-JSON response body
// ---------------------------------------------------------------------------
describe('Non-JSON response body', () => {
  it('should return raw text when Content-Type is text/plain', async () => {
    server.use(
      http.get('https://api.example.com/text-response', () => {
        return new HttpResponse('Hello, plain text!', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }),
    );

    const { result } = renderHook(() => useGet<string>('/text-response'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBe('Hello, plain text!');
    expect(result.current.error).toBeNull();
  });

  it('should return HTML as text when Content-Type is text/html', async () => {
    server.use(
      http.get('https://api.example.com/html-response', () => {
        return new HttpResponse('<h1>Title</h1>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        });
      }),
    );

    const { result } = renderHook(() => useGet<string>('/html-response'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBe('<h1>Title</h1>');
    expect(result.current.error).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 5. Mutation with no body (DELETE)
// ---------------------------------------------------------------------------
describe('DELETE with no body', () => {
  it('should send DELETE request even with undefined body', async () => {
    server.use(
      http.delete('https://api.example.com/items/42', () => {
        return HttpResponse.json({ deleted: true, id: 42 });
      }),
    );

    const { result } = renderHook(() => useDelete('/items/42'));

    await act(async () => {
      await result.current.mutate(undefined as unknown as Record<string, never>);
    });

    expect(result.current.data).toEqual({ deleted: true, id: 42 });
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('should send DELETE with empty object body', async () => {
    server.use(
      http.delete('https://api.example.com/items/99', () => {
        return HttpResponse.json({ deleted: true, id: 99 });
      }),
    );

    const { result } = renderHook(() => useDelete('/items/99'));

    await act(async () => {
      await result.current.mutate({});
    });

    expect(result.current.data).toEqual({ deleted: true, id: 99 });
    expect(result.current.error).toBeNull();
  });
});
