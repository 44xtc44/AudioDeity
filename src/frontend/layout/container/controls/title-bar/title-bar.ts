/**
 * @component MenuBar
 * @requires ./menu-bar.css
 * @requires ./menu-bar--icons.css
 * @requires ./menu-bar--tooltip.css
 *
 * @summary
 * Implements the menu bar buttons.
 * Interfaces and Types must be casted as 'type' else TypeScript errors.
 *
 * Be aware of cricular imports. All the time.
 *
 * TODO!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 * Checker install!
 * path @shortener config!!!
 * grid overview in docu
 *
 * Don't whine, fight!
 */

import './title-bar.css';

import { buttonToBar } from '../../utils/controlsButtons.js';
import { buttonXML } from '../../utils/buttonSVGs.js';
import type { BtnDataMap } from '../../types/menu-bar_types.js';

const titleBarBtns: BtnDataMap = {
  1: {
    anchorId: 'title-bar',
    buttonClass: ['btn'], // needs 'icon-button' to get tooltip
    buttonId: 'btn--hashtag',
    svgXML: buttonXML.hashTagBtn,
    toolTip: "Häscht'n Täg?",
  },
  2: {
    anchorId: 'title-bar',
    buttonClass: ['btn'],
    buttonId: 'btn--edit',
    svgXML: 'Title',
    toolTip: 'Current Title Display',
  },
  3: {
    anchorId: 'title-bar',
    buttonClass: ['btn'], // needs 'icon-button' to get tooltip
    buttonId: 'btn--edit',
    svgXML: buttonXML.menuBtn,
    toolTip: 'Stop and Edit Current Playlist',
  },
  4: {
    anchorId: 'title-bar',
    buttonClass: ['btn'],
    buttonId: 'btn--shuffle',
    svgXML: buttonXML.shuffleOFFBtn,
    toolTip: 'Turn Shuffle ON',
  },
  5: {
    anchorId: 'title-bar',
    buttonClass: ['btn'],
    buttonId: 'btn--repeat',
    svgXML: buttonXML.repeatOFFBtn,
    toolTip: 'Turn Repeat ON',
  },
  6: {
    anchorId: 'title-bar',
    buttonClass: ['btn', 'icon-button'],
    buttonId: 'btn--density',
    svgXML: buttonXML.listDensityOFFBtn,
    toolTip: 'Toggle List Density',
    /*    runFun: function () {
      menuAddPlaylist('btn--add');
    }, */
  },
};

/**
 * Removes not production ready components, buttons.
 */
const blocked: number[] = [3, 4, 5];
const prod = () => {
  for (const idx of blocked) {
    if (blocked.includes(Number(idx))) {
      delete titleBarBtns[Number(idx)];
    }
  }
};
prod();

export function appControlsTitleBtns(mainBar: HTMLDivElement): void {
  buttonToBar(mainBar, titleBarBtns);
}
