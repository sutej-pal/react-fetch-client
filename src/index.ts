// ============================================
// Factory API
// ============================================
export { createFetchClient, createFetchHooks } from './factory';
export type {
  FetchClientConfig,
  FetchClient,
  FetchHooks,
  UseGetOptions,
  UseGetReturn,
  UseMutationHookOptions,
  UseMutationHookReturn,
} from './factory';

// ============================================
// Types
// ============================================
export type { CacheEntry } from './types';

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

// Retry utilities
export {
  isRetryableError,
  calculateRetryDelay,
  sleep,
} from './utils/retry';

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
} from './utils/offline';
export type { QueuedRequest, OfflineQueueOptions } from './utils/offline';

// Batch utilities
export {
  RequestBatcher,
  createBatchedAxios,
  GraphQLBatcher,
  createGraphQLBatcher,
} from './utils/batch';
export type { BatchRequest, BatchOptions, GraphQLBatchOptions, GraphQLQuery } from './utils/batch';

// ============================================
// Re-export axios types for convenience
// ============================================
export type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
