/**
 * Unit tests for the useGet hook (from createFetchHooks)
 *
 * Uses Vitest + @testing-library/react + MSW for API mocking.
 * Covers: successful fetch, loading state, error handling, and unmount cancellation.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { createFetchClient, createFetchHooks } from '../factory';
import { server, mockPosts } from './setup';
import { http, HttpResponse } from 'msw';

// ---------------------------------------------------------------------------
// Shared client & hooks
// ---------------------------------------------------------------------------
const client = createFetchClient({ baseURL: 'https://api.example.com' });
const { useGet } = createFetchHooks(client);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('useGet hook', () => {
  // -----------------------------------------------------------------------
  // 1. Successful data fetch
  // -----------------------------------------------------------------------
  describe('successful data fetch', () => {
    it('should fetch data and return it in the data field', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      // Initially loading
      expect(result.current.loading).toBe(true);
      expect(result.current.data).toBeNull();

      // Wait for fetch to complete
      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);
      expect(result.current.error).toBeNull();
    });

    it('should provide response metadata', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.response).not.toBeNull();
      expect(result.current.response?.status).toBe(200);
      expect(result.current.responseTimeInMillis).toBeTypeOf('number');
      expect(result.current.responseTimeInMillis).toBeGreaterThanOrEqual(0);
    });
  });

  // -----------------------------------------------------------------------
  // 2. Loading state transitions
  // -----------------------------------------------------------------------
  describe('loading state', () => {
    it('should start in loading state when immediate is true (default)', () => {
      const { result } = renderHook(() => useGet('/posts'));
      expect(result.current.loading).toBe(true);
    });

    it('should not be loading when immediate is false', () => {
      const { result } = renderHook(() => useGet('/posts', { immediate: false }));
      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
    });

    it('should transition loading from true → false after fetch completes', async () => {
      const { result } = renderHook(() => useGet('/posts'));

      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockPosts);
    });
  });

  // -----------------------------------------------------------------------
  // 3. Error handling
  // -----------------------------------------------------------------------
  describe('error state', () => {
    it('should set error when the API returns a server error', async () => {
      const { result } = renderHook(() => useGet('/error'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.data).toBeNull();
    });

    it('should invoke the onError callback on failure', async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useGet('/error', { onError }));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('should handle a 404 response as an error', async () => {
      server.use(
        http.get('https://api.example.com/not-found', () => {
          return new HttpResponse(null, { status: 404 });
        }),
      );

      const { result } = renderHook(() => useGet('/not-found'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.data).toBeNull();
    });
  });

  // -----------------------------------------------------------------------
  // 4. Request cancellation on unmount
  // -----------------------------------------------------------------------
  describe('cancel request on unmount', () => {
    it('should not crash or update state when component unmounts mid-request', async () => {
      server.use(
        http.get('https://api.example.com/unmount-test', async () => {
          await new Promise((resolve) => setTimeout(resolve, 200));
          return HttpResponse.json({ shouldNotAppear: true });
        }),
      );

      const { result, unmount } = renderHook(() => useGet('/unmount-test'));

      // Still loading
      expect(result.current.loading).toBe(true);

      // Unmount while request is in-flight
      unmount();

      // Allow time for the delayed response to settle
      await new Promise((resolve) => setTimeout(resolve, 300));

      // No assertion on result after unmount — the key is no uncaught errors
    });

    it('should abort an in-flight request via abort()', async () => {
      const { result } = renderHook(() => useGet('/slow'));

      expect(result.current.loading).toBe(true);

      // Manually abort — wrapped in act since it triggers state updates
      act(() => {
        result.current.abort();
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();
    });
  });
});
