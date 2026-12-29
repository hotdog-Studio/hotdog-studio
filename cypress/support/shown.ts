// A visit to a part of a page, seen to its end.
import { TIME_TO_SCROLL } from './settled';

/**
 * Visits `path`. Where that names a part of the page, the visit is over once the page has been shown
 * and has drawn two frames. `cy.visit` goes on when the page has loaded, a moment before that, and
 * WebKit holds the page at the part until then: it drops any scroll that the page's script asks for
 * meanwhile. No visitor is as quick as a test, which would act in that moment.
 */
export function visitUntilShown(
  path: string,
  onBeforeLoad: (page: Cypress.AUTWindow) => void,
): void {
  let shown: Promise<void> | undefined;
  cy.visit(path, {
    onBeforeLoad: (page) => {
      onBeforeLoad(page);
      if (!path.includes('#')) return;
      shown = new Promise((resolve) => {
        const drawn = (): void => {
          page.requestAnimationFrame(() => page.requestAnimationFrame(() => resolve()));
        };
        page.addEventListener('pageshow', drawn, { once: true });
      });
    },
  });
  if (!path.includes('#')) return;
  // A visit that changes only the part of the page it is on loads nothing, and there is no wait.
  cy.then(TIME_TO_SCROLL, () => shown);
}
