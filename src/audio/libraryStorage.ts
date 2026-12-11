import { SavedFolderPermission, SavedFolderSourceKind, SavedFolderSummary, Track } from '../types/audio';

const DB_NAME = 'bitperfect_library_db';
const DB_VERSION = 1;
const STORE_FOLDERS = 'folders';
const STORE_TRACKS = 'tracks';

export interface FSAHandlePermission {
  queryPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

export interface FSAFileHandle extends FSAHandlePermission {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
}

export interface FSADirHandle extends FSAHandlePermission {
  kind: 'directory';
  name: string;
  values: () => AsyncIterable<FSADirHandle | FSAFileHandle>;
  isSameEntry?: (other: unknown) => Promise<boolean>;
}

export interface StoredFolderRecord {
  id: string;
  name: string;
  folderPath: string;
  addedAt: number;
  trackCount: number;
  sourceKind: SavedFolderSourceKind;
  handle?: FSADirHandle;
}

export interface StoredTrackRecord {
  id: string;
  track: Track;
  savedFolderId?: string;
  relativePath?: string;
  fileHandle?: FSAFileHandle;
  cachedFile?: File | Blob;
  addedAt: number;
}

export function hashString(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function openLibraryDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
          db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_TRACKS)) {
          const trackStore = db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
          trackStore.createIndex('savedFolderId', 'savedFolderId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function queryDirPermission(
  handle?: FSADirHandle
): Promise<SavedFolderPermission> {
  if (!handle) return 'unavailable';
  if (typeof handle.queryPermission !== 'function') return 'granted';
  try {
    const state = await handle.queryPermission({ mode: 'read' });
    return state === 'granted' ? 'granted' : 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function requestDirPermission(
  handle?: FSADirHandle
): Promise<boolean> {
  if (!handle) return false;
  if (typeof handle.requestPermission !== 'function') return true;
  try {
    const state = await handle.requestPermission({ mode: 'read' });
    return state === 'granted';
  } catch {
    return false;
  }
}

export async function walkDirectoryHandle(
  rootHandle: FSADirHandle,
  prefix = rootHandle.name
): Promise<{ file: File; fileHandle: FSAFileHandle; relativePath: string }[]> {
  const collected: { file: File; fileHandle: FSAFileHandle; relativePath: string }[] = [];

  const walk = async (dir: FSADirHandle, currentPath: string) => {
    for await (const entry of dir.values()) {
      if (entry.kind === 'file') {
        const file = await entry.getFile();
        collected.push({
          file,
          fileHandle: entry,
          relativePath: `${currentPath}/${entry.name}`,
        });
      } else if (entry.kind === 'directory') {
        await walk(entry, `${currentPath}/${entry.name}`);
      }
    }
  };

  await walk(rootHandle, prefix);
  return collected;
}

export async function saveFolderAndTracksToDb(
  folder: StoredFolderRecord,
  records: StoredTrackRecord[]
): Promise<{ savedBlobs: boolean; quotaExceeded: boolean }> {
  const db = await openLibraryDb();
  if (!db) return { savedBlobs: false, quotaExceeded: false };

  let quotaExceeded = false;
  let savedBlobs = false;

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_FOLDERS, STORE_TRACKS], 'readwrite');
      const folderStore = tx.objectStore(STORE_FOLDERS);
      const trackStore = tx.objectStore(STORE_TRACKS);

      folderStore.put(folder);
      for (const rec of records) {
        // Strip ephemeral blob URL before storing
        const cleanTrack: Track = { ...rec.track, objectUrl: undefined, needsReconnect: false };
        trackStore.put({ ...rec, track: cleanTrack });
        if (rec.cachedFile) savedBlobs = true;
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Likely QuotaExceededError when storing large audio blobs; retry storing metadata + folder handle only
    quotaExceeded = true;
    savedBlobs = false;
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction([STORE_FOLDERS, STORE_TRACKS], 'readwrite');
        const folderStore = tx.objectStore(STORE_FOLDERS);
        const trackStore = tx.objectStore(STORE_TRACKS);
        folderStore.put(folder);
        for (const rec of records) {
          const cleanTrack: Track = { ...rec.track, objectUrl: undefined, needsReconnect: false };
          trackStore.put({
            ...rec,
            track: cleanTrack,
            cachedFile: undefined,
          });
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  } finally {
    db.close();
  }

  return { savedBlobs, quotaExceeded };
}

export async function loadPersistedLibrary(): Promise<{
  folders: StoredFolderRecord[];
  trackRecords: StoredTrackRecord[];
}> {
  const db = await openLibraryDb();
  if (!db) return { folders: [], trackRecords: [] };

  try {
    const folders = await new Promise<StoredFolderRecord[]>((resolve) => {
      const tx = db.transaction(STORE_FOLDERS, 'readonly');
      const req = tx.objectStore(STORE_FOLDERS).getAll();
      req.onsuccess = () => resolve((req.result as StoredFolderRecord[]) || []);
      req.onerror = () => resolve([]);
    });

    const trackRecords = await new Promise<StoredTrackRecord[]>((resolve) => {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const req = tx.objectStore(STORE_TRACKS).getAll();
      req.onsuccess = () => resolve((req.result as StoredTrackRecord[]) || []);
      req.onerror = () => resolve([]);
    });

    folders.sort((a, b) => b.addedAt - a.addedAt);
    trackRecords.sort((a, b) => b.addedAt - a.addedAt);
    return { folders, trackRecords };
  } finally {
    db.close();
  }
}

export async function getStoredFolderById(folderId: string): Promise<StoredFolderRecord | null> {
  const db = await openLibraryDb();
  if (!db) return null;
  try {
    return await new Promise<StoredFolderRecord | null>((resolve) => {
      const tx = db.transaction(STORE_FOLDERS, 'readonly');
      const req = tx.objectStore(STORE_FOLDERS).get(folderId);
      req.onsuccess = () => resolve((req.result as StoredFolderRecord) || null);
      req.onerror = () => resolve(null);
    });
  } finally {
    db.close();
  }
}

export async function removeSavedFolderFromDb(folderId: string): Promise<string[]> {
  const db = await openLibraryDb();
  if (!db) return [];

  const removedTrackIds: string[] = [];
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_FOLDERS, STORE_TRACKS], 'readwrite');
      const folderStore = tx.objectStore(STORE_FOLDERS);
      const trackStore = tx.objectStore(STORE_TRACKS);
      folderStore.delete(folderId);

      const index = trackStore.index('savedFolderId');
      const cursorReq = index.openCursor(IDBKeyRange.only(folderId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          removedTrackIds.push((cursor.value as StoredTrackRecord).id);
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } finally {
    db.close();
  }
  return removedTrackIds;
}

export async function buildFolderSummaries(
  folders: StoredFolderRecord[]
): Promise<SavedFolderSummary[]> {
  return Promise.all(
    folders.map(async (f) => {
      let permission: SavedFolderPermission = 'cached';
      if (f.sourceKind === 'directory-handle') {
        permission = await queryDirPermission(f.handle);
      } else if (f.sourceKind === 'files' && !f.handle) {
        permission = 'cached';
      }
      return {
        id: f.id,
        name: f.name,
        folderPath: f.folderPath,
        addedAt: f.addedAt,
        trackCount: f.trackCount,
        sourceKind: f.sourceKind,
        permission,
      };
    })
  );
}
