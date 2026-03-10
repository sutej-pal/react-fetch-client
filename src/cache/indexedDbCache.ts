import type { CacheAdapter } from './types';

export type IndexedDBCacheOptions = {
  /** IndexedDB database name (default: 'rfc-cache') */
  dbName?: string;
  /** Object store name (default: 'entries') */
  storeName?: string;
  /** Key prefix inside the store (default: 'rfc:') */
  prefix?: string;
};

type StoredEntry<T> = {
  key: string;
  data: T;
  /** Absolute timestamp (ms) when this entry expires. `0` = never. */
  expiry: number;
};

function promisifyRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function promisifyTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function openDb(dbName: string, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

/**
 * Create an IndexedDB-backed cache adapter (async).
 *
 * Good for larger caches than storage APIs allow.
 *
 * Note: Values must be structured-cloneable (IndexedDB restriction).
 */
export function createIndexedDBCache<T = unknown>(
  options: IndexedDBCacheOptions = {}
): CacheAdapter<T> {
  const dbName = options.dbName ?? 'rfc-cache';
  const storeName = options.storeName ?? 'entries';
  const prefix = options.prefix ?? 'rfc:';

  const dbPromise = openDb(dbName, storeName);

  function prefixedKey(key: string): string {
    return `${prefix}${key}`;
  }

  return {
    async get(key: string): Promise<T | null> {
      const db = await dbPromise;
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const entry = (await promisifyRequest(store.get(prefixedKey(key)))) as
        | StoredEntry<T>
        | undefined;
      await promisifyTx(tx);

      if (!entry) return null;
      if (entry.expiry !== 0 && Date.now() > entry.expiry) {
        // Best-effort cleanup
        try {
          const txDel = db.transaction(storeName, 'readwrite');
          txDel.objectStore(storeName).delete(prefixedKey(key));
          await promisifyTx(txDel);
        } catch {
          // ignore
        }
        return null;
      }
      return entry.data;
    },

    async set(key: string, value: T, opts?: { ttl?: number }): Promise<void> {
      const db = await dbPromise;
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      let expiry = 0;
      if (opts?.ttl) {
        expiry = Date.now() + opts.ttl;
      }
      const entry: StoredEntry<T> = {
        key: prefixedKey(key),
        data: value,
        expiry,
      };
      store.put(entry);
      await promisifyTx(tx);
    },

    async delete(key: string): Promise<void> {
      const db = await dbPromise;
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(prefixedKey(key));
      await promisifyTx(tx);
    },

    async clear(): Promise<void> {
      const db = await dbPromise;
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);

      // Iterate and remove only our prefixed keys
      await new Promise<void>((resolve, reject) => {
        const cursorReq = store.openCursor();
        cursorReq.onerror = () => reject(cursorReq.error ?? new Error('IndexedDB cursor failed'));
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor) return resolve();
          const k = String(cursor.key);
          if (k.startsWith(prefix)) cursor.delete();
          cursor.continue();
        };
      });
      await promisifyTx(tx);
    },
  };
}
