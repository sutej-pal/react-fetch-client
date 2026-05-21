import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CircleDashed } from 'lucide-react';
import { CachePolicy, type CacheAdapter } from 'react-fetch-client';
import { Button } from './Button';
import { InputField } from './InputField';
import { DataItem, FeatureCard, RawResponse } from './Common';
import { advancedCacheClient, demoCacheAdapters, useAdvancedCacheGet } from '../api';
import { cn } from '../utils';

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

type ClearCacheButtonProps = {
  idleLabel: string;
  onClear: () => void | Promise<void>;
  title?: string;
  className?: string;
};

function ClearCacheButton({
  idleLabel,
  onClear,
  title,
  className = 'shrink-0 bg-transparent transition-colors duration-200 ease-in-out',
}: Readonly<ClearCacheButtonProps>) {
  const [clearCacheState, setClearCacheState] = useState<'idle' | 'loading' | 'success'>('idle');
  const clearCacheTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearCacheTimerRef.current) {
        clearTimeout(clearCacheTimerRef.current);
      }
    };
  }, []);

  const handleClearCache = useCallback(async () => {
    if (clearCacheState === 'loading') {
      return;
    }
    if (clearCacheTimerRef.current) {
      clearTimeout(clearCacheTimerRef.current);
      clearCacheTimerRef.current = null;
    }

    setClearCacheState('loading');
    try {
      await Promise.resolve(onClear());
      setClearCacheState('success');
      clearCacheTimerRef.current = setTimeout(() => {
        setClearCacheState('idle');
        clearCacheTimerRef.current = null;
      }, 1000);
    } catch {
      setClearCacheState('idle');
    }
  }, [clearCacheState, onClear]);

  let buttonClassName = cn(className);
  if (clearCacheState === 'success') {
    buttonClassName = cn(
      buttonClassName,
      'border-emerald-500/60 bg-emerald-500 text-white hover:bg-emerald-600'
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className={buttonClassName}
      onClick={() => {
        void handleClearCache();
      }}
      disabled={clearCacheState === 'loading'}
      title={title}
    >
      {clearCacheState !== 'success' && <span>{idleLabel}</span>}
      {clearCacheState === 'success' && <span>Cache Cleared</span>}
      {clearCacheState === 'loading' && (
        <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
      )}
      {clearCacheState === 'success' && <Check className="h-4 w-4 shrink-0" aria-hidden />}
    </Button>
  );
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

  const clearStorageCache = useCallback(async () => {
    await Promise.resolve(adapter.clear?.());
  }, [adapter]);

  const clearClientAdapter = useCallback(async () => {
    await Promise.resolve(advancedCacheClient.cacheAdapter?.clear?.());
  }, []);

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
      description={
        <div className="text-sm text-muted">
          The default cache policy is <code>no-cache</code>. If you pick{' '}
          <strong>client default</strong>, policies and TTLs are determined by the options passed to{' '}
          <code>createFetchClient</code>:
          <pre className="custom-scrollbar mt-2 min-w-0 w-full max-w-full overflow-x-auto rounded border border-code-border bg-code-bg p-3 font-mono text-sm text-code-fg sm:max-w-2xl">
            <code>
              {`createFetchClient({
                defaultCachePolicy,
                cachePolicies,
                defaultCacheTTL,
                cacheTTLs,
              })`}
            </code>
          </pre>
          <div className="text-sm text-muted mt-1">
            Storage can be chosen via <code>create*Cache()</code> adapters.
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-8">
        <div className="rounded-xl bg-card border border-edge p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs text-muted font-semibold">
              <span>Resource (per-API policy demo)</span>
              <select
                id="cache-policy-demo-resource"
                name="cachePolicyDemoResource"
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
              <InputField
                type="number"
                min={1}
                value={id}
                onChange={(e) => setId(Number(e.target.value))}
                className="mt-1 w-full"
              />
            </label>

            <label className="text-xs text-muted font-semibold">
              <span>Cache policy</span>
              <select
                id="cache-policy-demo-policy"
                name="cachePolicyDemoPolicy"
                value={policy}
                onChange={(e) => setPolicy(e.target.value as PolicyChoice)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-edge bg-bg text-fg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="client-default">client default (per-API rules)</option>
                <option value={CachePolicy.NoCache}>no-cache</option>
                <option value={CachePolicy.CacheFirst}>cache-first</option>
                <option value={CachePolicy.NetworkFirst}>network-first</option>
                <option value={CachePolicy.NetworkOnly}>network-only</option>
              </select>
            </label>

            <label className="text-xs text-muted font-semibold">
              TTL (ms)
              <InputField
                type="number"
                min={0}
                placeholder="(client default)"
                value={ttlMs}
                onChange={(e) => setTtlMs(e.target.value)}
                className="mt-1 w-full"
              />
              <div className="mt-1 text-[0.7rem] text-muted/80">
                Tip: with posts/* client TTL is 2000ms — fetch twice fast to see cache hit (0ms),
                wait 2s, fetch again to refetch.
              </div>
            </label>

            <label className="text-xs text-muted font-semibold sm:col-span-2">
              <span>Storage backend</span>
              <select
                id="cache-policy-demo-storage"
                name="cachePolicyDemoStorage"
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
            <Button
              variant="primary"
              size="sm"
              onClick={() => refetch()}
              disabled={loading}
              className="min-w-24"
              aria-busy={loading}
            >
              {loading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
              Fetch
            </Button>
            <ClearCacheButton
              idleLabel={`Clear ${prettyStorage(storage)} cache`}
              onClear={clearStorageCache}
            />
            <ClearCacheButton
              idleLabel="Clear client adapter"
              onClear={clearClientAdapter}
              title="Clears the client-level adapter only (memory) — storage selection uses per-hook adapter override"
            />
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
