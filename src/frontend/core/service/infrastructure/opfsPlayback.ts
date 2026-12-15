import type { TrackItem } from '../playlist/types';

// Cache active Object URLs by OPFS path to prevent duplicate reads & memory bloat
const activeObjectUrls = new Map<string, string>();

/**
 * Resolves a stored OPFS file path (e.g., "audio-tracks/track-123.mp3")
 * into a playable `blob:` URL for an HTML5 <audio> element.
 */
export async function getAudioUrlFromOPFS(opfsPath: string): Promise<string> {
  const cached = activeObjectUrls.get(opfsPath);
  if (cached) return cached;

  if (!navigator.storage?.getDirectory) {
    throw new Error(
      'Origin Private File System (OPFS) is not supported in this browser.',
    );
  }

  // Traverse directory segments safely (handles nested paths like "audio-tracks/file.mp3")
  const segments = opfsPath.split('/').filter(Boolean);
  const fileName = segments.pop();
  if (!fileName) {
    throw new Error(`Invalid OPFS path: "${opfsPath}"`);
  }

  let dirHandle = await navigator.storage.getDirectory();
  for (const segment of segments) {
    dirHandle = await dirHandle.getDirectoryHandle(segment);
  }

  const fileHandle = await dirHandle.getFileHandle(fileName);
  const file = await fileHandle.getFile();

  // Infer MIME type fallback if the stored OPFS File lacks a type
  const blob = file.type
    ? file
    : new Blob([file], { type: inferAudioMimeType(fileName) });

  const objectUrl = URL.createObjectURL(blob);
  activeObjectUrls.set(opfsPath, objectUrl);

  return objectUrl;
}

/**
 * Loads either a remote/public URL (`track.source`) or an OPFS-saved track
 * (`track.opfsPath`) directly into an HTML5 <audio> element.
 */
export async function attachTrackToAudioElement(
  audioEl: HTMLAudioElement,
  track: TrackItem,
  autoPlay = false,
): Promise<string> {
  const playableUrl = track.opfsPath
    ? await getAudioUrlFromOPFS(track.opfsPath)
    : track.source;

  if (!playableUrl) {
    throw new Error(
      `Track "${track.title}" has neither an opfsPath nor a source URL.`,
    );
  }

  audioEl.src = playableUrl;
  audioEl.load();

  if (autoPlay) {
    await audioEl.play();
  }

  return playableUrl;
}

/**
 * Revokes a single cached Object URL when a track is deleted or unloaded.
 */
export function revokeOPFSAudioUrl(opfsPath: string): void {
  const url = activeObjectUrls.get(opfsPath);
  if (url) {
    URL.revokeObjectURL(url);
    activeObjectUrls.delete(opfsPath);
  }
}

/**
 * Revokes all cached Object URLs (call on playlist unmount or page unload).
 */
export function revokeAllOPFSAudioUrls(): void {
  for (const url of activeObjectUrls.values()) {
    URL.revokeObjectURL(url);
  }
  activeObjectUrls.clear();
}

function inferAudioMimeType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase();
  const mimeMap: Record<string, string> = {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    webm: 'audio/webm',
  };
  return (ext && mimeMap[ext]) || 'audio/mpeg';
}
