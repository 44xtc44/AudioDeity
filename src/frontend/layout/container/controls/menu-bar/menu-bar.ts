/**
 * @component MenuBar
 * @requires ./menu-bar.css
 *                            @requires ./menu-bar--icons.css
 *                            @requires ./menu-bar--tooltip.css
 *
 * @summary
 * Implements the menu bar buttons.
 * Interfaces and Types must be casted as 'type' else TypeScript errors.
 * Don't whine, fight!
 */

import './menu-bar.css';

import { menuPlaylist } from './menu-playlist/btn--menu/btn--menu.js';
import { menuAddPlaylist } from './menu-playlist/btn--add/btn--add.js';
import { menuAudio } from './menu-service/btn--audio/btn--audio.js';
import { menuInfo } from './menu-service/btn--info/btn--info.js';
import { buttonToBar } from '@layout/container/utils/controlsButtons.js';

import { buttonXML } from '@utils/buttonSVGs.js';
import type { BtnDataMap } from '@tsTypes/menu-bar_types.js';

const menuBarBtns: BtnDataMap = {
  1: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-play',
    buttonClass: ['btn', 'icon-button-large'], // no tooltip
    buttonId: 'btn--play',
    svgXML: buttonXML.playBtn,
    toolTip: 'Play',
  },
  2: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-play',
    buttonClass: ['btn', 'icon-button'], // 'icon-button' has tooltip
    buttonId: 'btn--skip',
    svgXML: buttonXML.skipBtn,
    toolTip: 'Skip Forward',
  },
  3: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-playlist',
    buttonClass: ['btn', 'icon-button'],
    buttonId: 'btn--add',
    svgXML: buttonXML.addBtn,
    toolTip: 'New Playlist',
    runFun: function () {
      menuAddPlaylist('btn--add');
    },
  },
  4: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-playlist',
    buttonClass: ['btn', 'icon-button'],
    buttonId: 'btn--menu',
    svgXML: buttonXML.menuBtn,
    toolTip: 'Playlists',
    runFun: function () {
      menuPlaylist('btn--menu');
    },
  },
  5: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-service',
    buttonClass: ['btn', 'icon-button'],
    buttonId: 'btn--audio',
    svgXML: buttonXML.audioBtn,
    toolTip: 'Audio Menu',
    runFun: function () {
      menuAudio('btn--audio');
    },
  },
  6: {
    anchorId: 'menu-bar',
    subMenuId: 'menu-service',
    buttonClass: ['btn', 'icon-button'],
    buttonId: 'btn--info',
    svgXML: buttonXML.infoBtn,
    toolTip: 'Info Menu',
    runFun: function () {
      menuInfo('btn--info');
    },
  },
};

export function appControlsMenuBtns(mainBar: HTMLDivElement): void {
  buttonToBar(mainBar, menuBarBtns);
}
