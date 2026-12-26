// What a page was refused by its own content policy. The browser tells the page, in an event, and
// tells nobody else: so a test has to be listening in the page before the page loads.

let heard: string[] = [];

/** Starts the list again, and hears every refusal in this window from now on. */
export function listenIn(page: Window): void {
  const list: string[] = [];
  heard = list;
  page.document.addEventListener('securitypolicyviolation', (event) => {
    // Chrome gives 'inline' as the address of a script or a style written into the page.
    list.push(`${event.effectiveDirective} refused ${event.blockedURI}`);
  });
}

/** The refusals heard since the last page was opened. */
export function violations(): Cypress.Chainable<string[]> {
  // Read when the command runs, because the page is not open yet when a test asks. The list itself
  // and not a copy: an assertion on it is tried again, and sees what has come since.
  return cy.then(() => cy.wrap(heard, { log: false }));
}
