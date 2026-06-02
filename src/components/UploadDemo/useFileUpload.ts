import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FetchError, isCanceledError } from 'react-fetch-client';
import { batchDemoClient, BATCH_DEMO_UPLOAD_TIMEOUT_MS } from '../../api';
import type { FileUploadItem, UploadResponse } from './uploadTypes';
import {
  createFileId,
  deriveUploadState,
  filesFromFileList,
  percentFromProgress,
} from './uploadUtils';

export function useFileUpload() {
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
    (e: ChangeEvent<HTMLInputElement>) => {
      addFiles(filesFromFileList(e.target.files), derived.canAddFiles);
      if (inputRef.current) inputRef.current.value = '';
    },
    [addFiles, derived.canAddFiles]
  );

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      addFiles(filesFromFileList(e.dataTransfer.files), derived.canAddFiles);
    },
    [addFiles, derived.canAddFiles]
  );

  const openFilePicker = useCallback(() => {
    if (derived.canAddFiles) inputRef.current?.click();
  }, [derived.canAddFiles]);

  return {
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
  };
}

export type FileUploadController = ReturnType<typeof useFileUpload>;
