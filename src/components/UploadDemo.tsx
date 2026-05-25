import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  File as FileIcon,
  FileImage,
  FileVideo,
  Upload,
  X,
} from 'lucide-react';
import { FetchError, isCanceledError, type ProgressEvent } from 'react-fetch-client';
import { batchDemoClient, BATCH_DEMO_UPLOAD_TIMEOUT_MS } from '../api';
import { Button } from './Button';
import { FeatureCard, RawResponse } from './Common';

interface UploadResponse {
  ok: boolean;
  bytes: number;
  expectedBytes?: number;
  fileName: string | null;
  message: string;
}

type FileItemPhase = 'pending' | 'uploading' | 'success' | 'error' | 'cancelled';

interface FileUploadItem {
  id: string;
  file: File;
  phase: FileItemPhase;
  percent: number;
  bytesSent: number;
  errorMessage?: string;
  response?: UploadResponse;
}

function createFileId(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function percentFromProgress(event: ProgressEvent): number {
  if (event.progress != null) {
    return Math.min(100, Math.round(event.progress * 100));
  }
  if (event.lengthComputable && event.total != null && event.total > 0) {
    return Math.min(100, Math.round((event.loaded / event.total) * 100));
  }
  return 0;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function buildDropZoneClasses(
  isDragOver: boolean,
  canAddFiles: boolean,
  anyUploading: boolean
): string {
  const base =
    'relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all duration-200';
  if (!canAddFiles) {
    return `${base} border-edge bg-panel/30 cursor-default`;
  }
  if (anyUploading) {
    return `${base} border-edge bg-panel/30 cursor-default`;
  }
  if (isDragOver) {
    return `${base} cursor-pointer border-primary bg-primary/10 scale-[1.01] shadow-lg shadow-primary/10`;
  }
  return `${base} cursor-pointer border-edge bg-panel/40 hover:border-primary/40 hover:bg-panel/60`;
}

function statusLabelForPhase(phase: FileItemPhase): string {
  if (phase === 'uploading') return 'In progress';
  if (phase === 'success') return 'Complete';
  if (phase === 'error') return 'Failed';
  if (phase === 'cancelled') return 'Cancelled by user';
  return 'Waiting';
}

function FileTypeIcon({ file, className }: { file: File; className?: string }) {
  const iconClass = className ?? 'h-5 w-5';
  if (file.type.startsWith('image/')) {
    return <FileImage className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  if (file.type.startsWith('video/')) {
    return <FileVideo className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  return <FileIcon className={iconClass} strokeWidth={1.75} aria-hidden />;
}

type UploadProgressRowProps = {
  file: File;
  statusLabel: string;
  percent: number;
  bytesSent: number;
  totalBytes: number;
  phase: FileItemPhase;
  onCancel?: () => void;
  onRemove?: () => void;
  showCancel?: boolean;
  showRemove?: boolean;
};

function UploadProgressRow({
  file,
  statusLabel,
  percent,
  bytesSent,
  totalBytes,
  phase,
  onCancel,
  onRemove,
  showCancel,
  showRemove,
}: UploadProgressRowProps) {
  let percentClass = 'text-primary';
  if (phase === 'error') {
    percentClass = 'text-red-400';
  }
  if (phase === 'success') {
    percentClass = 'text-emerald-500';
  }

  let barClass = 'bg-primary';
  if (phase === 'error') {
    barClass = 'bg-red-500';
  }
  if (phase === 'success') {
    barClass = 'bg-emerald-500';
  }

  return (
    <div
      className="rounded-xl border border-edge bg-card p-4 shadow-sm"
      role="region"
      aria-label={`Upload progress for ${file.name}`}
    >
      <div className="flex gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <FileTypeIcon file={file} /> 
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-semibold text-fg" title={file.name}>
                {file.name}
              </p>
              <p className="m-0 mt-0.5 text-xs text-muted">
                {statusLabel} · {formatBytes(bytesSent)} / {formatBytes(totalBytes)}
              </p>
            </div>

            <span className={`shrink-0 pt-0.5 text-sm font-bold tabular-nums ${percentClass}`}>
              {percent}%
            </span>

            {showCancel && onCancel && (
              <button
                type="button"
                className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-panel hover:text-fg"
                aria-label={`Cancel upload of ${file.name}`}
                onClick={onCancel}
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden />
              </button>
            )}

            {showRemove && onRemove && (
              <button
                type="button"
                className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-panel hover:text-fg"
                aria-label={`Remove ${file.name}`}
                onClick={onRemove}
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden />
              </button>
            )}
          </div>

          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-edge"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-150 ease-out ${barClass}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function filesFromFileList(list: FileList | null): File[] {
  if (!list) return [];
  return Array.from(list);
}

function uploadedSummary(count: number): string {
  if (count === 1) return '1 file uploaded';
  return `${count} files uploaded`;
}

function computeOverallProgress(items: FileUploadItem[]): {
  percent: number;
  bytesSent: number;
  totalBytes: number;
} {
  let totalBytes = 0;
  let bytesSent = 0;
  for (const item of items) {
    totalBytes += item.file.size;
    if (item.phase === 'success') {
      bytesSent += item.file.size;
    } else if (item.phase === 'uploading') {
      bytesSent += item.bytesSent;
    }
  }
  let percent = 0;
  if (totalBytes > 0) {
    percent = Math.min(100, Math.round((bytesSent / totalBytes) * 100));
  }
  return { percent, bytesSent, totalBytes };
}

const UPLOAD_USAGE_SNIPPET = `import { createFetchClient, isCanceledError } from 'react-fetch-client';

// Proxied to local server: npm run batch-server + vite /api → :3100
const client = createFetchClient({ baseURL: '/api' });

const abortControllers = new Map<string, AbortController>();

async function uploadOne(file: File, id: string) {
  const controller = new AbortController();
  abortControllers.set(id, controller);

  const formData = new FormData();
  formData.append('file', file);

  try {
    const { data } = await client.post('/upload', formData, {
      signal: controller.signal,
      timeout: 5 * 60 * 1000, // raise for throttled demo server (default 30s times out)
      onUploadProgress: (e) => {
        const percent =
          e.progress != null ? Math.round(e.progress * 100) : 0;
        updateFileProgress(id, {
          percent,
          loaded: e.loaded,
          total: e.total,
        });
      },
    });
    return data;
  } catch (err) {
    if (isCanceledError(err)) return; // abortControllers.get(id)?.abort()
    throw err;
  } finally {
    abortControllers.delete(id);
  }
}

// Multiple files in parallel (this demo)
await Promise.all(
  files.map((file) => uploadOne(file, fileId(file)))
);

// Cancel a single in-flight upload
abortControllers.get(fileId)?.abort();`;

const UploadDemo: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const [items, setItems] = useState<FileUploadItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [lastResponses, setLastResponses] = useState<UploadResponse[]>([]);

  const updateItem = useCallback((id: string, patch: Partial<FileUploadItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) return { ...item, ...patch };
        return item;
      })
    );
  }, []);

  const addFiles = useCallback((incoming: File[], allowAdd: boolean) => {
    if (!allowAdd || incoming.length === 0) return;
    setItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const next = [...prev];
      for (const file of incoming) {
        const id = createFileId(file);
        if (existingIds.has(id)) continue;
        existingIds.add(id);
        next.push({
          id,
          file,
          phase: 'pending',
          percent: 0,
          bytesSent: 0,
        });
      }
      return next;
    });
    setLastResponses([]);
  }, []);

  const removeItem = useCallback((id: string) => {
    const controller = abortControllersRef.current.get(id);
    controller?.abort();
    abortControllersRef.current.delete(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    for (const controller of abortControllersRef.current.values()) {
      controller.abort();
    }
    abortControllersRef.current.clear();
    setItems([]);
    setLastResponses([]);
    setIsUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  }, []);

  const uploadOne = useCallback(
    async (id: string, file: File): Promise<void> => {
      const controller = new AbortController();
      abortControllersRef.current.set(id, controller);

      updateItem(id, {
        phase: 'uploading',
        percent: 0,
        bytesSent: 0,
        errorMessage: undefined,
        response: undefined,
      });

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await batchDemoClient.post<UploadResponse>('/upload', formData, {
          signal: controller.signal,
          timeout: BATCH_DEMO_UPLOAD_TIMEOUT_MS,
          onUploadProgress: (event) => {
            updateItem(id, {
              bytesSent: event.loaded,
              percent: percentFromProgress(event),
            });
          },
        });
        updateItem(id, {
          phase: 'success',
          percent: 100,
          bytesSent: file.size,
          response: response.data,
        });
        setLastResponses((prev) => [...prev, response.data]);
      } catch (err) {
        if (isCanceledError(err)) {
          updateItem(id, {
            phase: 'cancelled',
            percent: 0,
            bytesSent: 0,
          });
          return;
        }
        let message = 'Upload failed';
        if (err instanceof FetchError) {
          message = err.message;
        } else if (err instanceof Error) {
          message = err.message;
        }
        updateItem(id, {
          phase: 'error',
          errorMessage: message,
        });
      } finally {
        abortControllersRef.current.delete(id);
      }
    },
    [updateItem]
  );

  const handleUploadAll = async () => {
    const pending = items.filter((item) => item.phase === 'pending');
    if (pending.length === 0 || isUploading) return;

    setIsUploading(true);
    setIsDragOver(false);
    setLastResponses([]);

    await Promise.all(pending.map((item) => uploadOne(item.id, item.file)));

    setIsUploading(false);
  };

  const handleCancelOne = (id: string) => {
    const controller = abortControllersRef.current.get(id);
    controller?.abort();
  };

  const handleCancelAll = useCallback(() => {
    for (const controller of abortControllersRef.current.values()) {
      controller.abort();
    }
    setIsUploading(false);
    setIsDragOver(false);
  }, []);

  useEffect(() => {
    const controllersMap = abortControllersRef.current;
    return () => {
      for (const controller of controllersMap.values()) {
        controller.abort();
      }
      controllersMap.clear();
    };
  }, []);

  const pendingItems = items.filter((item) => item.phase === 'pending');
  const cancelledItems = items.filter((item) => item.phase === 'cancelled');
  const activeItems = items.filter(
    (item) => item.phase === 'uploading' || item.phase === 'success' || item.phase === 'error'
  );
  const hasItems = items.length > 0;
  const allSuccess = hasItems && items.every((item) => item.phase === 'success');
  const anyUploading = items.some((item) => item.phase === 'uploading') || isUploading;
  const uploadFinished =
    !anyUploading &&
    items.length > 0 &&
    items.every((item) => item.phase === 'success' || item.phase === 'error');
  const canAddFiles = !anyUploading && !uploadFinished;
  const canEditQueue =
    anyUploading ||
    ((pendingItems.length > 0 || cancelledItems.length > 0) && !uploadFinished);

  const queueItems = items.filter(
    (item) =>
      item.phase === 'pending' || item.phase === 'uploading' || item.phase === 'cancelled'
  );
  const overallProgress = computeOverallProgress(items);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(filesFromFileList(e.target.files), canAddFiles);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    addFiles(filesFromFileList(e.dataTransfer.files), canAddFiles);
  };

  let uploadButtonLabel = 'Start upload';
  if (pendingItems.length > 1) {
    uploadButtonLabel = `Upload ${pendingItems.length} files`;
  }
  if (allSuccess) {
    uploadButtonLabel = 'All uploaded';
  }

  let dropZoneRole: 'button' | undefined;
  let dropZoneTabIndex = -1;
  let dropZoneAriaLabel = 'File list (upload complete)';
  if (canAddFiles) {
    dropZoneRole = 'button';
    dropZoneTabIndex = 0;
    dropZoneAriaLabel = 'Choose or drop files to upload';
  }

  return (
    <FeatureCard
      title="File upload with progress"
      description={
        <>
          Select or drop multiple files, then upload each with its own progress bar. Uses
          axios-style <code className="text-primary/90">onUploadProgress</code> per file (XHR under
          the hood). The local server intentionally slows uploads so progress is visible — use a
          longer <code className="text-primary/90">timeout</code> than the default 30s.
        </>
      }
      docs={`npm run batch-server → POST /api/upload?delay=15 · timeout ${BATCH_DEMO_UPLOAD_TIMEOUT_MS / 1000}s on batchDemoClient`}
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Usage</p>
          <pre className="custom-scrollbar min-w-0 w-full overflow-x-auto rounded border border-code-border bg-code-bg p-3 font-mono text-xs text-code-fg">
            <code className="block whitespace-pre">{UPLOAD_USAGE_SNIPPET}</code>
          </pre>
        </div>
        {!anyUploading && (
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              if (canAddFiles) setIsDragOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (canAddFiles) setIsDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
            }}
            onDrop={onDrop}
            className={buildDropZoneClasses(isDragOver, canAddFiles, false)}
            onClick={() => canAddFiles && inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (canAddFiles) inputRef.current?.click();
              }
            }}
            role={dropZoneRole}
            tabIndex={dropZoneTabIndex}
            aria-label={dropZoneAriaLabel}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              className="sr-only"
              disabled={!canAddFiles}
              onChange={onFileChange}
            />

            {!hasItems && (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Upload className="h-8 w-8" strokeWidth={1.75} aria-hidden />
                </div>
                <p className="m-0 text-base font-semibold text-fg">Drop files here</p>
                <p className="m-0 mt-1 text-sm text-muted">or click to browse (multiple allowed)</p>
                <p className="m-0 mt-4 text-xs text-muted/70">
                  Use files ≥ 500 KB each to see progress clearly
                </p>
              </div>
            )}

            {hasItems && (
              <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                {uploadFinished && (
                  <p className="m-0 text-sm text-muted">
                    Upload finished. Clear all or upload more files to start a new batch.
                  </p>
                )}

                {canEditQueue && queueItems.length > 0 && (
                  <ul className="m-0 max-h-40 list-none space-y-1 overflow-y-auto p-0 custom-scrollbar">
                    {queueItems.map((item) => {
                      let actionLabel = 'Remove';
                      let actionHandler = () => removeItem(item.id);
                      if (item.phase === 'uploading') {
                        actionLabel = 'Cancel upload';
                        actionHandler = () => handleCancelOne(item.id);
                      }

                      let statusHint = 'Waiting';
                      if (item.phase === 'uploading') {
                        statusHint = 'Uploading…';
                      }
                      if (item.phase === 'cancelled') {
                        statusHint = 'Cancelled by user';
                      }

                      let statusHintClass = 'text-xs text-muted';
                      if (item.phase === 'cancelled') {
                        statusHintClass = 'text-xs text-red-600 dark:text-red-400';
                      }

                      let rowClass = 'flex items-center gap-3 rounded-lg border border-edge bg-panel/50 px-3 py-2';
                      if (item.phase === 'cancelled') {
                        rowClass =
                          'flex items-center gap-3 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2';
                      }

                      return (
                        <li
                          key={item.id}
                          className={rowClass}
                        >
                          <FileTypeIcon
                            file={item.file}
                            className="h-4 w-4 shrink-0 text-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-fg">{item.file.name}</span>
                            <span className={statusHintClass}>{statusHint}</span>
                          </div>
                          <span className="shrink-0 text-xs text-muted">
                            {formatBytes(item.file.size)}
                          </span>
                          <button
                            type="button"
                            className="shrink-0 rounded p-1 text-muted hover:text-fg"
                            aria-label={`${actionLabel} ${item.file.name}`}
                            onClick={actionHandler}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {(pendingItems.length > 0 || cancelledItems.length > 0) && !uploadFinished && (
                  <p className="m-0 text-xs text-muted">
                    {pendingItems.length > 0 && <span>{pendingItems.length} ready</span>}
                    {pendingItems.length > 0 && cancelledItems.length > 0 && <span> · </span>}
                    {cancelledItems.length > 0 && (
                      <span>{cancelledItems.length} cancelled</span>
                    )}
                    <span> · {items.length} total</span>
                  </p>
                )}

                {canAddFiles && (
                  <p className="m-0 text-xs text-muted">Click the zone or drop more files to add</p>
                )}
              </div>
            )}
          </div>
        )}

        {activeItems.length > 0 && (
          <div className="custom-scrollbar flex max-h-[350px] flex-col gap-3 overflow-y-auto">
            {activeItems.map((item) => {
              let percent = item.percent;
              let bytesSent = item.bytesSent;
              if (item.phase === 'success') {
                percent = 100;
                bytesSent = item.file.size;
              }

              let statusLabel = statusLabelForPhase(item.phase);
              if (item.phase === 'error' && item.errorMessage) {
                statusLabel = item.errorMessage;
              }

              return (
                <UploadProgressRow
                  key={item.id}
                  file={item.file}
                  phase={item.phase}
                  statusLabel={statusLabel}
                  percent={percent}
                  bytesSent={bytesSent}
                  totalBytes={item.file.size}
                  showCancel={item.phase === 'uploading' && canEditQueue}
                  onCancel={() => handleCancelOne(item.id)}
                />
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" size="md" disabled={!hasItems} onClick={clearAll}>
            Clear all
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={pendingItems.length === 0 || anyUploading || uploadFinished}
            onClick={() => void handleUploadAll()}
            aria-busy={anyUploading}
          >
            {anyUploading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
            {uploadButtonLabel}
          </Button>
        </div>

        {anyUploading && (
          <div
            className="mt-3 rounded-xl border border-edge bg-panel/50 p-3"
            role="region"
            aria-label="Overall upload progress"
          >
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="m-0 text-xs font-semibold uppercase tracking-wide text-muted">
                  Overall progress
                </p>
                <p className="m-0 mt-0.5 text-xs text-muted">
                  {formatBytes(overallProgress.bytesSent)} /{' '}
                  {formatBytes(overallProgress.totalBytes)}
                </p>
              </div>
              <span className="shrink-0 text-sm font-bold tabular-nums text-primary">
                {overallProgress.percent}%
              </span>
              <button
                type="button"
                className="shrink-0 rounded-md border border-edge bg-card px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:bg-panel"
                onClick={handleCancelAll}
              >
                Cancel
              </button>
            </div>
            <div
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-edge"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={overallProgress.percent}
              aria-label="Overall upload progress"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out"
                style={{ width: `${overallProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {allSuccess && lastResponses.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-500">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <div className="text-sm">
                <p className="m-0 font-semibold">{uploadedSummary(lastResponses.length)}</p>
                <p className="m-0 mt-1 opacity-90">
                  Total received {formatBytes(lastResponses.reduce((sum, r) => sum + r.bytes, 0))}
                </p>
              </div>
            </div>
            <RawResponse data={lastResponses} title="upload responses" />
            <Button variant="ghost" fullWidth className="py-2 text-xs uppercase" onClick={clearAll}>
              Upload more files
            </Button>
          </div>
        )}

        {items.some((i) => i.phase === 'error') && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <p className="m-0">
              Some uploads failed. Clear all to start a new batch and try again.
            </p>
          </div>
        )}
      </div>
    </FeatureCard>
  );
};

export default UploadDemo;
