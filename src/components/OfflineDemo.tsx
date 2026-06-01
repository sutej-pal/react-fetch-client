import React, { useState, useEffect } from 'react';
import { offlineQueue, jsonPlaceholderClient } from '../api';
import type { OfflineReplayResult, QueuedRequest } from 'react-fetch-client';
import { Button } from './Button';
import { CodeBlock } from './CodeBlock';
import { FeatureCard, RawResponse } from './Common';

const OFFLINE_QUEUE_DOCS = `createFetchClient({ offline: { storageKey, persistBackend: 'indexeddb', … } }) attaches offlineQueue; instance.post/put/… queues when offline. createOfflineQueue remains available for advanced use.`;

const OfflineDemo: React.FC = () => {
  const [queue, setQueue] = useState<QueuedRequest[]>([]);
  const [lastReplayBatch, setLastReplayBatch] = useState<OfflineReplayResult[]>([]);
  const [lastClientMessage, setLastClientMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof navigator !== 'undefined') {
      return navigator.onLine;
    }
    return true;
  });

  useEffect(() => {
    const updateQueue = () => setQueue(offlineQueue.getQueue());
    const handleStatus = () => setIsOnline(navigator.onLine);

    void offlineQueue.ready.then(() => {
      updateQueue();
    });

    const unsub = offlineQueue.subscribe(updateQueue);
    const unsubReplay = offlineQueue.subscribeReplay((batch: OfflineReplayResult[]) => {
      setLastReplayBatch(batch);
    });
    globalThis.addEventListener('online', handleStatus);
    globalThis.addEventListener('offline', handleStatus);
    updateQueue();

    return () => {
      unsub();
      unsubReplay();
      globalThis.removeEventListener('online', handleStatus);
      globalThis.removeEventListener('offline', handleStatus);
    };
  }, []);

  const sendDemoPost = async () => {
    setLastClientMessage(null);
    try {
      await jsonPlaceholderClient.post('/posts', {
        title: `offline-demo-${Date.now()}`,
        body: 'Demo POST via createFetchClient (queued automatically when offline)',
        userId: 1,
      });
      setLastClientMessage('Request completed on the network (you were online).');
    } catch (err: unknown) {
      let code = '';
      if (err && typeof err === 'object' && 'code' in err) {
        code = String((err as { code?: string }).code);
      }
      if (code === 'ERR_OFFLINE_QUEUED') {
        setLastClientMessage('Offline: request was queued in IndexedDB and will send when you are back online.');
        return;
      }
      let msg = 'Request failed';
      if (err instanceof Error) {
        msg = err.message;
      }
      setLastClientMessage(msg);
    }
  };

  const clearQueue = () => {
    offlineQueue.clear();
    setLastReplayBatch([]);
    setLastClientMessage(null);
  };

  let boxBorderClass = 'bg-red-500/5 border-red-500/20';
  if (isOnline) {
    boxBorderClass = 'bg-emerald-500/5 border-emerald-500/20';
  }
  let circleClass = 'bg-red-500 animate-pulse';
  if (isOnline) {
    circleClass = 'bg-emerald-500';
  }
  let statusTextClass = 'text-red-500';
  if (isOnline) {
    statusTextClass = 'text-emerald-500';
  }
  let statusIcon: React.ReactNode;
  if (isOnline) {
    statusIcon = (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
        />
      </svg>
    );
  } else {
    statusIcon = (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    );
  }

  return (
    <FeatureCard
      title="Offline queue"
      description={
        <>
          Mutations made while offline are stored in IndexedDB on the built-in queue and replayed
          automatically when the browser is online. No manual enqueue or replay wiring in app code.
          <CodeBlock className="mt-2 min-w-0 w-full max-w-full sm:max-w-2xl">{OFFLINE_QUEUE_DOCS}</CodeBlock>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <h4 className="text-secondary font-bold mt-0 mb-4 flex items-center gap-2">
            <span>🛰️</span> Controls
          </h4>
          <div
            className={`mb-6 p-5 rounded-md border flex flex-col items-center gap-2 transition-colors ${boxBorderClass}`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center ${circleClass} text-fg`}
            >
              {statusIcon}
            </div>
            <div className={`text-lg font-bold uppercase tracking-wide ${statusTextClass}`}>
              {isOnline && 'Online'}
              {!isOnline && 'Offline'}
            </div>
            <p className="text-xs text-muted m-0">
              {isOnline &&
                'Use DevTools to go offline, then send the demo POST; it is queued and persists across reloads.'}
              {!isOnline && 'Send the demo POST — the client queues it and syncs when you go online.'}
            </p>
          </div>
          {lastClientMessage && (
            <p className="text-xs text-muted mb-3 border border-edge rounded-lg px-3 py-2 bg-panel">
              {lastClientMessage}
            </p>
          )}
          <div className="flex flex-col gap-3 mt-auto">
            <Button variant="primary" fullWidth onClick={() => void sendDemoPost()}>
              Send demo POST (jsonplaceholder)
            </Button>
            <Button
              variant="outlineDanger"
              fullWidth
              className="py-2 text-xs font-bold uppercase"
              onClick={clearQueue}
            >
              Clear queue
            </Button>
          </div>
        </div>

        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col min-h-[320px]">
          <h4 className="text-accent font-bold mt-0 mb-4 flex justify-between items-center">
            <span>Queued</span>
            <span className="px-2 py-0.5 rounded text-sm font-semibold bg-accent/20 text-accent">
              {queue.length}
            </span>
          </h4>
          <div className="custom-scrollbar flex-1 overflow-y-auto pr-1">
            {!queue.length && (
              <div className="flex flex-col items-center justify-center py-12 text-muted/50 border-2 border-dashed border-edge rounded-xl">
                <span className="text-4xl mb-3">📥</span>
                <p className="text-sm font-semibold uppercase tracking-wide">Queue empty</p>
              </div>
            )}
            {!!queue.length && (
              <div className="space-y-2">
                {queue.map((req) => {
                  const priorityClass =
                    (req.priority > 5 && 'bg-amber-500/20 text-amber-500') || 'bg-panel text-muted';
                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-panel border border-edge hover:border-accent/30 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[0.65rem] font-bold py-0.5 px-1.5 rounded bg-accent/20 text-accent uppercase shrink-0">
                            {req.config.method || 'GET'}
                          </span>
                          <span className="text-sm font-mono text-fg/80 truncate">
                            {req.config.url || ''}
                          </span>
                        </div>
                        <span
                          className={`text-[0.65rem] font-semibold px-1.5 py-0.5 rounded shrink-0 ${priorityClass}`}
                        >
                          Prio {req.priority}
                        </span>
                      </div>
                      <div className="mt-2 text-[0.65rem] text-muted flex items-center gap-1">
                        <span>IndexedDB</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {queue.length > 0 && (
            <RawResponse
              data={queue.map((q) => ({
                id: q.id,
                method: q.config.method,
                url: q.config.url,
                priority: q.priority,
              }))}
              title="queue snapshot"
            />
          )}
          {lastReplayBatch.length > 0 && (
            <RawResponse
              data={{ responsesAfterReplay: lastReplayBatch }}
              title="server responses (replay when online)"
              defaultOpen
            />
          )}
        </div>
      </div>
    </FeatureCard>
  );
};

export default OfflineDemo;
