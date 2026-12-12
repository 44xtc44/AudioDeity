export interface ProgressController {
  element: HTMLElement;
  update: (active: boolean, label?: string, percent?: number) => void;
}

export function createProgressBar(): ProgressController {
  const wrap = document.createElement('div');
  wrap.className = 'upload-status';

  const textRow = document.createElement('div');
  textRow.className = 'upload-status-text';

  const labelEl = document.createElement('span');
  const percentEl = document.createElement('span');
  textRow.append(labelEl, percentEl);

  const track = document.createElement('div');
  track.className = 'upload-bar-track';

  const fill = document.createElement('div');
  fill.className = 'upload-bar-fill';
  track.appendChild(fill);

  wrap.append(textRow, track);

  const update = (active: boolean, label = '', percent?: number) => {
    wrap.classList.toggle('is-active', active);
    if (!active) return;

    labelEl.textContent = label;
    if (typeof percent === 'number') {
      fill.classList.remove('is-indeterminate');
      fill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      // console.log("->bar",Math.min(100, Math.max(0, percent)) )
      percentEl.textContent = `${Math.round(percent)}%`;
    } else {
      fill.classList.add('is-indeterminate');
      percentEl.textContent = '';
    }
  };

  return { element: wrap, update };
}
