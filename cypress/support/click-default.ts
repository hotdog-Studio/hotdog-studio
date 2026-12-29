// Whether the page left a click, or a key, to the browser. A simulated Ctrl+click opens no new tab,
// and a simulated key moves nothing by itself, so the only thing to see is that nothing on the page
// cancelled the default action.

// The click watched last: empty until it happens, and again once a test has asked about it.
let watched: { leftToTheBrowser?: boolean } = {};

/**
 * Watches the next click that reaches `target`: notes whether the page left its default action alone,
 * then cancels it.
 */
function watch(target: EventTarget): void {
  const click: { leftToTheBrowser?: boolean } = {};
  watched = click;
  target.addEventListener(
    'click',
    (event) => {
      click.leftToTheBrowser = !event.defaultPrevented;
      // Cancelled once noted: left alone, WebKit would load the image into the frame the test
      // runs in (design §4.7).
      event.preventDefault();
    },
    { once: true },
  );
}

/**
 * Watches the next click on the page: on the document, in the bubble phase, so that the handlers of
 * the page's elements have already run. A page whose handler is on the window has to be given that:
 * of the window's handlers this one is added last, and so runs last.
 */
export function watchNextClick(window?: EventTarget): void {
  if (window) watch(window);
  else cy.document().then(watch);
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

// The key watched last, as the click above.
let watchedKey: { leftToTheBrowser?: boolean } = {};

/** Watches the next key pressed down: notes whether the page left its default action alone. */
export function watchNextKey(): void {
  cy.document().then((page) => {
    const key: { leftToTheBrowser?: boolean } = {};
    watchedKey = key;
    // In the bubble phase, on the window, so that the page's own handlers have already run.
    page.defaultView?.addEventListener(
      'keydown',
      (event) => {
        key.leftToTheBrowser = !event.defaultPrevented;
      },
      { once: true },
    );
  });
}

/** True if the key watched last was left to the browser. */
export function nextKeyWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return cy
    .then(() => {
      const key = watchedKey;
      watchedKey = {};
      return key;
    })
    .its('leftToTheBrowser') as Cypress.Chainable<boolean>;
}
