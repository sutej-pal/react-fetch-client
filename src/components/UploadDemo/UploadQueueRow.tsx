import { memo } from 'react';
import { X } from 'lucide-react';
import type { FileUploadItem } from './uploadTypes';
import { FileTypeIcon } from './UploadFileIcons';
import { formatBytes } from './uploadUtils';

export const UploadQueueRow = memo(function UploadQueueRow({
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
