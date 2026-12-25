// What a visitor does on the About page.
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/about');
}
