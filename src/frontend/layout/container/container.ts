/**
 * @component container
 * @requires ./container.css
 *
 * @layout
 * Implements the app shell with grid layout.
 * We use dynamic DOM updates. .innerHtml sparingly.
 */

import './container.css';

const gridMember = ['header', 'controls', 'playlist'];

/**

 * @returns success or failure breaks the app
 */
export async function appContainer(): Promise<boolean> {
  const app = document.getElementById('app') as HTMLDivElement;
  if (!app) return false;

  const appBox = document.createElement('div');
  appBox.id = 'container';
  appBox.classList.add('container');
  app.appendChild(appBox);

  for (const name of gridMember) {
    const div = document.createElement('div');
    div.id = name;
    div.classList.add(name);
    appBox.appendChild(div);
  }
  return true;
}
