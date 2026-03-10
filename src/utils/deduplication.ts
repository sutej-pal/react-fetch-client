import type { FetchResponse } from '../types';

type PendingRequest<T = unknown> = {
  promise: Promise<FetchResponse<T>>;
  timestamp: number;
};

const pendingRequests = new Map<string, PendingRequest>();

/**
 * Generate a unique key for a request based on method, URL, and params
 */
export function generateRequestKey(
  method: string,
  url: string,
  params?: Record<string, unknown>,
  data?: unknown
): string {
  const normalizedMethod = method.toUpperCase();
  let paramString = '';
  if (params) {
    paramString = JSON.stringify(params);
  }
  let dataString = '';
  if (data) {
    dataString = JSON.stringify(data);
  }
  return `${normalizedMethod}:${url}:${paramString}:${dataString}`;
}

/**
 * Check if a request is currently pending
 */
export function isPending(key: string): boolean {
  return pendingRequests.has(key);
}

/**
 * Get a pending request promise
 */
export function getPendingRequest<T>(key: string): Promise<FetchResponse<T>> | null {
  const pending = pendingRequests.get(key);
  if (pending) {
    return pending.promise as Promise<FetchResponse<T>>;
  }
  return null;
}

/**
 * Register a new pending request
 */
export function setPendingRequest<T>(key: string, promise: Promise<FetchResponse<T>>): void {
  pendingRequests.set(key, {
    promise: promise as Promise<FetchResponse<unknown>>,
    timestamp: Date.now(),
  });

  // Clean up after promise resolves or rejects
  promise.finally(() => {
    pendingRequests.delete(key);
  });
}

/**
 * Cancel/remove a pending request
 */
export function removePendingRequest(key: string): void {
  pendingRequests.delete(key);
}

/**
 * Clear all pending requests
 */
export function clearAllPendingRequests(): void {
  pendingRequests.clear();
}

/**
 * Get the number of pending requests
 */
export function getPendingRequestCount(): number {
  return pendingRequests.size;
}

/**
 * Deduplicate wrapper for fetch requests
 * Returns existing promise if same request is already in flight
 */
export function deduplicateRequest<T>(
  key: string,
  requestFn: () => Promise<FetchResponse<T>>
): Promise<FetchResponse<T>> {
  const existing = getPendingRequest<T>(key);
  if (existing) {
    return existing;
  }

  const promise = requestFn();
  setPendingRequest(key, promise);
  return promise;
}
