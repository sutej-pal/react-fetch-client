import { useCallback, useState } from 'react';
import type { UseGetReturn } from 'react-fetch-client';

type CacheAdapterClient = {
  cacheAdapter?: { clear?: () => void | Promise<void> };
};

type CachedGetOptions = { cache: boolean; cacheTTL: number };

type UseCachedGet<T> = (url: string, options: CachedGetOptions) => UseGetReturn<T>;

/**
 * Shared post id, fetch state, and clear behavior for one cached demo client.
 */
export function useCacheStrategySection<T>(
  useCachedGet: UseCachedGet<T>,
  client: CacheAdapterClient
) {
  const [id, setId] = useState(1);
  const { data, loading, error, response, responseTimeInMillis, refetch } = useCachedGet(
    `posts/${id}`,
    {
      cache: true,
      cacheTTL: 60_000,
    }
  );

  const clearCache = useCallback(async () => {
    const clearFn = client.cacheAdapter?.clear;
    if (!clearFn) {
      return;
    }
    await Promise.resolve(clearFn());
  }, [client]);

  return {
    id,
    setId,
    data,
    loading,
    error,
    response,
    responseTimeInMillis,
    refetch,
    clearCache,
  };
}
