/**
 * Unit tests for deduplication utilities
 */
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
import { beforeEach, describe, expect, it } from 'vitest';

const mockResponse = (): FetchResponse<unknown> =>
  ({
    data: {},
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {},
  }) as FetchResponse<unknown>;

describe('deduplication utilities', () => {
  beforeEach(() => {
    clearAllPendingRequests();
  });

  describe('generateRequestKey', () => {
    it('should generate key from method and URL', () => {
      expect(generateRequestKey('GET', '/posts')).toBe('GET:/posts::');
    });

    it('should normalize method to uppercase', () => {
      expect(generateRequestKey('get', '/posts')).toBe('GET:/posts::');
    });

    it('should include params in key', () => {
      const key = generateRequestKey('GET', '/posts', { userId: 1 });
      expect(key).toContain('GET:/posts');
      expect(key).toContain('userId');
    });

    it('should include data in key', () => {
      const key = generateRequestKey('POST', '/posts', undefined, { title: 'Test' });
      expect(key).toContain('POST:/posts');
      expect(key).toContain('title');
    });
  });

  describe('isPending', () => {
    it('should return false when no request for key', () => {
      expect(isPending('nonexistent')).toBe(false);
    });

    it('should return true when request is pending', () => {
      const promise = Promise.resolve(mockResponse());
      setPendingRequest('key1', promise);
      expect(isPending('key1')).toBe(true);
    });

    it('should return false after promise resolves (cleanup)', async () => {
      const promise = Promise.resolve(mockResponse());
      setPendingRequest('key1', promise);
      await promise;
      await new Promise((r) => setTimeout(r, 0));
      expect(isPending('key1')).toBe(false);
    });
  });

  describe('getPendingRequest', () => {
    it('should return null for unknown key', () => {
      expect(getPendingRequest('unknown')).toBeNull();
    });

    it('should return same promise for set key', () => {
      const promise = Promise.resolve(mockResponse());
      setPendingRequest('k', promise);
      expect(getPendingRequest('k')).toBe(promise);
    });
  });

  describe('setPendingRequest', () => {
    it('should store promise and auto-remove on settle', async () => {
      const promise = Promise.resolve(mockResponse());
      setPendingRequest('k', promise);
      expect(getPendingRequestCount()).toBe(1);
      await promise;
      await new Promise((r) => setTimeout(r, 0));
      expect(getPendingRequestCount()).toBe(0);
    });

    it('should remove on reject', async () => {
      let rejectFn!: (err: Error) => void;
      const promise = new Promise<FetchResponse<unknown>>((_, reject) => {
        rejectFn = reject;
      });
      setPendingRequest('k', promise);
      const expectation = expect(promise).rejects.toThrow('fail');
      rejectFn(new Error('fail'));
      await expectation;
      await new Promise((r) => setTimeout(r, 0));
      expect(isPending('k')).toBe(false);
    });
  });

  describe('removePendingRequest', () => {
    it('should remove pending request by key', () => {
      setPendingRequest('k', Promise.resolve(mockResponse()));
      expect(isPending('k')).toBe(true);
      removePendingRequest('k');
      expect(isPending('k')).toBe(false);
    });
  });

  describe('clearAllPendingRequests', () => {
    it('should clear all pending requests', () => {
      setPendingRequest('a', Promise.resolve(mockResponse()));
      setPendingRequest('b', Promise.resolve(mockResponse()));
      expect(getPendingRequestCount()).toBe(2);
      clearAllPendingRequests();
      expect(getPendingRequestCount()).toBe(0);
      expect(isPending('a')).toBe(false);
      expect(isPending('b')).toBe(false);
    });
  });

  describe('getPendingRequestCount', () => {
    it('should return 0 when empty', () => {
      expect(getPendingRequestCount()).toBe(0);
    });

    it('should return correct count', () => {
      setPendingRequest('1', Promise.resolve(mockResponse()));
      setPendingRequest('2', Promise.resolve(mockResponse()));
      expect(getPendingRequestCount()).toBe(2);
    });
  });

  describe('deduplicateRequest', () => {
    it('should return existing promise when same key in flight', async () => {
      let callCount = 0;
      const requestFn = () => {
        callCount++;
        return Promise.resolve(mockResponse());
      };

      const key = 'GET:/api:';
      const p1 = deduplicateRequest(key, requestFn);
      const p2 = deduplicateRequest(key, requestFn);

      expect(p1).toBe(p2);
      await p1;
      await p2;
      expect(callCount).toBe(1);
    });

    it('should call requestFn when no pending request', async () => {
      let called = false;
      const requestFn = () => {
        called = true;
        return Promise.resolve(mockResponse());
      };

      const result = await deduplicateRequest('unique-key', requestFn);

      expect(called).toBe(true);
      expect(result).toEqual(mockResponse());
    });

    it('should allow same key after first request completes', async () => {
      let callCount = 0;
      const requestFn = () => {
        callCount++;
        return Promise.resolve(mockResponse());
      };

      const key = 'GET:/api:';
      const p1 = deduplicateRequest(key, requestFn);
      await p1;
      await new Promise((r) => setTimeout(r, 0));

      const p2 = deduplicateRequest(key, requestFn);
      await p2;

      expect(callCount).toBe(2);
    });
  });
});
