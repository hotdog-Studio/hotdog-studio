// What a visitor does on the side-projects page.
import * as sideProjectsPage from '../pages/side-projects';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/side-projects');
}

export function openItem(name: string): void {
  sideProjectsPage.itemLink(name).click();
}
