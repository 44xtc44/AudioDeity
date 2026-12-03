import { appContainer } from './container/container';
import { appHeader } from './container/header/header';
import { appPlaylist } from './container/playlist/playlist';
import { appButtons } from './container/controls/controls';
import { bottomSheet } from './container/bottom-sheet/bottomSheet';

export async function initApp(): Promise<void> {
  const isReady: boolean = await appContainer();
  if (!isReady) {
    throw new Error('initApp failed.');
  }

  appHeader();
  appPlaylist();
  appButtons();
  bottomSheet();
}
