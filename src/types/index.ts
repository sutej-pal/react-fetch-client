/**
 * Request configuration (fetch-style, no axios)
 */
export interface FetchRequestConfig {
  url?: string;
  method?: string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  baseURL?: string;
  timeout?: number;
}

/**
 * Response shape (axios-compatible for easier migration)
 */
export interface FetchResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: FetchRequestConfig;
}

/**
 * Error with optional response (axios-compatible shape)
 */
export class FetchError extends Error {
  response?: FetchResponse<unknown>;
  config?: FetchRequestConfig;
  code?: string;

  constructor(
    message: string,
    config?: FetchRequestConfig,
    response?: FetchResponse<unknown>,
    code?: string
  ) {
    super(message);
    this.name = 'FetchError';
    this.config = config;
    this.response = response;
    this.code = code;
  }
}

/**
 * Cache entry structure
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  response: FetchResponse<T>;
}
