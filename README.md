# react-axios-client

Lightweight React hooks for data fetching with the native **fetch** API. Simple factory-based API with TypeScript support, caching, retry, and request cancellation.

## Features

- **Simple Factory API** - Create clients and hooks without Context/Providers
- **Multiple Clients** - Support multiple API endpoints with separate configurations
- **TypeScript First** - Full type safety and IntelliSense support
- **Response Time Tracking** - Built-in `responseTimeInMillis` for performance monitoring
- **Caching** - Optional request caching with configurable TTL
- **Retry Logic** - Automatic retry with exponential backoff for failed requests
- **Request Cancellation** - Cancel in-flight requests on unmount or manually
- **Lightweight** - Minimal bundle size with no unnecessary dependencies

## Installation

```bash
npm install react-axios-client
```

```bash
yarn add react-axios-client
```

```bash
pnpm add react-axios-client
```

## Quick Start

### 1. Create a client and hooks (one-time setup)

```typescript
// src/api.ts
import { createFetchClient, createFetchHooks } from 'react-axios-client';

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
  const { data, loading, error, refetch, responseTimeInMillis } = useGet('/posts');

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
  baseURL: 'https://api.example.com',  // Required
  timeout: 30000,                       // Default: 30000ms
  headers: { Authorization: 'Bearer token' },
  onRequest: (config) => config,        // Request interceptor
  onResponse: (response) => response,   // Response interceptor
  onError: (error) => console.error(error),
});
```

#### Config Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `baseURL` | `string` | - | Base URL for all requests (required) |
| `timeout` | `number` | `30000` | Request timeout in milliseconds |
| `headers` | `Record<string, string>` | - | Default headers for all requests |
| `onRequest` | `(config) => config` | - | Request interceptor |
| `onResponse` | `(response) => response` | - | Response interceptor |
| `onError` | `(error) => void` | - | Global error handler |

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
  data,                  // Response data (T | null)
  loading,               // Loading state (boolean)
  error,                 // Error object (FetchError | null)
  response,              // Full fetch response
  responseTimeInMillis,  // Request duration in ms
  refetch,               // Re-fetch data
  execute,               // Execute with custom config
  cancel,                // Cancel the request
  reset,                 // Reset state
} = useGet<Post[]>('/posts', {
  immediate: true,       // Auto-fetch on mount (default: true)
  params: { userId: 1 }, // Query parameters
  cache: false,          // Enable caching (default: false)
  cacheTTL: 300000,      // Cache TTL in ms (default: 5 minutes)
  cacheKey: 'my-key',    // Custom cache key
  retry: 0,              // Retry attempts (default: 0)
  retryDelay: 1000,      // Retry delay in ms (default: 1000)
  deps: [],              // Dependencies to trigger refetch
  transform: (data) => data,  // Transform response data
  onSuccess: (data, response) => {},
  onError: (error) => {},
});
```

#### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `immediate` | `boolean` | `true` | Fetch immediately on mount |
| `params` | `Record<string, unknown>` | - | Query parameters |
| `cache` | `boolean` | `false` | Enable response caching |
| `cacheTTL` | `number` | `300000` | Cache time-to-live (5 min) |
| `cacheKey` | `string` | - | Custom cache key |
| `retry` | `number` | `0` | Number of retry attempts |
| `retryDelay` | `number` | `1000` | Base retry delay in ms |
| `deps` | `unknown[]` | `[]` | Dependencies to trigger refetch |
| `transform` | `(data) => T` | - | Transform response data |
| `onSuccess` | `(data, response) => void` | - | Success callback |
| `onError` | `(error) => void` | - | Error callback |

---

### `usePost<T, V>(url, options?)`

Hook for POST requests. Returns a `mutate` function.

```typescript
const {
  data,
  loading,
  error,
  responseTimeInMillis,
  mutate,   // (variables: V) => Promise<T | null>
  reset,
} = usePost<Post, CreatePostInput>('/posts', {
  onMutate: (variables) => {},  // Called before request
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
import { createFetchClient, createFetchHooks } from 'react-axios-client';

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
export const { 
  useGet: useAnalyticsGet,
  usePost: useAnalyticsPost,
} = createFetchHooks(analyticsClient);
```

```tsx
// Usage in components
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
  transform: (posts: unknown) => 
    (posts as ApiPost[]).map(({ id, title }) => ({ id, title })),
});
```

### Error Handling

```typescript
const { data, error } = useGet('/posts', {
  onError: (error) => {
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
const { loading, cancel } = useGet('/slow-endpoint');

// Cancel manually
<button onClick={() => cancel()}>Cancel Request</button>

// Automatically cancelled on unmount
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

## Utilities

The package also exports utility functions:

```typescript
import {
  // Cache utilities
  generateCacheKey,
  getCache,
  setCache,
  clearCache,
  clearCacheByPattern,
  
  // Retry utilities
  isRetryableError,
  calculateRetryDelay,
  sleep,
  
  // Deduplication utilities
  deduplicateRequest,
  isPending,
  clearAllPendingRequests,
} from 'react-axios-client';
```

---

## License

MIT
