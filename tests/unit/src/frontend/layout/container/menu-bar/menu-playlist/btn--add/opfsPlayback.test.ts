// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getAudioUrlFromOPFS,
  attachTrackToAudioElement,
  revokeOPFSAudioUrl,
  revokeAllOPFSAudioUrls,
} from '@controls/menu-bar/menu-playlist/btn--add/opfsPlayback';

describe('opfsPlayback', () => {
  const createObjectURLSpy = vi.fn(() => 'blob:http://localhost/mock-audio-1');
  const revokeObjectURLSpy = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    revokeAllOPFSAudioUrls();
    URL.createObjectURL = createObjectURLSpy;
    URL.revokeObjectURL = revokeObjectURLSpy;

    const mockFile = new File(['fake-mp3-data'], 'track-1.mp3', {
      type: 'audio/mpeg',
    });
    const mockFileHandle = { getFile: vi.fn().mockResolvedValue(mockFile) };
    const mockSubDirHandle = {
      getFileHandle: vi.fn().mockResolvedValue(mockFileHandle),
    };
    const mockRootHandle = {
      getDirectoryHandle: vi.fn().mockResolvedValue(mockSubDirHandle),
    };

    Object.defineProperty(navigator, 'storage', {
      value: { getDirectory: vi.fn().mockResolvedValue(mockRootHandle) },
      configurable: true,
    });
  });

  afterEach(() => {
    revokeAllOPFSAudioUrls();
  });

  it('resolves an OPFS path to a Blob URL and caches subsequent lookups', async () => {
    const url1 = await getAudioUrlFromOPFS('audio-tracks/track-1.mp3');
    const url2 = await getAudioUrlFromOPFS('audio-tracks/track-1.mp3');

    expect(url1).toBe('blob:http://localhost/mock-audio-1');
    expect(url2).toBe(url1);
    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
  });

  it('attaches an OPFS track to an HTML5 <audio> element and triggers playback', async () => {
    const audioEl = document.createElement('audio');
    audioEl.load = vi.fn();
    audioEl.play = vi.fn().mockResolvedValue(undefined);

    await attachTrackToAudioElement(
      audioEl,
      {
        id: '1',
        title: 'Test',
        duration: '01:00',
        opfsPath: 'audio-tracks/track-1.mp3',
      },
      true,
    );

    expect(audioEl.src).toBe('blob:http://localhost/mock-audio-1');
    expect(audioEl.load).toHaveBeenCalledTimes(1);
    expect(audioEl.play).toHaveBeenCalledTimes(1);
  });

  it('revokes cached Object URLs cleanly', async () => {
    await getAudioUrlFromOPFS('audio-tracks/track-1.mp3');
    revokeOPFSAudioUrl('audio-tracks/track-1.mp3');

    expect(revokeObjectURLSpy).toHaveBeenCalledWith(
      'blob:http://localhost/mock-audio-1',
    );
  });
});
