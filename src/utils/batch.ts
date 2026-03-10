import type { FetchRequestConfig, FetchResponse } from '../types';
import type { FetchClientInstance } from '../factory';

export interface BatchRequest<T = unknown> {
  id: string;
  config: FetchRequestConfig;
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
    configs: FetchRequestConfig[],
    client: FetchClientInstance
  ) => Promise<FetchResponse[]>;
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
  private options: Required<Omit<BatchOptions, 'batchExecutor'>> &
    Pick<BatchOptions, 'batchExecutor'>;
  private client: FetchClientInstance;

  constructor(client: FetchClientInstance, options: BatchOptions = {}) {
    this.client = client;
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Add a request to the batch queue
   */
  add<T = unknown>(config: FetchRequestConfig): Promise<T> {
    return new Promise((resolve, reject) => {
      const request: BatchRequest<T> = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        config,
        resolve: resolve as (value: unknown) => void,
        reject,
      };

      this.queue.push(request as BatchRequest);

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

    if (this.options.batchExecutor) {
      try {
        const configs = batch.map((req) => req.config);
        const responses = await this.options.batchExecutor(configs, this.client);

        responses.forEach((response, index) => {
          if (batch[index]) {
            batch[index].resolve(response.data);
          }
        });
      } catch (error) {
        batch.forEach((req) => req.reject(error));
      }
    } else {
      const promises = batch.map(async (request) => {
        try {
          const response = await this.client.request(request.config);
          request.resolve(response.data);
        } catch (error) {
          request.reject(error);
        }
      });

      await Promise.all(promises);
    }
  }

  getPendingCount(): number {
    return this.queue.length;
  }

  clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const error = new Error('Batch cleared');
    this.queue.forEach((req) => req.reject(error));
    this.queue = [];
  }
}

/**
 * Create a batched version of fetch requests
 * Groups multiple simultaneous requests and executes them together
 */
export function createBatchedFetch(
  client: FetchClientInstance,
  options?: BatchOptions
): {
  request: <T = unknown>(config: FetchRequestConfig) => Promise<T>;
  get: <T = unknown>(url: string, config?: FetchRequestConfig) => Promise<T>;
  post: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<T>;
  put: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<T>;
  patch: <T = unknown>(url: string, data?: unknown, config?: FetchRequestConfig) => Promise<T>;
  delete: <T = unknown>(url: string, config?: FetchRequestConfig) => Promise<T>;
  flush: () => Promise<void>;
  clear: () => void;
} {
  const batcher = new RequestBatcher(client, options);

  return {
    request: <T>(config: FetchRequestConfig) => batcher.add<T>(config),
    get: <T>(url: string, config?: FetchRequestConfig) =>
      batcher.add<T>({ ...config, method: 'GET', url }),
    post: <T>(url: string, data?: unknown, config?: FetchRequestConfig) =>
      batcher.add<T>({ ...config, method: 'POST', url, data }),
    put: <T>(url: string, data?: unknown, config?: FetchRequestConfig) =>
      batcher.add<T>({ ...config, method: 'PUT', url, data }),
    patch: <T>(url: string, data?: unknown, config?: FetchRequestConfig) =>
      batcher.add<T>({ ...config, method: 'PATCH', url, data }),
    delete: <T>(url: string, config?: FetchRequestConfig) =>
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
  private client: FetchClientInstance;
  private options: Required<GraphQLBatchOptions>;

  constructor(client: FetchClientInstance, options: GraphQLBatchOptions) {
    this.client = client;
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
      const response = await this.client.request({
        url: this.options.endpoint,
        method: 'POST',
        data: batch.map((item) => item.query),
      });

      let results = [response.data];
      if (Array.isArray(response.data)) {
        results = response.data;
      }

      batch.forEach((item, index) => {
        const result = results[index];
        if (result && typeof result === 'object' && 'errors' in result) {
          item.reject((result as { errors: unknown }).errors);
        } else {
          let resolvedValue = result;
          if (result && typeof result === 'object' && 'data' in result) {
            resolvedValue = (result as { data: unknown }).data;
          }
          item.resolve(resolvedValue);
        }
      });
    } catch (error) {
      batch.forEach((item) => item.reject(error));
    }
  }
}

/**
 * Create a GraphQL batcher
 */
export function createGraphQLBatcher(
  client: FetchClientInstance,
  options: GraphQLBatchOptions
): GraphQLBatcher {
  return new GraphQLBatcher(client, options);
}
