// What every page of the site has.

export function title(): Cypress.Chainable<string> {
  return cy.title();
}
