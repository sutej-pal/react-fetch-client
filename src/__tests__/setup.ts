/**
 * Vitest global test setup
 *
 * - Configures MSW server for API mocking
 * - Imports @testing-library/jest-dom for extended DOM matchers
 * - Compatible with React 18 + @testing-library/react
 */
import { afterAll, afterEach, beforeAll } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------
export const mockPosts = [
  { id: 1, title: 'Post 1', body: 'Body 1' },
  { id: 2, title: 'Post 2', body: 'Body 2' },
];

export const mockPost = { id: 1, title: 'Post 1', body: 'Body 1' };

// ---------------------------------------------------------------------------
// MSW request handlers
// ---------------------------------------------------------------------------
export const handlers = [
  http.get('https://api.example.com/posts', () => {
    return HttpResponse.json(mockPosts);
  }),

  http.get('https://api.example.com/posts/:id', ({ params }) => {
    const post = mockPosts.find((p) => p.id === Number(params.id));
    if (post) {
      return HttpResponse.json(post);
    }
    return new HttpResponse(null, { status: 404 });
  }),

  http.post('https://api.example.com/posts', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: 3, ...body }, { status: 201 });
  }),

  http.patch('https://api.example.com/posts/:id', async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: Number(params.id), ...body });
  }),

  http.put('https://api.example.com/posts/:id', async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: Number(params.id), ...body });
  }),

  http.delete('https://api.example.com/posts/:id', ({ params }) => {
    return HttpResponse.json({ deleted: true, id: Number(params.id) });
  }),

  http.get('https://api.example.com/error', () => {
    return new HttpResponse(null, { status: 500 });
  }),

  http.post('https://api.example.com/error', () => {
    return new HttpResponse(null, { status: 500 });
  }),

  http.get('https://api.example.com/slow', async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return HttpResponse.json({ message: 'slow response' });
  }),

  http.get('https://api.example.com/retry', () => {
    return new HttpResponse(null, { status: 503 });
  }),
];

// ---------------------------------------------------------------------------
// MSW server lifecycle
// ---------------------------------------------------------------------------
export const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
