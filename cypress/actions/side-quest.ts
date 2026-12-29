// What a visitor does on a side quest's page.
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/side-quests/${slug}`);
}

export { openScreenshot } from './project';
