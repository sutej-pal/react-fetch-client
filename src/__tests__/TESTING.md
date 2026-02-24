# Testing react-fetch-client

## Running tests

- **All tests:** `npm test` (runs `vitest run`)
- **Watch mode:** `npm run test:watch`
- **Coverage:** `npm run test:coverage`

Tests use **Vitest** with **jsdom** and **MSW** for API mocking.

## Test layout

| Area                     | Location                                    | Contents                                                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Factory & client         | `src/__tests__/factory.test.ts`             | createFetchClient: config, requests, interceptors, errors, URL building, timeout; createFetchHooks: useGet (loading/success/error, refetch, execute, abort, retry, cache, deps, transform, onSuccess/onError, params, empty body, unmount) |
| useGet                   | `src/__tests__/useGet.test.ts`              | Hook-level GET tests: success, loading, error, abort, cancel-on-unmount                                                                                                                                                                    |
| Edge cases               | `src/__tests__/edge-cases.test.ts`          | Invalid URLs, cache expiration during request, concurrent execute(), non-JSON responses, DELETE with no body                                                                                                                               |
| Batch                    | `src/__tests__/batch.test.ts`               | RequestBatcher, GraphQLBatcher                                                                                                                                                                                                             |
| Offline                  | `src/__tests__/offline.test.ts`             | OfflineQueue, offline/online transitions                                                                                                                                                                                                   |
| Utilities                | `src/__tests__/utils.test.ts`               | Cache (generateCacheKey, stable key order, set/get/clear/pattern), Retry (isRetryableError, calculateRetryDelay with jitterFn, sleep), Deduplication                                                                                       |
| Cache (isolated)         | `src/utils/__tests__/cache.test.ts`         | generateCacheKey, isCacheValid, setCache/getCache, clearCache, clearCacheByPattern                                                                                                                                                         |
| Retry (isolated)         | `src/utils/__tests__/retry.test.ts`         | isRetryableError, calculateRetryDelay (deterministic with jitterFn), sleep                                                                                                                                                                 |
| Deduplication (isolated) | `src/utils/__tests__/deduplication.test.ts` | generateRequestKey, isPending, get/set/remove/clear pending requests, deduplicateRequest                                                                                                                                                   |

## Resolved improvements

The following items were identified and fixed:

1. **Abort vs FetchError(ERR_CANCELED)** ✅  
   Added `isCanceledError()` helper. Hooks now treat `ERR_CANCELED` the same as native `AbortError` — error stays `null` after user-initiated cancel.

2. **Deterministic retry delay** ✅  
   `calculateRetryDelay` accepts an optional `jitterFn` parameter (default: `() => Math.random() * 1000`). Tests pass `() => 0` for exact results.

3. **Stable cache keys** ✅  
   `generateCacheKey` sorts object keys with `localeCompare` before `JSON.stringify`. `{ a: 1, b: 2 }` and `{ b: 2, a: 1 }` produce identical keys.

4. **React act() warnings** ✅  
   All hook tests use `waitFor()` from `@testing-library/react` to handle async state updates. This is the recommended pattern and avoids act() warnings.

## Remaining notes

- **Deduplication at hook level:** The hooks do not yet use `deduplicateRequest`. Two components calling `useGet('/same')` simultaneously fire two requests. The deduplication utility is tested in isolation. If hook-level dedup is added, corresponding tests should follow.
- **Concurrent execute():** Tested — rapid successive `execute()` calls abort the first; only the last response wins.
