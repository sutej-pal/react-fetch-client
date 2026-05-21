import React, { useMemo, useState } from 'react';
import { CircleDashed } from 'lucide-react';
import {
  BATCH_DEMO_DEFAULTS,
  createBatchDemoBatchedFetch,
} from '../api';
import { Button } from './Button';
import { FeatureCard, RawResponse } from './Common';
import { InputField } from './InputField';

interface Post {
  id: number;
  title: string;
}

const INITIAL_POST_IDS = [1, 2, 3, 4, 5, 6, 7, 8];

function countBatchHttpCalls(requestCount: number, maxBatchSize: number): number {
  if (requestCount <= 0) return 0;
  return Math.ceil(requestCount / Math.max(1, maxBatchSize));
}

function buildDemoSource(
  postIds: number[],
  maxBatchSize: number,
  batchDelay: number,
  deduplicate: boolean
): string {
  const idsLiteral = postIds.join(', ');
  return `// Terminal 1: npm run batch-server
// Terminal 2: npm run dev

const batchedFetch = createBatchedFetch(client.instance, {
  maxBatchSize: ${maxBatchSize},
  batchDelay: ${batchDelay},
  deduplicate: ${deduplicate},
  batchEndpoint: '/batch',
});

const { results, durationMs } = await batchedFetch.all<Post>(
  [${idsLiteral}].map((id) => ({ method: 'GET', url: \`/posts/\${id}\` }))
);`;
}

const BatchDemo: React.FC = () => {
  const [postIds, setPostIds] = useState<number[]>(INITIAL_POST_IDS);
  const [maxBatchSize, setMaxBatchSize] = useState<number>(BATCH_DEMO_DEFAULTS.maxBatchSize);
  const [batchDelay, setBatchDelay] = useState<number>(BATCH_DEMO_DEFAULTS.batchDelay);
  const [deduplicate, setDeduplicate] = useState<boolean>(BATCH_DEMO_DEFAULTS.deduplicate);
  const [results, setResults] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const batchedFetch = useMemo(
    () => createBatchDemoBatchedFetch({ maxBatchSize, batchDelay, deduplicate }),
    [maxBatchSize, batchDelay, deduplicate]
  );

  const expectedBatchPosts = countBatchHttpCalls(postIds.length, maxBatchSize);
  const demoSource = useMemo(
    () => buildDemoSource(postIds, maxBatchSize, batchDelay, deduplicate),
    [postIds, maxBatchSize, batchDelay, deduplicate]
  );

  const updatePostId = (index: number, value: number) => {
    setPostIds((prev) =>
      prev.map((id, i) => {
        if (i === index) return value;
        return id;
      })
    );
  };

  const addRequest = () => {
    setPostIds((prev) => {
      let nextId = 1;
      if (prev.length > 0) {
        nextId = Math.max(...prev) + 1;
      }
      return [...prev, nextId];
    });
  };

  const removeRequest = (index: number) => {
    setPostIds((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const fetchMultiple = async () => {
    if (postIds.length === 0) return;

    setLoading(true);
    setResults([]);
    setError(null);
    try {
      const configs = postIds.map((id) => ({
        method: 'GET' as const,
        url: `/posts/${id}`,
      }));
      const { results: settled } = await batchedFetch.all<Post>(configs);
      const posts = settled
        .filter((r): r is PromiseFulfilledResult<Post> => r.status === 'fulfilled')
        .map((r) => r.value);
      const failures = settled.filter((r) => r.status === 'rejected');

      setResults(posts);
      if (failures.length > 0) {
        const first = failures[0];
        let reason = 'One or more batched requests failed';
        if (first.status === 'rejected' && first.reason instanceof Error) {
          reason = first.reason.message;
        }
        if (failures.length === settled.length) {
          setError(reason);
        } else {
          setError(`${failures.length} of ${settled.length} requests failed: ${reason}`);
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Batch request failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const batchButtonLabel = `Run batch (${postIds.length} → ${expectedBatchPosts} POST /batch)`;

  return (
    <FeatureCard
      title="Request batching"
      description="Uses a local batch server (POST /batch). Adjust requests and batch settings below, then run. Start npm run batch-server before testing."
      docs="batchedFetch.all + batchEndpoint: '/batch'. Vite proxies /api → localhost:3100."
    >
      <div className="flex flex-col gap-8 mb-6">
        <pre className="custom-scrollbar min-w-0 w-full max-w-full overflow-x-auto rounded border border-code-border bg-code-bg p-3 font-mono text-xs text-code-fg">
          <code className="block min-w-0 whitespace-pre">{demoSource}</code>
        </pre>

        <div className="p-6 rounded-md bg-primary/5 border border-primary/10 flex-1">
          <h4 className="text-primary font-bold mt-0 mb-3 flex items-center gap-2">
            <span>⚡</span> Batcher
          </h4>
          <p className="text-sm text-muted leading-relaxed mb-4">
            <code className="text-primary/80">RequestBatcher</code> sends up to{' '}
            <code className="text-primary/80">maxBatchSize</code> sub-requests per{' '}
            <code className="text-primary/80">POST /batch</code>, then waits{' '}
            <code className="text-primary/80">batchDelay</code> before the next HTTP call.
          </p>

          <div className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-muted font-medium">maxBatchSize</span>
                <InputField
                  type="number"
                  min={1}
                  max={20}
                  value={maxBatchSize}
                  disabled={loading}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) setMaxBatchSize(Math.max(1, n));
                  }}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-muted font-medium">batchDelay (ms)</span>
                <InputField
                  type="number"
                  min={0}
                  max={10_000}
                  step={50}
                  value={batchDelay}
                  disabled={loading}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) setBatchDelay(Math.max(0, n));
                  }}
                />
              </label>
              <label className="flex items-end gap-2 text-sm cursor-pointer pb-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-edge accent-primary"
                  checked={deduplicate}
                  disabled={loading}
                  onChange={(e) => setDeduplicate(e.target.checked)}
                />
                <span className="text-muted font-medium">deduplicate</span>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-medium text-fg">
                  Requests ({postIds.length})
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={addRequest}
                >
                  + Add request
                </Button>
              </div>
              <ul className="space-y-2">
                {postIds.map((id, index) => (
                  <li
                    key={`${index}-${id}`}
                    className="flex items-center gap-2 rounded-lg border border-edge bg-code-bg/50 p-2"
                  >
                    <span className="text-xs text-muted w-8 shrink-0">#{index + 1}</span>
                    <span className="text-xs text-muted shrink-0">GET</span>
                    <span className="text-xs font-mono text-primary shrink-0">/posts/</span>
                    <InputField
                      type="number"
                      min={1}
                      max={20}
                      mono
                      className="flex-1 min-w-0"
                      value={id}
                      disabled={loading}
                      aria-label={`Post id for request ${index + 1}`}
                      onChange={(e) => {
                        const n = Number.parseInt(e.target.value, 10);
                        if (!Number.isNaN(n)) updatePostId(index, Math.min(20, Math.max(1, n)));
                      }}
                    />
                    <Button
                      type="button"
                      variant="outlineDanger"
                      size="sm"
                      disabled={loading || postIds.length <= 1}
                      onClick={() => removeRequest(index)}
                      aria-label={`Remove request ${index + 1}`}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                size="md"
                onClick={fetchMultiple}
                disabled={loading || postIds.length === 0}
                aria-busy={loading}
              >
                {loading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
                {batchButtonLabel}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 rounded-xl bg-card border border-edge p-6 min-h-[280px] flex flex-col">
          <h4 className="text-fg font-bold mt-0 mb-4 flex items-center justify-between gap-2">
            <span>Results</span>
            <div className="flex items-center gap-2">
              <span className="text-[0.65rem] font-mono text-primary">
                {expectedBatchPosts} × POST /batch
              </span>
              {results.length > 0 && (
                <span className="text-[0.65rem] text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                  {results.length}/{postIds.length}
                </span>
              )}
            </div>
          </h4>
          {error && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}
          <div className="flex-1">
            {loading && (
              <div className="space-y-3 animate-pulse">
                {postIds.map((id, index) => (
                  <div
                    key={`${index}-${id}`}
                    className="h-12 bg-panel rounded-lg border border-edge"
                    aria-hidden
                  />
                ))}
              </div>
            )}
            {!loading && results.length > 0 && (
              <div className="space-y-2">
                {results.map((post) => (
                  <div
                    key={post.id}
                    className="p-3 rounded-lg bg-panel border border-edge flex items-center gap-4 hover:bg-panel/80 transition-colors"
                  >
                    <div className="w-8 h-8 rounded bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
                      #{post.id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-fg truncate">{post.title}</div>
                    </div>
                  </div>
                ))}
                <RawResponse data={results} title={`app result (${results.length} posts)`} />
              </div>
            )}
            {!loading && results.length === 0 && !error && (
              <div className="h-full flex flex-col items-center justify-center py-12 text-muted/50 border-2 border-dashed border-edge rounded-xl">
                <span className="text-4xl mb-3">⚙️</span>
                <p className="text-sm font-semibold uppercase tracking-wide">No batch yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </FeatureCard>
  );
};

export default BatchDemo;
