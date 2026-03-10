import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  FetchRequestConfig,
  FetchResponse,
  FetchError as FetchErrorType,
  ResponseType,
} from './types';
import { FetchError } from './types';
import { generateCacheKey } from './utils/cache';
import { isRetryableError, calculateRetryDelay, sleep } from './utils/retry';
import { resolveCachePolicy, resolveCacheTTL } from './utils/cachePolicy';
import type { CacheAdapter } from './cache/types';
import { createMemoryCache } from './cache/memoryCache';

/** Use AbortController from the same realm as global fetch (e.g. undici in Node) so signal passes validation. */
function createAbortController(): AbortController {
  if (typeof process !== 'undefined' && process.versions?.node) {
    try {
      const undici = require('node:undici') as { AbortController?: typeof AbortController };
      if (undici?.AbortController) return new undici.AbortController();
    } catch {
      // fall through to global
    }
  }
  return new AbortController();
}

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
  /** Pluggable cache adapter. Falls back to an in-memory cache when omitted. */
  cache?: CacheAdapter;
  /**
   * Default caching policy for GET hooks.
   * - Default: 'no-cache'
   */
  defaultCachePolicy?: CachePolicy;
  /**
   * Default cache TTL (ms) used when a caching policy writes to cache and no per-hook TTL is provided.
   * - Default: 5 minutes
   */
  defaultCacheTTL?: number;
  /**
   * Per-API caching policies, matched by URL (exact or wildcard pattern with '*').
   * Examples:
   * - { '/posts/*': 'cache-first', '/me': 'network-first' }
   */
  cachePolicies?: Record<string, CachePolicy>;
  /**
   * Per-API cache TTL (ms), matched by URL (exact or wildcard pattern with '*').
   * Examples:
   * - { '/posts/*': 60_000, '/me': 5_000 }
   */
  cacheTTLs?: Record<string, number>;
}

export type CachePolicy = 'no-cache' | 'cache-first' | 'network-first' | 'network-only';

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
  /**
   * Enable caching for this request (back-compat).
   * When true, behaves like cachePolicy: 'cache-first'.
   */
  cache?: boolean;
  /** Cache TTL in milliseconds (resolved from hook → per-API → client default → 5 minutes) */
  cacheTTL?: number;
  /** Custom cache key */
  cacheKey?: string;
  /** Per-hook cache adapter override (takes priority over client-level adapter) */
  cacheAdapter?: CacheAdapter;
  /**
   * Caching policy for this API call.
   * - 'no-cache' (default): no read, no write
   * - 'cache-first': read cache first, then network, write cache
   * - 'network-first': try network, fall back to cache on error, write cache on success
   * - 'network-only': always network, write cache
   */
  cachePolicy?: CachePolicy;
  /** Dependencies to trigger refetch */
  deps?: unknown[];
  /** Query parameters */
  params?: Record<string, unknown>;
  /**
   * Response body type. Use 'blob' or 'arraybuffer' for binary (PDF, images, media).
   * Default: 'json' (or inferred from Content-Type).
   */
  responseType?: ResponseType;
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
  /**
   * Response body type. Use 'blob' or 'arraybuffer' for binary (PDF, images, media).
   */
  responseType?: ResponseType;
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
  /** The cache adapter used by hooks */
  cacheAdapter: CacheAdapter;
  /** Default caching policy used by hooks */
  defaultCachePolicy: CachePolicy;
  /** Default cache TTL used by hooks when caching is enabled */
  defaultCacheTTL: number;
  /** Per-URL caching policies */
  cachePolicies?: Record<string, CachePolicy>;
  /** Per-URL cache TTLs (ms) */
  cacheTTLs?: Record<string, number>;
  /** Get request */
  get: <T = unknown>(url: string, config?: FetchRequestConfig) => Promise<FetchResponse<T>>;
  /** Post request */
  post: <T = unknown>(
    url: string,
    data?: unknown,
    config?: FetchRequestConfig
  ) => Promise<FetchResponse<T>>;
  /** Patch request */
  patch: <T = unknown>(
    url: string,
    data?: unknown,
    config?: FetchRequestConfig
  ) => Promise<FetchResponse<T>>;
  /** Put request */
  put: <T = unknown>(
    url: string,
    data?: unknown,
    config?: FetchRequestConfig
  ) => Promise<FetchResponse<T>>;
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
  usePost: <T = unknown, V = unknown>(
    url: string,
    options?: UseMutationHookOptions<T, V>
  ) => UseMutationHookReturn<T, V>;
  /** Hook for PATCH requests */
  usePatch: <T = unknown, V = unknown>(
    url: string,
    options?: UseMutationHookOptions<T, V>
  ) => UseMutationHookReturn<T, V>;
  /** Hook for PUT requests */
  usePut: <T = unknown, V = unknown>(
    url: string,
    options?: UseMutationHookOptions<T, V>
  ) => UseMutationHookReturn<T, V>;
  /** Hook for DELETE requests */
  useDelete: <T = unknown, V = unknown>(
    url: string,
    options?: UseMutationHookOptions<T, V>
  ) => UseMutationHookReturn<T, V>;
}

function stringifyParamValue(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return JSON.stringify(v);
}

function buildUrl(baseURL: string, url: string, params?: Record<string, unknown>): string {
  const base = baseURL.replace(/\/$/, '');
  let path = `/${url}`;
  if (url.startsWith('/')) {
    path = url;
  }
  let full = `${base}${path}`;
  if (params && Object.keys(params).length > 0) {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        search.set(k, stringifyParamValue(v));
      }
    }
    const qs = search.toString();
    if (qs) {
      let separator = '?';
      if (full.includes('?')) {
        separator = '&';
      }
      full += separator + qs;
    }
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
  if (err instanceof Error && err.name === 'AbortError') return true;
  return (
    typeof err === 'object' && err !== null && (err as { name?: string }).name === 'AbortError'
  );
}

/**
 * Check if an error is a canceled request (FetchError with code ERR_CANCELED).
 * Treats user-initiated abort the same way as native AbortError in hooks.
 */
export function isCanceledError(err: unknown): boolean {
  return err instanceof FetchError && err.code === 'ERR_CANCELED';
}

async function parseResponseBody<T>(raw: Response, responseType?: ResponseType): Promise<T> {
  let type = responseType;
  if (!type) {
    type = 'text';
    const contentType = raw.headers.get('Content-Type');
    if (contentType && contentType.includes('application/json')) {
      type = 'json';
    }
  }
  switch (type) {
    case 'arraybuffer':
      return (await raw.arrayBuffer()) as unknown as T;
    case 'blob':
      return (await raw.blob()) as unknown as T;
    case 'json': {
      const text = await raw.text();
      if (text) {
        return JSON.parse(text) as T;
      }
      return null as unknown as T;
    }
    case 'text':
    default:
      return (await raw.text()) as unknown as T;
  }
}

function isBinaryBody(data: unknown): data is Blob | ArrayBuffer | FormData {
  return (
    data instanceof Blob ||
    data instanceof ArrayBuffer ||
    (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(data)) ||
    data instanceof FormData
  );
}

function prepareRequestInit(
  cfg: FetchRequestConfig,
  method: string,
  signal: AbortSignal
): RequestInit {
  const init: RequestInit = {
    method,
    headers: cfg.headers as HeadersInit,
    signal,
  };
  if (cfg.data !== undefined && method !== 'GET') {
    const data = cfg.data;
    if (isBinaryBody(data)) {
      init.body = data as BodyInit;
      // Do not set Content-Type; browser sets it for Blob/FormData (e.g. multipart/form-data)
    } else if (typeof data === 'string') {
      init.body = data;
    } else {
      init.body = JSON.stringify(data);
      (init.headers as Record<string, string>)['Content-Type'] =
        (cfg.headers as Record<string, string>)?.['Content-Type'] ?? 'application/json';
    }
  }
  return init;
}

interface RetryLoopResult<T> {
  result?: T | null;
  lastError: FetchErrorType | null;
}

interface RetryLoopOptions<T> {
  maxAttempts: number;
  instance: FetchClientInstance;
  config: FetchRequestConfig;
  abortControllerRef: React.RefObject<AbortController | null>;
  retryDelay: number;
  onRequestSuccess: (res: FetchResponse<T>) => T;
  mountedRef: React.RefObject<boolean>;
  setLoading: (v: boolean) => void;
}

function isCancelOrAbort(err: unknown): boolean {
  return isAbortError(err) || isCanceledError(err);
}

async function executeRetryLoop<T>(opts: RetryLoopOptions<T>): Promise<RetryLoopResult<T>> {
  const {
    maxAttempts,
    instance,
    config,
    abortControllerRef,
    retryDelay,
    onRequestSuccess,
    mountedRef,
    setLoading,
  } = opts;
  let lastError: FetchErrorType | null = null;
  let attempts = 0;
  const shouldRetry = (err: FetchErrorType) => attempts < maxAttempts && isRetryableError(err);

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const res = await instance.request<T>(config);
      if (abortControllerRef.current?.signal.aborted) return { result: null, lastError: null };
      return { result: onRequestSuccess(res), lastError: null };
    } catch (err) {
      if (isCancelOrAbort(err)) {
        if (mountedRef.current) setLoading(false);
        return { result: null, lastError: null };
      }
      lastError = err as FetchErrorType;
      if (shouldRetry(lastError)) {
        await sleep(calculateRetryDelay(attempts, retryDelay));
        continue;
      }
      break;
    }
  }
  return { lastError };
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
    cache: cacheAdapterConfig,
    defaultCachePolicy = 'no-cache',
    defaultCacheTTL = 5 * 60 * 1000,
    cachePolicies,
    cacheTTLs,
  } = config;

  const defaultCacheAdapter: CacheAdapter = cacheAdapterConfig ?? createMemoryCache();

  const defaults = {
    baseURL,
    timeout: defaultTimeout,
    headers: { ...defaultHeaders },
  };

  function handleFetchError(err: unknown, cfg: FetchRequestConfig): never {
    if (isAbortError(err)) {
      const abortError = new FetchError('Request aborted', cfg, undefined, 'ERR_CANCELED');
      onError?.(abortError);
      throw abortError;
    }
    if (err instanceof FetchError) {
      onError?.(err);
      throw err;
    }
    let message = 'Network request failed';
    if (err instanceof Error) {
      message = err.message;
    }
    const fetchErr = new FetchError(message, cfg, undefined, 'ERR_NETWORK');
    onError?.(fetchErr);
    throw fetchErr;
  }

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

    let url: string;
    if (config.url) {
      url = buildUrl(cfg.baseURL ?? baseURL, config.url, cfg.params);
    } else {
      url = buildUrl(cfg.baseURL ?? baseURL, '', cfg.params);
    }
    const method = (cfg.method ?? 'GET').toUpperCase();
    const timeoutMs = cfg.timeout ?? defaultTimeout;

    const controller = createAbortController();
    const signal = cfg.signal ?? controller.signal;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const init = prepareRequestInit(cfg, method, signal);

    try {
      const raw = await fetch(url, init);
      clearTimeout(timeoutId);

      const data = await parseResponseBody<T>(raw, cfg.responseType);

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
      handleFetchError(err, cfg);
    }
  }

  const instance: FetchClientInstance = {
    defaults,
    request,
  };

  return {
    instance,
    cacheAdapter: defaultCacheAdapter,
    defaultCachePolicy,
    defaultCacheTTL,
    cachePolicies,
    cacheTTLs,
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
  const {
    instance,
    cacheAdapter: clientCacheAdapter,
    defaultCachePolicy,
    defaultCacheTTL,
    cachePolicies,
    cacheTTLs,
  } = client;

  function useGet<T = unknown>(url: string, options: UseGetOptions<T> = {}): UseGetReturn<T> {
    const {
      immediate = true,
      transform,
      onSuccess,
      onError,
      retry = 0,
      retryDelay = 1000,
      cache = false,
      cacheTTL,
      cacheKey,
      cacheAdapter: hookCacheAdapter,
      cachePolicy,
      deps = [],
      params,
      responseType,
    } = options;

    const resolvedAdapter = hookCacheAdapter ?? clientCacheAdapter;

    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<FetchErrorType | null>(null);
    const [response, setResponse] = useState<FetchResponse<T> | null>(null);
    const [responseTimeInMillis, setResponseTimeInMillis] = useState<number | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);
    const mountedRef = useRef(true);
    const adapterRef = useRef(resolvedAdapter);
    const urlRef = useRef(url);
    const paramsRef = useRef(params);
    const runIdRef = useRef(0);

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

    function getEffectiveCachePolicy(requestUrl: string): CachePolicy {
      if (cachePolicy) return cachePolicy;
      if (cache) return 'cache-first';
      const fromClient = resolveCachePolicy(requestUrl, cachePolicies);
      return fromClient ?? defaultCachePolicy;
    }

    function getEffectiveCacheTTL(requestUrl: string): number {
      if (typeof cacheTTL === 'number') return cacheTTL;
      const fromClient = resolveCacheTTL(requestUrl, cacheTTLs);
      return fromClient ?? defaultCacheTTL;
    }

    function getCacheKeyFor(config: FetchRequestConfig): string {
      return generateCacheKey(config.url || '', config.params, cacheKey);
    }

    async function readCache(config: FetchRequestConfig): Promise<T | undefined> {
      const key = generateCacheKey(config.url || '', config.params, cacheKey);
      const cached = await Promise.resolve(adapterRef.current.get(key));
      if (cached === null) return undefined;
      const cachedData = cached as T;
      return cachedData;
    }

    function setFromCache(cachedData: T, config: FetchRequestConfig, responseTime = 0): void {
      if (mountedRef.current) {
        setData(cachedData);
        setLoading(false);
        setError(null);
        setResponse(null);
        setResponseTimeInMillis(responseTime);
      }
      onSuccess?.(cachedData, {
        data: cachedData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      } as FetchResponse<T>);
    }

    async function checkCacheAndReturn(config: FetchRequestConfig): Promise<T | null | undefined> {
      const policy = getEffectiveCachePolicy(config.url || '');
      if (policy !== 'cache-first') return undefined;
      const cachedData = await readCache(config);
      if (cachedData === undefined) return undefined;
      setFromCache(cachedData, config, 0);
      return cachedData;
    }

    function handleExecuteSuccess(
      res: FetchResponse<T>,
      startTime: number,
      config: FetchRequestConfig
    ): T {
      const endTime = performance.now();
      let responseData = res.data;
      if (transform) {
        responseData = transform(res.data);
      }
      const policy = getEffectiveCachePolicy(config.url || '');
      const ttl = getEffectiveCacheTTL(config.url || '');
      const shouldWriteCache =
        policy === 'cache-first' || policy === 'network-first' || policy === 'network-only';
      if (shouldWriteCache) {
        const key = getCacheKeyFor(config);
        // Fire-and-forget — adapter.set may be async
        Promise.resolve(adapterRef.current.set(key, responseData, { ttl })).catch(() => {});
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
    }

    const execute = useCallback(
      async (overrideConfig?: Partial<FetchRequestConfig>): Promise<T | null> => {
        abortControllerRef.current?.abort();
        abortControllerRef.current = createAbortController();
        const thisRunId = ++runIdRef.current;

        const finalConfig: FetchRequestConfig = {
          url: urlRef.current,
          params: paramsRef.current,
          ...overrideConfig,
          signal: abortControllerRef.current.signal,
          ...(responseType != null && { responseType }),
        };

        const policy = getEffectiveCachePolicy(finalConfig.url || '');

        if (mountedRef.current) {
          setLoading(true);
          setError(null);
        }

        const cachedResult = await checkCacheAndReturn(finalConfig);
        if (cachedResult !== undefined) return cachedResult;

        const maxAttempts = retry + 1;
        const startTime = performance.now();

        const onSuccessOnlyIfLatest = (res: FetchResponse<T>): T => {
          if (thisRunId !== runIdRef.current) return res.data as T;
          return handleExecuteSuccess(res, startTime, finalConfig);
        };

        const { result, lastError } = await executeRetryLoop<T>({
          maxAttempts,
          instance,
          config: finalConfig,
          abortControllerRef,
          retryDelay,
          onRequestSuccess: onSuccessOnlyIfLatest,
          mountedRef,
          setLoading,
        });
        if (result !== undefined) {
          if (thisRunId === runIdRef.current) return result;
          return null;
        }

        const endTime = performance.now();

        if (policy === 'network-first' && lastError && thisRunId === runIdRef.current) {
          const cachedData = await readCache(finalConfig);
          if (cachedData !== undefined) {
            setFromCache(cachedData, finalConfig, 0);
            return cachedData;
          }
        }

        if (mountedRef.current && lastError && thisRunId === runIdRef.current) {
          setData(null);
          setLoading(false);
          setError(lastError);
          setResponse((lastError.response as FetchResponse<T> | undefined) ?? null);
          setResponseTimeInMillis(Math.round(endTime - startTime));
          onError?.(lastError);
        }

        return null;
      },
      [
        instance,
        transform,
        onSuccess,
        onError,
        retry,
        retryDelay,
        cache,
        cacheTTL,
        cacheKey,
        cachePolicy,
        defaultCachePolicy,
        defaultCacheTTL,
        cachePolicies,
        cacheTTLs,
        responseType,
      ]
    );

    const abort = useCallback((options?: string | { reason?: string; clear?: boolean }) => {
      let reason: string | undefined = undefined;
      if (typeof options === 'string') {
        reason = options;
      } else if (options && typeof options === 'object') {
        reason = options.reason;
      }
      let clear = true;
      if (typeof options === 'object' && options && 'clear' in options) {
        clear = options.clear as boolean;
      }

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
      responseType,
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

    function handleMutateSuccess(res: FetchResponse<T>, variables: V, startTime: number): T {
      const endTime = performance.now();
      let responseData = res.data;
      if (transform) {
        responseData = transform(res.data);
      }
      if (mountedRef.current) {
        setData(responseData);
        setLoading(false);
        setResponseTimeInMillis(Math.round(endTime - startTime));
      }
      onSuccess?.(responseData, variables, res);
      return responseData;
    }

    const mutate = useCallback(
      async (variables: V): Promise<T | null> => {
        abortControllerRef.current?.abort();
        abortControllerRef.current = createAbortController();

        onMutate?.(variables);

        if (mountedRef.current) {
          setLoading(true);
          setError(null);
        }

        const maxAttempts = retry + 1;
        const startTime = performance.now();

        const requestConfig: FetchRequestConfig = {
          url,
          method,
          data: variables,
          signal: abortControllerRef.current.signal,
          ...(responseType != null && { responseType }),
        };

        const { result, lastError } = await executeRetryLoop<T>({
          maxAttempts,
          instance,
          config: requestConfig,
          abortControllerRef,
          retryDelay,
          onRequestSuccess: (res) => handleMutateSuccess(res, variables, startTime),
          mountedRef,
          setLoading,
        });
        if (result !== undefined) return result;

        const endTime = performance.now();

        if (mountedRef.current && lastError) {
          setError(lastError);
          setLoading(false);
          setResponseTimeInMillis(Math.round(endTime - startTime));
          onError?.(lastError, variables);
        }

        return null;
      },
      [instance, method, url, transform, onSuccess, onError, onMutate, retry, retryDelay]
    );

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
