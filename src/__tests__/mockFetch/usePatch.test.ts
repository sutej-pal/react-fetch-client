/**
 * Unit tests for usePatch hook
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

beforeAll(installMockFetch);
afterAll(restoreFetch);

const baseURL = 'https://api.example.com';
const client = createFetchClient({ baseURL });
const { usePatch } = createFetchHooks(client);

describe('usePatch', () => {
  beforeEach(() => {
    setMockFetch(async (_, init) => {
      const body = init?.body;
      let parsed = body;
      if (typeof body === 'string') {
        parsed = JSON.parse(body);
      }
      let responseData = { id: 1 };
      if (parsed != null && typeof parsed === 'object') {
        responseData = { id: 1, ...parsed };
      }
      return jsonResponse(responseData);
    });
  });

  it('should send PATCH with body and return data', async () => {
    const { result } = renderHook(() => usePatch('/posts/1'));

    await act(async () => {
      await result.current.mutate({ title: 'Updated Title' });
    });

    expect(result.current.data).toEqual(expect.objectContaining({ id: 1, title: 'Updated Title' }));
    expect(result.current.error).toBeNull();
  });

  it('should call onSuccess and onMutate', async () => {
    const onSuccess = vi.fn();
    const onMutate = vi.fn();
    const { result } = renderHook(() => usePatch('/posts/1', { onSuccess, onMutate }));

    const variables = { title: 'Patched' };
    await act(async () => {
      await result.current.mutate(variables);
    });

    expect(onMutate).toHaveBeenCalledWith(variables);
    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Patched' }),
      variables,
      expect.any(Object)
    );
  });

  it('should handle errors and call onError', async () => {
    setMockFetch(async () => emptyResponse(404, 'Not Found'));

    const onError = vi.fn();
    const { result } = renderHook(() => usePatch('/posts/999', { onError }));

    await act(async () => {
      await result.current.mutate({ title: 'Test' });
    });

    expect(result.current.error).not.toBeNull();
    expect(onError).toHaveBeenCalled();
  });

  it('should reset state', async () => {
    const { result } = renderHook(() => usePatch('/posts/1'));

    await act(async () => {
      await result.current.mutate({ title: 'Test' });
    });

    act(() => result.current.reset());

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
