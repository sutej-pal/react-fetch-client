export const CACHING_STRATEGIES_DESCRIPTION = (
  <div className="space-y-3">
    <p className="m-0">
      Compare memory, session, local, and IndexedDB cache mechanisms.
    </p>
    <p className="m-0">
      A cached client is a normal fetch client whose GET responses can be stored and replayed by a
      cache adapter.
    </p>
    <ol className="m-0 list-decimal space-y-2 pl-5">
      <li>
        Import createFetchClient and one cache factory from {"'react-fetch-client'"}.
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>createMemoryCache (RAM, cleared on reload)</li>
          <li>createSessionStorageCache (per tab)</li>
          <li>createLocalStorageCache (survives browser restarts)</li>
          <li>createIndexedDBCache (async, good for larger payloads)</li>
        </ul>
      </li>
      <li>
        Pass that adapter as the cache option when you call createFetchClient, together with baseURL
        and any default cache policy or TTL you want.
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
