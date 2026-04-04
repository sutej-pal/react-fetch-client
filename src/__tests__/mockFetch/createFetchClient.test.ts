/**
 * Unit tests for createFetchClient
 * Uses Vitest + mocked global fetch (no real network).
 */
import { afterAll, beforeAll, vi } from 'vitest';
import { createFetchClient } from '../../factory';
import {
  setMockFetch,
  jsonResponse,
  emptyResponse,
  emptyJsonResponse,
  installMockFetch,
  restoreFetch,
} from '../mockFetch.setup';

beforeAll(installMockFetch);
afterAll(restoreFetch);

describe('createFetchClient', () => {
  const baseURL = 'https://api.example.com';

  beforeEach(() => {
    setMockFetch(async () => jsonResponse({ ok: true }));
  });

  describe('client creation', () => {
    it('should create a client with the correct baseURL', () => {
      const client = createFetchClient({ baseURL });
      expect(client.instance.defaults.baseURL).toBe(baseURL);
    });

    it('should create a client with custom headers', () => {
      const client = createFetchClient({
        baseURL,
        headers: { Authorization: 'Bearer token123', 'X-Custom': 'value' },
      });
      expect(client.instance.defaults.headers['Authorization']).toBe('Bearer token123');
      expect(client.instance.defaults.headers['X-Custom']).toBe('value');
    });

    it('should create a client with custom timeout', () => {
      const client = createFetchClient({ baseURL, timeout: 5000 });
      expect(client.instance.defaults.timeout).toBe(5000);
    });

    it('should use default timeout of 30000ms when not provided', () => {
      const client = createFetchClient({ baseURL });
      expect(client.instance.defaults.timeout).toBe(30000);
    });

    it('should expose all HTTP methods', () => {
      const client = createFetchClient({ baseURL });
      expect(typeof client.get).toBe('function');
      expect(typeof client.post).toBe('function');
      expect(typeof client.patch).toBe('function');
      expect(typeof client.put).toBe('function');
      expect(typeof client.delete).toBe('function');
    });
  });

  describe('request execution', () => {
    it('should build correct URL with baseURL and path', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({ data: true });
      });

      const client = createFetchClient({ baseURL });
      await client.get('/posts');

      expect(capturedUrl).toBe('https://api.example.com/posts');
    });

    it('should append query params to URL', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.get('/posts', { params: { userId: 1, page: 2 } });

      expect(capturedUrl).toContain('userId=1');
      expect(capturedUrl).toContain('page=2');
    });

    it('should make GET request and return parsed JSON', async () => {
      const data = { id: 1, title: 'Post 1' };
      setMockFetch(async () => jsonResponse(data));

      const client = createFetchClient({ baseURL });
      const response = await client.get('/posts/1');

      expect(response.data).toEqual(data);
      expect(response.status).toBe(200);
      expect(response.headers).toBeDefined();
      expect(response.config).toBeDefined();
    });

    it('should return Blob when responseType is blob', async () => {
      setMockFetch(async () => jsonResponse('binary-content'));

      const client = createFetchClient({ baseURL });
      const response = await client.get<Blob>('/file.pdf', { responseType: 'blob' });

      expect(response.data).toBeInstanceOf(Blob);
      expect(response.status).toBe(200);
    });

    it('should return ArrayBuffer when responseType is arraybuffer', async () => {
      setMockFetch(async () => jsonResponse('bin'));

      const client = createFetchClient({ baseURL });
      const response = await client.get<ArrayBuffer>('/file', { responseType: 'arraybuffer' });

      expect(response.data).toBeInstanceOf(ArrayBuffer);
      expect(response.status).toBe(200);
      expect((response.data as ArrayBuffer).byteLength).toBeGreaterThan(0);
    });

    it('should make POST request with body', async () => {
      const body = { title: 'New Post', body: 'Content' };
      setMockFetch(async (_input, init) => {
        const rawBody = init?.body;
        let parsed: unknown = null;
        if (typeof rawBody === 'string') {
          try {
            parsed = JSON.parse(rawBody);
          } catch {
            parsed = rawBody;
          }
        }
        return jsonResponse({ id: 3, ...(parsed as object) }, 201);
      });

      const client = createFetchClient({ baseURL });
      const response = await client.post('/posts', body);

      expect(response.data).toEqual(
        expect.objectContaining({ title: 'New Post', body: 'Content' })
      );
      expect(response.status).toBe(201);
    });

    it('should make PATCH request with body', async () => {
      setMockFetch(async (_, init) => {
        const rawBody = init?.body;
        let parsed: unknown = rawBody;
        if (typeof rawBody === 'string') {
          try {
            parsed = JSON.parse(rawBody);
          } catch {
            parsed = rawBody;
          }
        }
        const responseBody = { id: 1 };
        if (parsed && typeof parsed === 'object') {
          Object.assign(responseBody, parsed);
        }
        return jsonResponse(responseBody);
      });

      const client = createFetchClient({ baseURL });
      const response = await client.patch('/posts/1', { title: 'Updated' });

      expect(response.data).toEqual(expect.objectContaining({ title: 'Updated' }));
    });

    it('should make PUT request with body', async () => {
      setMockFetch(async (_, init) => {
        const rawBody = init?.body;
        let parsed: unknown = rawBody;
        if (typeof rawBody === 'string') {
          try {
            parsed = JSON.parse(rawBody);
          } catch {
            parsed = rawBody;
          }
        }
        const responseBody = { id: 1 };
        if (parsed && typeof parsed === 'object') {
          Object.assign(responseBody, parsed);
        }
        return jsonResponse(responseBody);
      });

      const client = createFetchClient({ baseURL });
      const response = await client.put('/posts/1', { title: 'Replaced' });

      expect(response.data).toEqual(expect.objectContaining({ title: 'Replaced' }));
    });

    it('should make DELETE request', async () => {
      setMockFetch(async () => jsonResponse({ deleted: true, id: 1 }));

      const client = createFetchClient({ baseURL });
      const response = await client.delete('/posts/1');

      expect(response.data).toEqual({ deleted: true, id: 1 });
    });
  });

  describe('interceptors', () => {
    it('should call onRequest interceptor before sending', async () => {
      const onRequest = vi.fn((config) => ({
        ...config,
        headers: { ...config.headers, 'X-Test': 'yes' },
      }));
      setMockFetch(async (_input, init) => {
        expect((init?.headers as Record<string, string>)?.['X-Test']).toBe('yes');
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL, onRequest });
      await client.get('/posts');

      expect(onRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/posts',
          method: 'GET',
          baseURL,
        })
      );
    });

    it('should call onResponse interceptor on success', async () => {
      const onResponse = vi.fn((response) => response);
      setMockFetch(async () => jsonResponse({ data: 1 }));

      const client = createFetchClient({ baseURL, onResponse });
      await client.get('/posts');

      expect(onResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { data: 1 },
          status: 200,
        })
      );
    });

    it('should call onError interceptor on HTTP error (4xx/5xx)', async () => {
      const onError = vi.fn();
      setMockFetch(async () => emptyResponse(500, 'Internal Server Error'));

      const client = createFetchClient({ baseURL, onError });

      await expect(client.get('/error')).rejects.toMatchObject({
        name: 'FetchError',
        message: expect.any(String),
      });
      expect(onError).toHaveBeenCalled();
    });

    it('should call onError interceptor on network/abort', async () => {
      const onError = vi.fn();
      setMockFetch(async () => {
        throw new DOMException('Aborted', 'AbortError');
      });

      const client = createFetchClient({ baseURL, onError });

      await expect(client.get('/abort')).rejects.toMatchObject({
        name: 'FetchError',
        code: 'ERR_CANCELED',
      });
      expect(onError).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should throw FetchError for 4xx responses', async () => {
      setMockFetch(async () => emptyResponse(404, 'Not Found'));

      const client = createFetchClient({ baseURL });

      await expect(client.get('/missing')).rejects.toMatchObject({
        name: 'FetchError',
        response: expect.objectContaining({ status: 404 }),
        code: 'ERR_HTTP_404',
      });
    });

    it('should throw FetchError for 5xx responses', async () => {
      setMockFetch(async () => emptyResponse(503, 'Service Unavailable'));

      const client = createFetchClient({ baseURL });

      await expect(client.get('/error')).rejects.toMatchObject({
        name: 'FetchError',
        response: expect.objectContaining({ status: 503 }),
      });
    });

    it('should throw FetchError on network failure (no response)', async () => {
      setMockFetch(async () => {
        throw new Error('Network request failed');
      });

      const client = createFetchClient({ baseURL });

      await expect(client.get('/fail')).rejects.toMatchObject({
        name: 'FetchError',
        code: 'ERR_NETWORK',
        message: 'Network request failed',
      });
    });

    it('should handle empty JSON response body', async () => {
      setMockFetch(async () => emptyJsonResponse());

      const client = createFetchClient({ baseURL });
      const response = await client.get('/empty');

      expect(response.data).toBeNull();
      expect(response.status).toBe(200);
    });
  });

  describe('timeout and abort', () => {
    it('should abort request after timeout', async () => {
      setMockFetch(async (_input, init) => {
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, 500);
          init?.signal?.addEventListener?.('abort', () => {
            clearTimeout(t);
            resolve();
          });
        });
        if (init?.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL, timeout: 50 });

      await expect(client.get('/slow')).rejects.toMatchObject({
        name: 'FetchError',
        code: 'ERR_CANCELED',
      });
    });
  });

  describe('URL building edge cases', () => {
    it('should handle baseURL with trailing slash', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL: 'https://api.example.com/' });
      await client.get('/posts');

      expect(capturedUrl).toBe('https://api.example.com/posts');
    });

    it('should handle path without leading slash', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.get('posts');

      expect(capturedUrl).toBe('https://api.example.com/posts');
    });

    it('should skip undefined and null params', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        if (typeof input === 'string') {
          capturedUrl = input;
        } else {
          capturedUrl = (input as Request).url;
        }
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.get('/posts', { params: { a: 1, b: undefined, c: null, d: 0 } });

      expect(capturedUrl).toContain('a=1');
      expect(capturedUrl).toContain('d=0');
      expect(capturedUrl).not.toContain('b=');
      expect(capturedUrl).not.toContain('c=');
    });

    it('should append params with & when URL already has a query string', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        capturedUrl = typeof input === 'string' ? input : (input as Request).url;
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.get('/posts?existing=1', { params: { page: 2 } });

      expect(capturedUrl).toContain('existing=1');
      expect(capturedUrl).toContain('&');
      expect(capturedUrl).toContain('page=2');
    });

    it('should JSON-stringify object and array param values', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        capturedUrl = typeof input === 'string' ? input : (input as Request).url;
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.get('/q', { params: { filter: { a: 1 }, tags: ['x'] } });

      const u = decodeURIComponent(capturedUrl);
      expect(u).toContain('filter');
      expect(u).toContain('tags');
    });

    it('should send Blob body without forcing JSON content-type', async () => {
      let initBody: BodyInit | null | undefined;
      let contentType: string | null = null;
      setMockFetch(async (_input, init) => {
        initBody = init?.body;
        const h = init?.headers;
        if (h && typeof h === 'object' && !Array.isArray(h) && !(h instanceof Headers)) {
          contentType = (h as Record<string, string>)['Content-Type'] ?? null;
        }
        return jsonResponse({}, 201);
      });

      const client = createFetchClient({ baseURL });
      const blob = new Blob(['x'], { type: 'application/octet-stream' });
      await client.post('/upload', blob);

      expect(initBody).toBeInstanceOf(Blob);
      expect(contentType).toBeNull();
    });

    it('should build URL from baseURL when request config omits url', async () => {
      let capturedUrl = '';
      setMockFetch(async (input) => {
        capturedUrl = typeof input === 'string' ? input : (input as Request).url;
        return jsonResponse({});
      });

      const client = createFetchClient({ baseURL });
      await client.instance.request({ method: 'GET', params: { only: 'param' } });

      expect(capturedUrl).toMatch(/^https:\/\/api\.example\.com\/?\?/);
      expect(capturedUrl).toContain('only=param');
    });

    it('should send raw string body for POST', async () => {
      let body: BodyInit | undefined;
      setMockFetch(async (_input, init) => {
        body = init?.body ?? undefined;
        return jsonResponse({}, 201);
      });

      const client = createFetchClient({ baseURL });
      await client.post('/echo', 'plain-text');

      expect(body).toBe('plain-text');
    });
  });
});
