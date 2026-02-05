import { useState, useCallback, useRef, useEffect } from 'react';
import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import type { CacheEntry } from './types';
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
  onRequest?: (config: AxiosRequestConfig) => AxiosRequestConfig | Promise<AxiosRequestConfig>;
  /** Response interceptor */
  onResponse?: <T>(response: AxiosResponse<T>) => AxiosResponse<T> | Promise<AxiosResponse<T>>;
  /** Error interceptor */
  onError?: (error: AxiosError) => void;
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
  onSuccess?: (data: T, response: AxiosResponse<T>) => void;
  /** Callback on error */
  onError?: (error: AxiosError) => void;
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
  onSuccess?: (data: T, variables: V, response: AxiosResponse<T>) => void;
  /** Callback on error */
  onError?: (error: AxiosError, variables: V) => void;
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
  error: AxiosError | null;
  /** HTTP response object */
  response: AxiosResponse<T> | null;
  /** Response time in milliseconds */
  responseTimeInMillis: number | null;
  /** Execute/re-execute the request */
  execute: (config?: Partial<AxiosRequestConfig>) => Promise<T | null>;
  /** Cancel the current request */
  cancel: (reason?: string) => void;
  /** Reset state to initial values */
  reset: () => void;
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
  error: AxiosError | null;
  /** Response time in milliseconds */
  responseTimeInMillis: number | null;
  /** Execute mutation */
  mutate: (variables: V) => Promise<T | null>;
  /** Reset state */
  reset: () => void;
}

/**
 * Fetch client instance
 */
export interface FetchClient {
  /** The underlying axios instance */
  instance: AxiosInstance;
  /** Get request */
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
  /** Post request */
  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
  /** Patch request */
  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
  /** Put request */
  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
  /** Delete request */
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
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

/**
 * Creates a configured fetch client with the given options.
 * 
 * @param config - Client configuration
 * @returns FetchClient instance
 * 
 * @example
 * ```ts
 * const client = createFetchClient({
 *   baseURL: 'https://api.example.com',
 *   headers: { Authorization: 'Bearer token' },
 * });
 * ```
 */
export function createFetchClient(config: FetchClientConfig): FetchClient {
  const {
    baseURL,
    timeout = 30000,
    headers,
    onRequest,
    onResponse,
    onError,
  } = config;

  const instance = axios.create({
    baseURL,
    timeout,
    headers,
  });

  // Request interceptor
  if (onRequest) {
    instance.interceptors.request.use(
      (axiosConfig) => onRequest(axiosConfig) as Promise<typeof axiosConfig>,
      (error) => Promise.reject(error)
    );
  }

  // Response interceptor
  instance.interceptors.response.use(
    (response) => {
      if (onResponse) {
        return onResponse(response);
      }
      return response;
    },
    (error) => {
      if (onError) {
        onError(error);
      }
      return Promise.reject(error);
    }
  );

  return {
    instance,
    get: <T = unknown>(url: string, axiosConfig?: AxiosRequestConfig) => 
      instance.get<T>(url, axiosConfig),
    post: <T = unknown>(url: string, data?: unknown, axiosConfig?: AxiosRequestConfig) => 
      instance.post<T>(url, data, axiosConfig),
    patch: <T = unknown>(url: string, data?: unknown, axiosConfig?: AxiosRequestConfig) => 
      instance.patch<T>(url, data, axiosConfig),
    put: <T = unknown>(url: string, data?: unknown, axiosConfig?: AxiosRequestConfig) => 
      instance.put<T>(url, data, axiosConfig),
    delete: <T = unknown>(url: string, axiosConfig?: AxiosRequestConfig) => 
      instance.delete<T>(url, axiosConfig),
  };
}

/**
 * Creates React hooks bound to a specific fetch client.
 * 
 * @param client - The fetch client to bind hooks to
 * @returns Object containing useGet, usePost, usePatch, usePut, useDelete hooks
 * 
 * @example
 * ```ts
 * const client = createFetchClient({ baseURL: 'https://api.example.com' });
 * const { useGet, usePost, usePatch } = createFetchHooks(client);
 * 
 * // In a component:
 * const { data, loading, error, refetch, responseTimeInMillis } = useGet('/posts');
 * ```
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
    const [error, setError] = useState<AxiosError | null>(null);
    const [response, setResponse] = useState<AxiosResponse<T> | null>(null);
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
      overrideConfig?: Partial<AxiosRequestConfig>
    ): Promise<T | null> => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      const finalConfig: AxiosRequestConfig = {
        url: urlRef.current,
        params: paramsRef.current,
        ...overrideConfig,
        signal: abortControllerRef.current.signal,
      };

      // Check cache first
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
            setResponseTimeInMillis(0); // Cached response
          }
          onSuccess?.(cached.data, cached.response);
          return cached.data;
        }
      }

      if (mountedRef.current) {
        setLoading(true);
        setError(null);
      }

      let lastError: AxiosError | null = null;
      let attempts = 0;
      const maxAttempts = retry + 1;
      const startTime = performance.now();

      while (attempts < maxAttempts) {
        attempts++;

        try {
          const res: AxiosResponse<T> = await instance.get<T>(
            finalConfig.url || '',
            finalConfig
          );

          if (abortControllerRef.current?.signal.aborted) {
            return null;
          }

          const endTime = performance.now();
          const responseData = transform ? transform(res.data) : res.data as T;

          // Cache successful GET requests
          if (cache) {
            const key = generateCacheKey(
              finalConfig.url || '',
              finalConfig.params,
              cacheKey
            );
            setCache(cacheMapRef.current, key, responseData, res as AxiosResponse<unknown>);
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
          if (axios.isCancel(err)) {
            if (mountedRef.current) {
              setLoading(false);
            }
            return null;
          }

          lastError = err as AxiosError;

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
        setResponse(lastError.response as AxiosResponse<T> | null ?? null);
        setResponseTimeInMillis(Math.round(endTime - startTime));
        onError?.(lastError);
      }

      return null;
    }, [instance, transform, onSuccess, onError, retry, retryDelay, cache, cacheTTL, cacheKey]);

    const cancel = useCallback((reason?: string) => {
      abortControllerRef.current?.abort(reason);
      if (mountedRef.current) {
        setLoading(false);
      }
    }, []);

    const reset = useCallback(() => {
      abortControllerRef.current?.abort();
      if (mountedRef.current) {
        setData(null);
        setLoading(false);
        setError(null);
        setResponse(null);
        setResponseTimeInMillis(null);
      }
    }, []);

    const refetch = useCallback(() => {
      return execute();
    }, [execute]);

    // Auto-execute on mount if immediate is true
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
      cancel,
      reset,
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
    const [error, setError] = useState<AxiosError | null>(null);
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

      let lastError: AxiosError | null = null;
      let attempts = 0;
      const maxAttempts = retry + 1;
      const startTime = performance.now();

      while (attempts < maxAttempts) {
        attempts++;

        try {
          let res: AxiosResponse<T>;

          if (method === 'DELETE') {
            res = await instance.delete<T>(url, {
              data: variables,
              signal: abortControllerRef.current.signal,
            });
          } else {
            const methodFn = method === 'POST' ? instance.post : method === 'PUT' ? instance.put : instance.patch;
            res = await methodFn<T>(url, variables, {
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
          if (axios.isCancel(err)) {
            if (mountedRef.current) {
              setLoading(false);
            }
            return null;
          }

          lastError = err as AxiosError;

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
