/**
 * This controller manages playback order, repeat modes (off, all, one),
 * shuffle, and automatic track advancement when <audio> ends.
 */
import type { TrackItem } from '../playlist/types';
import type { PersistedPlaybackState } from './playbackStateStorage';
import { attachTrackToAudioElement } from '../infrastructure/opfsPlayback';

export type RepeatMode = 'off' | 'all' | 'one';

export interface QueueState {
  playlistId: string | null;
  tracks: TrackItem[];
  currentIndex: number;
  currentTrack: TrackItem | null;
  repeat: RepeatMode;
  shuffle: boolean;
  isPlaying: boolean;
}

type QueueListener = (state: QueueState) => void;

export class AudioQueueController {
  private audio: HTMLAudioElement;
  private playlistId: string | null = null;
  private tracks: TrackItem[] = [];
  private currentIndex = -1;
  private repeat: RepeatMode = 'off';
  private shuffle = false;
  private listeners = new Set<QueueListener>();

  constructor(audioElement: HTMLAudioElement) {
    this.audio = audioElement;
    this.bindAudioEvents();
  }

  private bindAudioEvents(): void {
    this.audio.addEventListener('ended', () => {
      void this.handleTrackEnded();
    });

    this.audio.addEventListener('play', () => this.notify());
    this.audio.addEventListener('pause', () => this.notify());
  }

  public subscribe(listener: QueueListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  public getState(): QueueState {
    return {
      playlistId: this.playlistId,
      tracks: [...this.tracks],
      currentIndex: this.currentIndex,
      currentTrack: this.tracks[this.currentIndex] ?? null,
      repeat: this.repeat,
      shuffle: this.shuffle,
      isPlaying: !this.audio.paused && !this.audio.ended,
    };
  }

  private notify(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  /**
   * Loads a playlist into the queue and optionally starts playback at `startIndex`.
   */
  public async loadPlaylist(
    playlistId: string,
    tracks: TrackItem[],
    startIndex = 0,
    autoPlay = false,
  ): Promise<void> {
    this.playlistId = playlistId;
    this.tracks = [...tracks];

    if (this.tracks.length === 0) {
      this.currentIndex = -1;
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.notify();
      return;
    }

    const safeIndex = Math.max(0, Math.min(startIndex, this.tracks.length - 1));
    await this.playIndex(safeIndex, autoPlay);
  }

  /**
   * Appends newly imported OPFS tracks to the active queue without interrupting playback.
   */
  public appendTracks(newTracks: TrackItem[]): void {
    const existingIds = new Set(this.tracks.map((t) => t.id));
    const uniqueNew = newTracks.filter((t) => !existingIds.has(t.id));
    if (uniqueNew.length === 0) return;

    this.tracks.push(...uniqueNew);
    this.notify();
  }

  public async playIndex(index: number, autoPlay = true): Promise<void> {
    const track = this.tracks[index];
    if (!track) return;

    this.currentIndex = index;
    await attachTrackToAudioElement(this.audio, track, autoPlay);
    this.notify();
  }

  public async togglePlayPause(): Promise<void> {
    if (this.tracks.length === 0) return;

    if (this.currentIndex === -1) {
      await this.playIndex(0, true);
      return;
    }

    if (this.audio.paused) {
      await this.audio.play();
    } else {
      this.audio.pause();
    }
  }

  public async next(fromAutoAdvance = false): Promise<void> {
    if (this.tracks.length === 0) return;

    if (this.repeat === 'one' && fromAutoAdvance) {
      this.audio.currentTime = 0;
      await this.audio.play();
      return;
    }

    if (this.shuffle && this.tracks.length > 1) {
      let nextIdx = this.currentIndex;
      while (nextIdx === this.currentIndex) {
        nextIdx = Math.floor(Math.random() * this.tracks.length);
      }
      await this.playIndex(nextIdx, true);
      return;
    }

    const nextIndex = this.currentIndex + 1;
    if (nextIndex < this.tracks.length) {
      await this.playIndex(nextIndex, true);
    } else if (this.repeat === 'all') {
      await this.playIndex(0, true);
    } else {
      // Reached end of queue with repeat 'off'
      this.audio.pause();
      this.notify();
    }
  }

  public async previous(): Promise<void> {
    if (this.tracks.length === 0) return;

    // Restart current track if more than 3 seconds have elapsed
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      return;
    }

    const prevIndex = this.currentIndex - 1;
    if (prevIndex >= 0) {
      await this.playIndex(prevIndex, true);
    } else if (this.repeat === 'all') {
      await this.playIndex(this.tracks.length - 1, true);
    } else {
      this.audio.currentTime = 0;
    }
  }

  public cycleRepeatMode(): RepeatMode {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const nextIdx = (order.indexOf(this.repeat) + 1) % order.length;
    this.repeat = order[nextIdx];
    this.notify();
    return this.repeat;
  }

  public toggleShuffle(): boolean {
    this.shuffle = !this.shuffle;
    this.notify();
    return this.shuffle;
  }

  private async handleTrackEnded(): Promise<void> {
    await this.next(true);
  }

  /**
   *
   */
  public async restoreSession(
    playlistId: string,
    tracks: TrackItem[],
    savedState: PersistedPlaybackState,
  ): Promise<void> {
    this.repeat = savedState.repeat;
    this.shuffle = savedState.shuffle;

    const targetIndex = savedState.trackId
      ? tracks.findIndex((t) => t.id === savedState.trackId)
      : 0;
    const safeIndex = targetIndex >= 0 ? targetIndex : 0;

    await this.loadPlaylist(playlistId, tracks, safeIndex, false);

    if (savedState.currentTime > 0 && this.tracks[safeIndex]) {
      const seek = () => {
        this.audio.currentTime = Math.min(
          savedState.currentTime,
          Number.isFinite(this.audio.duration)
            ? this.audio.duration
            : savedState.currentTime,
        );
      };
      if (this.audio.readyState >= 1) {
        seek();
      } else {
        this.audio.addEventListener('loadedmetadata', seek, { once: true });
      }
    }
    this.notify();
  }
}
