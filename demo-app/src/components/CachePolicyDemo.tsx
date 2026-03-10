import React, { useMemo, useState } from 'react';
import type { CachePolicy, CacheAdapter } from 'react-fetch-client';
import { Button } from './Button';
import { DataItem, FeatureCard, RawResponse, FeatureStatus } from './Common';
import { advancedCacheClient, demoCacheAdapters, useAdvancedCacheGet } from '../api';

type PolicyChoice = 'client-default' | CachePolicy;
type StorageChoice = keyof typeof demoCacheAdapters;

interface Post {
  id: number;
  title: string;
  body: string;
}

interface User {
  id: number;
  name: string;
  username: string;
  email: string;
}

function prettyStorage(choice: StorageChoice): string {
  if (choice === 'indexeddb') return 'IndexedDB';
  if (choice === 'local') return 'localStorage';
  if (choice === 'session') return 'sessionStorage';
  return 'memory';
}

const CachePolicyDemo: React.FC = () => {
  const [resource, setResource] = useState<'posts' | 'users'>('posts');
  const [id, setId] = useState(1);
  const [policy, setPolicy] = useState<PolicyChoice>('client-default');
  const [ttlMs, setTtlMs] = useState<string>(''); // empty = client TTL resolution
  const [storage, setStorage] = useState<StorageChoice>('memory');

  const url = `${resource}/${id}`;

  const adapter: CacheAdapter = useMemo(() => demoCacheAdapters[storage], [storage]);

  let resolvedPolicy: CachePolicy | undefined = undefined;
  if (policy !== 'client-default') {
    resolvedPolicy = policy;
  }

  let resolvedTTL: number | undefined = undefined;
  if (ttlMs.trim() !== '') {
    resolvedTTL = Math.max(0, Number(ttlMs));
  }

  const { data, loading, error, responseTimeInMillis, refetch } = useAdvancedCacheGet<Post | User>(
    url,
    {
      cacheAdapter: adapter,
      cachePolicy: resolvedPolicy,
      cacheTTL: resolvedTTL,
    }
  );

  const isCachedHit = responseTimeInMillis === 0;
  let status: FeatureStatus = null;
  if (loading) {
    status = 'loading';
  } else if (error) {
    status = 'error';
  } else if (isCachedHit) {
    status = 'cache';
  } else if (data) {
    status = 'success';
  }

  const clearCache = async () => {
    await Promise.resolve(adapter.clear?.());
  };

  let resultContent: React.ReactNode;
  if (data) {
    let resourceBlock: React.ReactNode;
    if (resource === 'posts') {
      resourceBlock = (
        <div className="p-4 rounded-xl bg-panel border border-edge">
          <div className="text-fg font-bold">{(data as Post).title}</div>
          <div className="text-xs text-muted mt-1">{(data as Post).body}</div>
        </div>
      );
    } else {
      resourceBlock = (
        <div className="p-4 rounded-xl bg-panel border border-edge">
          <div className="text-fg font-bold">{(data as User).name}</div>
          <div className="text-xs text-muted mt-1">@{(data as User).username}</div>
          <div className="text-xs text-muted mt-1">{(data as User).email}</div>
        </div>
      );
    }
    resultContent = (
      <>
        {resourceBlock}
        <RawResponse data={data as object} title="raw response" />
      </>
    );
  } else {
    resultContent = (
      <div className="flex flex-col items-center justify-center py-10 text-muted/60">
        <p className="text-sm italic">Pick options and click Fetch</p>
      </div>
    );
  }

  return (
    <FeatureCard
      title="Cache policies, TTL & storage"
      description="Pick a cache policy (cache-first / network-first / network-only / no-cache), override TTL, and swap storage (memory / session / local / IndexedDB)."
      docs="Default is no-cache. If you pick “client default”, policies and TTL come from createFetchClient({ defaultCachePolicy, cachePolicies, defaultCacheTTL, cacheTTLs }). Storage can be chosen via create*Cache() adapters."
      status={status}
      responseTime={responseTimeInMillis ?? undefined}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-xl bg-card border border-edge p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs text-muted font-semibold">
              Resource (per-API policy demo)
              <select
                value={resource}
                onChange={(e) => setResource(e.target.value as 'posts' | 'users')}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="posts">posts/* (client policy: cache-first, TTL 2s)</option>
                <option value="users">users/* (client policy: network-first)</option>
              </select>
            </label>

            <label className="text-xs text-muted font-semibold">
              ID
              <input
                type="number"
                min={1}
                value={id}
                onChange={(e) => setId(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              />
            </label>

            <label className="text-xs text-muted font-semibold">
              Cache policy
              <select
                value={policy}
                onChange={(e) => setPolicy(e.target.value as PolicyChoice)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="client-default">client default (per-API rules)</option>
                <option value="no-cache">no-cache</option>
                <option value="cache-first">cache-first</option>
                <option value="network-first">network-first</option>
                <option value="network-only">network-only</option>
              </select>
            </label>

            <label className="text-xs text-muted font-semibold">
              TTL (ms)
              <input
                type="number"
                min={0}
                placeholder="(client default)"
                value={ttlMs}
                onChange={(e) => setTtlMs(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              />
              <div className="mt-1 text-[0.7rem] text-muted/80">
                Tip: with posts/* client TTL is 2000ms — fetch twice fast to see cache hit (0ms),
                wait 2s, fetch again to refetch.
              </div>
            </label>

            <label className="text-xs text-muted font-semibold sm:col-span-2">
              Storage backend
              <select
                value={storage}
                onChange={(e) => setStorage(e.target.value as StorageChoice)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="memory">memory (in-app)</option>
                <option value="session">sessionStorage (tab lifetime)</option>
                <option value="local">localStorage (persists)</option>
                <option value="indexeddb">IndexedDB (larger, async)</option>
              </select>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => refetch()} disabled={loading}>
              Fetch
            </Button>
            <Button variant="outline" size="sm" onClick={clearCache}>
              Clear {prettyStorage(storage)} cache
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => advancedCacheClient.cacheAdapter?.clear?.()}
              title="Clears the client-level adapter only (memory) — storage selection uses per-hook adapter override"
            >
              Clear client adapter
            </Button>
          </div>

          <div className="mt-6 space-y-0">
            <DataItem
              label="URL"
              value={<span className="font-mono text-xs">{url}</span>}
              icon="🔗"
            />
            <DataItem label="Policy" value={policy} icon="📦" />
            <DataItem label="Storage" value={prettyStorage(storage)} icon="🗄️" />
            <DataItem
              label="TTL"
              value={(ttlMs.trim() === '' && 'client default') || `${resolvedTTL}ms`}
              icon="⏱️"
            />
            <DataItem
              label="Result"
              value={(isCachedHit && 'cache hit (0ms)') || 'network'}
              icon="⚡"
            />
          </div>
        </div>

        <div className="rounded-xl bg-card border border-edge p-6">
          {error && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error.message}
            </div>
          )}

          {resultContent}
        </div>
      </div>
    </FeatureCard>
  );
};

export default CachePolicyDemo;
