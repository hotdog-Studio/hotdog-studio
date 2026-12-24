// What every page of the site has.

export function title(): Cypress.Chainable<string> {
  return cy.title();
}

export function main(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('main');
}

export function skipLink(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('link', { name: 'Skip to content' });
}

export function skipLinkWidth(): Cypress.Chainable<number> {
  return skipLink().invoke('outerWidth');
}

// The first link or button in the document. A selector, because position is the point and the two
// roles have to be taken together.
export function firstFocusable(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('a[href], button').first();
}

export function nav(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('navigation', { name: 'Main' });
}

export function navLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return nav().getByRole('link');
}

// Anything in the navigation, not only its links: the attribute is wrong on any element.
export function currentNavItems(): Cypress.Chainable<JQuery<HTMLElement>> {
  return nav().find('[aria-current]');
}

export function footer(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('contentinfo');
}

// The footer element whose own text, leaving out its children's, is exactly `text`.
export function footerText(text: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return footer().oneByText(text);
}

export function footerLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return footer().oneByRole('link', { name });
}

export function mainLeftEdge(): Cypress.Chainable<number> {
  return main().its(0).invoke('getBoundingClientRect').its('x');
}
