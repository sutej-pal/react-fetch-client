import React, { useState } from 'react';
import {
  useMemoryCachedGet,
  useLocalStorageCachedGet,
  memoryCachedClient,
  localStorageCachedClient,
} from '../api';
import { Button } from './Button';
import { FeatureCard, DataItem, RawResponse } from './Common';

interface Post {
  id: number;
  title: string;
  body: string;
}

const CacheDemo: React.FC = () => {
  const [memoryId, setMemoryId] = useState(1);
  const [localId, setLocalId] = useState(1);

  const {
    data: memoryData,
    loading: memoryLoading,
    error: memoryError,
    responseTimeInMillis: memoryTime,
    refetch: refetchMemory,
  } = useMemoryCachedGet<Post>(`posts/${memoryId}`, {
    cache: true,
    cacheTTL: 60_000,
  });

  const {
    data: localData,
    loading: localLoading,
    error: localError,
    responseTimeInMillis: localTime,
    refetch: refetchLocal,
  } = useLocalStorageCachedGet<Post>(`posts/${localId}`, {
    cache: true,
    cacheTTL: 60_000,
  });

  const clearMemoryCache = () => {
    memoryCachedClient.cacheAdapter?.clear?.();
    refetchMemory();
  };

  const clearLocalCache = () => {
    localStorageCachedClient.cacheAdapter?.clear?.();
    refetchLocal();
  };

  let memoryContent: React.ReactNode;
  if (memoryData) {
    memoryContent = (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-panel border border-edge">
          <div className="text-fg font-bold line-clamp-1">{memoryData.title}</div>
          <div className="text-xs text-muted mt-1 line-clamp-2">{memoryData.body}</div>
        </div>
        <div className="space-y-0">
          <DataItem label="Post ID" value={memoryData.id} icon="🆔" />
          <DataItem label="Source" value="JSONPlaceholder" icon="🌐" />
        </div>
        <RawResponse data={memoryData} title="memory cache data" />
      </div>
    );
  } else {
    memoryContent = (
      <div className="flex flex-col items-center justify-center py-10 text-muted/60">
        <p className="text-sm italic">Fetch a post to see caching in action</p>
      </div>
    );
  }

  let localContent: React.ReactNode;
  if (localData) {
    localContent = (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-panel border border-edge">
          <div className="text-fg font-bold line-clamp-1">{localData.title}</div>
          <div className="text-xs text-muted mt-1 line-clamp-2">{localData.body}</div>
        </div>
        <div className="space-y-0">
          <DataItem label="Post ID" value={localData.id} icon="🆔" />
          <DataItem label="Source" value="JSONPlaceholder" icon="🌐" />
        </div>
        <RawResponse data={localData} title="localStorage cache data" />
      </div>
    );
  } else {
    localContent = (
      <div className="flex flex-col items-center justify-center py-10 text-muted/60">
        <p className="text-sm italic">Fetch a post to see persistent caching</p>
      </div>
    );
  }

  return (
    <FeatureCard
      title="Caching Strategies"
      description="Compare Memory (volatile) and LocalStorage (persistent) caching mechanisms."
      docs="createFetchClient({ cache: createMemoryCache() | createLocalStorageCache() }). Cache hits return extremely fast (0ms response time)."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Memory Cache */}
        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-primary font-bold m-0">Memory Cache</h4>
            <div className="flex gap-2 items-center">
              {memoryTime != null && (
                <span className="text-[0.65rem] bg-panel text-muted px-2 py-0.5 rounded font-semibold">
                  {memoryTime}ms
                </span>
              )}
              <span
                className={`text-[0.65rem] px-2 py-0.5 rounded font-semibold uppercase ${
                  (memoryTime === 0 && 'bg-emerald-500/20 text-emerald-500') ||
                  'bg-primary/20 text-primary'
                }`}
              >
                {memoryTime === 0 && 'Cached'}
                {memoryTime !== 0 && 'useGet'}
              </span>
            </div>
          </div>
          <p className="text-muted text-xs mb-4">
            Cleared on page refresh. Shared across todos with same client.
          </p>

          <div className="flex gap-2 mb-6">
            <input
              type="number"
              value={memoryId}
              onChange={(e) => setMemoryId(Number(e.target.value))}
              className="w-20 px-3 py-2 rounded-lg border border-edge bg-bg text-fg placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              min="1"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => refetchMemory()}
              disabled={memoryLoading}
            >
              Fetch
            </Button>
            <Button variant="outline" size="sm" onClick={clearMemoryCache}>
              Clear
            </Button>
          </div>

          {memoryError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {memoryError.message}
            </div>
          )}

          {memoryContent}
        </div>

        {/* LocalStorage Cache */}
        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-secondary font-bold m-0">LocalStorage Cache</h4>
            <div className="flex gap-2 items-center">
              {localTime != null && (
                <span className="text-[0.65rem] bg-panel text-muted px-2 py-0.5 rounded font-semibold">
                  {localTime}ms
                </span>
              )}
              <span
                className={`text-[0.65rem] px-2 py-0.5 rounded font-semibold uppercase ${
                  (localTime === 0 && 'bg-emerald-500/20 text-emerald-500') ||
                  'bg-secondary/20 text-secondary'
                }`}
              >
                {localTime === 0 && 'Cached'}
                {localTime !== 0 && 'useGet'}
              </span>
            </div>
          </div>
          <p className="text-muted text-xs mb-4">
            Persists across refreshes. Stored in browser storage.
          </p>

          <div className="flex gap-2 mb-6">
            <input
              type="number"
              value={localId}
              onChange={(e) => setLocalId(Number(e.target.value))}
              className="w-20 px-3 py-2 rounded-lg border border-edge bg-bg text-fg placeholder-muted focus:outline-none focus:ring-2 focus:ring-secondary text-sm"
              min="1"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => refetchLocal()}
              disabled={localLoading}
            >
              Fetch
            </Button>
            <Button variant="outline" size="sm" onClick={clearLocalCache}>
              Clear
            </Button>
          </div>

          {localError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {localError.message}
            </div>
          )}

          {localContent}
        </div>
      </div>
    </FeatureCard>
  );
};

export default CacheDemo;
