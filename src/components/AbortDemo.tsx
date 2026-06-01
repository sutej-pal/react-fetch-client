import type { FC } from 'react';
import { CircleDashed } from 'lucide-react';
import { useSlowGet } from '../api';
import { Button } from './Button';
import { FeatureCard } from './Common';
import { cn } from '../utils';

interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

const RESULT_SHELL = 'flex h-44 flex-col overflow-hidden rounded-xl';

const PANEL_BODY = 'flex h-full flex-col';
const PLACEHOLDER_PANEL = `${PANEL_BODY} items-center justify-center rounded-xl border-2 border-edge bg-panel/30 px-4 text-center text-sm text-muted`;
const SCROLL_PANEL = `${PANEL_BODY} overflow-y-auto rounded-xl`;

type AbortResultPanelProps = {
  loading: boolean;
  error: Error | null;
  data: Post | null | undefined;
};

function AbortResultPanel({ loading, error, data }: Readonly<AbortResultPanelProps>) {
  if (loading) {
    return (
      <div className={cn(PLACEHOLDER_PANEL, 'border-dashed')}>
        <span className="animate-pulse">Loading post…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`${SCROLL_PANEL} border border-red-500/30 bg-red-500/10 px-4 py-4 text-sm text-red-500`}
        role="alert"
      >
        {error.message}
      </div>
    );
  }

  if (data) {
    return (
      <div className={`${SCROLL_PANEL} bg-panel p-4`}>
        <div className="text-[0.65rem] font-bold uppercase tracking-wide text-primary mb-1">
          Post #{data.id}
        </div>
        <h4 className="mt-0 mb-2 font-bold text-fg">{data.title}</h4>
        <p className="m-0 text-sm text-muted">{data.body}</p>
      </div>
    );
  }

  return <div className={PLACEHOLDER_PANEL}>No data. Click Fetch to load.</div>;
}

const AbortDemo: FC = () => {
  const { data, loading, error, refetch, abort } = useSlowGet<Post>('/posts/1', {
    immediate: false,
  });

  return (
    <FeatureCard
      title="Abort & cancel"
      description={
        <>
          Stop an in-flight request.
          <div className='mt-2'>
            Use <code>abort()</code> to stop request and clear data/error.
            <br />
            Use <code>{'abort({ clear: false })'}</code> to stop request only (keep existing data).
            <br />
            Use <code>{'abort({ clear: true })'}</code> to stop request and clear all state.
          </div>
        </>
      }
    >
      <div className="flex flex-col rounded-xl border border-edge bg-card p-6">
        <div className="mb-6 flex flex-wrap gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={refetch}
            disabled={loading}
            className="w-32"
            aria-busy={loading}
          >
            {loading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
            Fetch
          </Button>
          <Button
            variant="outlineWarning"
            size="sm"
            onClick={() => abort({ clear: false })}
            disabled={!loading}
            title="Stop request, keep current data"
          >
            Cancel (keep data)
          </Button>
          <Button
            variant="outlineDanger"
            size="sm"
            onClick={() => abort()}
            disabled={!loading}
            title="Stop request and clear all state"
          >
            Abort (clear all)
          </Button>
        </div>

        <p className="mb-4 text-xs text-muted">
          Each request is delayed 3 seconds so you can try the buttons. <br />Click <strong>Fetch</strong>, then
          within 3 seconds use <strong>Cancel</strong> (stop, keep data/error) or <strong>Abort</strong>{' '}
          (stop and clear all state).
        </p>

        <div className={RESULT_SHELL} aria-live="polite" aria-busy={loading}>
          <AbortResultPanel loading={loading} error={error} data={data} />
        </div>
      </div>
    </FeatureCard>
  );
};

export default AbortDemo;
