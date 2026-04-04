import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RequestBatcher, createBatchedFetch, createGraphQLBatcher } from '../utils/batch';
import { createFetchClient } from '../factory';

describe('RequestBatcher', () => {
  const client = createFetchClient({ baseURL: 'https://api.example.com' });

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should add requests to queue and flush automatically', async () => {
    const batcher = new RequestBatcher(client.instance, { maxBatchSize: 2 });
    const mockRequest = vi
      .spyOn(client.instance, 'request')
      .mockResolvedValue({ data: 'ok' } as any);

    const p1 = batcher.add({ url: '/1' });
    const p2 = batcher.add({ url: '/2' });

    expect(batcher.getPendingCount()).toBe(0); // Should have flushed
    expect(mockRequest).toHaveBeenCalledTimes(2);

    await expect(p1).resolves.toBe('ok');
    await expect(p2).resolves.toBe('ok');
  });

  it('should flush after delay if maxBatchSize is not reached', async () => {
    const batcher = new RequestBatcher(client.instance, {
      maxBatchSize: 10,
      batchDelay: 50,
    });
    const mockRequest = vi
      .spyOn(client.instance, 'request')
      .mockResolvedValue({ data: 'ok' } as any);

    batcher.add({ url: '/1' });
    expect(batcher.getPendingCount()).toBe(1);

    vi.advanceTimersByTime(50);
    expect(batcher.getPendingCount()).toBe(0);
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it('should use custom batchExecutor', async () => {
    const batchExecutor = vi.fn().mockResolvedValue([{ data: 'res1' }, { data: 'res2' }]);
    const batcher = new RequestBatcher(client.instance, {
      maxBatchSize: 2,
      batchExecutor,
    });

    const p1 = batcher.add({ url: '/1' });
    const p2 = batcher.add({ url: '/2' });

    await Promise.all([p1, p2]);

    expect(batchExecutor).toHaveBeenCalledWith(
      [expect.objectContaining({ url: '/1' }), expect.objectContaining({ url: '/2' })],
      client.instance
    );
    await expect(p1).resolves.toBe('res1');
    await expect(p2).resolves.toBe('res2');
  });

  it('should handle errors in batchExecutor', async () => {
    const error = new Error('Batch failed');
    const batchExecutor = vi.fn().mockRejectedValue(error);
    const batcher = new RequestBatcher(client.instance, {
      maxBatchSize: 1,
      batchExecutor,
    });

    const p1 = batcher.add({ url: '/1' });

    await expect(p1).rejects.toThrow('Batch failed');
  });

  it('should clear the queue and reject pending requests', async () => {
    const batcher = new RequestBatcher(client.instance, { maxBatchSize: 10 });
    const p1 = batcher.add({ url: '/1' });

    batcher.clear();

    expect(batcher.getPendingCount()).toBe(0);
    await expect(p1).rejects.toThrow('Batch cleared');
  });

  it('rejects one request when parallel per-item fetch fails', async () => {
    const batcher = new RequestBatcher(client.instance, {
      maxBatchSize: 10,
      batchDelay: 50,
    });
    vi.spyOn(client.instance, 'request')
      .mockResolvedValueOnce({ data: 'ok' } as any)
      .mockRejectedValueOnce(new Error('item fail'));

    const p1 = batcher.add({ url: '/1' });
    const p2 = batcher.add({ url: '/2' });
    vi.advanceTimersByTime(50);

    await expect(p1).resolves.toBe('ok');
    await expect(p2).rejects.toThrow('item fail');
  });
});

describe('createBatchedFetch', () => {
  const client = createFetchClient({ baseURL: 'https://api.example.com' });

  it('flush resolves when the queue is already empty', async () => {
    const batched = createBatchedFetch(client.instance, { maxBatchSize: 10 });
    await expect(batched.flush()).resolves.toBeUndefined();
  });

  it('should provide HTTP helper methods', async () => {
    const batched = createBatchedFetch(client.instance, { maxBatchSize: 1 });
    const mockRequest = vi
      .spyOn(client.instance, 'request')
      .mockResolvedValue({ data: 'ok' } as any);

    await batched.get('/test');
    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', url: '/test' })
    );

    await batched.post('/test', { foo: 'bar' });
    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/test',
        data: { foo: 'bar' },
      })
    );

    await batched.put('/test', { foo: 'bar' });
    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PUT',
        url: '/test',
        data: { foo: 'bar' },
      })
    );

    await batched.patch('/test', { foo: 'bar' });
    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        url: '/test',
        data: { foo: 'bar' },
      })
    );

    await batched.delete('/test');
    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'DELETE', url: '/test' })
    );
  });
});

describe('GraphQLBatcher', () => {
  const client = createFetchClient({ baseURL: 'https://api.example.com' });

  it('should batch multiple GraphQL queries', async () => {
    const batcher = createGraphQLBatcher(client.instance, {
      endpoint: '/graphql',
      maxBatchSize: 2,
    });
    const mockRequest = vi.spyOn(client.instance, 'request').mockResolvedValue({
      data: [{ data: { user: 'a' } }, { data: { user: 'b' } }],
    } as any);

    const q1 = batcher.query({ query: 'query { user(id: 1) }' });
    const q2 = batcher.query({ query: 'query { user(id: 2) }' });

    await Promise.all([q1, q2]);

    expect(mockRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/graphql',
        method: 'POST',
        data: [{ query: 'query { user(id: 1) }' }, { query: 'query { user(id: 2) }' }],
      })
    );

    await expect(q1).resolves.toEqual({ user: 'a' });
    await expect(q2).resolves.toEqual({ user: 'b' });
  });

  it('should handle GraphQL errors', async () => {
    const batcher = createGraphQLBatcher(client.instance, {
      endpoint: '/graphql',
      maxBatchSize: 1,
    });
    vi.spyOn(client.instance, 'request').mockResolvedValue({
      data: [{ errors: [{ message: 'GraphQL Error' }] }],
    } as any);

    const q1 = batcher.query({ query: 'query { fail }' });

    await expect(q1).rejects.toEqual([{ message: 'GraphQL Error' }]);
  });

  it('should handle single object response (non-array)', async () => {
    const batcher = createGraphQLBatcher(client.instance, {
      endpoint: '/graphql',
      maxBatchSize: 1,
    });
    vi.spyOn(client.instance, 'request').mockResolvedValue({
      data: { data: { result: 'ok' } },
    } as any);

    const q1 = batcher.query({ query: 'query { ok }' });
    await expect(q1).resolves.toEqual({ result: 'ok' });
  });

  it('rejects all queries when client.request fails', async () => {
    const batcher = createGraphQLBatcher(client.instance, {
      endpoint: '/graphql',
      maxBatchSize: 2,
    });
    vi.spyOn(client.instance, 'request').mockRejectedValue(new Error('network down'));

    const q1 = batcher.query({ query: '{ a }' });
    const q2 = batcher.query({ query: '{ b }' });

    await expect(q1).rejects.toThrow('network down');
    await expect(q2).rejects.toThrow('network down');
  });

  it('flush resolves when the GraphQL queue is empty', async () => {
    const batcher = createGraphQLBatcher(client.instance, {
      endpoint: '/graphql',
    });
    await expect(batcher.flush()).resolves.toBeUndefined();
  });

  it('does not schedule duplicate flush timers', async () => {
    vi.useFakeTimers();
    try {
      const batcher = createGraphQLBatcher(client.instance, {
        endpoint: '/graphql',
        maxBatchSize: 10,
        batchDelay: 100,
      });
      const spy = vi.spyOn(client.instance, 'request').mockResolvedValue({
        data: [{ data: 1 }, { data: 2 }],
      } as any);

      const q1 = batcher.query({ query: 'one' });
      const q2 = batcher.query({ query: 'two' });
      expect(spy).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      await Promise.all([q1, q2]);

      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
