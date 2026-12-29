// Whether the page left a click, or a key, to the browser. A simulated Ctrl+click opens no new tab,
// and a simulated key moves nothing by itself, so the only thing to see is that nothing on the page
// cancelled the default action.

type Watched = { leftToTheBrowser?: boolean };

// The click and the key watched last: empty until each happens, and again once a test has asked
// about it.
const last: Record<'click' | 'keydown', Watched> = { click: {}, keydown: {} };

/** Notes of the next event of this type that reaches `target` whether its default action was left. */
function watch(type: keyof typeof last, target: EventTarget): void {
  const seen: Watched = {};
  last[type] = seen;
  target.addEventListener(
    type,
    (event) => {
      seen.leftToTheBrowser = !event.defaultPrevented;
      // A click is cancelled once noted: left alone, WebKit would load the image into the frame the
      // test runs in (design §4.7).
      if (type === 'click') event.preventDefault();
    },
    { once: true },
  );
}

function wasLeftToTheBrowser(type: keyof typeof last): Cypress.Chainable<boolean> {
  // Read in a then(), because nothing has happened yet when a test calls this. With no event seen
  // the property is missing, so the test fails on `undefined` rather than being told false.
  // Forgotten once taken, so that a later test cannot be answered with this one's.
  return cy
    .then(() => {
      const seen = last[type];
      last[type] = {};
      return seen;
    })
    .its('leftToTheBrowser') as Cypress.Chainable<boolean>;
}

/**
 * Watches the next click on the page: on the document, in the bubble phase, so that the handlers of
 * the page's elements have already run. A page whose handler is on the window has to be given that:
 * of the window's handlers this one is added last, and so runs last.
 */
export function watchNextClick(window?: EventTarget): void {
  if (window) watch('click', window);
  else cy.document().then((page) => watch('click', page));
}

/** Watches the next key pressed down, on the window, so that the page's own handlers have run. */
export function watchNextKey(): void {
  cy.window().then((page) => watch('keydown', page));
}

/** True if the click watched last was left to the browser. */
export function nextClickWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return wasLeftToTheBrowser('click');
}

/** True if the key watched last was left to the browser. */
export function nextKeyWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return wasLeftToTheBrowser('keydown');
}
