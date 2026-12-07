import type { BusinessTypeId, OptimizedRouteResult, PetStop } from '../types.ts';

const DB_NAME = 'route_optimizer_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'route_snapshots';
const LATEST_KEY = 'latest_planned_route_gauteng';

export interface CachedRouteSnapshot {
  id: string;
  updatedAt: number;
  selectedBusinessId: BusinessTypeId;
  selectedCompanyId?: string;
  selectedCityId: string;
  fleetSize: number;
  clientStopCount: number;
  departureMinutes: number;
  maxShiftHours: number;
  hasOptimized: boolean;
  vanColorMap: Record<string, string>;
  legNotesMap: Record<string, string>;
  stops: PetStop[];
  manualStops: PetStop[];
  originalStops: PetStop[];
  routeResult: OptimizedRouteResult;
}

function openRouteCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB route cache.'));
    };
  });
}

export async function saveRouteSnapshotToIndexedDB(
  snapshot: Omit<CachedRouteSnapshot, 'id' | 'updatedAt'>
): Promise<CachedRouteSnapshot | null> {
  try {
    const db = await openRouteCacheDb();
    const record: CachedRouteSnapshot = {
      ...snapshot,
      id: LATEST_KEY,
      updatedAt: Date.now()
    };

    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);

      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch (err) {
    console.warn('IndexedDB save fallback warning:', err);
    return null;
  }
}

export async function loadLatestRouteSnapshotFromIndexedDB(): Promise<CachedRouteSnapshot | null> {
  try {
    const db = await openRouteCacheDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(LATEST_KEY);

      req.onsuccess = () => {
        resolve((req.result as CachedRouteSnapshot) || null);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch (err) {
    console.warn('IndexedDB load fallback warning:', err);
    return null;
  }
}

export async function clearRouteSnapshotFromIndexedDB(): Promise<boolean> {
  try {
    const db = await openRouteCacheDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(LATEST_KEY);

      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch (err) {
    console.warn('IndexedDB clear warning:', err);
    return false;
  }
}
