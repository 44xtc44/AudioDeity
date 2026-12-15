// audioEngine.ts

export class AudioEngine {
  readonly ctx: AudioContext;
  readonly analyser: AnalyserNode;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private audioEl: HTMLAudioElement;

  constructor(audioEl: HTMLAudioElement) {
    this.audioEl = audioEl;
    // Create context — it will be "suspended" until user gesture
    this.ctx = new AudioContext();

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8; // default
  }

  /** Call from a click/tap handler. Safe to call multiple times. */
  async start(): Promise<void> {
    // 1. Resume context (no-op if already running)
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // 2. Create source node — ONCE ONLY
    if (!this.sourceNode) {
      this.sourceNode = this.ctx.createMediaElementSource(this.audioEl);
      // Chain: source → analyser → output
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    // 3. Play
    await this.audioEl.play();
  }

  get currentTime(): number {
    return this.audioEl.currentTime;
  }
  get duration(): number {
    return this.audioEl.duration;
  }

  load(src: string, title: string): void {
    this.audioEl.src = src;
    this.audioEl.dataset.title = title;
  }
}
