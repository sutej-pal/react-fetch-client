export const UPLOAD_USAGE_SNIPPET = `import { createFetchClient, isCanceledError } from 'react-fetch-client';

const client = createFetchClient({ baseURL: '/api' });

const abortControllers = new Map<string, AbortController>();

async function uploadFile(file: File, id: string) {
  const controller = new AbortController();
  abortControllers.set(id, controller);

  const formData = new FormData();
  formData.append('file', file);

  try {
    const { data } = await client.post('/upload', formData, {
      signal: controller.signal,
      timeout: 5 * 60 * 1000, // set timeout to 5 minutes (default 30s times out)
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
}`;
