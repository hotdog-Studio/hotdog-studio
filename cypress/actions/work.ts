// What a visitor does on the work index.
import * as workPage from '../pages/work';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/work');
}

export function openStudy(title: string): void {
  workPage.studyLink(title).click();
}
