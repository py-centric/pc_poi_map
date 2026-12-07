/**
 * Lightweight Promise-based IndexedDB wrapper for resilient client-side persistence.
 */

export const DEFAULT_DB_NAME = 'pycentric_store_locator_db';
const DB_VERSION = 1;
export const FAVORITE_STORES_OBJECT_STORE = 'favoriteStores';

export interface FavoriteStoreRecord {
  id: string;
  addedAt: number;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

let dbPromise: Promise<IDBDatabase> | null = null;
let activeDbName = DEFAULT_DB_NAME;

/**
 * Opens (and caches) the IndexedDB connection, creating required object stores on upgrade.
 */
export function openStoreLocatorDb(dbName: string = DEFAULT_DB_NAME): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('IndexedDB is not available in this environment.'));
  }

  if (dbPromise && activeDbName === dbName) {
    return dbPromise;
  }

  activeDbName = dbName;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const request = window.indexedDB.open(dbName, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(FAVORITE_STORES_OBJECT_STORE)) {
          db.createObjectStore(FAVORITE_STORES_OBJECT_STORE, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onclose = () => {
          dbPromise = null;
        };
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('Failed to open IndexedDB database.'));
      };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });

  return dbPromise;
}

/**
 * Reads all records from the specified IndexedDB object store.
 */
export async function getAllRecords<T>(storeName: string): Promise<T[]> {
  const db = await openStoreLocatorDb();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();

    req.onsuccess = () => {
      resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
    };
    req.onerror = () => {
      reject(req.error || new Error(`Failed to read records from ${storeName}.`));
    };
  });
}

/**
 * Inserts or updates a single record in the specified IndexedDB object store.
 */
export async function putRecord<T>(storeName: string, record: T): Promise<void> {
  const db = await openStoreLocatorDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(record);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to write record to ${storeName}.`));
    tx.onabort = () => reject(tx.error || new Error(`Transaction aborted on ${storeName}.`));
  });
}

/**
 * Deletes a single record by key from the specified IndexedDB object store.
 */
export async function deleteRecord(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openStoreLocatorDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(key);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to delete record from ${storeName}.`));
    tx.onabort = () => reject(tx.error || new Error(`Transaction aborted on ${storeName}.`));
  });
}

/**
 * Atomically replaces all records in the specified IndexedDB object store.
 */
export async function replaceAllRecords<T>(storeName: string, records: T[]): Promise<void> {
  const db = await openStoreLocatorDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const record of records) {
      store.put(record);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to replace records in ${storeName}.`));
    tx.onabort = () => reject(tx.error || new Error(`Transaction aborted on ${storeName}.`));
  });
}
