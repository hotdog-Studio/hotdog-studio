// What every page of the site has.

export function title(): Cypress.Chainable<string> {
  return cy.title();
}

export function main(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getByRole('main');
}

export function skipLink(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getByRole('link', { name: 'Skip to content' });
}

// A selector rather than a role: the question is what comes first in the document, whatever it is.
export function firstFocusable(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('a[href], button').first();
}

export function nav(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getByRole('navigation', { name: 'Main' });
}

export function navLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return nav().getByRole('link');
}

export function currentNavLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return navLinks().filter('[aria-current]');
}

export function footer(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getByRole('contentinfo');
}

// The innermost element that holds the text, so that a check on it is a check on the text itself.
export function footerText(text: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return footer().contains(text);
}

export function footerLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return footer().getByRole('link', { name });
}

export function mainLeftEdge(): Cypress.Chainable<number> {
  return main().its(0).invoke('getBoundingClientRect').its('x');
}
