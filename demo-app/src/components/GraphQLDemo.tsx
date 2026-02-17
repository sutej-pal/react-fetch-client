import React, { useState } from 'react';
import { createGraphQLBatcher } from 'react-axios-client';
import type { FetchClientInstance, FetchRequestConfig, FetchResponse } from 'react-axios-client';
import { FeatureCard, RawResponse } from './Common';

interface GraphQLQuery {
  query: string;
  operationName?: string;
}

interface GraphQLMockResult {
  result: string;
}

function createMockGraphQLClient(): FetchClientInstance {
  return {
    defaults: {
      baseURL: 'https://api.example.com',
      timeout: 30000,
      headers: {},
    },
    request: async <T,>(config: FetchRequestConfig): Promise<FetchResponse<T>> => {
      await new Promise((r) => setTimeout(r, 600));
      const queries = (config.data as GraphQLQuery[]) ?? [];
      const data = queries.map((q, i) => ({
        data: {
          result: `Result for "${q.operationName ?? 'Unnamed'}" (${i + 1})`,
        },
      })) as T;
      return {
        data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    },
  };
}

const mockClient = createMockGraphQLClient();
const gqlBatcher = createGraphQLBatcher(mockClient, {
  endpoint: '/graphql',
  batchDelay: 200,
});

interface ResultRow {
  name: string;
  msg: string;
}

const GraphQLDemo: React.FC = () => {
  const [results, setResults] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState<number | null>(null);

  const runBatch = async () => {
    const start = performance.now();
    setLoading(true);
    setResults([]);
    try {
      const queries = [
        { op: 'GetUser', q: '{ user }' },
        { op: 'GetPosts', q: '{ posts }' },
        { op: 'GetProfile', q: '{ profile }' },
      ];
      const promises = queries.map(({ q, op }) =>
        gqlBatcher.query<GraphQLMockResult>({ query: q, operationName: op })
      );
      const res = await Promise.all(promises);
      setTime(Math.round(performance.now() - start));
      setResults(
        res.map((r, i) => ({ name: queries[i].op, msg: r.result }))
      );
    } catch (err) {
      setTime(Math.round(performance.now() - start));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const status: 'loading' | 'success' | null = loading ? 'loading' : results.length > 0 ? 'success' : null;

  return (
    <FeatureCard
      title="GraphQL batching"
      description="Multiple GraphQL queries are sent in one HTTP request via GraphQLBatcher."
      docs="createGraphQLBatcher(client.instance, { endpoint, batchDelay }) → batcher.query({ query, operationName }). Returns Promise<T> per query; batch is one POST."
      status={status}
      responseTime={time ?? undefined}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-secondary/5 border border-secondary/10">
            <h4 className="text-secondary font-bold mt-0 mb-3 flex items-center gap-2">
              <span>🔮</span> Query batch
            </h4>
            <p className="text-sm text-muted leading-relaxed">
              <code className="text-secondary/80">GraphQLBatcher</code> collects queries and sends
              them in a single POST to the endpoint. This demo uses a mock client; in production you
              pass your real fetch client instance.
            </p>
          </div>
          <button
            type="button"
            className="w-full py-3 rounded-xl border-2 border-secondary/40 text-secondary hover:bg-secondary/10 font-semibold transition-colors disabled:opacity-50"
            onClick={runBatch}
            disabled={loading}
          >
            {loading ? 'Running…' : 'Run 3 queries (batched)'}
          </button>
        </div>

        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col min-h-[260px]">
          <h4 className="text-fg font-bold mt-0 mb-4 flex justify-between items-center">
            <span>Results</span>
            <span className="text-[0.65rem] font-mono text-secondary">POST /graphql</span>
          </h4>
          {results.length > 0 ? (
            <div className="space-y-3">
              {results.map((r) => (
                <div
                  key={r.name}
                  className="p-4 rounded-xl bg-panel border border-edge hover:bg-panel/80 transition-colors"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[0.65rem] font-bold text-secondary uppercase">
                      {r.name}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden />
                  </div>
                  <p className="text-sm text-fg font-medium m-0">{r.msg}</p>
                </div>
              ))}
              <RawResponse data={results} title="raw response" />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-muted/50 border-2 border-dashed border-edge rounded-xl">
              <span className="text-4xl mb-3">🕸️</span>
              <p className="text-sm font-semibold uppercase tracking-wide">No results yet</p>
            </div>
          )}
        </div>
      </div>
    </FeatureCard>
  );
};

export default GraphQLDemo;
