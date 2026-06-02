import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

type FileItemPhase = 'pending' | 'uploading' | 'success' | 'error';

interface FileUploadItem {
  id: string;
  file: File;
  phase: FileItemPhase;
  percent: number;
  bytesSent: number;
  errorMessage?: string;
  response?: UploadResponse;
}

interface UploadDerivedState {
  pendingItems: FileUploadItem[];
  activeItems: FileUploadItem[];
  queueItems: FileUploadItem[];
  hasItems: boolean;
  hasError: boolean;
  allSuccess: boolean;
  anyUploading: boolean;
  uploadFinished: boolean;
  canAddFiles: boolean;
  canEditQueue: boolean;
  overallProgress: { percent: number; bytesSent: number; totalBytes: number };
}

const PHASE_PROGRESS_STYLES: Record<
  FileItemPhase,
  { percentClass: string; barClass: string }
> = {
  pending: { percentClass: 'text-primary', barClass: 'bg-primary' },
  uploading: { percentClass: 'text-primary', barClass: 'bg-primary' },
  success: { percentClass: 'text-emerald-500', barClass: 'bg-emerald-500' },
  error: { percentClass: 'text-red-400', barClass: 'bg-red-500' },
};

const DROP_ZONE_BASE =
  'relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all duration-200';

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

function buildDropZoneClasses(isDragOver: boolean, canAddFiles: boolean): string {
  if (!canAddFiles) {
    return `${DROP_ZONE_BASE} border-edge bg-panel/30 cursor-default`;
  }
  if (isDragOver) {
    return `${DROP_ZONE_BASE} cursor-pointer border-primary bg-primary/10 scale-[1.01] shadow-lg shadow-primary/10`;
  }
  return `${DROP_ZONE_BASE} cursor-pointer border-edge bg-panel/40 hover:border-primary/40 hover:bg-panel/60`;
}

function statusLabelForPhase(phase: FileItemPhase, errorMessage?: string): string {
  if (phase === 'error' && errorMessage) return errorMessage;
  if (phase === 'uploading') return 'In progress';
  if (phase === 'success') return 'Complete';
  if (phase === 'error') return 'Failed';
  return 'Waiting';
}

function deriveUploadState(items: FileUploadItem[], isUploading: boolean): UploadDerivedState {
  const pendingItems: FileUploadItem[] = [];
  const activeItems: FileUploadItem[] = [];
  const queueItems: FileUploadItem[] = [];
  let hasError = false;
  let successCount = 0;
  let anyItemUploading = false;
  let finishedCount = 0;
  let totalBytes = 0;
  let bytesSent = 0;

  for (const item of items) {
    switch (item.phase) {
      case 'pending':
        pendingItems.push(item);
        queueItems.push(item);
        break;
      case 'uploading':
        anyItemUploading = true;
        activeItems.push(item);
        queueItems.push(item);
        totalBytes += item.file.size;
        bytesSent += item.bytesSent;
        break;
      case 'success':
        successCount += 1;
        finishedCount += 1;
        activeItems.push(item);
        totalBytes += item.file.size;
        bytesSent += item.file.size;
        break;
      case 'error':
        hasError = true;
        finishedCount += 1;
        activeItems.push(item);
        break;
      default:
        break;
    }
  }

  const hasItems = items.length > 0;
  const allSuccess = hasItems && successCount === items.length;
  const anyUploading = anyItemUploading || isUploading;
  const uploadFinished = !anyUploading && hasItems && finishedCount === items.length;
  const canAddFiles = !anyUploading && !uploadFinished;
  const canEditQueue = anyUploading || (pendingItems.length > 0 && !uploadFinished);

  let percent = 0;
  if (totalBytes > 0) {
    percent = Math.min(100, Math.round((bytesSent / totalBytes) * 100));
  }

  return {
    pendingItems,
    activeItems,
    queueItems,
    hasItems,
    hasError,
    allSuccess,
    anyUploading,
    uploadFinished,
    canAddFiles,
    canEditQueue,
    overallProgress: { percent, bytesSent, totalBytes },
  };
}

function filesFromFileList(list: FileList | null): File[] {
  if (!list) return [];
  return Array.from(list);
}

function uploadedSummary(count: number): string {
  if (count === 1) return '1 file uploaded';
  return `${count} files uploaded`;
}

const FileTypeIcon = memo(function FileTypeIcon({
  file,
  className,
}: {
  file: File;
  className?: string;
}) {
  const iconClass = className ?? 'h-5 w-5';
  if (file.type.startsWith('image/')) {
    return <FileImage className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  if (file.type.startsWith('video/')) {
    return <FileVideo className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  return <FileIcon className={iconClass} strokeWidth={1.75} aria-hidden />;
});

type UploadProgressRowProps = {
  file: File;
  statusLabel: string;
  percent: number;
  bytesSent: number;
  totalBytes: number;
  phase: FileItemPhase;
  onCancel: () => void;
  showCancel: boolean;
};

const UploadProgressRow = memo(function UploadProgressRow({
  file,
  statusLabel,
  percent,
  bytesSent,
  totalBytes,
  phase,
  onCancel,
  showCancel,
}: UploadProgressRowProps) {
  const { percentClass, barClass } = PHASE_PROGRESS_STYLES[phase];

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

            {showCancel && (
              <button
                type="button"
                className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-panel hover:text-fg"
                aria-label={`Cancel upload of ${file.name}`}
                onClick={onCancel}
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
});

const QueueRow = memo(function QueueRow({
  item,
  onRemove,
}: {
  item: FileUploadItem;
  onRemove: (id: string) => void;
}) {
  const isUploading = item.phase === 'uploading';
  let actionLabel = 'Remove';
  let statusHint = 'Waiting';
  if (isUploading) {
    actionLabel = 'Cancel upload';
    statusHint = 'Uploading…';
  }

  return (
    <li className="flex items-center gap-3 rounded-lg border border-edge bg-panel/50 px-3 py-2">
      <FileTypeIcon file={item.file} className="h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm text-fg">{item.file.name}</span>
        <span className="text-xs text-muted">{statusHint}</span>
      </div>
      <span className="shrink-0 text-xs text-muted">{formatBytes(item.file.size)}</span>
      <button
        type="button"
        className="shrink-0 rounded p-1 text-muted hover:text-fg"
        aria-label={`${actionLabel} ${item.file.name}`}
        onClick={() => onRemove(item.id)}
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
});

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

  const derived = useMemo(() => deriveUploadState(items, isUploading), [items, isUploading]);

  const totalReceivedBytes = useMemo(
    () => lastResponses.reduce((sum, r) => sum + r.bytes, 0),
    [lastResponses]
  );

  const patchItem = useCallback((id: string, patch: Partial<FileUploadItem>) => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.id !== id) return item;
        changed = true;
        return { ...item, ...patch };
      });
      if (!changed) return prev;
      return next;
    });
  }, []);

  const patchUploadProgress = useCallback((id: string, percent: number, bytesSent: number) => {
    setItems((prev) => {
      const index = prev.findIndex((item) => item.id === id);
      if (index === -1) return prev;
      const item = prev[index];
      if (item.phase !== 'uploading') return prev;
      if (item.percent === percent && item.bytesSent === bytesSent) return prev;
      const next = prev.slice();
      next[index] = { ...item, percent, bytesSent };
      return next;
    });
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
      if (next.length === prev.length) return prev;
      return next;
    });
    setLastResponses([]);
  }, []);

  const removeItem = useCallback((id: string) => {
    const controller = abortControllersRef.current.get(id);
    controller?.abort();
    abortControllersRef.current.delete(id);
    setItems((prev) => {
      if (!prev.some((item) => item.id === id)) return prev;
      return prev.filter((item) => item.id !== id);
    });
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

      patchItem(id, {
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
            patchUploadProgress(id, percentFromProgress(event), event.loaded);
          },
        });
        patchItem(id, {
          phase: 'success',
          percent: 100,
          bytesSent: file.size,
          response: response.data,
        });
        setLastResponses((prev) => [...prev, response.data]);
      } catch (err) {
        if (isCanceledError(err)) {
          setItems((prev) => prev.filter((item) => item.id !== id));
          return;
        }
        let message = 'Upload failed';
        if (err instanceof FetchError) {
          message = err.message;
        } else if (err instanceof Error) {
          message = err.message;
        }
        patchItem(id, { phase: 'error', errorMessage: message });
      } finally {
        abortControllersRef.current.delete(id);
      }
    },
    [patchItem, patchUploadProgress]
  );

  const handleUploadAll = useCallback(async () => {
    const pending = items.filter((item) => item.phase === 'pending');
    if (pending.length === 0 || isUploading) return;

    setIsUploading(true);
    setIsDragOver(false);
    setLastResponses([]);

    await Promise.all(pending.map((item) => uploadOne(item.id, item.file)));

    setIsUploading(false);
  }, [items, isUploading, uploadOne]);

  const handleCancelAll = useCallback(() => {
    for (const controller of abortControllersRef.current.values()) {
      controller.abort();
    }
    abortControllersRef.current.clear();
    setItems((prev) => {
      const next = prev.filter((item) => item.phase !== 'uploading');
      if (next.length === prev.length) return prev;
      return next;
    });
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

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      addFiles(filesFromFileList(e.target.files), derived.canAddFiles);
      if (inputRef.current) inputRef.current.value = '';
    },
    [addFiles, derived.canAddFiles]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      addFiles(filesFromFileList(e.dataTransfer.files), derived.canAddFiles);
    },
    [addFiles, derived.canAddFiles]
  );

  const {
    pendingItems,
    activeItems,
    queueItems,
    hasItems,
    hasError,
    allSuccess,
    anyUploading,
    uploadFinished,
    canAddFiles,
    canEditQueue,
    overallProgress,
  } = derived;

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
            className={buildDropZoneClasses(isDragOver, canAddFiles)}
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
                    {queueItems.map((item) => (
                      <QueueRow key={item.id} item={item} onRemove={removeItem} />
                    ))}
                  </ul>
                )}

                {pendingItems.length > 0 && !uploadFinished && (
                  <p className="m-0 text-xs text-muted">
                    <span>{pendingItems.length} ready</span>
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
              return (
                <UploadProgressRow
                  key={item.id}
                  file={item.file}
                  phase={item.phase}
                  statusLabel={statusLabelForPhase(item.phase, item.errorMessage)}
                  percent={percent}
                  bytesSent={bytesSent}
                  totalBytes={item.file.size}
                  showCancel={item.phase === 'uploading' && canEditQueue}
                  onCancel={() => removeItem(item.id)}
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
                  Total received {formatBytes(totalReceivedBytes)}
                </p>
              </div>
            </div>
            <RawResponse data={lastResponses} title="upload responses" />
            <Button variant="ghost" fullWidth className="py-2 text-xs uppercase" onClick={clearAll}>
              Upload more files
            </Button>
          </div>
        )}

        {hasError && (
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
