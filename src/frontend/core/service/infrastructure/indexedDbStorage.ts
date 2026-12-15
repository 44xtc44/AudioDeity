import type { TrackItem } from '../playlist/types';
import { revokeOPFSAudioUrl } from './opfsPlayback';

export interface StoredPlaylist {
  id: string;
  name: string;
  tracks: TrackItem[];
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = 'opfs-audio-player-db';
const DB_VERSION = 1;
const STORE_NAME = 'playlists';

/**
 * Opens (and initializes if needed) the IndexedDB database.
 */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

/**
 * Helper to wrap an IDBRequest in a Promise and close the DB on transaction completion.
 */
async function withStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const request = operation(store);

    let result: T;
    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () => {
      reject(request.error ?? new Error('IndexedDB operation failed.'));
    };

    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
    };
  });
}

/**
 * Retrieves all saved playlists sorted by most recently updated.
 */
export async function getAllPlaylists(): Promise<StoredPlaylist[]> {
  const playlists = await withStore<StoredPlaylist[]>('readonly', (store) =>
    store.getAll(),
  );
  return playlists.sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Retrieves a single playlist by ID, or null if not found.
 */
export async function getPlaylistById(
  playlistId: string,
): Promise<StoredPlaylist | null> {
  const playlist = await withStore<StoredPlaylist | undefined>(
    'readonly',
    (store) => store.get(playlistId),
  );
  return playlist ?? null;
}

/**
 * Creates or overwrites a playlist record.
 */
export async function savePlaylist(
  playlist: Omit<StoredPlaylist, 'createdAt' | 'updatedAt'> & {
    createdAt?: number;
    updatedAt?: number;
  },
): Promise<StoredPlaylist> {
  const now = Date.now();
  const existing = await getPlaylistById(playlist.id);

  const record: StoredPlaylist = {
    id: playlist.id,
    name: playlist.name,
    tracks: playlist.tracks,
    createdAt: existing?.createdAt ?? playlist.createdAt ?? now,
    updatedAt: playlist.updatedAt ?? now,
  };

  await withStore('readwrite', (store) => store.put(record));
  return record;
}

/**
 * Appends new tracks (including `opfsPath` references) to an existing playlist,
 * or creates the playlist if it doesn't exist yet.
 */
export async function appendTracksToPlaylist(
  playlistId: string,
  newTracks: TrackItem[],
  defaultName = 'My Playlist',
): Promise<StoredPlaylist> {
  const existing = await getPlaylistById(playlistId);
  const existingIds = new Set((existing?.tracks ?? []).map((t) => t.id));
  const dedupedNew = newTracks.filter((t) => !existingIds.has(t.id));

  return savePlaylist({
    id: playlistId,
    name: existing?.name ?? defaultName,
    tracks: [...(existing?.tracks ?? []), ...dedupedNew],
    createdAt: existing?.createdAt,
  });
}

/**
 * Removes a track from a playlist and cleans up its OPFS file and Blob URL
 * if no other playlist references that `opfsPath`.
 */
export async function removeTrackFromPlaylist(
  playlistId: string,
  trackId: string,
  deleteOrphanedOPFSFile = true,
): Promise<StoredPlaylist | null> {
  const existing = await getPlaylistById(playlistId);
  if (!existing) return null;

  const removedTrack = existing.tracks.find((t) => t.id === trackId);
  const updatedTracks = existing.tracks.filter((t) => t.id !== trackId);

  const updated = await savePlaylist({
    ...existing,
    tracks: updatedTracks,
  });

  if (deleteOrphanedOPFSFile && removedTrack?.opfsPath) {
    await cleanupOPFSIfUnreferenced(removedTrack.opfsPath);
  }

  return updated;
}

/**
 * Deletes an entire playlist and removes any orphaned OPFS audio files.
 */
export async function deletePlaylist(
  playlistId: string,
  deleteOrphanedOPFSFiles = true,
): Promise<void> {
  const existing = await getPlaylistById(playlistId);
  if (!existing) return;

  await withStore('readwrite', (store) => store.delete(playlistId));

  if (deleteOrphanedOPFSFiles) {
    for (const track of existing.tracks) {
      if (track.opfsPath) {
        await cleanupOPFSIfUnreferenced(track.opfsPath);
      }
    }
  }
}

/**
 * Checks if an `opfsPath` is still referenced by any remaining playlist.
 * If unreferenced, revokes its Object URL and deletes the file from OPFS.
 */
async function cleanupOPFSIfUnreferenced(opfsPath: string): Promise<void> {
  const allPlaylists = await getAllPlaylists();
  const isStillReferenced = allPlaylists.some((pl) =>
    pl.tracks.some((t) => t.opfsPath === opfsPath),
  );

  if (isStillReferenced) return;

  revokeOPFSAudioUrl(opfsPath);

  if (!navigator.storage?.getDirectory) return;

  try {
    const segments = opfsPath.split('/').filter(Boolean);
    const fileName = segments.pop();
    if (!fileName) return;

    let dirHandle = await navigator.storage.getDirectory();
    for (const segment of segments) {
      dirHandle = await dirHandle.getDirectoryHandle(segment);
    }
    await dirHandle.removeEntry(fileName);
  } catch {
    // Ignore NotFoundError if the file was already removed from OPFS
  }
}
