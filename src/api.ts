import {
  CachePolicy,
  createFetchClient,
  createFetchHooks,
  createBatchedFetch,
  createMemoryCache,
  createLocalStorageCache,
  createSessionStorageCache,
  createIndexedDBCache,
} from 'react-fetch-client';
import type {
  BatchedFetch,
  FetchClientInstance,
  FetchRequestConfig,
  FetchResponse,
} from 'react-fetch-client';

export const jsonPlaceholderClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  headers: { 'Content-Type': 'application/json' },
  defaultCachePolicy: CachePolicy.CacheFirst,
  offline: {
    storageKey: 'demo-offline-queue',
    maxQueueSize: 50,
    persistBackend: 'indexeddb',
  },
});

/** Same queue used by `jsonPlaceholderClient` for offline mutations (IndexedDB + auto replay). */
export const offlineQueue = jsonPlaceholderClient.offlineQueue!;

export const {
  useGet: usePlaceholderGet,
  usePost: usePlaceholderPost,
  useDelete: usePlaceholderDelete,
} = createFetchHooks(jsonPlaceholderClient);

/** Delay in ms for the abort demo so you can try Cancel/Abort in real time */
const ABORT_DEMO_DELAY_MS = 3000;

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = setTimeout(resolve, ms);
    if (!signal) return;
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

const slowPlaceholderInstance = {
  ...jsonPlaceholderClient.instance,
  request: async <T>(config: FetchRequestConfig): Promise<FetchResponse<T>> => {
    await sleepWithAbort(ABORT_DEMO_DELAY_MS, config.signal);
    return jsonPlaceholderClient.instance.request<T>(config);
  },
};

const slowPlaceholderClient = {
  ...jsonPlaceholderClient,
  instance: slowPlaceholderInstance,
  defaultCachePolicy: CachePolicy.NoCache,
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

// SessionStorage Cached Client
export const sessionStorageCachedClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createSessionStorageCache('demo-cache:'),
});

export const { useGet: useSessionStorageCachedGet } =
  createFetchHooks(sessionStorageCachedClient);

// IndexedDB Cached Client
export const indexedDbCachedClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createIndexedDBCache({
    dbName: 'demo-cache',
    storeName: 'entries',
    prefix: 'demo-cache:',
  }),
});

export const { useGet: useIndexedDbCachedGet } = createFetchHooks(indexedDbCachedClient);

// Advanced Caching Client (policies + per-API TTL; storage selectable per hook)
export const advancedCacheClient = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createMemoryCache(),
  defaultCachePolicy: CachePolicy.NoCache,
  defaultCacheTTL: 60_000,
  cachePolicies: {
    'posts/*': CachePolicy.CacheFirst,
    'users/*': CachePolicy.NetworkFirst,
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

export const BATCH_DEMO_MAX_BATCH_SIZE = 5;

export const BATCH_DEMO_DEFAULTS = {
  maxBatchSize: BATCH_DEMO_MAX_BATCH_SIZE,
  batchDelay: 100,
  deduplicate: true,
} as const;

/** Proxied to local batch server via Vite (`/api` → http://localhost:3100, path rewrite strips `/api`). */
export const BATCH_API_BASE = '/api';

/** Local upload demo uses a throttled server; allow long uploads (default client timeout is 30s). */
export const BATCH_DEMO_UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;

export const batchDemoClient = createFetchClient({
  baseURL: BATCH_API_BASE,
  headers: { 'Content-Type': 'application/json' },
  defaultCachePolicy: CachePolicy.NoCache,
  timeout: BATCH_DEMO_UPLOAD_TIMEOUT_MS,
});

export type BatchDemoBatchedFetchOptions = {
  maxBatchSize: number;
  batchDelay: number;
  deduplicate: boolean;
};

/** Create a batched fetch for the local POST /batch demo (run `npm run batch-server`). */
export function createBatchDemoBatchedFetch(
  options: BatchDemoBatchedFetchOptions
): BatchedFetch<FetchClientInstance> {
  return createBatchedFetch(batchDemoClient.instance, {
    maxBatchSize: options.maxBatchSize,
    batchDelay: options.batchDelay,
    deduplicate: options.deduplicate,
    batchEndpoint: '/batch',
  });
}

export const { usePost: useUploadPost } = createFetchHooks(batchDemoClient);
