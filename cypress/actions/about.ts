// What a visitor does on the About page.
import * as aboutPage from '../pages/about';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/about');
}

// Writes `word` for the employer and job title of the first job and the title and issuer of the
// first certificate, as a content file with such a name would.
export function writeForNames(word: string): void {
  aboutPage.firstJobNames().invoke('text', word);
  aboutPage.firstCertificateNames().invoke('text', word);
}
