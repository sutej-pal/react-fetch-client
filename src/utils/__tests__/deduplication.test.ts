import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateRequestKey,
  isPending,
  getPendingRequest,
  setPendingRequest,
  removePendingRequest,
  clearAllPendingRequests,
  getPendingRequestCount,
  deduplicateRequest,
} from '../deduplication';
import type { FetchResponse } from '../../types';

function mockResponse<T>(data: T): FetchResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { url: '/test' },
  };
}

describe('generateRequestKey', () => {
  it('normalizes method to uppercase and includes url', () => {
    expect(generateRequestKey('get', '/users')).toBe('GET:/users::');
  });

  it('includes serialized params and data', () => {
    expect(generateRequestKey('post', '/users', { q: 1 }, { name: 'a' })).toBe(
      'POST:/users:{"q":1}:{"name":"a"}'
    );
  });
});

describe('pending request registry', () => {
  beforeEach(() => {
    clearAllPendingRequests();
  });

  it('tracks pending state and count', async () => {
    const key = 'GET:/x::';
    let resolve!: (value: FetchResponse<string>) => void;
    const promise = new Promise<FetchResponse<string>>((r) => {
      resolve = r;
    });

    setPendingRequest(key, promise);
    expect(isPending(key)).toBe(true);
    expect(getPendingRequestCount()).toBe(1);
    expect(getPendingRequest<string>(key)).toBe(promise);

    resolve(mockResponse('ok'));
    await promise;
    expect(isPending(key)).toBe(false);
    expect(getPendingRequestCount()).toBe(0);
  });

  it('removePendingRequest clears a key immediately', () => {
    const key = 'GET:/y::';
    const promise = Promise.resolve(mockResponse(1));
    setPendingRequest(key, promise);
    removePendingRequest(key);
    expect(isPending(key)).toBe(false);
    expect(getPendingRequest(key)).toBeNull();
  });

  it('clearAllPendingRequests removes every entry', () => {
    setPendingRequest('a', Promise.resolve(mockResponse(1)));
    setPendingRequest('b', Promise.resolve(mockResponse(2)));
    clearAllPendingRequests();
    expect(getPendingRequestCount()).toBe(0);
  });
});

describe('deduplicateRequest', () => {
  beforeEach(() => {
    clearAllPendingRequests();
  });

  it('returns the same promise for duplicate in-flight keys', async () => {
    const key = 'GET:/dup::';
    let callCount = 0;
    const first = deduplicateRequest(key, async () => {
      callCount += 1;
      return mockResponse(callCount);
    });
    const second = deduplicateRequest(key, async () => {
      callCount += 1;
      return mockResponse(callCount);
    });

    expect(first).toBe(second);
    const result = await first;
    expect(result.data).toBe(1);
    expect(callCount).toBe(1);
  });

  it('runs requestFn again after the first promise settles', async () => {
    const key = 'GET:/again::';
    let callCount = 0;

    await deduplicateRequest(key, async () => {
      callCount += 1;
      return mockResponse(callCount);
    });
    const second = await deduplicateRequest(key, async () => {
      callCount += 1;
      return mockResponse(callCount);
    });

    expect(second.data).toBe(2);
    expect(callCount).toBe(2);
  });
});
