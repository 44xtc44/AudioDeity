import type { TrackItem } from './types';

export interface TrackListOptions {
  tracks: TrackItem[];
  selectedIds: Set<string>;
  onSelectionChange: (selectedIds: Set<string>) => void;
}

export function createTrackList({
  tracks,
  selectedIds,
  onSelectionChange,
}: TrackListOptions) {
  const listWrapper = document.createElement('div');
  listWrapper.className = 'sheet-track-list';

  const render = () => {
    listWrapper.innerHTML = '';

    tracks.forEach((track) => {
      const isSelected = selectedIds.has(track.id);
      const row = document.createElement('div');
      row.className = `sheet-track-row${isSelected ? ' is-selected' : ''}`;
      row.setAttribute('role', 'checkbox');
      row.setAttribute('aria-checked', String(isSelected));
      row.dataset.trackId = track.id;

      const info = document.createElement('div');
      info.className = 'sheet-track-info';

      const titleEl = document.createElement('span');
      titleEl.className = 'sheet-track-title';
      titleEl.textContent = track.title;

      const metaEl = document.createElement('span');
      metaEl.className = 'sheet-track-meta';
      metaEl.textContent = track.duration;

      info.append(titleEl, metaEl);

      const checkIndicator = document.createElement('span');
      checkIndicator.className = 'sheet-checkbox';

      row.append(info, checkIndicator);

      row.onclick = () => {
        const nextState = !selectedIds.has(track.id);
        if (nextState) {
          selectedIds.add(track.id);
        } else {
          selectedIds.delete(track.id);
        }
        row.classList.toggle('is-selected', nextState);
        row.setAttribute('aria-checked', String(nextState));
        onSelectionChange(selectedIds);
      };

      listWrapper.appendChild(row);
    });
  };

  render();

  return {
    element: listWrapper,
    render,
  };
}
