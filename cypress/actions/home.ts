// What a visitor does on the home page.
import * as homePage from '../pages/home';

export function openFeaturedStudy(title: string): void {
  homePage.featuredLink(title).click();
}
