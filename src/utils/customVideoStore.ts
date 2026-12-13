const DB_NAME = 'vfx-showcase-videos';
const STORE_NAME = 'custom-videos';
const DB_VERSION = 1;

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveCustomCardVideo(
  projectId: string,
  file: Blob,
): Promise<void> {
  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to save custom video'));
    });
    db.close();
  } catch {
    // Gracefully ignore storage quota or private-browsing errors
  }
}

export async function loadAllCustomCardVideos(): Promise<Record<string, Blob>> {
  try {
    const db = await openVideoDb();
    const result = await new Promise<Record<string, Blob>>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const entries: Record<string, Blob> = {};
        const cursorReq = store.openCursor();

        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            if (typeof cursor.key === 'string' && cursor.value instanceof Blob) {
              entries[cursor.key] = cursor.value;
            }
            cursor.continue();
          } else {
            resolve(entries);
          }
        };

        cursorReq.onerror = () =>
          reject(cursorReq.error ?? new Error('Failed to load custom videos'));
      },
    );
    db.close();
    return result;
  } catch {
    return {};
  }
}
