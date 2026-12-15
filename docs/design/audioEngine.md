Audio Engine
#############

```JavaScript
const analyser = ctx.createAnalyser();
analyser.smoothingTimeConstant === 0.8
```

```text
It controls how much each new frame's data is blended with the previous frame, which is what canvas draws each tick.

Lower (e.g. 0.3–0.5):

Peaks and transients (drum hits, clicks) appear as sharp spikes
The waveform/frequency bars "jump" more between frames
Feels more reactive and "raw"
Higher (e.g. 0.9+):

Spikes get averaged into a gentle swell
Motion looks liquid / "breathing"
Feels polished but less responsive to fast changes
0.8 is already quite smooth — you'll see gentle swells rather than sharp spikes. If you want a more "punchy" visual that reacts to transients, try 0.5 or even 0.3. If you want a calm, ambient feel, 0.9 works well.

A practical tip: you can animate the value itself (e.g. ease it toward a target over time) to get a dynamic feel that shifts with the music's energy.
```

A "preset" is just a small config object that swaps a few analyser properties at once:

```ts
type Preset = {
  fftSize: number;
  smoothingTimeConstant: number;
  // maybe a frequency range to draw
  minHz: number;
  maxHz: number;
};

const presets: Record<string, Preset> = {
  punchy: { fftSize: 512, smoothingTimeConstant: 0.3, minHz: 20, maxHz: 15000 },
  ambient: {
    fftSize: 4096,
    smoothingTimeConstant: 0.95,
    minHz: 100,
    maxHz: 4000,
  },
  bass: { fftSize: 2048, smoothingTimeConstant: 0.7, minHz: 20, maxHz: 250 },
};

function applyPreset(analyser: AnalyserNode, p: Preset) {
  analyser.fftSize = p.fftSize;
  analyser.smoothingTimeConstant = p.smoothingTimeConstant;
}
```

Then in your draw loop you just read `analyser.frequencyBinCount` and map bins to your `minHz`/`maxHz` range to decide which portion to draw.

**Caveats to keep in mind:**

- **Don't swap mid-animation without a reason** — the smoothing reset and bar-count jump will be visible. If the user _chooses_ a preset (button click), it reads as an intentional transition. If you're auto-cycling, add a short crossfade or fade-out/fade-in on the canvas.
- **`fftSize` must be a power of 2** between 32 and 32768.
- **`minHz`/`maxHz` filtering** is done in your draw loop (compute which bin index corresponds to each Hz via `binHz = sampleRate / fftSize * i`), not on the analyser itself.

This gives you 3–4 distinct "looks" with almost no extra code — each preset is just a different slice of the same frequency data rendered with different smoothing and density.

Duration bug
.............

No — `<video>` won't help. `duration` is defined on `HTMLMediaElement`, which both `<audio>` and `<video>` inherit. The same Infinity/NaN bug affects `<video>` identically (the `currentTime = 1e101` workaround is documented for both).

**The real causes of `duration === Infinity`:**

| Cause                                              | Fix                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| Server doesn't support HTTP **Range** requests     | Add `Accept-Ranges`, `Content-Range`, `Content-Length` headers   |
| MP3 without a **Xing/Info** header (no seek table) | Re-encode with `lame --write-xing-tag` or use a different format |
| **MediaRecorder** blob (WebM)                      | Use the `currentTime = 1e101` trick or `decodeAudioData`         |
| Live / chunked stream                              | Unsolvable — it genuinely has no known end                       |

**If you're stuck with the Infinity case**, the standard workaround on `<audio>` is:

```ts
audio.addEventListener('loadedmetadata', () => {
  if (!Number.isFinite(audio.duration)) {
    audio.currentTime = 1e101;
    audio.addEventListener(
      'timeupdate',
      () => {
        audio.currentTime = 0;
        // audio.duration is now correct
      },
      { once: true },
    );
  }
});
```

**Cons of switching to `<video>` for audio-only:**

- Semantically wrong; screen readers and dev tools get confused
- No practical benefit — the bug is identical
- You'd still need the same workaround
- `createMediaElementSource(videoEl)` works, but it's misleading to future readers

**Stick with `<audio>`** and fix the root cause (server headers or file encoding). That's the clean path.
