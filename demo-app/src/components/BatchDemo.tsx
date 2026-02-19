import React, { useState } from "react";
import { batchedFetch } from "../api";
import { Button } from "./Button";
import { FeatureCard, RawResponse } from "./Common";

interface Post {
  id: number;
  title: string;
}

const BatchDemo: React.FC = () => {
  const [results, setResults] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState<number | null>(null);

  const fetchMultiple = async () => {
    const start = performance.now();
    setLoading(true);
    setResults([]);
    try {
      const promises: Promise<Post>[] = [1, 2, 3, 4, 5].map((id) =>
        batchedFetch.get<Post>(`/posts/${id}`),
      );
      const data = await Promise.all(promises);
      setTime(Math.round(performance.now() - start));
      setResults(data);
    } catch (err) {
      setTime(Math.round(performance.now() - start));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const status: "loading" | "success" | null = loading
    ? "loading"
    : results.length > 0
      ? "success"
      : null;

  return (
    <FeatureCard
      title="Request batching"
      description="Multiple concurrent GETs are grouped and executed via a single batcher to reduce round-trips."
      docs="createBatchedFetch(client.instance, { maxBatchSize, batchDelay }) → batchedFetch.get(url). Each get() returns Promise<T>; batch runs after delay or when full."
      status={status}
      responseTime={time ?? undefined}
    >
      <div className="flex flex-col gap-8 mb-6">
        <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 flex-1">
          <h4 className="text-primary font-bold mt-0 mb-3 flex items-center gap-2">
            <span>⚡</span> Batcher
          </h4>
          <p className="text-sm text-muted leading-relaxed">
            <code className="text-primary/80">RequestBatcher</code> collects
            requests within <code className="text-primary/80">batchDelay</code>{" "}
            (e.g. 100ms) and runs them together. Here, 5 parallel{" "}
            <code>get</code> calls are batched.
          </p>
          <div className="flex flex-col gap-4">
            <div className="mt-4 p-4 rounded-xl bg-code-bg border border-code-border font-mono text-xs text-primary">
              <div className="flex justify-between items-center mb-2">
                <span className="opacity-60">Config</span>
                <span className="bg-primary/20 px-2 py-0.5 rounded text-[0.65rem]">
                  Active
                </span>
              </div>
              <div>maxBatchSize: 5</div>
              <div>batchDelay: 100ms</div>
            </div>
            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={fetchMultiple}
                disabled={loading}
              >
                {loading ? "Running batch…" : "Run 5 parallel requests"}
              </Button>
            </div>
          </div>
        </div>
        <div className="flex-1 rounded-xl bg-card border border-edge p-6 min-h-[280px] flex flex-col">
          <h4 className="text-fg font-bold mt-0 mb-4 flex items-center justify-between">
            <span>Results</span>
            {results.length > 0 && (
              <span className="text-[0.65rem] text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                {results.length}/5
              </span>
            )}
          </h4>
          <div className="flex-1">
            {loading && (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-panel rounded-lg border border-edge"
                    aria-hidden
                  />
                ))}
              </div>
            )}
            {!loading && results.length > 0 && (
              <div className="space-y-2">
                {results.map((post, idx) => (
                  <div
                    key={post.id}
                    className="p-3 rounded-lg bg-panel border border-edge flex items-center gap-4 hover:bg-panel/80 transition-colors"
                  >
                    <div className="w-8 h-8 rounded bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
                      #{post.id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-fg truncate">
                        {post.title}
                      </div>
                    </div>
                    <span className="text-[0.65rem] text-muted bg-panel px-1.5 py-0.5 rounded">
                      Req {idx + 1}
                    </span>
                  </div>
                ))}
                <RawResponse data={results} title="raw batch result" />
              </div>
            )}
            {!loading && results.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center py-12 text-muted/50 border-2 border-dashed border-edge rounded-xl">
                <span className="text-4xl mb-3">⚙️</span>
                <p className="text-sm font-semibold uppercase tracking-wide">
                  No batch yet
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </FeatureCard>
  );
};

export default BatchDemo;
