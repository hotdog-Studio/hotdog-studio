// What a visitor does on a case study.
import * as caseStudyPage from '../pages/case-study';
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/side-projects/${slug}`);
}

export function focusFirstCodeBlock(): void {
  caseStudyPage.firstCodeBlock().focus();
}

export function focusFirstTableBox(): void {
  caseStudyPage.firstTableBox().focus();
}
