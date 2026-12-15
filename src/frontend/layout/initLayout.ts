// initLayout.ts

/**
 * Startup Wiring layout on initial load.
 */

import { bottomSheet } from './container/bottom-sheet/bottomSheet';
import { appContainer } from './container/container';
import { appButtons } from './container/controls/controls';
import { appHeader } from './container/header/header';
import { appPlaylist } from './container/playlist/playlist';

export async function initLayout(): Promise<void> {
  const isReady: boolean = await appContainer();
  if (!isReady) {
    throw new Error('initApp failed.');
  }

  appHeader();
  appPlaylist();
  appButtons();
  bottomSheet();
}
