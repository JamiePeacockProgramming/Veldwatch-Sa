const DB_NAME = 'veldwatch_telemetry_db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const LS_PREFIX = 'veldwatch_snapshot_v1:';

export interface CachedSnapshotEnvelope<T> {
  key: string;
  data: T;
  sourceName: string;
  sourceUrl: string;
  verifiedAtUtc: string;
  verifiedAtSast: string;
  savedEpochMs: number;
}

function openTelemetryDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readPersistedSnapshot<T>(
  key: string
): Promise<CachedSnapshotEnvelope<T> | null> {
  // 1. Try IndexedDB primary store
  const db = await openTelemetryDb();
  if (db) {
    const fromIdb = await new Promise<CachedSnapshotEnvelope<T> | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve((req.result as CachedSnapshotEnvelope<T>) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromIdb) return fromIdb;
  }

  // 2. Fallback to localStorage mirror
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as CachedSnapshotEnvelope<T>;
  } catch {
    return null;
  }
}

export async function writePersistedSnapshot<T>(
  envelope: CachedSnapshotEnvelope<T>
): Promise<void> {
  // Mirror to localStorage synchronously for instant cold boot
  try {
    localStorage.setItem(LS_PREFIX + envelope.key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors cleanly
  }

  // Persist to IndexedDB asynchronously for larger historical payloads
  const db = await openTelemetryDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(envelope);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}
