/**
 * Unit tests for usePut hook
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
const { usePut } = createFetchHooks(client);

describe('usePut', () => {
  beforeEach(() => {
    setMockFetch(async (_, init) => {
      const body = init?.body;
      let parsed = body;
      if (typeof body === 'string') {
        parsed = JSON.parse(body);
      }
      const responseBody = { id: 1 };
      if (parsed && typeof parsed === 'object') {
        Object.assign(responseBody, parsed);
      }
      return jsonResponse(responseBody);
    });
  });

  it('should send PUT with body and return data', async () => {
    const { result } = renderHook(() => usePut('/posts/1'));

    await act(async () => {
      await result.current.mutate({ title: 'Replaced', body: 'Full body' });
    });

    expect(result.current.data).toEqual(
      expect.objectContaining({ id: 1, title: 'Replaced', body: 'Full body' })
    );
    expect(result.current.error).toBeNull();
  });

  it('should call onSuccess with data, variables, response', async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => usePut('/posts/1', { onSuccess }));

    const variables = { title: 'Put Test' };
    await act(async () => {
      await result.current.mutate(variables);
    });

    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining(variables),
      variables,
      expect.objectContaining({ status: 200 })
    );
  });

  it('should handle errors', async () => {
    setMockFetch(async () => emptyResponse(500, 'Server Error'));

    const { result } = renderHook(() => usePut('/posts/1'));

    await act(async () => {
      await result.current.mutate({ title: 'Test' });
    });

    expect(result.current.error).not.toBeNull();
    expect(result.current.data).toBeNull();
  });

  it('should reset state', async () => {
    const { result } = renderHook(() => usePut('/posts/1'));

    await act(async () => {
      await result.current.mutate({ title: 'Test' });
    });

    act(() => result.current.reset());

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
