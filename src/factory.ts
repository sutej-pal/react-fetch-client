import { useState, useCallback, useRef, useEffect } from 'react';
import type { CacheEntry, FetchRequestConfig, FetchResponse, FetchError as FetchErrorType } from './types';
import { FetchError } from './types';
import { generateCacheKey, getCache, setCache } from './utils/cache';
import { isRetryableError, calculateRetryDelay, sleep } from './utils/retry';

/**
 * Configuration for creating a fetch client
 */
export interface FetchClientConfig {
  /** Base URL for all requests */
  baseURL: string;
  /** Default timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Default headers */
  headers?: Record<string, string>;
  /** Request interceptor */
  onRequest?: (config: FetchRequestConfig) => FetchRequestConfig | Promise<FetchRequestConfig>;
  /** Response interceptor */
  onResponse?: <T>(response: FetchResponse<T>) => FetchResponse<T> | Promise<FetchResponse<T>>;
  /** Error interceptor */
  onError?: (error: FetchErrorType) => void;
}

/**
 * Options for useGet hook
 */
export interface UseGetOptions<T = unknown> {
  /** Whether to execute request immediately (default: true) */
  immediate?: boolean;
  /** Transform response data */
  transform?: (data: unknown) => T;
  /** Callback on success */
  onSuccess?: (data: T, response: FetchResponse<T>) => void;
  /** Callback on error */
  onError?: (error: FetchErrorType) => void;
  /** Number of retry attempts (default: 0) */
  retry?: number;
  /** Retry delay in milliseconds (default: 1000) */
  retryDelay?: number;
  /** Enable caching for this request */
  cache?: boolean;
  /** Cache TTL in milliseconds (default: 5 minutes) */
  cacheTTL?: number;
  /** Custom cache key */
  cacheKey?: string;
  /** Dependencies to trigger refetch */
  deps?: unknown[];
  /** Query parameters */
  params?: Record<string, unknown>;
}

/**
 * Options for mutation hooks (usePost, usePatch, usePut, useDelete)
 */
export interface UseMutationHookOptions<T = unknown, V = unknown> {
  /** Transform response data */
  transform?: (data: unknown) => T;
  /** Callback on success */
  onSuccess?: (data: T, variables: V, response: FetchResponse<T>) => void;
  /** Callback on error */
  onError?: (error: FetchErrorType, variables: V) => void;
  /** Callback when mutation starts */
  onMutate?: (variables: V) => void;
  /** Number of retry attempts */
  retry?: number;
  /** Retry delay in milliseconds */
  retryDelay?: number;
}

/**
 * Return type for useGet hook
 */
export interface UseGetReturn<T> {
  /** Response data */
  data: T | null;
  /** Loading state */
  loading: boolean;
  /** Error object if request failed */
  error: FetchErrorType | null;
  /** HTTP response object */
  response: FetchResponse<T> | null;
  /** Response time in milliseconds */
  responseTimeInMillis: number | null;
  /** Execute/re-execute the request */
  execute: (config?: Partial<FetchRequestConfig>) => Promise<T | null>;
  /**
   * Abort the current request.
   * By default clears all state (data, error, response, loading).
   * Use `abort({ clear: false })` to only stop the request and set loading false, keeping existing data/error.
   */
  abort: (options?: string | { reason?: string; clear?: boolean }) => void;
  /** Refetch with same parameters */
  refetch: () => Promise<T | null>;
}

/**
 * Return type for mutation hooks
 */
export interface UseMutationHookReturn<T, V> {
  /** Response data */
  data: T | null;
  /** Loading state */
  loading: boolean;
  /** Error object */
  error: FetchErrorType | null;
  /** Response time in milliseconds */
  responseTimeInMillis: number | null;
  /** Execute mutation */
  mutate: (variables: V) => Promise<T | null>;
  /** Reset state */
  reset: () => void;
}

/** Internal client instance shape (defaults for compatibility) */
export interface FetchClientInstance {
  defaults: {
    baseURL: string;
    timeout: number;
    headers: Record<string, string>;
  };
  request: <T = unknown>(config: FetchRequestConfig) => Promise<FetchResponse<T>>;
}

/**
 * Fetch client instance
 */
export interface FetchClient {
  /** The underlying fetch client instance (defaults + request) */
  instance: FetchClientInstance;
  /** Get request */
  get: <T = unknown>(url: string, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
  /** Post request */
  post: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
  /** Patch request */
  patch: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
  /** Put request */
  put: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
  /** Delete request */
  delete: <T = unknown>(url: string, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
}

/**
 * Hooks returned by createFetchHooks
 */
export interface FetchHooks {
  /** Hook for GET requests */
  useGet: <T = unknown>(url: string, options?: UseGetOptions<T>) => UseGetReturn<T>;
  /** Hook for POST requests */
  usePost: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) => UseMutationHookReturn<T, V>;
  /** Hook for PATCH requests */
  usePatch: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) => UseMutationHookReturn<T, V>;
  /** Hook for PUT requests */
  usePut: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) => UseMutationHookReturn<T, V>;
  /** Hook for DELETE requests */
  useDelete: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) => UseMutationHookReturn<T, V>;
}

function buildUrl(baseURL: string, url: string, params?: Record<string, unknown>): string {
  const base = baseURL.replace(/\/$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  let full = `${base}${path}`;
  if (params && Object.keys(params).length > 0) {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        search.set(k, String(v));
      }
    }
    const qs = search.toString();
    if (qs) full += (full.includes('?') ? '&' : '?') + qs;
  }
  return full;
}

function headersToRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

/**
 * Creates a configured fetch client with the given options.
 */
export function createFetchClient(config: FetchClientConfig): FetchClient {
  const {
    baseURL,
    timeout: defaultTimeout = 30000,
    headers: defaultHeaders = {},
    onRequest,
    onResponse,
    onError,
  } = config;

  const defaults = {
    baseURL,
    timeout: defaultTimeout,
    headers: { ...defaultHeaders },
  };

  async function request<T = unknown>(config: FetchRequestConfig): Promise<FetchResponse<T>> {
    let cfg: FetchRequestConfig = {
      ...config,
      baseURL: config.baseURL ?? baseURL,
      timeout: config.timeout ?? defaultTimeout,
      headers: { ...defaultHeaders, ...config.headers },
    };

    if (onRequest) {
      cfg = await Promise.resolve(onRequest(cfg));
    }

    const url = config.url
      ? buildUrl(cfg.baseURL ?? baseURL, config.url, cfg.params)
      : buildUrl(cfg.baseURL ?? baseURL, '', cfg.params);
    const method = (cfg.method ?? 'GET').toUpperCase();
    const timeoutMs = cfg.timeout ?? defaultTimeout;

    const controller = new AbortController();
    const signal = cfg.signal ?? controller.signal;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const init: RequestInit = {
      method,
      headers: cfg.headers as HeadersInit,
      signal: signal,
    };
    if (cfg.data !== undefined && method !== 'GET') {
      init.body = typeof cfg.data === 'string' ? cfg.data : JSON.stringify(cfg.data);
      if (typeof cfg.data === 'object' && cfg.data !== null && !(cfg.data instanceof FormData)) {
        (init.headers as Record<string, string>)['Content-Type'] =
          (cfg.headers as Record<string, string>)?.['Content-Type'] ?? 'application/json';
      }
    }

    try {
      const raw = await fetch(url, init);
      clearTimeout(timeoutId);

      const contentType = raw.headers.get('Content-Type') ?? '';
      let data: T;
      if (contentType.includes('application/json')) {
        const text = await raw.text();
        data = (text ? JSON.parse(text) : null) as T;
      } else {
        data = (await raw.text()) as unknown as T;
      }

      let response: FetchResponse<T> = {
        data,
        status: raw.status,
        statusText: raw.statusText,
        headers: headersToRecord(raw.headers),
        config: cfg,
      };

      if (onResponse) {
        response = await Promise.resolve(onResponse(response));
      }

      if (!raw.ok) {
        const error = new FetchError(
          raw.statusText || `Request failed with status ${raw.status}`,
          cfg,
          response,
          `ERR_HTTP_${raw.status}`
        );
        onError?.(error);
        throw error;
      }

      return response;
    } catch (err) {
      clearTimeout(timeoutId);
      if (isAbortError(err)) {
        const abortError = new FetchError(
          'Request aborted',
          cfg,
          undefined,
          'ERR_CANCELED'
        );
        onError?.(abortError);
        throw abortError;
      }
      if (err instanceof FetchError) {
        onError?.(err);
        throw err;
      }
      const fetchErr = new FetchError(
        err instanceof Error ? err.message : 'Network request failed',
        cfg,
        undefined,
        'ERR_NETWORK'
      );
      onError?.(fetchErr);
      throw fetchErr;
    }
  }

  const instance: FetchClientInstance = {
    defaults,
    request,
  };

  return {
    instance,
    get: <T = unknown>(url: string, c?: FetchRequestConfig) =>
      instance.request<T>({ ...c, url, method: 'GET', params: c?.params }),
    post: <T = unknown>(url: string, data?: unknown, c?: FetchRequestConfig) =>
      instance.request<T>({ ...c, url, method: 'POST', data, params: c?.params }),
    patch: <T = unknown>(url: string, data?: unknown, c?: FetchRequestConfig) =>
      instance.request<T>({ ...c, url, method: 'PATCH', data, params: c?.params }),
    put: <T = unknown>(url: string, data?: unknown, c?: FetchRequestConfig) =>
      instance.request<T>({ ...c, url, method: 'PUT', data, params: c?.params }),
    delete: <T = unknown>(url: string, c?: FetchRequestConfig) =>
      instance.request<T>({ ...c, url, method: 'DELETE', params: c?.params }),
  };
}

/**
 * Creates React hooks bound to a specific fetch client.
 */
export function createFetchHooks(client: FetchClient): FetchHooks {
  const { instance } = client;

  function useGet<T = unknown>(
    url: string,
    options: UseGetOptions<T> = {}
  ): UseGetReturn<T> {
    const {
      immediate = true,
      transform,
      onSuccess,
      onError,
      retry = 0,
      retryDelay = 1000,
      cache = false,
      cacheTTL = 5 * 60 * 1000,
      cacheKey,
      deps = [],
      params,
    } = options;

    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<FetchErrorType | null>(null);
    const [response, setResponse] = useState<FetchResponse<T> | null>(null);
    const [responseTimeInMillis, setResponseTimeInMillis] = useState<number | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);
    const mountedRef = useRef(true);
    const cacheMapRef = useRef(new Map<string, CacheEntry<unknown>>());
    const urlRef = useRef(url);
    const paramsRef = useRef(params);

    useEffect(() => {
      urlRef.current = url;
      paramsRef.current = params;
    }, [url, params]);

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        abortControllerRef.current?.abort();
      };
    }, []);

    const execute = useCallback(async (
      overrideConfig?: Partial<FetchRequestConfig>
    ): Promise<T | null> => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      const finalConfig: FetchRequestConfig = {
        url: urlRef.current,
        params: paramsRef.current,
        ...overrideConfig,
        signal: abortControllerRef.current.signal,
      };

      if (cache) {
        const key = generateCacheKey(
          finalConfig.url || '',
          finalConfig.params,
          cacheKey
        );
        const cached = getCache<T>(cacheMapRef.current, key, cacheTTL);
        if (cached) {
          if (mountedRef.current) {
            setData(cached.data);
            setLoading(false);
            setError(null);
            setResponse(cached.response);
            setResponseTimeInMillis(0);
          }
          onSuccess?.(cached.data, cached.response);
          return cached.data;
        }
      }

      if (mountedRef.current) {
        setLoading(true);
        setError(null);
      }

      let lastError: FetchErrorType | null = null;
      let attempts = 0;
      const maxAttempts = retry + 1;
      const startTime = performance.now();

      while (attempts < maxAttempts) {
        attempts++;

        try {
          const res = await instance.request<T>(finalConfig);

          if (abortControllerRef.current?.signal.aborted) {
            return null;
          }

          const endTime = performance.now();
          const responseData = transform ? transform(res.data) : res.data as T;

          if (cache) {
            const key = generateCacheKey(
              finalConfig.url || '',
              finalConfig.params,
              cacheKey
            );
            setCache(cacheMapRef.current, key, responseData, res as FetchResponse<unknown>);
          }

          if (mountedRef.current) {
            setData(responseData);
            setLoading(false);
            setError(null);
            setResponse(res);
            setResponseTimeInMillis(Math.round(endTime - startTime));
          }

          onSuccess?.(responseData, res);
          return responseData;
        } catch (err) {
          if (isAbortError(err)) {
            if (mountedRef.current) {
              setLoading(false);
            }
            return null;
          }

          lastError = err as FetchErrorType;

          if (attempts < maxAttempts && isRetryableError(lastError)) {
            const delay = calculateRetryDelay(attempts, retryDelay);
            await sleep(delay);
            continue;
          }

          break;
        }
      }

      const endTime = performance.now();

      if (mountedRef.current && lastError) {
        setData(null);
        setLoading(false);
        setError(lastError);
        setResponse(lastError.response as FetchResponse<T> | null ?? null);
        setResponseTimeInMillis(Math.round(endTime - startTime));
        onError?.(lastError);
      }

      return null;
    }, [instance, transform, onSuccess, onError, retry, retryDelay, cache, cacheTTL, cacheKey]);

    const abort = useCallback((options?: string | { reason?: string; clear?: boolean }) => {
      const reason = typeof options === 'string' ? options : options?.reason;
      const clear = typeof options === 'object' && options && 'clear' in options ? options.clear : true;

      abortControllerRef.current?.abort(reason);
      if (!mountedRef.current) return;

      setLoading(false);
      if (clear) {
        setData(null);
        setError(null);
        setResponse(null);
        setResponseTimeInMillis(null);
      }
    }, []);

    const refetch = useCallback(() => {
      return execute();
    }, [execute]);

    useEffect(() => {
      if (immediate) {
        execute();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [immediate, ...deps]);

    return {
      data,
      loading,
      error,
      response,
      responseTimeInMillis,
      execute,
      abort,
      refetch,
    };
  }

  function useMutationHook<T = unknown, V = unknown>(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    options: UseMutationHookOptions<T, V> = {}
  ): UseMutationHookReturn<T, V> {
    const {
      transform,
      onSuccess,
      onError,
      onMutate,
      retry = 0,
      retryDelay = 1000,
    } = options;

    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<FetchErrorType | null>(null);
    const [responseTimeInMillis, setResponseTimeInMillis] = useState<number | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);
    const mountedRef = useRef(true);

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        abortControllerRef.current?.abort();
      };
    }, []);

    const mutate = useCallback(async (variables: V): Promise<T | null> => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      onMutate?.(variables);

      if (mountedRef.current) {
        setLoading(true);
        setError(null);
      }

      let lastError: FetchErrorType | null = null;
      let attempts = 0;
      const maxAttempts = retry + 1;
      const startTime = performance.now();

      while (attempts < maxAttempts) {
        attempts++;

        try {
          let res: FetchResponse<T>;

          if (method === 'DELETE') {
            res = await instance.request<T>({
              url,
              method: 'DELETE',
              data: variables,
              signal: abortControllerRef.current.signal,
            });
          } else {
            res = await instance.request<T>({
              url,
              method,
              data: variables,
              signal: abortControllerRef.current.signal,
            });
          }

          if (abortControllerRef.current?.signal.aborted) {
            return null;
          }

          const endTime = performance.now();
          const responseData = transform ? transform(res.data) : res.data as T;

          if (mountedRef.current) {
            setData(responseData);
            setLoading(false);
            setResponseTimeInMillis(Math.round(endTime - startTime));
          }

          onSuccess?.(responseData, variables, res);
          return responseData;
        } catch (err) {
          if (isAbortError(err)) {
            if (mountedRef.current) {
              setLoading(false);
            }
            return null;
          }

          lastError = err as FetchErrorType;

          if (attempts < maxAttempts && isRetryableError(lastError)) {
            const delay = calculateRetryDelay(attempts, retryDelay);
            await sleep(delay);
            continue;
          }

          break;
        }
      }

      const endTime = performance.now();

      if (mountedRef.current && lastError) {
        setError(lastError);
        setLoading(false);
        setResponseTimeInMillis(Math.round(endTime - startTime));
        onError?.(lastError, variables);
      }

      return null;
    }, [instance, method, url, transform, onSuccess, onError, onMutate, retry, retryDelay]);

    const reset = useCallback(() => {
      abortControllerRef.current?.abort();
      if (mountedRef.current) {
        setData(null);
        setLoading(false);
        setError(null);
        setResponseTimeInMillis(null);
      }
    }, []);

    return {
      data,
      loading,
      error,
      responseTimeInMillis,
      mutate,
      reset,
    };
  }

  return {
    useGet,
    usePost: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) =>
      useMutationHook<T, V>('POST', url, options),
    usePatch: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) =>
      useMutationHook<T, V>('PATCH', url, options),
    usePut: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) =>
      useMutationHook<T, V>('PUT', url, options),
    useDelete: <T = unknown, V = unknown>(url: string, options?: UseMutationHookOptions<T, V>) =>
      useMutationHook<T, V>('DELETE', url, options),
  };
}
