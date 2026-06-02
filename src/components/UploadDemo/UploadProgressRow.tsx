import { memo } from 'react';
import { X } from 'lucide-react';
import type { FileItemPhase } from './uploadTypes';
import { FileTypeIcon } from './UploadFileIcons';
import { formatBytes, PHASE_PROGRESS_STYLES } from './uploadUtils';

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

export const UploadProgressRow = memo(function UploadProgressRow({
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
