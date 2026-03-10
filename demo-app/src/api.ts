import {
  createFetchClient,
  createFetchHooks,
  createBatchedFetch,
  createOfflineQueue,
  createMemoryCache,
  createLocalStorageCache,
  createSessionStorageCache,
  createIndexedDBCache,
} from 'react-fetch-client';
import type { FetchRequestConfig, FetchResponse } from 'react-fetch-client';

const placeholderClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  headers: { 'Content-Type': 'application/json' },
});

export const {
  useGet: usePlaceholderGet,
  usePost: usePlaceholderPost,
  useDelete: usePlaceholderDelete,
} = createFetchHooks(placeholderClient);

/** Delay in ms for the abort demo so you can try Cancel/Abort in real time */
const ABORT_DEMO_DELAY_MS = 3000;

const slowPlaceholderInstance = {
  ...placeholderClient.instance,
  request: async <T>(config: FetchRequestConfig): Promise<FetchResponse<T>> => {
    await new Promise((r) => setTimeout(r, ABORT_DEMO_DELAY_MS));
    return placeholderClient.instance.request<T>(config);
  },
};

const slowPlaceholderClient = {
  ...placeholderClient,
  instance: slowPlaceholderInstance,
};

export const { useGet: useSlowGet } = createFetchHooks(slowPlaceholderClient);

const pokeClient = createFetchClient({
  baseURL: 'https://pokeapi.co/api/v2',
});

export const { useGet: usePokeGet } = createFetchHooks(pokeClient);

// Memory Cached Client
export const memoryCachedClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createMemoryCache(),
});

export const { useGet: useMemoryCachedGet } = createFetchHooks(memoryCachedClient);

// LocalStorage Cached Client
export const localStorageCachedClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createLocalStorageCache('demo-cache:'),
});

export const { useGet: useLocalStorageCachedGet } = createFetchHooks(localStorageCachedClient);

// Advanced Caching Client (policies + per-API TTL; storage selectable per hook)
export const advancedCacheClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createMemoryCache(),
  defaultCachePolicy: 'no-cache',
  defaultCacheTTL: 60_000,
  cachePolicies: {
    'posts/*': 'cache-first',
    'users/*': 'network-first',
  },
  cacheTTLs: {
    'posts/*': 2_000,
  },
});

export const { useGet: useAdvancedCacheGet } = createFetchHooks(advancedCacheClient);

// Reusable adapters for the demo UI
export const demoCacheAdapters = {
  memory: createMemoryCache(),
  session: createSessionStorageCache('demo-cache:'),
  local: createLocalStorageCache('demo-cache:'),
  indexeddb: createIndexedDBCache({
    dbName: 'demo-cache',
    storeName: 'entries',
    prefix: 'demo-cache:',
  }),
};

export const batchedFetch = createBatchedFetch(placeholderClient.instance, {
  maxBatchSize: 5,
  batchDelay: 100,
});

export const offlineQueue = createOfflineQueue({
  storageKey: 'demo-offline-queue',
  maxQueueSize: 50,
});
