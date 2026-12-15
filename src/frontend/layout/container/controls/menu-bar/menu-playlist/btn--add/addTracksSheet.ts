import { toggleBottomSheets } from '@bottomSheet/bottomSheet';

import {
  savePlaylist,
  getAllPlaylists,
} from '@core/service/infrastructure/indexedDbStorage';
import {
  fetchAvailableTracks,
  saveFileToOPFS,
} from '@core/service/infrastructure/opfsStorage';
import { createTrackList } from '@core/service/playlist/trackList';
import type { PlaylistAddedDetail } from '@core/service/playlist/types';
import { createProgressBar } from './progressBar';
import { getStorageQuotaReport } from '@core/service/infrastructure/opfsMaintenance';
import { attachTrackToAudioElement } from '@core/service/infrastructure/opfsPlayback';
import { audioEl } from '@layout/initEngine';

export async function renderAddTracksSheet(
  container: HTMLElement,
): Promise<void> {
  container.innerHTML = '';
  // dev view fetchAvailableTracks('test')
  const availableTracks = await fetchAvailableTracks();
  const selectedIds = new Set<string>();
  let userEditedName = false;

  // 0. Container for positioning
  const addPlaylistContainer = document.createElement('div');
  addPlaylistContainer.className = 'add-playlist-container';

  // 1. Header
  const header = document.createElement('div');
  header.className = 'sheet-header';

  const heading = document.createElement('h2');
  heading.textContent = 'Add to Playlist';
  heading.className = 'sheet-title';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'sheet-close-btn';
  closeBtn.setAttribute('aria-label', 'Close sheet');
  closeBtn.onclick = () => {
    toggleBottomSheets();
  };
  header.append(heading, closeBtn);

  // 2. Inputs & Stage 1 Progress
  const inputGroup = document.createElement('div');
  inputGroup.className = 'sheet-input-group';

  const playlistNameInput = document.createElement('input');
  playlistNameInput.id = 'playlistNameInput';
  playlistNameInput.type = 'text';
  playlistNameInput.placeholder = 'Write playlist name...';
  playlistNameInput.className = 'sheet-text-input';
  playlistNameInput.oninput = () => {
    userEditedName = playlistNameInput.value.trim().length > 0;
  };

  const uploadZone = document.createElement('div');
  uploadZone.className = 'upload-zone';

  const browseProgress = createProgressBar();

  const fileLabel = document.createElement('label');
  fileLabel.className = 'file-drop-btn';
  fileLabel.textContent = '+ Browse Device Audio';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'audio/*';
  fileInput.multiple = true;
  fileInput.hidden = true;
  fileLabel.appendChild(fileInput);

  uploadZone.append(browseProgress.element, fileLabel);
  inputGroup.append(playlistNameInput, uploadZone);

  // 3. Footer & Stage 2 Progress bars
  const footer = document.createElement('div');
  footer.className = 'sheet-footer';

  const saveProgress = createProgressBar();

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = 'sheet-submit-btn';
  submitBtn.textContent = 'Select Tracks';
  submitBtn.disabled = true;

  footer.append(saveProgress.element, submitBtn);

  const updateSubmitState = () => {
    const count = selectedIds.size;
    submitBtn.disabled = count === 0;
    submitBtn.textContent =
      count > 0
        ? `Create Playlist (${count} Track${count > 1 ? 's' : ''})`
        : 'Select Tracks';
  };

  // 4. Track List Module
  const trackList = createTrackList({
    tracks: availableTracks,
    selectedIds,
    onSelectionChange: updateSubmitState,
  });

  // File Selection Handler
  fileInput.onchange = async () => {
    const files = Array.from(fileInput.files ?? []);
    if (!files.length) return;

    if (!userEditedName && !playlistNameInput.value.trim()) {
      playlistNameInput.value = files[0].name.replace(/\.[^/.]+$/, '');
    }

    fileInput.disabled = true;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const pct = ((i + 1) / files.length) * 100;
      browseProgress.update(
        true,
        `Reading ${i + 1}/${files.length}: ${file.name}`,
        pct,
      );

      const id = `track-${Date.now()}-${i}`;
      availableTracks.unshift({
        id,
        title: file.name.replace(/\.[^/.]+$/, ''),
        duration: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        file,
      });
      selectedIds.add(id);
    }

    // browseProgress.update(false);
    fileInput.disabled = false;
    fileInput.value = '';
    trackList.render();
    updateSubmitState();
  };

  // Submit Handler
  submitBtn.onclick = async () => {
    const chosen = availableTracks.filter((t) => selectedIds.has(t.id));
    if (!chosen.length) return;

    const playlistName =
      playlistNameInput.value.trim() || chosen[0]?.title || 'Untitled Playlist';

    submitBtn.disabled = true;
    playlistNameInput.disabled = true;
    fileInput.disabled = true;
    closeBtn.disabled = false;

    try {
      for (let i = 0; i < chosen.length; i++) {
        const track = chosen[i];
        const pct = ((i + 1) / chosen.length) * 100;
        saveProgress.update(
          true,
          `Saving to OPFS (${i + 1}/${chosen.length})...`,
          pct,
        );

        if (track.file) {
          track.opfsPath = await saveFileToOPFS(track.file, track.id);
          // 'audio-tracks' db read complete!!
          delete track.file;
        }
      }

      const playlistId = Date.now().toString();
      await savePlaylist({
        id: playlistId,
        name: playlistName,
        tracks: availableTracks,
      });
      // fake status bar.
      saveProgress.update(true, 'Saving playlist to IndexedDB...', 100);
      const plists = await getAllPlaylists();
      console.log(`pList-> `, plists);
      const storageReport = await getStorageQuotaReport();
      console.log(`storageReport-> `, storageReport);

      /**
       * play automatic, one title
       */

      attachTrackToAudioElement(audioEl, availableTracks[0]);
      console.log('getAllPlaylists->', getAllPlaylists());

      window.dispatchEvent(
        new CustomEvent<PlaylistAddedDetail>('playlist:tracks-added', {
          detail: { playlistId: playlistId, playlistName, tracks: chosen },
        }),
      );
    } catch {
      saveProgress.update(true, 'Storage error — please try again', 0);
      submitBtn.disabled = false;
      playlistNameInput.disabled = false;
      fileInput.disabled = false;
      closeBtn.disabled = false;
    }
  };

  container.append(addPlaylistContainer);
  addPlaylistContainer.append(header, inputGroup, trackList.element, footer);
}
