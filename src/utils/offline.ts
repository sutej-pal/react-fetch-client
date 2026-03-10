import type { FetchRequestConfig } from '../types';

export interface QueuedRequest {
  id: string;
  config: FetchRequestConfig;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  priority: number;
}

export interface OfflineQueueOptions {
  /** Maximum queue size (default: 100) */
  maxQueueSize?: number;
  /** Persist queue to localStorage (default: true) */
  persist?: boolean;
  /** Storage key (default: 'fetch-offline-queue') */
  storageKey?: string;
  /** Maximum retries per request (default: 3) */
  maxRetries?: number;
}

const DEFAULT_OPTIONS: Required<OfflineQueueOptions> = {
  maxQueueSize: 100,
  persist: true,
  storageKey: 'fetch-offline-queue',
  maxRetries: 3,
};

/**
 * Offline request queue manager
 */
export class OfflineQueue {
  private queue: QueuedRequest[] = [];
  private options: Required<OfflineQueueOptions>;
  private listeners: Set<(queue: QueuedRequest[]) => void> = new Set();
  private isOnline: boolean;

  constructor(options: OfflineQueueOptions = {}) {
    if (typeof navigator !== 'undefined') {
      this.isOnline = navigator.onLine;
    } else {
      this.isOnline = true;
    }
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.loadFromStorage();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', () => {
      this.isOnline = true;
      this.notifyListeners();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.notifyListeners();
    });
  }

  private loadFromStorage(): void {
    if (!this.options.persist || typeof localStorage === 'undefined') return;

    try {
      const stored = localStorage.getItem(this.options.storageKey);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveToStorage(): void {
    if (!this.options.persist || typeof localStorage === 'undefined') return;

    try {
      localStorage.setItem(this.options.storageKey, JSON.stringify(this.queue));
    } catch {
      // Ignore storage errors
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => listener([...this.queue]));
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if currently online
   */
  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  /**
   * Add a request to the queue
   */
  enqueue(config: FetchRequestConfig, priority = 0): string {
    if (this.queue.length >= this.options.maxQueueSize) {
      // Remove lowest priority item
      const lowestPriority = this.queue.reduce((min, req) => {
        if (req.priority < min.priority) {
          return req;
        }
        return min;
      });
      this.queue = this.queue.filter((req) => req.id !== lowestPriority.id);
    }

    const request: QueuedRequest = {
      id: this.generateId(),
      config,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: this.options.maxRetries,
      priority,
    };

    this.queue.push(request);
    this.queue.sort((a, b) => b.priority - a.priority);
    this.saveToStorage();
    this.notifyListeners();

    return request.id;
  }

  /**
   * Remove a request from the queue
   */
  dequeue(id: string): QueuedRequest | null {
    const index = this.queue.findIndex((req) => req.id === id);
    if (index === -1) return null;

    const [request] = this.queue.splice(index, 1);
    this.saveToStorage();
    this.notifyListeners();

    return request;
  }

  /**
   * Get next request without removing
   */
  peek(): QueuedRequest | null {
    return this.queue[0] ?? null;
  }

  /**
   * Get all queued requests
   */
  getQueue(): QueuedRequest[] {
    return [...this.queue];
  }

  /**
   * Get queue size
   */
  size(): number {
    return this.queue.length;
  }

  /**
   * Clear the queue
   */
  clear(): void {
    this.queue = [];
    this.saveToStorage();
    this.notifyListeners();
  }

  /**
   * Increment retry count for a request
   */
  incrementRetry(id: string): boolean {
    const request = this.queue.find((req) => req.id === id);
    if (!request) return false;

    request.retryCount++;

    if (request.retryCount >= request.maxRetries) {
      this.dequeue(id);
      return false;
    }

    this.saveToStorage();
    return true;
  }

  /**
   * Subscribe to queue changes
   */
  subscribe(listener: (queue: QueuedRequest[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

// Default singleton instance
let defaultQueue: OfflineQueue | null = null;

export function getOfflineQueue(options?: OfflineQueueOptions): OfflineQueue {
  if (!defaultQueue) {
    defaultQueue = new OfflineQueue(options);
  }
  return defaultQueue;
}

export function createOfflineQueue(options?: OfflineQueueOptions): OfflineQueue {
  return new OfflineQueue(options);
}
