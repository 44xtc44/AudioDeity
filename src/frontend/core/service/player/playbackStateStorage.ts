// playbackStateStorage.ts

/**
 * Playback State Persistence
 *
 * Stores the last active playlist, track ID, playback timestamp (currentTime),
 * and repeat/shuffle preferences in IndexedDB, using throttled saves
 * during playback and an immediate save on pagehide/pause.
 */

import type { RepeatMode } from './audioQueueController';

export interface PersistedPlaybackState {
  playlistId: string | null;
  trackId: string | null;
  currentTime: number;
  repeat: RepeatMode;
  shuffle: boolean;
  updatedAt: number;
}

const DB_NAME = 'audio-player-db';
const DB_VERSION = 2; // Bump version if adding the 'playbackState' store to an existing DB
const STATE_STORE = 'playbackState';
const STATE_KEY = 'lastSession';

function openStateDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('playlists')) {
        db.createObjectStore('playlists', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePlaybackState(
  state: Omit<PersistedPlaybackState, 'updatedAt'>,
): Promise<void> {
  const db = await openStateDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STATE_STORE, 'readwrite');
    tx.objectStore(STATE_STORE).put(
      { ...state, updatedAt: Date.now() },
      STATE_KEY,
    );
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadPlaybackState(): Promise<PersistedPlaybackState | null> {
  const db = await openStateDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STATE_STORE, 'readonly');
    const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
    req.onsuccess = () =>
      resolve((req.result as PersistedPlaybackState) ?? null);
    req.onerror = () => reject(req.error);
  });
}
