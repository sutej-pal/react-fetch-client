import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

export interface BatchRequest<T = unknown> {
  id: string;
  config: AxiosRequestConfig;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}

export interface BatchOptions {
  /** Maximum batch size (default: 10) */
  maxBatchSize?: number;
  /** Delay before executing batch in ms (default: 50) */
  batchDelay?: number;
  /** Custom batch executor - receives all configs, should return responses */
  batchExecutor?: (
    configs: AxiosRequestConfig[],
    axios: AxiosInstance
  ) => Promise<AxiosResponse[]>;
}

const DEFAULT_OPTIONS: Required<Omit<BatchOptions, 'batchExecutor'>> = {
  maxBatchSize: 10,
  batchDelay: 50,
};

/**
 * Request batcher - combines multiple requests into batched execution
 */
export class RequestBatcher {
  private queue: BatchRequest[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private options: Required<Omit<BatchOptions, 'batchExecutor'>> & Pick<BatchOptions, 'batchExecutor'>;
  private axios: AxiosInstance;

  constructor(axios: AxiosInstance, options: BatchOptions = {}) {
    this.axios = axios;
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Add a request to the batch queue
   */
  add<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return new Promise((resolve, reject) => {
      const request: BatchRequest<T> = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        config,
        resolve: resolve as (value: unknown) => void,
        reject,
      };

      this.queue.push(request as BatchRequest);

      // Execute immediately if batch is full
      if (this.queue.length >= this.options.maxBatchSize) {
        this.flush();
      } else {
        // Schedule batch execution
        this.scheduleFlush();
      }
    });
  }

  /**
   * Schedule batch execution after delay
   */
  private scheduleFlush(): void {
    if (this.timer) return;

    this.timer = setTimeout(() => {
      this.flush();
    }, this.options.batchDelay);
  }

  /**
   * Execute all pending requests
   */
  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.queue.length === 0) return;

    const batch = [...this.queue];
    this.queue = [];

    if (this.options.batchExecutor) {
      // Use custom batch executor
      try {
        const configs = batch.map(req => req.config);
        const responses = await this.options.batchExecutor(configs, this.axios);

        responses.forEach((response, index) => {
          if (batch[index]) {
            batch[index].resolve(response.data);
          }
        });
      } catch (error) {
        batch.forEach(req => req.reject(error));
      }
    } else {
      // Execute requests in parallel
      const promises = batch.map(async (request) => {
        try {
          const response = await this.axios.request(request.config);
          request.resolve(response.data);
        } catch (error) {
          request.reject(error);
        }
      });

      await Promise.all(promises);
    }
  }

  /**
   * Get pending request count
   */
  getPendingCount(): number {
    return this.queue.length;
  }

  /**
   * Clear pending requests (rejects them)
   */
  clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const error = new Error('Batch cleared');
    this.queue.forEach(req => req.reject(error));
    this.queue = [];
  }
}

/**
 * Create a batched version of axios requests
 * Groups multiple simultaneous requests and executes them together
 */
export function createBatchedAxios(axios: AxiosInstance, options?: BatchOptions): {
  request: <T = unknown>(config: AxiosRequestConfig) => Promise<T>;
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) => Promise<T>;
  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<T>;
  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<T>;
  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => Promise<T>;
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => Promise<T>;
  flush: () => Promise<void>;
  clear: () => void;
} {
  const batcher = new RequestBatcher(axios, options);

  return {
    request: <T>(config: AxiosRequestConfig) => batcher.add<T>(config),
    get: <T>(url: string, config?: AxiosRequestConfig) =>
      batcher.add<T>({ ...config, method: 'GET', url }),
    post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      batcher.add<T>({ ...config, method: 'POST', url, data }),
    put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      batcher.add<T>({ ...config, method: 'PUT', url, data }),
    patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      batcher.add<T>({ ...config, method: 'PATCH', url, data }),
    delete: <T>(url: string, config?: AxiosRequestConfig) =>
      batcher.add<T>({ ...config, method: 'DELETE', url }),
    flush: () => batcher.flush(),
    clear: () => batcher.clear(),
  };
}

/**
 * GraphQL-style batching - combines multiple queries into one request
 */
export interface GraphQLBatchOptions {
  /** Batch endpoint URL */
  endpoint: string;
  /** Delay before executing batch (default: 10ms) */
  batchDelay?: number;
  /** Max queries per batch (default: 10) */
  maxBatchSize?: number;
}

export interface GraphQLQuery {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
}

export class GraphQLBatcher {
  private queue: Array<{
    query: GraphQLQuery;
    resolve: (value: unknown) => void;
    reject: (error: unknown) => void;
  }> = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private axios: AxiosInstance;
  private options: Required<GraphQLBatchOptions>;

  constructor(axios: AxiosInstance, options: GraphQLBatchOptions) {
    this.axios = axios;
    this.options = {
      endpoint: options.endpoint,
      batchDelay: options.batchDelay ?? 10,
      maxBatchSize: options.maxBatchSize ?? 10,
    };
  }

  query<T = unknown>(query: GraphQLQuery): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        query,
        resolve: resolve as (value: unknown) => void,
        reject,
      });

      if (this.queue.length >= this.options.maxBatchSize) {
        this.flush();
      } else {
        this.scheduleFlush();
      }
    });
  }

  private scheduleFlush(): void {
    if (this.timer) return;

    this.timer = setTimeout(() => {
      this.flush();
    }, this.options.batchDelay);
  }

  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.queue.length === 0) return;

    const batch = [...this.queue];
    this.queue = [];

    try {
      // Send batched GraphQL request
      const response = await this.axios.post(this.options.endpoint, 
        batch.map(item => item.query)
      );

      // Response should be an array of results
      const results = Array.isArray(response.data) 
        ? response.data 
        : [response.data];

      batch.forEach((item, index) => {
        const result = results[index];
        if (result?.errors) {
          item.reject(result.errors);
        } else {
          item.resolve(result?.data);
        }
      });
    } catch (error) {
      batch.forEach(item => item.reject(error));
    }
  }
}

/**
 * Create a GraphQL batcher
 */
export function createGraphQLBatcher(
  axios: AxiosInstance,
  options: GraphQLBatchOptions
): GraphQLBatcher {
  return new GraphQLBatcher(axios, options);
}
