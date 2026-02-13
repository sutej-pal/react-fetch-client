import React, { useState } from 'react';
import { createGraphQLBatcher, createFetchClient } from 'react-axios-client';

// We'll create a special mocked client for this demo to show how it works
const mockClient = createFetchClient({ baseURL: 'https://api.example.com' });

// Mock the underlying request to simulate GraphQL batching behavior
(mockClient.instance.request as any) = async (config: any) => {
  console.log('Mocked GraphQL Batch Request:', config.data);
  
  // Simulate network delay
  await new Promise(r => setTimeout(r, 500));

  // Return mocked array of results corresponding to the batch
  const data = (config.data as any[]).map((q, i) => ({
    data: {
      result: `Data for query ${i + 1}: ${q.operationName || 'Unnamed'}`
    }
  }));

  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config
  };
};

const gqlBatcher = createGraphQLBatcher(mockClient.instance, {
  endpoint: '/graphql',
  batchDelay: 200
});

const GraphQLDemo: React.FC = () => {
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const runBatch = async () => {
    setLoading(true);
    setResults([]);

    try {
      const p1 = gqlBatcher.query({ query: '{ user }', operationName: 'GetUser' });
      const p2 = gqlBatcher.query({ query: '{ posts }', operationName: 'GetPosts' });
      const p3 = gqlBatcher.query({ query: '{ profile }', operationName: 'GetProfile' });

      const res = await Promise.all([p1, p2, p3]);
      setResults(res.map((r: any) => r.result));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>GraphQL Batching</h2>
      <p>Grouping multiple GraphQL queries into a single POST request.</p>
      
      <button onClick={runBatch} disabled={loading}>
        {loading ? 'Executing Batch...' : 'Run 3 GraphQL Queries'}
      </button>

      {results.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <ul className="item-list">
            {results.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GraphQLDemo;
