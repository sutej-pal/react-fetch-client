import type { RefObject } from 'react';
import { Upload } from 'lucide-react';
import type { FileUploadItem } from './uploadTypes';
import { UploadQueueRow } from './UploadQueueRow';
import { buildDropZoneClasses } from './uploadUtils';

type UploadDropzoneProps = {
  inputRef: RefObject<HTMLInputElement>;
  isDragOver: boolean;
  setIsDragOver: (value: boolean) => void;
  canAddFiles: boolean;
  canEditQueue: boolean;
  hasItems: boolean;
  uploadFinished: boolean;
  pendingCount: number;
  totalCount: number;
  queueItems: FileUploadItem[];
  onDrop: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenFilePicker: () => void;
  onRemoveItem: (id: string) => void;
};

export function UploadDropzone({
  inputRef,
  isDragOver,
  setIsDragOver,
  canAddFiles,
  canEditQueue,
  hasItems,
  uploadFinished,
  pendingCount,
  totalCount,
  queueItems,
  onDrop,
  onFileChange,
  onOpenFilePicker,
  onRemoveItem,
}: UploadDropzoneProps) {
  let dropZoneRole: 'button' | undefined;
  let dropZoneTabIndex = -1;
  let dropZoneAriaLabel = 'File list (upload complete)';
  if (canAddFiles) {
    dropZoneRole = 'button';
    dropZoneTabIndex = 0;
    dropZoneAriaLabel = 'Choose or drop files to upload';
  }

  return (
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
      onClick={onOpenFilePicker}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenFilePicker();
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
                <UploadQueueRow key={item.id} item={item} onRemove={onRemoveItem} />
              ))}
            </ul>
          )}

          {pendingCount > 0 && !uploadFinished && (
            <p className="m-0 text-xs text-muted">
              <span>{pendingCount} ready</span>
              <span> · {totalCount} total</span>
            </p>
          )}

          {canAddFiles && (
            <p className="m-0 text-xs text-muted">Click the zone or drop more files to add</p>
          )}
        </div>
      )}
    </div>
  );
}
