// What a visitor does about titles: nothing but look. A test writes its own words into them.
import * as titlesPage from '../pages/titles';

// Writes `word` in every title and lead that a content file gives, as a long name in one would.
export function writeLongNames(word: string): void {
  titlesPage.fromContent().invoke('text', word);
}
