// The strict queries still refuse more than one match (cypress/support/strict-queries.ts).
import { expectFailure, nothingFailed } from './expect-failure';

// A refusal is tried again until the command gives up, so each is given a short time to do it in.
const SOON = { timeout: 250 };

describe('a strict query', () => {
  const QUERIES: Record<string, () => void> = {
    getOne: () => cy.getOne('a', SOON),
    findOne: () => cy.get('body').findOne('a', SOON),
    oneByRole: () => cy.oneByRole('link', SOON),
    oneByText: () => cy.oneByText(/./, SOON),
  };

  for (const [name, query] of Object.entries(QUERIES)) {
    it(`${name} refuses a page with several matches`, (done) => {
      expectFailure('Expected one element, found ', done);
      cy.visit('/');
      query();
      nothingFailed(done);
    });
  }

  it('yields the one match there is', () => {
    cy.visit('/');
    cy.getOne('main').should('have.length', 1);
    cy.oneByRole('main').should('have.length', 1);
  });
});
