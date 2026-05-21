import { memo } from 'react';
import { CircleDashed } from 'lucide-react';
import type { FetchSource } from '../utils/formatFetchTime';

const BADGE = 'text-[0.65rem] px-2 py-0.5 rounded font-semibold uppercase';
const TIME_BADGE =
  'text-[0.65rem] bg-panel text-muted px-2 py-0.5 rounded font-semibold font-mono tabular-nums border border-edge';
const DEFAULT_NETWORK = 'bg-panel border border-edge text-muted text-primary';

function sourceBadgeClass(source: FetchSource, networkClassName?: string): string {
  if (source === 'cached') {
    return `${BADGE} bg-emerald-500/20 text-emerald-400`;
  }
  if (networkClassName) {
    return `${BADGE} ${networkClassName}`;
  }
  return `${BADGE} ${DEFAULT_NETWORK}`;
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

  if (!showSource && !showTime) {
    return null;
  }

  let wrapperClass = 'flex items-center gap-2 shrink-0';
  if (className) {
    wrapperClass = `${wrapperClass} ${className}`;
  }

  let sourceLabel = 'Network';
  if (source === 'cached') {
    sourceLabel = 'Cached';
  }

  return (
    <div className={wrapperClass}>
      {showSource && (
        <span className={sourceBadgeClass(source, networkClassName)}>{sourceLabel}</span>
      )}
      {showTime && (
        <span className={`${TIME_BADGE} inline-flex min-w-[2.75rem] items-center justify-center`}>
          {loading && <CircleDashed className="h-3 w-3 animate-spin" aria-label="Fetching" />}
          {!loading && responseTimeInMillis != null && `${responseTimeInMillis}ms`}
        </span>
      )}
    </div>
  );
}

export const FetchMetrics = memo(FetchMetricsInner);
