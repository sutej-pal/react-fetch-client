import React from 'react';
import { useSlowGet } from '../api';
import { Button } from './Button';
import { FeatureCard } from './Common';

interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

const AbortDemo: React.FC = () => {
  const { data, loading, error, refetch, abort } = useSlowGet<Post>(
    '/posts/1',
    { immediate: false }
  );

  return (
    <FeatureCard
      title="Abort & cancel"
      description="Stop an in-flight request. Cancel keeps the last result on screen; abort also clears all state."
      docs={`abort() or abort({ clear: true }) → stop request and clear data/error. \nabort({ clear: false }) → stop request only (keep existing data).`}
    >
      <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
        <div className="flex flex-wrap gap-3 mb-6">
          <Button variant="primary" size="sm" onClick={() => refetch()} disabled={loading}>
            {loading && 'Fetching…'}
            {!loading && 'Refetch'}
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

        <p className="text-muted text-xs mb-4">
          Each request is artificially delayed by 3s so you can try the buttons. Click{' '}
          <strong>Refetch</strong> to start a request, then within 3s click <strong>Cancel</strong>{' '}
          (to stop the request and set loading false, keeping existing data/error) or <strong>Abort</strong> (to stop the request and clear all state).
        </p>

        {loading && (
          <div className="py-6 rounded-xl bg-panel border border-edge flex items-center justify-center gap-2 text-muted">
            <span className="animate-pulse">Loading post…</span>
          </div>
        )}

        {error && (
          <div className="py-4 px-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
            {error.message}
          </div>
        )}

        {data && !loading && (
          <div className="p-4 rounded-xl bg-panel border border-edge">
            <div className="text-[0.65rem] font-bold uppercase text-primary tracking-wide mb-1">
              Post #{data.id}
            </div>
            <h4 className="text-fg font-bold mt-0 mb-2">{data.title}</h4>
            <p className="text-muted text-sm m-0">{data.body}</p>
          </div>
        )}

        {!data && !loading && !error && (
          <div className="py-8 rounded-xl border-2 border-dashed border-edge text-center text-muted text-sm">
            No data. Click Refetch to load.
          </div>
        )}
      </div>
    </FeatureCard>
  );
};

export default AbortDemo;
