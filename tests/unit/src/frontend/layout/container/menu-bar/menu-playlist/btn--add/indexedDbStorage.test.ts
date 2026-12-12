// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import {
  savePlaylist,
  getPlaylistById,
  getAllPlaylists,
  appendTracksToPlaylist,
  removeTrackFromPlaylist,
  deletePlaylist,
} from '@controls/menu-bar/menu-playlist/btn--add/indexedDbStorage';

describe('indexedDbStorage', () => {
  const removeEntrySpy = vi.fn().mockResolvedValue(undefined);

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clear existing playlists between tests
    const all = await getAllPlaylists();
    for (const pl of all) {
      await deletePlaylist(pl.id, false);
    }

    const mockSubDir = { removeEntry: removeEntrySpy };
    const mockRoot = {
      getDirectoryHandle: vi.fn().mockResolvedValue(mockSubDir),
    };

    Object.defineProperty(navigator, 'storage', {
      value: { getDirectory: vi.fn().mockResolvedValue(mockRoot) },
      configurable: true,
    });
  });

  it('persists and retrieves a playlist with opfsPath references', async () => {
    await savePlaylist({
      id: 'pl-1',
      name: 'Synthwave Mix',
      tracks: [
        {
          id: 't-1',
          title: 'Midnight Drive',
          duration: '03:45',
          opfsPath: 'audio-tracks/t-1.mp3',
        },
      ],
    });

    const loaded = await getPlaylistById('pl-1');
    expect(loaded?.name).toBe('Synthwave Mix');
    expect(loaded?.tracks[0].opfsPath).toBe('audio-tracks/t-1.mp3');
  });

  it('appends new tracks without duplicating existing track IDs', async () => {
    await appendTracksToPlaylist('pl-1', [
      {
        id: 't-1',
        title: 'Track 1',
        duration: '02:10',
        opfsPath: 'audio-tracks/t-1.mp3',
      },
    ]);
    const updated = await appendTracksToPlaylist('pl-1', [
      {
        id: 't-1',
        title: 'Track 1',
        duration: '02:10',
        opfsPath: 'audio-tracks/t-1.mp3',
      },
      {
        id: 't-2',
        title: 'Track 2',
        duration: '04:05',
        opfsPath: 'audio-tracks/t-2.mp3',
      },
    ]);

    expect(updated.tracks).toHaveLength(2);
    expect(updated.tracks.map((t) => t.id)).toEqual(['t-1', 't-2']);
  });

  it('deletes orphaned OPFS files only when no other playlist references them', async () => {
    const sharedTrack = {
      id: 't-shared',
      title: 'Shared Track',
      duration: '03:00',
      opfsPath: 'audio-tracks/shared.mp3',
    };

    await savePlaylist({ id: 'pl-1', name: 'List 1', tracks: [sharedTrack] });
    await savePlaylist({ id: 'pl-2', name: 'List 2', tracks: [sharedTrack] });

    // Removing from pl-1 should NOT delete the OPFS file yet
    await removeTrackFromPlaylist('pl-1', 't-shared', true);
    expect(removeEntrySpy).not.toHaveBeenCalled();

    // Removing from pl-2 leaves zero references -> deletes from OPFS
    await removeTrackFromPlaylist('pl-2', 't-shared', true);
    expect(removeEntrySpy).toHaveBeenCalledWith('shared.mp3');
  });
});
