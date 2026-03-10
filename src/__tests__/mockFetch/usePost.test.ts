/**
 * Unit tests for usePost hook
 */
import { afterAll, beforeAll, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../../factory';
import {
  setMockFetch,
  jsonResponse,
  emptyResponse,
  installMockFetch,
  restoreFetch,
} from '../mockFetch.setup';
import type { MockResponseLike } from '../mockFetch.setup';

beforeAll(installMockFetch);
afterAll(restoreFetch);

const baseURL = 'https://api.example.com';
const client = createFetchClient({ baseURL });
const { usePost } = createFetchHooks(client);

describe('usePost', () => {
  beforeEach(() => {
    setMockFetch(async (_, init) => {
      const body = init?.body;
      let parsed = body;
      if (typeof body === 'string') {
        parsed = JSON.parse(body);
      }
      const responseBody = { id: 3 };
      if (parsed && typeof parsed === 'object') {
        Object.assign(responseBody, parsed);
      }
      return jsonResponse(responseBody, 201);
    });
  });

  describe('loading state', () => {
    it('should be idle until mutate is called', () => {
      const { result } = renderHook(() => usePost('/posts'));
      expect(result.current.loading).toBe(false);
    });

    it('should set loading true while request is in flight', async () => {
      let resolveRequest: (value: MockResponseLike) => void;
      const requestPromise = new Promise<MockResponseLike>((r) => {
        resolveRequest = r;
      });
      setMockFetch(async () => requestPromise);

      const { result } = renderHook(() => usePost('/posts'));

      let mutatePromise: Promise<unknown>;
      act(() => {
        mutatePromise = result.current.mutate({ title: 'Test' });
      });

      expect(result.current.loading).toBe(true);

      act(() => {
        resolveRequest!(jsonResponse({}, 201, 'Created'));
      });

      await act(async () => {
        await mutatePromise;
      });

      expect(result.current.loading).toBe(false);
    });
  });

  describe('success state', () => {
    it('should set data and clear error on success', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      await act(async () => {
        await result.current.mutate({ title: 'New Post', body: 'Content' });
      });

      expect(result.current.data).toEqual(
        expect.objectContaining({ title: 'New Post', body: 'Content' })
      );
      expect(result.current.error).toBeNull();
      expect(result.current.responseTimeInMillis).toBeGreaterThanOrEqual(0);
    });

    it('should call onSuccess with data, variables, and response', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => usePost('/posts', { onSuccess }));

      const variables = { title: 'Test' };
      await act(async () => {
        await result.current.mutate(variables);
      });

      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Test' }),
        variables,
        expect.objectContaining({ status: 201 })
      );
    });
  });

  describe('error state', () => {
    it('should set error on API failure', async () => {
      setMockFetch(async () => emptyResponse(500, 'Server Error'));

      const { result } = renderHook(() => usePost('/posts'));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.data).toBeNull();
    });

    it('should call onError with error and variables', async () => {
      setMockFetch(async () => emptyResponse(400, 'Bad Request'));

      const onError = vi.fn();
      const { result } = renderHook(() => usePost('/posts', { onError }));

      const variables = { title: 'Test' };
      await act(async () => {
        await result.current.mutate(variables);
      });

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'FetchError' }),
        variables
      );
    });
  });

  describe('execute (mutate)', () => {
    it('should send POST with body and return data', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      let returned: unknown = null;
      await act(async () => {
        returned = await result.current.mutate({ name: 'Foo' });
      });

      expect(returned).toEqual(expect.objectContaining({ name: 'Foo' }));
      expect(result.current.data).toEqual(returned);
    });
  });

  describe('reset', () => {
    it('should clear data, error, and loading on reset', async () => {
      const { result } = renderHook(() => usePost('/posts'));

      await act(async () => {
        await result.current.mutate({ title: 'Test' });
      });

      expect(result.current.data).not.toBeNull();

      act(() => {
        result.current.reset();
      });

      expect(result.current.data).toBeNull();
      expect(result.current.error).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });

  describe('callbacks', () => {
    it('should call onMutate when mutation starts', async () => {
      const onMutate = vi.fn();
      const { result } = renderHook(() => usePost('/posts', { onMutate }));

      const variables = { title: 'Test' };
      await act(async () => {
        await result.current.mutate(variables);
      });

      expect(onMutate).toHaveBeenCalledWith(variables);
    });
  });

  describe('transform', () => {
    it('should apply transform to response data', async () => {
      setMockFetch(async () => jsonResponse({ raw: true, id: 1 }));

      const transform = (data: unknown) => ({ normalized: (data as { id: number }).id });

      const { result } = renderHook(() => usePost('/posts', { transform }));

      await act(async () => {
        await result.current.mutate({});
      });

      expect(result.current.data).toEqual({ normalized: 1 });
    });
  });

  describe('retry', () => {
    it('should retry on retryable error', async () => {
      let attempts = 0;
      setMockFetch(async () => {
        attempts++;
        if (attempts < 2) return emptyResponse(503, 'Unavailable');
        return jsonResponse({ success: true }, 201);
      });

      const { result } = renderHook(() => usePost('/posts', { retry: 2, retryDelay: 10 }));

      await act(async () => {
        await result.current.mutate({ title: 'Retry' });
      });

      expect(result.current.data).toEqual({ success: true });
      expect(attempts).toBe(2);
    });
  });

  describe('cancellation', () => {
    it('should handle reset (abort) during in-flight request', async () => {
      setMockFetch(async (_input, init) => {
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, 5000);
          init?.signal?.addEventListener?.('abort', () => {
            clearTimeout(t);
            resolve();
          });
        });
        if (init?.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        return jsonResponse({}, 201, 'Created');
      });

      const { result } = renderHook(() => usePost('/posts'));

      let mutatePromise: Promise<unknown>;
      act(() => {
        mutatePromise = result.current.mutate({});
      });

      act(() => {
        result.current.reset();
      });

      const data = await act(async () => {
        return mutatePromise;
      });
      expect(data).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });
});
