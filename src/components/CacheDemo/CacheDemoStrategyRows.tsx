import {
  indexedDbCachedClient,
  memoryCachedClient,
  localStorageCachedClient,
  sessionStorageCachedClient,
  useIndexedDbCachedGet,
  useLocalStorageCachedGet,
  useMemoryCachedGet,
  useSessionStorageCachedGet,
} from '../../api';
import { CacheStrategyCard, type CacheStrategyAccordionItemProps } from './CacheStrategyCard';
import type { CacheDemoPost } from './cacheDemoTypes';
import {
  INDEXED_DB_CACHE_CLIENT_EXAMPLE,
  LOCAL_STORAGE_CACHE_CLIENT_EXAMPLE,
  MEMORY_CACHE_CLIENT_EXAMPLE,
  SESSION_STORAGE_CACHE_CLIENT_EXAMPLE,
} from './cacheDemoStaticContent';
import { useCacheStrategySection } from './useCacheStrategySection';

export interface CacheStrategyRowProps {
  accordionItem?: CacheStrategyAccordionItemProps;
}

export function MemoryCacheStrategyRow({ accordionItem }: CacheStrategyRowProps = {}) {
  const section = useCacheStrategySection<CacheDemoPost>(useMemoryCachedGet, memoryCachedClient);

  return (
    <CacheStrategyCard
      title="Memory Cache"
      titleClassName="text-primary"
      description="Cleared on page refresh. Shared across fetches with the same client."
      codeExample={MEMORY_CACHE_CLIENT_EXAMPLE}
      emptyMessage="Fetch a post to see in-memory caching in action"
      responseTitle="memory cache data"
      buttonVariant="primary"
      focusRingClassName="focus:ring-primary"
      badgeFallbackClassName="bg-primary/20 text-primary"
      accordionItem={accordionItem}
      {...section}
    />
  );
}

export function SessionStorageCacheStrategyRow({ accordionItem }: CacheStrategyRowProps = {}) {
  const section = useCacheStrategySection<CacheDemoPost>(
    useSessionStorageCachedGet,
    sessionStorageCachedClient
  );

  return (
    <CacheStrategyCard
      title="SessionStorage Cache"
      titleClassName="text-accent"
      description="Persists through refreshes, then clears when the browser tab closes."
      codeExample={SESSION_STORAGE_CACHE_CLIENT_EXAMPLE}
      emptyMessage="Fetch a post to see tab-scoped caching"
      responseTitle="sessionStorage cache data"
      buttonVariant="secondary"
      focusRingClassName="focus:ring-accent"
      badgeFallbackClassName="bg-accent/20 text-accent"
      accordionItem={accordionItem}
      {...section}
    />
  );
}

export function LocalStorageCacheStrategyRow({ accordionItem }: CacheStrategyRowProps = {}) {
  const section = useCacheStrategySection<CacheDemoPost>(
    useLocalStorageCachedGet,
    localStorageCachedClient
  );

  return (
    <CacheStrategyCard
      title="LocalStorage Cache"
      titleClassName="text-secondary"
      description="Persists across refreshes and browser restarts until cleared."
      codeExample={LOCAL_STORAGE_CACHE_CLIENT_EXAMPLE}
      emptyMessage="Fetch a post to see persistent caching"
      responseTitle="localStorage cache data"
      buttonVariant="secondary"
      focusRingClassName="focus:ring-secondary"
      badgeFallbackClassName="bg-secondary/20 text-secondary"
      accordionItem={accordionItem}
      {...section}
    />
  );
}

export function IndexedDbCacheStrategyRow({ accordionItem }: CacheStrategyRowProps = {}) {
  const section = useCacheStrategySection<CacheDemoPost>(
    useIndexedDbCachedGet,
    indexedDbCachedClient
  );

  return (
    <CacheStrategyCard
      title="IndexedDB Cache"
      titleClassName="text-emerald-500"
      description="Async browser database storage suited for larger cache payloads."
      codeExample={INDEXED_DB_CACHE_CLIENT_EXAMPLE}
      emptyMessage="Fetch a post to see IndexedDB caching"
      responseTitle="IndexedDB cache data"
      buttonVariant="primary"
      focusRingClassName="focus:ring-emerald-500"
      badgeFallbackClassName="bg-emerald-500/20 text-emerald-500"
      accordionItem={accordionItem}
      {...section}
    />
  );
}
