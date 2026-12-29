// Whether the page has begun to leave for another. Under the test's clock a page goes only when the
// test says so, and its address changes some time after that: the event it fires as it starts to go
// says at once.

let watched = { begun: false };

export function watchForDeparture(): void {
  cy.window().then((page) => {
    const departure = { begun: false };
    watched = departure;
    page.addEventListener('beforeunload', () => {
      departure.begun = true;
    });
  });
}

/** True once the page watched has begun to leave. */
export function departureBegan(): Cypress.Chainable<boolean> {
  return cy.then(() => cy.wrap(watched, { log: false }).its('begun'));
}
