import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, CircleDashed } from 'lucide-react';
import type { FetchResponse } from 'react-fetch-client';
import { Button } from '../Button';
import { InputField } from '../InputField';
import { DataItem, RawResponse } from '../Common';
import { FetchMetrics } from '../FetchMetrics';
import type { FetchSource } from '../../utils/formatFetchTime';
import type { CacheDemoPost } from './cacheDemoTypes';

type ButtonVariant = React.ComponentProps<typeof Button>['variant'];

export interface CacheStrategyAccordionItemProps {
  headerId: string;
  panelId: string;
  isExpanded: boolean;
  onToggle: () => void;
}

export interface CacheStrategyCardProps {
  title: string;
  titleClassName: string;
  description: string;
  codeExample: string;
  emptyMessage: string;
  responseTitle: string;
  id: number;
  setId: React.Dispatch<React.SetStateAction<number>>;
  data?: CacheDemoPost | null;
  loading: boolean;
  error?: Error | null;
  /** When provided, cache vs network uses hook semantics (`response` null after a cache hit). */
  response?: FetchResponse<CacheDemoPost> | null;
  responseTimeInMillis?: number | null;
  refetch: () => void;
  clearCache: () => void | Promise<void>;
  buttonVariant: ButtonVariant;
  focusRingClassName: string;
  badgeFallbackClassName: string;
  /** When set, the card is wrapped in an accordion header + collapsible panel. */
  accordionItem?: CacheStrategyAccordionItemProps;
}

/** `useGet` clears `response` for adapter-served data and sets it after a real HTTP round-trip. */
function resolveIsFromCache(params: {
  loading: boolean;
  error: Error | null | undefined;
  data: CacheDemoPost | null | undefined;
  response: FetchResponse<CacheDemoPost> | null | undefined;
  responseTimeInMillis: number | null | undefined;
}): boolean | null {
  if (params.loading || params.error || params.data == null) {
    return null;
  }
  if (params.response !== undefined) {
    if (params.response == null) {
      return true;
    }
    return false;
  }
  if (params.responseTimeInMillis == null) {
    return null;
  }
  return params.responseTimeInMillis === 0;
}

function CacheStrategyCardInner({
  title,
  titleClassName,
  description,
  codeExample,
  emptyMessage,
  responseTitle,
  id,
  setId,
  data,
  loading,
  error,
  response,
  responseTimeInMillis,
  refetch,
  clearCache,
  buttonVariant,
  focusRingClassName,
  badgeFallbackClassName,
  accordionItem,
}: Readonly<CacheStrategyCardProps>) {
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
      await Promise.resolve(clearCache());
      setClearCacheState('success');
      clearCacheTimerRef.current = setTimeout(() => {
        setClearCacheState('idle');
        clearCacheTimerRef.current = null;
      }, 1000);
    } catch {
      setClearCacheState('idle');
    }
  }, [clearCache, clearCacheState]);

  const isFromCache = resolveIsFromCache({
    loading,
    error,
    data,
    response,
    responseTimeInMillis,
  });

  let fetchSource: FetchSource | null = null;
  if (!loading) {
    if (isFromCache === true) {
      fetchSource = 'cached';
    }
    if (isFromCache === false) {
      fetchSource = 'network';
    }
  }

  const metrics = (
    <FetchMetrics
      loading={loading}
      source={fetchSource}
      responseTimeInMillis={responseTimeInMillis}
      networkClassName={badgeFallbackClassName}
    />
  );

  let postSection: React.ReactNode;
  if (data) {
    postSection = (
      <div className="space-y-4">
        <div className="space-y-0">
          <DataItem label="Post ID" value={data.id} />
          <DataItem label="Title" value={data.title} />
          <DataItem label="Body" value={data.body} />
        </div>
        <RawResponse data={data} title={responseTitle} />
      </div>
    );
  } else {
    postSection = (
      <div className="flex flex-col items-center justify-center py-10 text-muted/60">
        <p className="text-sm italic">{emptyMessage}</p>
      </div>
    );
  }

  let clearCacheButtonClassName =
    'shrink-0 bg-transparent transition-colors duration-200 ease-in-out';
  if (clearCacheState === 'success') {
    clearCacheButtonClassName = `${clearCacheButtonClassName} border-emerald-500/60 bg-emerald-500 text-white hover:bg-emerald-600`;
  }

  const body = (
    <>
      <p className="text-muted text-xs mb-3">{description}</p>
      <pre className="custom-scrollbar mb-4 min-w-0 w-full max-w-full overflow-x-auto rounded border border-code-border bg-code-bg p-3 font-mono text-xs text-code-fg">
        <code className="block min-w-0 whitespace-pre-wrap break-words sm:whitespace-pre">
          {codeExample}
        </code>
      </pre>

      <div className="mb-6 flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="mr-0 shrink-0 text-xs font-semibold text-muted">POST ID:</span>
          <InputField
            type="number"
            value={id}
            onChange={(event) => setId(Number(event.target.value))}
            className="w-20 flex-1 sm:flex-none"
            ringColorClass={focusRingClassName}
            min={1}
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button
            variant={buttonVariant}
            size="sm"
            className="flex-1 sm:w-24 sm:shrink-0 sm:flex-none"
            onClick={() => refetch()}
            disabled={loading}
            aria-busy={loading}
          >
            {loading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
            Fetch
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={`${clearCacheButtonClassName} flex-1 sm:ml-auto sm:w-40 sm:shrink-0 sm:flex-none`}
            onClick={() => {
              void handleClearCache();
            }}
            disabled={clearCacheState === 'loading'}
          >
            {clearCacheState !== 'success' && <span>Clear Cache</span>}
            {clearCacheState === 'success' && <span>Cache Cleared</span>}
            {clearCacheState === 'loading' && (
              <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
            )}
            {clearCacheState === 'success' && <Check className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error.message}
        </div>
      )}

      {postSection}
    </>
  );

  if (accordionItem) {
    const { headerId, panelId, isExpanded, onToggle } = accordionItem;
    let chevronClass = 'h-5 w-5 shrink-0 text-muted transition-transform duration-200';
    if (isExpanded) {
      chevronClass = `${chevronClass} rotate-180`;
    }
    const sectionClass =
      'border-t border-edge grid overflow-hidden transition-all duration-300 ease-in-out opacity-100';
    let sectionGridRowsClass = 'grid-rows-[0fr] opacity-0';
    if (isExpanded) {
      sectionGridRowsClass = 'grid-rows-[1fr] opacity-100';
    }

    return (
      <div className="min-w-0 max-w-full bg-card">
        <h3 className="m-0">
          <button
            type="button"
            id={headerId}
            className="flex w-full min-w-0 flex-col items-stretch gap-2 px-4 py-3 text-left transition hover:bg-panel/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            aria-expanded={isExpanded}
            aria-controls={panelId}
            onClick={onToggle}
          >
            <span className={`min-w-0 text-sm font-bold sm:truncate ${titleClassName}`}>
              {title}
            </span>
            <div className="flex min-w-0 items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
              {metrics}
              <ChevronDown className={chevronClass} aria-hidden />
            </div>
          </button>
        </h3>
        <section
          id={panelId}
          aria-labelledby={headerId}
          aria-hidden={!isExpanded}
          className={`${sectionClass} ${sectionGridRowsClass}`}
        >
          <div className="min-h-0 min-w-0 overflow-hidden">
            <div className="min-w-0 p-4 sm:p-6">{body}</div>
          </div>
        </section>
      </div>
    );
  }

  return body;
}

export const CacheStrategyCard = memo(CacheStrategyCardInner);
