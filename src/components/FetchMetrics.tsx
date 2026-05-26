import { memo, type ReactNode } from 'react';
import { CircleDashed } from 'lucide-react';
import type { FetchSource } from '../utils/formatFetchTime';

const BADGE_BASE =
  'inline-flex h-[1.375rem] items-center justify-center rounded border border-edge px-2 text-[0.65rem] font-semibold leading-none';

const SOURCE_BADGE = `${BADGE_BASE} uppercase`;
const TIME_BADGE = `${BADGE_BASE} min-w-[2.75rem] bg-panel font-mono tabular-nums text-muted`;
const DEFAULT_NETWORK = 'bg-panel text-muted';

function sourceBadgeClass(source: FetchSource, networkClassName?: string): string {
  if (source === 'cached') {
    return `${SOURCE_BADGE} bg-emerald-500/20 text-emerald-400`;
  }
  if (networkClassName) {
    return `${SOURCE_BADGE} ${networkClassName}`;
  }
  return `${SOURCE_BADGE} ${DEFAULT_NETWORK}`;
}

interface FetchMetricsProps {
  loading?: boolean;
  source?: FetchSource | null;
  responseTimeInMillis?: number | null;
  /** Theme classes for the network badge (e.g. `bg-primary/20 text-primary`). */
  networkClassName?: string;
  className?: string;
}

function FetchMetricsInner({
  loading = false,
  source = null,
  responseTimeInMillis,
  networkClassName,
  className = '',
}: Readonly<FetchMetricsProps>) {
  const showSource = !loading && source != null;
  const showTime = loading || responseTimeInMillis != null;

  let wrapperClass = 'flex h-6 items-center gap-2 shrink-0';
  if (className) {
    wrapperClass = `${wrapperClass} ${className}`;
  }

  let sourceLabel = 'Network';
  if (source === 'cached') {
    sourceLabel = 'Cached';
  }

  let sourceBadgeVisibility = '';
  if (!showSource) {
    sourceBadgeVisibility = 'invisible';
  }

  let timeBadgeVisibility = '';
  if (!showTime) {
    timeBadgeVisibility = 'invisible';
  }

  let timeContent: ReactNode = '\u00a0';
  if (loading) {
    timeContent = <CircleDashed className="h-3 w-3 animate-spin" aria-hidden />;
  } else if (responseTimeInMillis != null) {
    timeContent = `${responseTimeInMillis}ms`;
  }

  return (
    <div className={wrapperClass} aria-live="polite">
      <span
        className={`${sourceBadgeClass(source ?? 'network', networkClassName)} ${sourceBadgeVisibility}`}
        aria-hidden={!showSource}
      >
        {sourceLabel}
      </span>
      <span className={`${TIME_BADGE} ${timeBadgeVisibility}`} aria-hidden={!showTime}>
        {timeContent}
      </span>
    </div>
  );
}

export const FetchMetrics = memo(FetchMetricsInner);
