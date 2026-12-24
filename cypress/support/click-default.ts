// Whether the page left a click to the browser. A simulated Ctrl+click opens no new tab, so the
// only thing to see is that nothing on the page cancelled the click's default action.

// The click watched last: empty until it happens, and again once a test has asked about it.
let watched: { leftToTheBrowser?: boolean } = {};

/** Watches the next click: notes whether the page left its default action alone, then cancels it. */
export function watchNextClick(): void {
  cy.document().then((page) => {
    const click: { leftToTheBrowser?: boolean } = {};
    watched = click;
    // In the bubble phase, on the document, so that the page's own handlers have already run.
    page.addEventListener(
      'click',
      (event) => {
        click.leftToTheBrowser = !event.defaultPrevented;
        // Cancelled once noted: left alone, WebKit would load the image into the frame the test
        // runs in (design §4.7).
        event.preventDefault();
      },
      { once: true },
    );
  });
}

/** True if the click watched last was left to the browser. */
export function nextClickWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  // Read in a then(), because the click has not happened yet when a test calls this. With no click
  // seen the property is missing, so the test fails on `undefined` rather than being told false.
  // Forgotten once taken, so that a later test cannot be answered with this one's click.
  return cy
    .then(() => {
      const click = watched;
      watched = {};
      return click;
    })
    .its('leftToTheBrowser') as Cypress.Chainable<boolean>;
}
