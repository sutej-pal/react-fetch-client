export const CACHING_STRATEGIES_DESCRIPTION = (
  <div className="space-y-3">
    <div>
      <p className="m-0">
        Learn how cached data is stored, retrieved, and refreshed using different storage mechanisms
        such as Memory, Session Storage, Local Storage, and IndexedDB.
      </p>
    </div>

    <p className="m-0">
      A cached client extends a standard fetch client by storing GET request responses and serving
      them from a cache when appropriate, reducing network requests and improving performance.
    </p>

    <ol className="m-0 list-decimal space-y-2 pl-5">
      <li>
        Import <code>createFetchClient</code> and choose a cache implementation from{' '}
        <code>'react-fetch-client'</code>.
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <code>createMemoryCache</code> — Stores data in memory and clears it when the page
            reloads.
          </li>
          <li>
            <code>createSessionStorageCache</code> — Persists data for the current browser tab
            session.
          </li>
          <li>
            <code>createLocalStorageCache</code> — Retains data across page reloads and browser
            restarts.
          </li>
          <li>
            <code>createIndexedDBCache</code> — Provides asynchronous storage optimized for larger
            datasets.
          </li>
        </ul>
      </li>

      <li>
        Pass the selected cache implementation to the <code>cache</code> option when creating a
        fetch client, and optionally configure a default cache policy and TTL (Time To Live).
      </li>
    </ol>
  </div>
);

export const MEMORY_CACHE_CLIENT_EXAMPLE = `import { createFetchClient, createMemoryCache, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createMemoryCache(),
});

const { useGet } = createFetchHooks(client);

const { data, loading, error, responseTimeInMillis, refetch } = useGet<Post>(
  \`posts/\${postId}\`,
  { cache: true, cacheTTL: 60_000 },
);`;

export const SESSION_STORAGE_CACHE_CLIENT_EXAMPLE = `import { createFetchClient, createSessionStorageCache, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createSessionStorageCache('demo-cache:'),
});

const { useGet } = createFetchHooks(client);

const { data, loading, error, responseTimeInMillis, refetch } = useGet<Post>(
  \`posts/\${postId}\`,
  { cache: true, cacheTTL: 60_000 },
);`;

export const LOCAL_STORAGE_CACHE_CLIENT_EXAMPLE = `import { createFetchClient, createLocalStorageCache, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createLocalStorageCache('demo-cache:'),
});

const { useGet } = createFetchHooks(client);

const { data, loading, error, responseTimeInMillis, refetch } = useGet<Post>(
  \`posts/\${postId}\`,
  { cache: true, cacheTTL: 60_000 },
);`;

export const INDEXED_DB_CACHE_CLIENT_EXAMPLE = `import { createFetchClient, createIndexedDBCache, createFetchHooks } from 'react-fetch-client';

const client = createFetchClient({
  baseURL: 'https://jsonplaceholder.typicode.com',
  cache: createIndexedDBCache({
    dbName: 'demo-cache',
    storeName: 'entries',
    prefix: 'demo-cache:',
  }),
});

const { useGet } = createFetchHooks(client);

const { data, loading, error, responseTimeInMillis, refetch } = useGet<Post>(
  \`posts/\${postId}\`,
  { cache: true, cacheTTL: 60_000 },
);`;
