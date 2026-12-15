import { describe, it, expect, vi } from 'vitest';

// Mock the browser API before the module loads
vi.mock('web-audio-api', () => ({
  AudioContext: vi.fn().mockImplementation(() => ({
    createGain: () => ({ gain: { value: 0.8 }, connect: vi.fn() }),
    createBufferSource: () => ({
      start: vi.fn(),
      stop: vi.fn(),
      connect: vi.fn(),
    }),
    resume: vi.fn().mockResolvedValue(undefined),
  })),
}));

describe('foo bar', () => {
  it('it foo bars', () => {
    expect(1 + 1).toBe(2);
  });
});
