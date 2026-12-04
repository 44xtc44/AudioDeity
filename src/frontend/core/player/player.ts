// player.ts

type Track = string | null; // check if it is rather an url object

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
