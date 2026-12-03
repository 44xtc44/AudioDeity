/**
 * @component controls
 * @requires ./controls.css
 * @requires ./controls--icons.css
 * @requires ./controls--tooltip.css
 *
 * @notes
 * Nested grids.
 * Grid that holds two rows for menu and title buttons.
 * All buttons are inline SVGs downloaded from google fonts web site.
 */

import './controls.css';
import './controls--icons.css';
import './controls--tooltip.css';

import { appControlsMenuBtns } from './menu-bar/menu-bar.js';
import { appControlsTitleBtns } from './title-bar/title-bar.js';

/**
 * Call controls drawer from child components.
 * Child components implement also event listener and action.
 * @returns
 */
export function appButtons(): void {
  const parent = document.getElementById('controls') as HTMLDivElement;
  if (!parent) return;
  appControlsMenuBtns(parent);
  appControlsTitleBtns(parent);
}
