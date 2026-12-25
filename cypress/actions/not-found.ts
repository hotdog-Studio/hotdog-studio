// What a visitor does on the 404 page.
import * as notFoundPage from '../pages/not-found';
import * as siteActions from './site';

// An address the site has nothing at. The 404 is the answer the test wants, so neither the guard
// nor cy.visit is to fail for it.
export function visitMissing(path: string): void {
  siteActions.expectFailedResponse(404, path);
  cy.visit(path, { failOnStatusCode: false });
}

export function followLink(name: string): void {
  notFoundPage.link(name).click();
}
