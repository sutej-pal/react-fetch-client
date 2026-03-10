/**
 * How to parse the response body. Use 'blob' or 'arraybuffer' for binary (PDF, images, media).
 */
export type ResponseType = 'json' | 'text' | 'blob' | 'arraybuffer';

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
  /**
   * Response body type. Default: 'json' (or inferred from Content-Type when not set).
   * Use 'blob' or 'arraybuffer' for binary files (PDF, images, audio, video).
   */
  responseType?: ResponseType;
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
