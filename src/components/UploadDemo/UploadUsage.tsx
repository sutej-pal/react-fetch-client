import { CircleDashed, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '../Button';
import { RawResponse } from '../Common';
import { UploadDropzone } from './UploadDropzone';
import { UploadProgressRow } from './UploadProgressRow';
import type { FileUploadController } from './useFileUpload';
import { formatBytes, statusLabelForPhase, uploadedSummary } from './uploadUtils';

type UploadUsageProps = {
  upload: FileUploadController;
};

export function UploadUsage({ upload }: UploadUsageProps) {
  const {
    inputRef,
    items,
    isDragOver,
    setIsDragOver,
    lastResponses,
    totalReceivedBytes,
    derived,
    removeItem,
    clearAll,
    handleUploadAll,
    handleCancelAll,
    onFileChange,
    onDrop,
    openFilePicker,
  } = upload;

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

  return (
    <div className="flex flex-col gap-4">
      {!anyUploading && (
        <UploadDropzone
          inputRef={inputRef}
          isDragOver={isDragOver}
          setIsDragOver={setIsDragOver}
          canAddFiles={canAddFiles}
          canEditQueue={canEditQueue}
          hasItems={hasItems}
          uploadFinished={uploadFinished}
          pendingCount={pendingItems.length}
          totalCount={items.length}
          queueItems={queueItems}
          onDrop={onDrop}
          onFileChange={onFileChange}
          onOpenFilePicker={openFilePicker}
          onRemoveItem={removeItem}
        />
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
  );
}
