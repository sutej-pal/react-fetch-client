/**
 * Mock fetch setup: mock global fetch so tests never hit the network.
 * Tests control behavior by setting (globalThis as any).__mockFetchImpl.
 * Used by tests in __tests__/mockFetch/ that need a controlled fetch (overrides MSW).
 */
import { vi } from 'vitest';

export type MockResponseLike = {
  ok: boolean;
  status: number;
  statusText: string;
  headers: {
    get(name: string): string | null;
    forEach(fn: (v: string, k: string) => void): void;
  };
  text(): Promise<string>;
  blob?(): Promise<Blob>;
  arrayBuffer?(): Promise<ArrayBuffer>;
};

function makeHeaders(record: Record<string, string>): MockResponseLike['headers'] {
  return {
    get(name: string): string | null {
      const lower = name.toLowerCase();
      for (const k of Object.keys(record)) {
        if (k.toLowerCase() === lower) return record[k];
      }
      return null;
    },
    forEach(fn: (v: string, k: string) => void): void {
      Object.entries(record).forEach(([k, v]) => fn(v, k));
    },
  };
}

export function createMockResponse(
  body: string,
  status: number,
  statusText: string,
  contentType = 'application/json'
): MockResponseLike {
  const headers = makeHeaders({ 'Content-Type': contentType });
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers,
    text: () => Promise.resolve(body),
    blob: () => Promise.resolve(new Blob([body])),
    arrayBuffer: () => Promise.resolve(new Uint8Array([1, 2, 3]).buffer),
  };
}

declare global {
  var __mockFetchImpl:
    | ((
        input: RequestInfo | URL,
        init?: RequestInit
      ) => MockResponseLike | Promise<MockResponseLike>)
    | null;
}

async function defaultMockFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<MockResponseLike> {
  let url: string;
  if (typeof input === 'string') {
    url = input;
  } else if (input instanceof URL) {
    url = input.href;
  } else {
    url = input.url;
  }
  const impl = (
    globalThis as unknown as {
      __mockFetchImpl:
        | ((
            input: RequestInfo | URL,
            init?: RequestInit
          ) => MockResponseLike | Promise<MockResponseLike>)
        | null;
    }
  ).__mockFetchImpl;
  if (impl) {
    const result = impl(input, init);
    return result;
  }
  const method = (init?.method ?? 'GET').toUpperCase();
  const body = init?.body;
  let data: unknown = { url, method };
  if (body && typeof body === 'string') {
    try {
      data = { ...JSON.parse(body), url, method };
    } catch {
      data = { body, url, method };
    }
  }
  return createMockResponse(JSON.stringify(data), 200, 'OK');
}

let savedFetch: typeof fetch | null = null;

/** Install our mock fetch (call from mockFetch/* tests in beforeAll so it overrides MSW). */
export function installMockFetch(): void {
  savedFetch = globalThis.fetch;
  globalThis.fetch = vi.fn(defaultMockFetch) as unknown as typeof fetch;
  (globalThis as any).__mockFetchImpl = null;
}

/** Restore fetch after mockFetch/* tests (call in afterAll) so other test files get MSW back. */
export function restoreFetch(): void {
  if (savedFetch != null) {
    globalThis.fetch = savedFetch;
    savedFetch = null;
  }
}

globalThis.fetch = vi.fn(defaultMockFetch) as unknown as typeof fetch;

beforeEach(() => {
  vi.clearAllMocks();
  (globalThis as any).__mockFetchImpl = null;
});

/** Helper for tests: set custom fetch implementation. */
export function setMockFetch(
  impl: (
    input: RequestInfo | URL,
    init?: RequestInit
  ) => MockResponseLike | Promise<MockResponseLike>
): void {
  (globalThis as any).__mockFetchImpl = impl;
}

/** Create a JSON Response (mock). */
export function jsonResponse(data: unknown, status = 200, statusText = 'OK'): MockResponseLike {
  return createMockResponse(JSON.stringify(data), status, statusText);
}

/** Create an empty or error response (no JSON). */
export function emptyResponse(status: number, statusText: string): MockResponseLike {
  return createMockResponse('', status, statusText, '');
}

/** Empty body with 200 OK and application/json (for empty JSON response tests). */
export function emptyJsonResponse(): MockResponseLike {
  return createMockResponse('', 200, 'OK');
}
