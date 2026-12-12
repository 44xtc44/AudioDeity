/**
 * This line enables the faster happy-dom test suite, use 'jsdom' as fallback
 * // @vitest-environment happy-dom
 */

// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { createTrackList } from '@controls/menu-bar/menu-playlist/btn--add/trackList';
import type { TrackItem } from '@controls/menu-bar/menu-playlist/btn--add/types';

const mockTracks: TrackItem[] = [
  { id: 't-1', title: 'Ambient Intro', duration: '02:14' },
  { id: 't-2', title: 'Midnight Synth', duration: '03:48' },
  { id: 't-3', title: 'Deep Focus Loop', duration: '04:05' },
];

describe('createTrackList (.sheet-track-list)', () => {
  it('renders all candidate tracks with titles, durations, and ARIA roles', () => {
    const selectedIds = new Set<string>();
    const { element } = createTrackList({
      tracks: mockTracks,
      selectedIds,
      onSelectionChange: vi.fn(),
    });

    expect(element.classList.contains('sheet-track-list')).toBe(true);

    const rows = element.querySelectorAll('.sheet-track-row');
    expect(rows).toHaveLength(3);
    expect(rows[0].querySelector('.sheet-track-title')?.textContent).toBe(
      'Ambient Intro',
    );
    expect(rows[0].querySelector('.sheet-track-meta')?.textContent).toBe(
      '02:14',
    );
    expect(rows[0].getAttribute('role')).toBe('checkbox');
    expect(rows[0].getAttribute('aria-checked')).toBe('false');
  });

  it('toggles selection state, CSS class, and notifies callback on click', () => {
    const selectedIds = new Set<string>();
    const onSelectionChange = vi.fn();

    const { element } = createTrackList({
      tracks: mockTracks,
      selectedIds,
      onSelectionChange,
    });

    const firstRow =
      element.querySelectorAll<HTMLElement>('.sheet-track-row')[0];

    // Select
    firstRow.click();
    expect(selectedIds.has('t-1')).toBe(true);
    expect(firstRow.classList.contains('is-selected')).toBe(true);
    expect(firstRow.getAttribute('aria-checked')).toBe('true');
    expect(onSelectionChange).toHaveBeenCalledTimes(1);

    // Deselect
    firstRow.click();
    expect(selectedIds.has('t-1')).toBe(false);
    expect(firstRow.classList.contains('is-selected')).toBe(false);
    expect(firstRow.getAttribute('aria-checked')).toBe('false');
    expect(onSelectionChange).toHaveBeenCalledTimes(2);
  });

  it('re-renders dynamically when new tracks are prepended', () => {
    const tracks = [...mockTracks];
    const selectedIds = new Set<string>(['t-new']);

    const trackList = createTrackList({
      tracks,
      selectedIds,
      onSelectionChange: vi.fn(),
    });

    tracks.unshift({ id: 't-new', title: 'Uploaded Beat', duration: '4.2 MB' });
    trackList.render();

    const rows = trackList.element.querySelectorAll('.sheet-track-row');
    expect(rows).toHaveLength(4);
    expect(rows[0].querySelector('.sheet-track-title')?.textContent).toBe(
      'Uploaded Beat',
    );
    expect(rows[0].classList.contains('is-selected')).toBe(true);
  });
});
