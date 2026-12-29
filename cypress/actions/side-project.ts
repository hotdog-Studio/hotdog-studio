// What a visitor does on a side project's page.
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/side-projects/${slug}`);
}

export { openScreenshot } from './product';
