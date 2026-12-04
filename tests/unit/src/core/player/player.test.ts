/**
 * Fresh module instance per test with zero changes to production code.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

let player: typeof import('@core/player/player').player;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import('@core/player/player');
  player = mod.player;
});

describe('player', () => {
  it('starts in idle state', () => {
    expect(player.state.isPlaying).toBe(false);
    expect(player.state.currentTrack).toBeNull();
  });

  it('emits to subscribers', () => {
    const fn = vi.fn();
    player.subscribe(fn);
    player.play({ id: '1', title: 'Song' });
    expect(fn).toHaveBeenCalled();
  });
});
