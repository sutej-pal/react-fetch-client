import React, { useEffect, useState } from 'react';
import { offlineQueue } from '../api';

const OfflineDemo: React.FC = () => {
  const [isOnline, setIsOnline] = useState(offlineQueue.getOnlineStatus());
  const [queue, setQueue] = useState(offlineQueue.getQueue());

  useEffect(() => {
    // Subscribe to queue and status changes
    const unsubscribe = offlineQueue.subscribe((newQueue) => {
      setQueue(newQueue);
      setIsOnline(offlineQueue.getOnlineStatus());
    });

    return () => unsubscribe();
  }, []);

  const addToQueue = () => {
    offlineQueue.enqueue({
      url: `/posts/${Math.floor(Math.random() * 100) + 1}`,
      method: 'GET'
    }, Math.floor(Math.random() * 10)); // Random priority
  };

  const clearQueue = () => {
    offlineQueue.clear();
  };

  return (
    <div className="card">
      <h2>Offline Sync</h2>
      <div style={{ marginBottom: '1rem' }}>
        Status: <span className={`status-badge ${isOnline ? 'status-cache' : 'status-error'}`}>
          {isOnline ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      <p style={{ fontSize: '0.9rem', color: '#888' }}>
        You can simulate offline mode by toggling <strong>Offline</strong> in your browser's 
        Network devtools. Requests added while offline remain in the queue.
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button onClick={addToQueue}>Enqueue Random Request</button>
        <button onClick={clearQueue} style={{ background: '#333' }}>Clear Queue</button>
      </div>

      <h3>Queued Requests ({queue.length})</h3>
      {queue.length === 0 ? (
        <p style={{ fontStyle: 'italic', color: '#555' }}>Queue is empty.</p>
      ) : (
        <ul className="item-list">
          {queue.map(req => (
            <li key={req.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span><code>{req.config.method}</code> {req.config.url}</span>
              <span className="status-badge" style={{ background: '#444' }}>Pri: {req.priority}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default OfflineDemo;
