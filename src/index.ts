// ============================================
// Factory API
// ============================================
export { createFetchClient, createFetchHooks, isCanceledError } from './factory';
export type {
  CachePolicy,
  FetchClientConfig,
  FetchClient,
  FetchClientInstance,
  FetchHooks,
  UseGetOptions,
  UseGetReturn,
  UseMutationHookOptions,
  UseMutationHookReturn,
} from './factory';

// ============================================
// Types
// ============================================
export { FetchError } from './types';
export type { CacheEntry, FetchRequestConfig, FetchResponse, ResponseType } from './types';

// ============================================
// Utilities
// ============================================

// Cache utilities
export {
  generateCacheKey,
  getCache,
  setCache,
  clearCache,
  clearCacheByPattern,
  isCacheValid,
} from './utils/cache';

// Cache adapters
export type { CacheAdapter } from './cache';
export {
  createMemoryCache,
  createLocalStorageCache,
  createSessionStorageCache,
  createIndexedDBCache,
} from './cache';
export type { IndexedDBCacheOptions } from './cache';

// Retry utilities
export { isRetryableError, calculateRetryDelay, sleep } from './utils/retry';

// Deduplication utilities
export {
  generateRequestKey,
  isPending,
  getPendingRequest,
  setPendingRequest,
  removePendingRequest,
  clearAllPendingRequests,
  getPendingRequestCount,
  deduplicateRequest,
} from './utils/deduplication';

// Offline queue utilities
export { OfflineQueue, getOfflineQueue, createOfflineQueue } from './utils/offline';
export type { QueuedRequest, OfflineQueueOptions } from './utils/offline';

// Batch utilities
export {
  RequestBatcher,
  createBatchedFetch,
  GraphQLBatcher,
  createGraphQLBatcher,
} from './utils/batch';
export type { BatchRequest, BatchOptions, GraphQLBatchOptions, GraphQLQuery } from './utils/batch';
