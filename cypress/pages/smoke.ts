// What the smoke gate reads of a page: what its content policy refused, and whether the control's
// script ran.
import { violations } from '../support/policy-violations';

// The listener's own list, so that an assertion on it is tried again and sees what has come since.
export function policyViolations(): Cypress.Chainable<string[]> {
  return violations();
}

// The list read once, as a copy, which also goes to the report under `route`.
export function policyViolationsOf(route: string): Cypress.Chainable<string[]> {
  return violations().then((heard) => {
    const found = [...heard];
    return cy.task('smokeResult', { route, violations: found }, { log: false }).then(() => found);
  });
}

export function inlineScriptRan(): Cypress.Chainable<boolean> {
  return cy.document().then((page) => page.documentElement.dataset['inlineScriptRan'] === 'yes');
}
