import React, { useState } from 'react';
import { batchedFetch } from '../api';

const BatchDemo: React.FC = () => {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMultiple = async () => {
    setLoading(true);
    setResults([]);
    
    // Trigger 5 requests simultaneously
    // They should be batched together by createBatchedFetch
    try {
      const promises = [1, 2, 3, 4, 5].map(id => 
        batchedFetch.get(`/posts/${id}`)
      );
      
      const responses = await Promise.all(promises);
      setResults(responses);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ width: '100%', maxWidth: 'none' }}>
      <h2>Request Batching</h2>
      <p>Click the button to fire 5 separate <code>GET /posts/:id</code> requests. 
         The <code>RequestBatcher</code> will group them and execute them together.</p>
      
      <button onClick={fetchMultiple} disabled={loading}>
        {loading ? 'Fetching Batch...' : 'Fetch 5 Posts Simultaneously'}
      </button>

      {results.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3>Results:</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {results.map(post => (
              <div key={post.id} style={{ padding: '0.8rem', background: '#0d0d0d', borderRadius: '8px' }}>
                <div style={{ color: '#646cff', fontSize: '0.8rem' }}>Post #{post.id}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>{post.title.substring(0, 30)}...</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchDemo;
