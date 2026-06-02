import type { ProgressEvent } from 'react-fetch-client';
import type { FileItemPhase, FileUploadItem, UploadDerivedState } from './uploadTypes';

export const PHASE_PROGRESS_STYLES: Record<
  FileItemPhase,
  { percentClass: string; barClass: string }
> = {
  pending: { percentClass: 'text-primary', barClass: 'bg-primary' },
  uploading: { percentClass: 'text-primary', barClass: 'bg-primary' },
  success: { percentClass: 'text-emerald-500', barClass: 'bg-emerald-500' },
  error: { percentClass: 'text-red-400', barClass: 'bg-red-500' },
};

export const DROP_ZONE_BASE =
  'relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all duration-200';

export function createFileId(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

export function percentFromProgress(event: ProgressEvent): number {
  if (event.progress != null) {
    return Math.min(100, Math.round(event.progress * 100));
  }
  if (event.lengthComputable && event.total != null && event.total > 0) {
    return Math.min(100, Math.round((event.loaded / event.total) * 100));
  }
  return 0;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildDropZoneClasses(isDragOver: boolean, canAddFiles: boolean): string {
  if (!canAddFiles) {
    return `${DROP_ZONE_BASE} border-edge bg-panel/30 cursor-default`;
  }
  if (isDragOver) {
    return `${DROP_ZONE_BASE} cursor-pointer border-primary bg-primary/10 scale-[1.01] shadow-lg shadow-primary/10`;
  }
  return `${DROP_ZONE_BASE} cursor-pointer border-edge bg-panel/40 hover:border-primary/40 hover:bg-panel/60`;
}

export function statusLabelForPhase(phase: FileItemPhase, errorMessage?: string): string {
  if (phase === 'error' && errorMessage) return errorMessage;
  if (phase === 'uploading') return 'In progress';
  if (phase === 'success') return 'Complete';
  if (phase === 'error') return 'Failed';
  return 'Waiting';
}

export function deriveUploadState(items: FileUploadItem[], isUploading: boolean): UploadDerivedState {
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

export function filesFromFileList(list: FileList | null): File[] {
  if (!list) return [];
  return Array.from(list);
}

export function uploadedSummary(count: number): string {
  if (count === 1) return '1 file uploaded';
  return `${count} files uploaded`;
}
