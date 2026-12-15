// opfsMaintenance.ts

/**
 * OPFS Storage Quota & Orphan Reconciliation
 *
 * This module checks browser storage quota and performs two-way reconciliation
 * between IndexedDB and OPFS on startup:
 * • Sweeps orphaned OPFS files left behind by interrupted uploads or
 *   deleted records.
 * • Flags missing OPFS references inside IndexedDB playlists if
 *   browser storage eviction removed a file.
 */

import { getAllPlaylists, savePlaylist } from './indexedDbStorage';
import { revokeOPFSAudioUrl } from './opfsPlayback';

export interface StorageQuotaReport {
  usageBytes: number;
  quotaBytes: number;
  usagePercent: number;
  isPersisted: boolean;
}

export interface ReconciliationReport {
  deletedOrphanFiles: string[];
  missingFileTrackIds: string[];
  reclaimedBytes: number;
}

const DEFAULT_AUDIO_DIR = 'audio-tracks';

/**
 * Queries browser storage usage/quota and checks if persistent storage is granted.
 */
export async function getStorageQuotaReport(): Promise<StorageQuotaReport> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let isPersisted = false;

  if (navigator.storage?.estimate) {
    const estimate = await navigator.storage.estimate();
    usageBytes = estimate.usage ?? 0;
    quotaBytes = estimate.quota ?? 0;
  }

  if (navigator.storage?.persisted) {
    isPersisted = await navigator.storage.persisted();
  }

  const usagePercent =
    quotaBytes > 0 ? Math.round((usageBytes / quotaBytes) * 1000) / 10 : 0;

  return {
    usageBytes,
    quotaBytes,
    usagePercent,
    isPersisted,
  };
}

/**
 * Requests durable storage permission so the browser does not
 * evict OPFS audio files under disk pressure.
 */
export async function requestDurableStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return navigator.storage.persist();
}

/**
 * Reconciles OPFS files against all IndexedDB playlists:
 * 1. Deletes OPFS files in `audioDirName` not referenced by any playlist.
 * 2. Detects tracks in IndexedDB whose `opfsPath` no longer exists in OPFS.
 */
export async function reconcileOPFSWithIndexedDB(
  audioDirName = DEFAULT_AUDIO_DIR,
  pruneMissingTracksFromPlaylists = false,
): Promise<ReconciliationReport> {
  const report: ReconciliationReport = {
    deletedOrphanFiles: [],
    missingFileTrackIds: [],
    reclaimedBytes: 0,
  };

  if (!navigator.storage?.getDirectory) return report;

  const playlists = await getAllPlaylists();

  // Build lookup set of all valid opfsPaths referenced across all playlists
  const referencedPaths = new Set<string>();
  for (const playlist of playlists) {
    for (const track of playlist.tracks) {
      if (track.opfsPath) {
        referencedPaths.add(normalizeOpfsPath(track.opfsPath));
      }
    }
  }

  const root = await navigator.storage.getDirectory();
  let audioDir: FileSystemDirectoryHandle;
  try {
    audioDir = await root.getDirectoryHandle(audioDirName);
  } catch {
    // Directory doesn't exist yet; nothing in OPFS to sweep
    return report;
  }

  // Track existing files in OPFS to verify references in step 2
  const existingOpfsPaths = new Set<string>();

  // Step 1: Sweep orphaned files in OPFS
  for await (const [entryName, handle] of audioDir.entries() as AsyncIterable<
    [string, FileSystemHandle]
  >) {
    if (handle.kind !== 'file') continue;

    const fullPath = `${audioDirName}/${entryName}`;
    existingOpfsPaths.add(fullPath);

    if (!referencedPaths.has(fullPath)) {
      try {
        const file = await (handle as FileSystemFileHandle).getFile();
        report.reclaimedBytes += file.size;
      } catch {
        // Ignore size read error before deletion
      }

      revokeOPFSAudioUrl(fullPath);
      await audioDir.removeEntry(entryName);
      report.deletedOrphanFiles.push(fullPath);
    }
  }

  // Step 2: Detect (and optionally prune) IndexedDB tracks pointing to missing OPFS files
  for (const playlist of playlists) {
    let hasMissing = false;
    const validTracks = playlist.tracks.filter((track) => {
      if (!track.opfsPath) return true;
      const normalized = normalizeOpfsPath(track.opfsPath);
      const exists = existingOpfsPaths.has(normalized);
      if (!exists) {
        report.missingFileTrackIds.push(track.id);
        hasMissing = true;
      }
      return exists;
    });

    if (hasMissing && pruneMissingTracksFromPlaylists) {
      await savePlaylist({
        ...playlist,
        tracks: validTracks,
      });
    }
  }

  return report;
}

function normalizeOpfsPath(path: string): string {
  return path.split('/').filter(Boolean).join('/');
}
