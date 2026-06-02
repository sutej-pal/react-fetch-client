export interface UploadResponse {
  ok: boolean;
  bytes: number;
  expectedBytes?: number;
  fileName: string | null;
  message: string;
}

export type FileItemPhase = 'pending' | 'uploading' | 'success' | 'error';

export interface FileUploadItem {
  id: string;
  file: File;
  phase: FileItemPhase;
  percent: number;
  bytesSent: number;
  errorMessage?: string;
  response?: UploadResponse;
}

export interface UploadDerivedState {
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
