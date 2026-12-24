// The album lightbox: the photo, its counter, caption and EXIF line, its buttons, and the links it
// adds to fetch the neighbouring photos ahead of time.

type Box = { x: number; y: number; width: number; height: number };

// Found open or closed, so that "hidden" is said of a real element with this name. A closed dialog
// that the page no longer had would not pass for one.
export function dialog(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('dialog', { name: 'Photo viewer', hidden: true });
}

export function image(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().oneByRole('img');
}

export function counter(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().findOne('.counter');
}

// The caption and the EXIF line are always in the page, with the `hidden` attribute while empty.
export function caption(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().findOne('.caption');
}

export function exif(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().findOne('.exif');
}

export function closeButton(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().oneByRole('button', { name: 'Close' });
}

export function previousButton(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().oneByRole('button', { name: 'Previous' });
}

export function nextButton(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().oneByRole('button', { name: 'Next' });
}

// A link in the head has no role, so a selector finds these.
export function preloadLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('head link[rel="preload"][as="image"]');
}

// One entry per preload link, in order. A link with no `imagesrcset` gives '', because jQuery's
// map() would drop a null and shorten the list.
export function preloadSrcsets(): Cypress.Chainable<string[]> {
  return preloadLinks()
    .invoke('map', (_index: number, link: HTMLElement) => link.getAttribute('imagesrcset') ?? '')
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

// The preloads sized to the viewport, as the photo on show is.
export function sizedPreloadLinks(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('head link[rel="preload"][imagesizes="100vw"]');
}

// The extension of the file the browser chose for the photo on show: '' until it has chosen.
export function imageFormat(): Cypress.Chainable<string> {
  return image()
    .invoke('prop', 'currentSrc')
    .invoke('replace', /^.*\./, '') as Cypress.Chainable<string>;
}

// Where an element is drawn on the page. It throws if the element isn't laid out at all.
function boxOf($element: JQuery<HTMLElement>): Box {
  const element = $element[0];
  if (element === undefined || element.getClientRects().length === 0) {
    throw new Error(`${Cypress.dom.stringify($element, 'short')} has no box`);
  }
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

// Read once, with then(), so a test first waits for something that shows the layout has settled.
export function photoAndButtonBoxes(): Cypress.Chainable<{ image: Box; close: Box; next: Box }> {
  return image().then(($image) =>
    closeButton().then(($close) =>
      nextButton().then(($next) => ({
        image: boxOf($image),
        close: boxOf($close),
        next: boxOf($next),
      })),
    ),
  );
}
