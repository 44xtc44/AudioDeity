// player.ts

interface TrackData {
  title: string;
  mimeType: string;
  blob: Array<Blob>; // play splitted blob, large video mem overload
  /**
   * chunk_index (int)	ordering // done via array index number
   * total_chunks (int)	know when you've got them all
   * mime_type (string)	pass to new Blob(..., { type })
   * original_size (bytes)	sanity check: reassembled.size === original_size
   */
}

/**
 * Pulled from indexedDB via uuid string
 * {583503: { title: 'sad Song', mimeType: 'mpeg', blob: blob file }}
 */
type Track = Record<string, TrackData> | null;

interface PlayerState {
  currentTrack: Track;
  isPlaying: boolean;
  volume: number;
  progress: number;
}

const state: PlayerState = {
  currentTrack: null,
  isPlaying: false,
  volume: 0.8,
  progress: 0,
};

// listeners for reactive UI
const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}

export const player = {
  get state() {
    return state;
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  play(track: Track) {
    state.currentTrack = track;
    state.isPlaying = true;
    emit();
  },
  pause() {
    state.isPlaying = false;
    emit();
  },
  setVolume(v: number) {
    state.volume = v;
    emit();
  },
  // ...
};
