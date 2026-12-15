// index.ts

import { requestDurableStorage } from '@core/service/infrastructure/opfsMaintenance';
import {
  listenAddTracks,
  listenAudioElPlaybackState,
  restorePlayerState,
  sweepOrphanedOPFSfiles,
} from '@layout/initEngine';
import { initLayout } from '@layout/initLayout';
import './assets/styles/fonts.css';
import './style.css';

const inits: (() => void | Promise<void> | Promise<boolean>)[] = [];

window.addEventListener('DOMContentLoaded', async () => {
  for (const fn of inits) {
    await fn();
  }
});

inits.push(requestDurableStorage);
inits.push(sweepOrphanedOPFSfiles);
inits.push(restorePlayerState);
inits.push(listenAddTracks);
inits.push(listenAudioElPlaybackState);
inits.push(initLayout);
