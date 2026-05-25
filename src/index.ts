// ============================================
// Factory API
// ============================================
export { createFetchClient, createFetchHooks, isCanceledError, CachePolicy } from 'react-fetch-client';
export type {
  FetchClientConfig,
  FetchClient,
  FetchClientInstance,
  FetchClientOfflineOptions,
  FetchHooks,
  UseGetOptions,
  UseGetReturn,
  UseMutationOptions,
  UseMutationReturn,
} from 'react-fetch-client';

// ============================================
// Types
// ============================================
export { FetchError } from './types';
export type { CacheEntry, FetchRequestConfig, FetchResponse, ResponseType } from './types';
export type { ProgressEvent } from 'react-fetch-client';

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
export {
  OfflineQueue,
  getOfflineQueue,
  createOfflineQueue,
  toPersistableRequestConfig,
} from 'react-fetch-client';
export type {
  QueuedRequest,
  OfflineQueueOptions,
  OfflineReplayResult,
  OfflinePersistBackend,
} from 'react-fetch-client';

// Batch utilities (from react-fetch-client)
export {
  RequestBatcher,
  createBatchedFetch,
  GraphQLBatcher,
  createGraphQLBatcher,
} from 'react-fetch-client';
export type {
  BatchPayloadItem,
  BatchResultItem,
  BatchOptions,
  BatchAllResult,
  BatchedFetch,
  BatchRequest,
  GraphQLBatchOptions,
  GraphQLQuery,
} from 'react-fetch-client';
