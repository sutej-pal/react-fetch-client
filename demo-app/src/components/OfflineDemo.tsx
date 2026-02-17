import React, { useState, useEffect } from 'react';
import { offlineQueue } from '../api';
import type { QueuedRequest } from 'react-axios-client';
import { FeatureCard, RawResponse } from './Common';

const OfflineDemo: React.FC = () => {
  const [queue, setQueue] = useState<QueuedRequest[]>([]);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const updateQueue = () => setQueue(offlineQueue.getQueue());
    const handleStatus = () => setIsOnline(navigator.onLine);

    const unsub = offlineQueue.subscribe(updateQueue);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    updateQueue();

    return () => {
      unsub();
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  const addRequest = () => {
    offlineQueue.enqueue(
      {
        url: `/post-${Math.floor(Math.random() * 100)}`,
        method: 'POST',
        data: { timestamp: Date.now() },
      },
      Math.floor(Math.random() * 10)
    );
  };

  const clearQueue = () => {
    offlineQueue.clear();
  };

  const status: 'offline' | 'success' | null = !isOnline ? 'offline' : queue.length > 0 ? 'success' : null;

  return (
    <FeatureCard
      title="Offline queue"
      description="Queue requests while offline; they persist in localStorage and can be replayed when back online."
      docs="createOfflineQueue({ storageKey, maxQueueSize }) → enqueue(config, priority), getQueue(), clear(), subscribe(listener). Uses navigator.onLine."
      status={status}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <h4 className="text-secondary font-bold mt-0 mb-4 flex items-center gap-2">
            <span>🛰️</span> Controls
          </h4>
          <div
            className={`mb-6 p-5 rounded-2xl border flex flex-col items-center gap-2 transition-colors ${
              isOnline
                ? 'bg-emerald-500/5 border-emerald-500/20'
                : 'bg-red-500/5 border-red-500/20'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center ${
                isOnline ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'
              } text-fg`}
            >
              {isOnline ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
                  />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              )}
            </div>
            <div
              className={`text-lg font-bold uppercase tracking-wide ${
                isOnline ? 'text-emerald-500' : 'text-red-500'
              }`}
            >
              {isOnline ? 'Online' : 'Offline'}
            </div>
            <p className="text-xs text-muted m-0">
              {isOnline ? 'Requests go to the server.' : 'Requests are queued locally.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 mt-auto">
            <button
              type="button"
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold transition-colors"
              onClick={addRequest}
            >
              Add request to queue
            </button>
            <button
              type="button"
              className="w-full py-2 rounded-lg border border-red-500/20 text-red-400/80 hover:bg-red-500/10 text-xs font-bold uppercase transition-colors"
              onClick={clearQueue}
            >
              Clear queue
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col min-h-[320px]">
          <h4 className="text-accent font-bold mt-0 mb-4 flex justify-between items-center">
            <span>Queued</span>
            <span className="px-2 py-0.5 rounded text-sm font-semibold bg-accent/20 text-accent">
              {queue.length}
            </span>
          </h4>
          <div className="flex-1 overflow-y-auto pr-1">
            {queue.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted/50 border-2 border-dashed border-edge rounded-xl">
                <span className="text-4xl mb-3">📥</span>
                <p className="text-sm font-semibold uppercase tracking-wide">Queue empty</p>
              </div>
            ) : (
              <div className="space-y-2">
                {queue.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-panel border border-edge hover:border-accent/30 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[0.65rem] font-bold py-0.5 px-1.5 rounded bg-accent/20 text-accent uppercase shrink-0">
                          {req.config.method ?? 'GET'}
                        </span>
                        <span className="text-sm font-mono text-fg/80 truncate">
                          {req.config.url ?? ''}
                        </span>
                      </div>
                      <span
                        className={`text-[0.65rem] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          req.priority > 5 ? 'bg-amber-500/20 text-amber-500' : 'bg-panel text-muted'
                        }`}
                      >
                        Prio {req.priority}
                      </span>
                    </div>
                    <div className="mt-2 text-[0.65rem] text-muted flex items-center gap-1">
                      <span>Queued</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {queue.length > 0 && (
            <RawResponse
              data={queue.map((q) => ({ id: q.id, method: q.config.method, url: q.config.url, priority: q.priority }))}
              title="queue snapshot"
            />
          )}
        </div>
      </div>
    </FeatureCard>
  );
};

export default OfflineDemo;
