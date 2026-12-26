// What a page looks like: a picture of the viewport, compared with the one that was kept.
import type { Comparison } from '../../scripts/visual/compare';

// Yields what the comparison found. The picture is taken whole and then handed over by its path:
// the comparing is done in Node, where the kept pictures are.
export function picture(name: string): Cypress.Chainable<Comparison> {
  let actual = '';
  cy.screenshot(name, {
    capture: 'viewport',
    overwrite: true,
    onAfterScreenshot: (_element, { path }) => {
      actual = path;
    },
  });
  return cy.then(() => cy.task<Comparison>('comparePicture', { name, actual }, { log: false }));
}
