# react-fetch-client

Lightweight React hooks for data fetching with the native **fetch** API. Simple factory-based API with TypeScript support, caching, retry, request cancellation, offline queue, batching, and deduplication.

## Features

- **Simple Factory API** — Create clients and hooks without Context/Providers
- **Multiple Clients** — Support multiple API endpoints with separate configurations
- **TypeScript First** — Full type safety and IntelliSense support
- **Response Time Tracking** — Built-in `responseTimeInMillis` for performance monitoring
- **Caching** — Optional request caching with configurable TTL and stable cache keys
- **Cache Policies** — `no-cache` (default), `cache-first`, `network-first`, `network-only` (global + per-API)
- **Retry Logic** — Automatic retry with exponential backoff (injectable jitter)
- **Request Cancellation** — Cancel in-flight requests on unmount or manually via `abort()`
- **Offline Queue** — Queue requests while offline and replay when back online
- **Request Batching** — Batch multiple REST or GraphQL requests into a single network call
- **Deduplication** — Deduplicate identical in-flight requests at the utility level
- **Lightweight** — Zero runtime dependencies, uses the native `fetch` API

## Installation

```bash
npm install react-fetch-client
```

```bash
yarn add react-fetch-client
```

```bash
pnpm add react-fetch-client
```

## Quick Start

### 1. Create a client and hooks (one-time setup)

```typescript
// src/api.ts
import { createFetchClient, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://api.example.com',
  headers: { Authorization: 'Bearer token' },
});

export const { useGet, usePost, usePatch, usePut, useDelete } = createFetchHooks(client);
```

### 2. Use in any React component

```tsx
import { useGet, usePost } from './api';

function Posts() {
  const { data, loading, error, refetch, responseTimeInMillis } = useGet<Post[]>('/posts');

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <p>Loaded in {responseTimeInMillis}ms</p>
      <button onClick={refetch}>Refresh</button>
      <ul>
        {data?.map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

## API Reference

### `createFetchClient(config)`

Creates a configured fetch client instance (uses the native `fetch` API).

```typescript
const client = createFetchClient({
  baseURL: 'https://api.example.com', // Required
  timeout: 30000, // Default: 30000ms
  headers: { Authorization: 'Bearer token' },
  defaultCachePolicy: 'no-cache', // Default: 'no-cache'
  defaultCacheTTL: 5 * 60 * 1000, // Default: 5 minutes
  cachePolicies: {
    '/posts/*': 'cache-first',
    '/me': 'network-first',
  },
  cacheTTLs: {
    '/posts/*': 60_000,
    '/me': 5_000,
  },
  onRequest: (config) => config, // Request interceptor
  onResponse: (response) => response, // Response interceptor
  onError: (error) => console.error(error),
});
```

#### Config Options

| Option               | Type                                                               | Default      | Description                                     |
| -------------------- | ------------------------------------------------------------------ | ------------ | ----------------------------------------------- |
| `baseURL`            | `string`                                                           | —            | Base URL for all requests (required)            |
| `timeout`            | `number`                                                           | `30000`      | Request timeout in milliseconds                 |
| `headers`            | `Record<string, string>`                                           | —            | Default headers for all requests                |
| `defaultCachePolicy` | `'no-cache' \| 'cache-first' \| 'network-first' \| 'network-only'` | `'no-cache'` | Default cache policy for `useGet`               |
| `defaultCacheTTL`    | `number`                                                           | `300000`     | Default cache TTL (ms) when caching is enabled  |
| `cachePolicies`      | `Record<string, CachePolicy>`                                      | —            | Per-URL cache policies (exact or `*` wildcard)  |
| `cacheTTLs`          | `Record<string, number>`                                           | —            | Per-URL cache TTLs (ms) (exact or `*` wildcard) |
| `onRequest`          | `(config) => config`                                               | —            | Request interceptor                             |
| `onResponse`         | `(response) => response`                                           | —            | Response interceptor                            |
| `onError`            | `(error) => void`                                                  | —            | Global error handler                            |

---

### `createFetchHooks(client)`

Creates React hooks bound to a specific client.

```typescript
const { useGet, usePost, usePatch, usePut, useDelete } = createFetchHooks(client);
```

---

### `useGet<T>(url, options?)`

Hook for GET requests. Fetches data immediately by default.

```typescript
const {
  data, // Response data (T | null)
  loading, // Loading state (boolean)
  error, // Error object (FetchError | null)
  response, // Full fetch response (FetchResponse<T> | null)
  responseTimeInMillis, // Request duration in ms (number | null)
  refetch, // Re-fetch with same parameters
  execute, // Execute with custom config overrides
  abort, // Abort the current request
} = useGet<Post[]>('/posts', {
  immediate: true, // Auto-fetch on mount (default: true)
  params: { userId: 1 }, // Query parameters
  cache: false, // Enable caching (default: false)
  cachePolicy: 'no-cache', // Default: resolves to client rules or 'no-cache'
  cacheTTL: 300000, // Cache TTL in ms (default: 5 minutes)
  cacheKey: 'my-key', // Custom cache key
  retry: 0, // Retry attempts (default: 0)
  retryDelay: 1000, // Retry delay in ms (default: 1000)
  deps: [], // Dependencies to trigger refetch
  transform: (data) => data, // Transform response data
  onSuccess: (data, response) => {},
  onError: (error) => {},
});
```

#### Options

| Option        | Type                                                               | Default  | Description                      |
| ------------- | ------------------------------------------------------------------ | -------- | -------------------------------- |
| `immediate`   | `boolean`                                                          | `true`   | Fetch immediately on mount       |
| `params`      | `Record<string, unknown>`                                          | —        | Query parameters                 |
| `cache`       | `boolean`                                                          | `false`  | Enable response caching          |
| `cachePolicy` | `'no-cache' \| 'cache-first' \| 'network-first' \| 'network-only'` | —        | Cache policy (overrides `cache`) |
| `cacheTTL`    | `number`                                                           | `300000` | Cache time-to-live (5 min)       |
| `cacheKey`    | `string`                                                           | —        | Custom cache key                 |
| `retry`       | `number`                                                           | `0`      | Number of retry attempts         |
| `retryDelay`  | `number`                                                           | `1000`   | Base retry delay in ms           |
| `deps`        | `unknown[]`                                                        | `[]`     | Dependencies to trigger refetch  |
| `transform`   | `(data) => T`                                                      | —        | Transform response data          |
| `onSuccess`   | `(data, response) => void`                                         | —        | Success callback                 |
| `onError`     | `(error) => void`                                                  | —        | Error callback                   |

#### `abort(options?)`

Abort the current in-flight request. By default clears all state (data, error, response, loading). Use `abort({ clear: false })` to only stop the request.

```typescript
// Clear everything (default)
abort();

// Keep existing data/error, just stop the request
abort({ clear: false });

// With a reason
abort({ reason: 'User navigated away' });
```

---

### `usePost<T, V>(url, options?)`

Hook for POST requests. Returns a `mutate` function.

```typescript
const {
  data, // Response data (T | null)
  loading, // Loading state
  error, // Error object
  responseTimeInMillis, // Request duration in ms
  mutate, // (variables: V) => Promise<T | null>
  reset, // Reset state to initial values
} = usePost<Post, CreatePostInput>('/posts', {
  onMutate: (variables) => {}, // Called before request
  onSuccess: (data, variables, response) => {},
  onError: (error, variables) => {},
  transform: (data) => data,
  retry: 0,
  retryDelay: 1000,
});

// Usage
const handleSubmit = async (data: CreatePostInput) => {
  const result = await mutate(data);
  if (result) {
    console.log('Created:', result);
  }
};
```

---

### `usePatch<T, V>(url, options?)`

Hook for PATCH requests. Same API as `usePost`.

```typescript
const { mutate } = usePatch<Post, Partial<Post>>('/posts/1');

await mutate({ title: 'Updated Title' });
```

---

### `usePut<T, V>(url, options?)`

Hook for PUT requests. Same API as `usePost`.

```typescript
const { mutate } = usePut<Post, Post>('/posts/1');

await mutate({ id: 1, title: 'New Title', body: 'New Body' });
```

---

### `useDelete<T, V>(url, options?)`

Hook for DELETE requests. Same API as `usePost`.

```typescript
const { mutate } = useDelete<{ success: boolean }, void>('/posts/1');

await mutate();
```

---

## Multiple API Clients

Create separate clients for different APIs:

```typescript
// src/api.ts
import { createFetchClient, createFetchHooks } from 'react-fetch-client';

// Main API
const mainClient = createFetchClient({
  baseURL: 'https://api.example.com',
  headers: { Authorization: 'Bearer main-token' },
});

// Analytics API
const analyticsClient = createFetchClient({
  baseURL: 'https://analytics.example.com',
  headers: { 'X-API-Key': 'analytics-key' },
});

// Export hooks for each client
export const { useGet, usePost, usePatch } = createFetchHooks(mainClient);
export const { useGet: useAnalyticsGet, usePost: useAnalyticsPost } =
  createFetchHooks(analyticsClient);
```

```tsx
import { useGet, useAnalyticsPost } from './api';

function Dashboard() {
  const { data: user } = useGet('/user');
  const { mutate: trackEvent } = useAnalyticsPost('/events');

  useEffect(() => {
    trackEvent({ event: 'page_view', page: 'dashboard' });
  }, []);

  return <div>Welcome, {user?.name}</div>;
}
```

---

## Advanced Examples

### With Caching

```typescript
// Cache for 5 minutes
const { data } = useGet('/posts', {
  cache: true,
  cacheTTL: 5 * 60 * 1000,
});
```

### Pick a cache storage (memory / session / local / indexedDB)

```ts
import {
  createFetchClient,
  createFetchHooks,
  createMemoryCache,
  createSessionStorageCache,
  createLocalStorageCache,
  createIndexedDBCache,
} from 'react-fetch-client';

// Memory (fast, cleared on refresh)
const memClient = createFetchClient({ baseURL: '/api', cache: createMemoryCache() });

// Session storage (cleared when the tab closes)
const sessionClient = createFetchClient({
  baseURL: '/api',
  cache: createSessionStorageCache('myapp:'),
});

// Local storage (persists across refresh)
const localClient = createFetchClient({
  baseURL: '/api',
  cache: createLocalStorageCache('myapp:'),
});

// IndexedDB (best for larger caches; async)
const idbClient = createFetchClient({
  baseURL: '/api',
  cache: createIndexedDBCache({ dbName: 'myapp-cache', storeName: 'entries', prefix: 'myapp:' }),
});

export const { useGet: useMemGet } = createFetchHooks(memClient);
export const { useGet: useSessionGet } = createFetchHooks(sessionClient);
export const { useGet: useLocalGet } = createFetchHooks(localClient);
export const { useGet: useIdbGet } = createFetchHooks(idbClient);
```

### With Retry

```typescript
// Retry 3 times with exponential backoff
const { data, error } = useGet('/posts', {
  retry: 3,
  retryDelay: 1000, // 1s, 2s, 4s...
});
```

### Manual Fetch (Lazy)

```typescript
const { data, execute, loading } = useGet('/posts', {
  immediate: false, // Don't fetch on mount
});

// Fetch when needed
const handleClick = () => {
  execute();
};
```

### With Query Parameters

```typescript
const [userId, setUserId] = useState(1);

const { data } = useGet('/posts', {
  params: { userId },
  deps: [userId], // Refetch when userId changes
});
```

### Data Transformation

```typescript
interface ApiPost {
  id: number;
  title: string;
  body: string;
}

interface Post {
  id: number;
  title: string;
}

const { data } = useGet<Post[]>('/posts', {
  transform: (posts: unknown) => (posts as ApiPost[]).map(({ id, title }) => ({ id, title })),
});
```

### Binary responses (PDF, images, media)

Use `responseType: 'blob'` or `responseType: 'arraybuffer'` to receive binary data. Works with `useGet`, mutation hooks, and direct `client.get()` / `client.post()`.

```typescript
// PDF or image via useGet
const { data } = useGet<Blob>('/files/doc.pdf', { responseType: 'blob' });
// data is Blob | null — use with URL.createObjectURL(data) for <img src> or download

// ArrayBuffer (e.g. for decoding audio)
const { data } = useGet<ArrayBuffer>('/audio/track.mp3', { responseType: 'arraybuffer' });

// Direct client call
const res = await client.get<Blob>('/image.png', { responseType: 'blob' });
const blob = res.data;
```

Sending binary (e.g. file upload) is supported by passing a `Blob`, `File`, `FormData`, or `ArrayBuffer` as `data`; the client does not stringify it and does not override `Content-Type`.

```typescript
const { mutate } = usePost<{ id: string }>('/upload');
await mutate(new FormData()); // or mutate(blob) with headers set
```

### Error Handling

```typescript
import { isCanceledError } from 'react-fetch-client';

const { data, error } = useGet('/posts', {
  onError: (error) => {
    if (isCanceledError(error)) {
      // User-initiated cancel — ignore
      return;
    }
    if (error.response?.status === 401) {
      // Redirect to login
    } else {
      // Show error toast
    }
  },
});
```

### Request Cancellation

```typescript
const { loading, abort } = useGet('/slow-endpoint');

// Abort manually
<button onClick={() => abort()}>Cancel Request</button>

// Automatically aborted on component unmount
```

### Offline Queue

```typescript
import { createOfflineQueue } from 'react-fetch-client';

const queue = createOfflineQueue({
  maxRetries: 3,
  retryDelay: 5000,
});

// Queue a request when offline
queue.enqueue({
  url: 'https://api.example.com/sync',
  method: 'POST',
  data: { event: 'user_action' },
});

// Requests replay automatically when back online
```

### Request Batching

```typescript
import { createBatchedFetch } from 'react-fetch-client';

const batchFetch = createBatchedFetch({
  maxBatchSize: 10,
  batchInterval: 50,
});
```

---

## Utilities

The package exports utility functions for advanced use cases:

```typescript
import {
  // Error helpers
  isCanceledError, // Check if error is a user-initiated cancel

  // Cache utilities
  generateCacheKey,
  getCache,
  setCache,
  clearCache,
  clearCacheByPattern,
  isCacheValid,

  // Retry utilities
  isRetryableError,
  calculateRetryDelay,
  sleep,

  // Deduplication utilities
  deduplicateRequest,
  isPending,
  clearAllPendingRequests,
  getPendingRequestCount,

  // Offline utilities
  OfflineQueue,
  createOfflineQueue,
  getOfflineQueue,

  // Batch utilities
  RequestBatcher,
  createBatchedFetch,
  GraphQLBatcher,
  createGraphQLBatcher,
} from 'react-fetch-client';
```

---

## TypeScript

Full TypeScript support with generics:

```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

interface CreateUserInput {
  name: string;
  email: string;
}

// Typed response
const { data } = useGet<User>('/user/1');
// data is User | null

// Typed mutation
const { mutate } = usePost<User, CreateUserInput>('/users');
// mutate accepts CreateUserInput, returns User
```

---

## Testing

Unit tests use **Vitest**, **React Testing Library** (`renderHook`), **jsdom**, and **MSW** for API mocking.

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Pre-commit (Husky) runs **lint-staged** to format staged files with Prettier. Ensure code is formatted before pushing:

```bash
npm run format        # Format all (src)
npm run format:check  # Check without writing
```

See [`src/__tests__/TESTING.md`](src/__tests__/TESTING.md) for test layout, resolved improvements, and edge-case coverage.

### Code style: no ternary

Do not use the ternary operator (`condition ? a : b`). Use conditional variables (`if`/`else` + assign to a variable), early returns, or conditional rendering (`condition && <Component />` or two branches assigned to variables). See [.cursorrules](.cursorrules) for examples. The demo-app enforces this via ESLint rule `no-ternary`.

---

## License

MIT
