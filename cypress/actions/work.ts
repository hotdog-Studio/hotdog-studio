// What a visitor does on the work index.
import * as workPage from '../pages/work';

export function openStudy(title: string): void {
  workPage.studyLink(title).click();
}
