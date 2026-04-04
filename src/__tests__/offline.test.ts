import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OfflineQueue, createOfflineQueue } from '../utils/offline';

describe('OfflineQueue', () => {
  beforeEach(() => {
    // Mock navigator.onLine
    vi.stubGlobal('navigator', { onLine: true });

    // Mock localStorage
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key) => store[key] || null),
      setItem: vi.fn((key, value) => {
        store[key] = value.toString();
      }),
      removeItem: vi.fn((key) => {
        delete store[key];
      }),
      clear: vi.fn(() => {
        for (const key in store) delete store[key];
      }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should initialize with online status', () => {
    const queue = new OfflineQueue();
    expect(queue.getOnlineStatus()).toBe(true);
  });

  it('peek returns null when the queue is empty', () => {
    const queue = new OfflineQueue({ persist: false });
    expect(queue.peek()).toBeNull();
  });

  it('skips window event listeners when window is undefined', () => {
    const win = globalThis.window;
    vi.stubGlobal('window', undefined);
    try {
      expect(() => new OfflineQueue({ persist: false })).not.toThrow();
    } finally {
      vi.stubGlobal('window', win);
    }
  });

  it('should enqueue requests with priority', () => {
    const queue = new OfflineQueue({ persist: false });
    const id1 = queue.enqueue({ url: '/low' }, 1);
    const id2 = queue.enqueue({ url: '/high' }, 10);

    const q = queue.getQueue();
    expect(q[0].id).toBe(id2); // High priority first
    expect(q[1].id).toBe(id1);
  });

  it('should evict lowest priority item when queue is full', () => {
    const queue = new OfflineQueue({ maxQueueSize: 2, persist: false });
    queue.enqueue({ url: '/1' }, 10);
    queue.enqueue({ url: '/2' }, 20);
    queue.enqueue({ url: '/3' }, 15); // Should evict /1 (priority 10)

    const q = queue.getQueue();
    expect(q.length).toBe(2);
    expect(q.find((r) => r.config.url === '/1')).toBeUndefined();
  });

  it('should persist to localStorage', () => {
    const queue = new OfflineQueue({ storageKey: 'test-key' });
    queue.enqueue({ url: '/test' });

    expect(localStorage.setItem).toHaveBeenCalledWith('test-key', expect.stringContaining('/test'));
  });

  it('should load from localStorage on init', () => {
    vi.spyOn(localStorage, 'getItem').mockReturnValue(
      JSON.stringify([
        {
          id: '1',
          config: { url: '/stored' },
          priority: 0,
          retryCount: 0,
          maxRetries: 3,
          timestamp: Date.now(),
        },
      ])
    );

    const queue = new OfflineQueue();
    expect(queue.size()).toBe(1);
    expect(queue.peek()?.id).toBe('1');
  });

  it('should handle online/offline events', () => {
    const queue = new OfflineQueue();
    const listener = vi.fn();
    queue.subscribe(listener);

    // Simulate offline
    vi.stubGlobal('navigator', { onLine: false });
    globalThis.dispatchEvent(new Event('offline'));
    expect(queue.getOnlineStatus()).toBe(false);
    expect(listener).toHaveBeenCalled();

    // Simulate online
    vi.stubGlobal('navigator', { onLine: true });
    globalThis.dispatchEvent(new Event('online'));
    expect(queue.getOnlineStatus()).toBe(true);
  });

  it('should increment retry count and dequeue if max retries reached', () => {
    const queue = new OfflineQueue({ maxRetries: 2, persist: false });
    const id = queue.enqueue({ url: '/test' });

    expect(queue.incrementRetry(id)).toBe(true);
    expect(queue.peek()?.retryCount).toBe(1);

    expect(queue.incrementRetry(id)).toBe(false); // Max reached
    expect(queue.size()).toBe(0);
  });

  it('should dequeue requests', () => {
    const queue = new OfflineQueue({ persist: false });
    const id = queue.enqueue({ url: '/test' });
    expect(queue.size()).toBe(1);

    const removed = queue.dequeue(id);
    expect(removed?.id).toBe(id);
    expect(queue.size()).toBe(0);
  });

  it('should return null when dequeueing non-existent id', () => {
    const queue = new OfflineQueue({ persist: false });
    expect(queue.dequeue('none')).toBeNull();
  });

  it('should return false when incrementing retry for non-existent id', () => {
    const queue = new OfflineQueue({ persist: false });
    expect(queue.incrementRetry('none')).toBe(false);
  });

  it('should clear the queue', () => {
    const queue = new OfflineQueue({ persist: false });
    queue.enqueue({ url: '/1' });
    queue.clear();
    expect(queue.size()).toBe(0);
  });

  it('treats as online when navigator is undefined', () => {
    vi.stubGlobal('navigator', undefined);
    const queue = new OfflineQueue({ persist: false });
    expect(queue.getOnlineStatus()).toBe(true);
  });

  it('ignores invalid JSON in localStorage on init', () => {
    vi.spyOn(localStorage, 'getItem').mockReturnValue('not-json{');
    const queue = new OfflineQueue({ storageKey: 'bad-json' });
    expect(queue.size()).toBe(0);
  });

  it('ignores localStorage setItem errors', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    const queue = new OfflineQueue({ storageKey: 'q', persist: true });
    expect(() => queue.enqueue({ url: '/a' })).not.toThrow();
  });

  it('unsubscribe stops queue notifications', () => {
    const queue = new OfflineQueue({ persist: false });
    const listener = vi.fn();
    const off = queue.subscribe(listener);
    queue.enqueue({ url: '/1' });
    expect(listener).toHaveBeenCalledTimes(1);
    listener.mockClear();
    off();
    queue.enqueue({ url: '/2' });
    expect(listener).not.toHaveBeenCalled();
  });

  it('evicts first enqueued when priorities tie at max capacity', () => {
    const queue = new OfflineQueue({ maxQueueSize: 2, persist: false });
    const id1 = queue.enqueue({ url: '/1' }, 5);
    queue.enqueue({ url: '/2' }, 5);
    queue.enqueue({ url: '/3' }, 5);
    const q = queue.getQueue();
    expect(q).toHaveLength(2);
    expect(q.some((r) => r.id === id1)).toBe(false);
  });
});

describe('createOfflineQueue', () => {
  it('should create a new queue instance', () => {
    const queue = createOfflineQueue();
    expect(queue).toBeInstanceOf(OfflineQueue);
  });
});

describe('getOfflineQueue', () => {
  it('returns the same singleton instance', async () => {
    vi.resetModules();
    const { getOfflineQueue } = await import('../utils/offline');
    const a = getOfflineQueue({ persist: false });
    const b = getOfflineQueue();
    expect(a).toBe(b);
  });
});
