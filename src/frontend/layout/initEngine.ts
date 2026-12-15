// initEngine.ts

/**
 * Startup Wiring audio engine/services on initial load.
 */

import { AudioEngine } from '@core/engine/audioEngine';
import {
  appendTracksToPlaylist,
  getPlaylistById,
} from '@core/service/infrastructure/indexedDbStorage';
import {
  getStorageQuotaReport,
  reconcileOPFSWithIndexedDB,
} from '@core/service/infrastructure/opfsMaintenance';
import { AudioQueueController } from '@core/service/player/audioQueueController';
import {
  loadPlaybackState,
  savePlaybackState,
} from '@core/service/player/playbackStateStorage';
import type { PlaylistAddedDetail } from '@core/service/playlist/types';

const DEFAULT_PLAYLIST_ID = 'default-playlist';
export const audioEl = document.querySelector<HTMLAudioElement>(
  '#global-audio-player',
)!;
audioEl.style.display = 'none'; // hides from layout (also fixes iOS)
audioEl.muted = false; // autoplay enabled

export const audioEngine = new AudioEngine(audioEl);
export const queueController = new AudioQueueController(audioEl);

/**
 * Delete orphaned OPFS files.
 */
export async function sweepOrphanedOPFSfiles(): Promise<void> {
  const audit = await reconcileOPFSWithIndexedDB('audio-tracks', true);
  if (audit.deletedOrphanFiles.length > 0) {
    console.info(
      `Reclaimed ${audit.reclaimedBytes} bytes from orphaned OPFS files.`,
    );
  }
}

/**
 * Invoke after reconcileOPFSWithIndexedDB call!
 */
export async function restorePlayerState(): Promise<void> {
  const savedSession = await loadPlaybackState();
  const targetPlaylistId = savedSession?.playlistId ?? DEFAULT_PLAYLIST_ID;
  const savedPlaylist = await getPlaylistById(targetPlaylistId);

  if (savedPlaylist && savedPlaylist.tracks.length > 0) {
    if (savedSession && savedSession.playlistId === savedPlaylist.id) {
      await queueController.restoreSession(
        savedPlaylist.id,
        savedPlaylist.tracks,
        savedSession,
      );
    } else {
      await queueController.loadPlaylist(
        savedPlaylist.id,
        savedPlaylist.tracks,
        0,
        false,
      );
    }
  }
  // Hydrate saved playlist into the queue controller
  const saved = await getPlaylistById(DEFAULT_PLAYLIST_ID);
  if (saved && saved.tracks.length > 0) {
    await queueController.loadPlaylist(saved.id, saved.tracks, 0, false);
  }

  const quota = await getStorageQuotaReport();
  console.info(
    `Storage usage: ${quota.usagePercent}% (Persisted: ${quota.isPersisted})`,
  );
}

/**
 * Persist new tracks to IndexedDB & append to live queue.
 */
export function listenAddTracks(): void {
  window.addEventListener('playlist:tracks-added', async (event) => {
    const { playlistId = DEFAULT_PLAYLIST_ID, tracks } = (
      event as CustomEvent<PlaylistAddedDetail>
    ).detail;

    const updated = await appendTracksToPlaylist(playlistId, tracks);

    if (queueController.getState().playlistId === playlistId) {
      queueController.appendTracks(tracks);
      if (
        queueController.getState().currentIndex === -1 &&
        updated.tracks.length > 0
      ) {
        await queueController.playIndex(0, true);
      }
    } else {
      await queueController.loadPlaylist(updated.id, updated.tracks, 0, true);
    }
  });
}

/**
 * Persist on timeupdate (throttled), pause, and tab close/hide.
 */
export function listenAudioElPlaybackState(): void {
  let lastSavedAt = 0;

  function persistNow(force = false): void {
    const now = Date.now();
    if (!force && now - lastSavedAt < 3000) return; // Throttle timeupdate writes to every 3s
    lastSavedAt = now;

    const state = queueController.getState();
    void savePlaybackState({
      playlistId: state.playlistId,
      trackId: state.currentTrack?.id ?? null,
      currentTime: audioEl.currentTime || 0,
      repeat: state.repeat,
      shuffle: state.shuffle,
    });
  }

  audioEl.addEventListener('timeupdate', () => persistNow(false));
  audioEl.addEventListener('pause', () => persistNow(true));
  window.addEventListener('pagehide', () => persistNow(true));
}
