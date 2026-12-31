// The lightbox of an album and of an item's page: the picture, its counter, caption and EXIF line, its
// buttons, and the links it adds to fetch the neighbouring pictures ahead of time.
import * as read from './read';

// Found open or closed, so that "hidden" is said of a real element with this name. A closed dialog
// that the page no longer had would not pass for one. An album's holds photos and an item page's
// pictures, and each is named for what it holds.
export function dialog(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('dialog', { name: /^(Photo|Picture) viewer$/, hidden: true });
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

// The link to the file of the photo on show. Only an album's viewer has one, and not for every photo.
export function downloadLink(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().oneByRole('link', { name: /^Download/ });
}

export function downloadText(): Cypress.Chainable<string> {
  return read.text(downloadLink());
}

export function links(): Cypress.Chainable<JQuery<HTMLElement>> {
  return dialog().getByRole('link');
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

// Read once, with then(), so a test first waits for something that shows the layout has settled.
export function photoAndButtonBoxes(): Cypress.Chainable<{
  image: read.Box;
  close: read.Box;
  next: read.Box;
}> {
  return image().then(($image) =>
    closeButton().then(($close) =>
      nextButton().then(($next) => ({
        image: read.box($image),
        close: read.box($close),
        next: read.box($next),
      })),
    ),
  );
}

// The bar's three things in the order they stand in, and the photo under them. Read as above.
export function barBoxes(): Cypress.Chainable<{
  counter: read.Box;
  download: read.Box;
  close: read.Box;
  image: read.Box;
}> {
  return counter().then(($counter) =>
    downloadLink().then(($download) =>
      photoAndButtonBoxes().then(({ close, image }) => ({
        counter: read.box($counter),
        download: read.box($download),
        close,
        image,
      })),
    ),
  );
}

// How many pixels wide and high the photo is that a click on the link has saved under a name.
export function savedPhotoSize(name: string): Cypress.Chainable<{ width: number; height: number }> {
  return cy
    .readFile(`${Cypress.config('downloadsFolder')}/${name}`, null)
    .then(async (file: BlobPart) => {
      const { width, height } = await createImageBitmap(new Blob([file], { type: 'image/jpeg' }));
      return { width, height };
    });
}

export function buttonNames(): Cypress.Chainable<string[]> {
  return read.texts(dialog().getByRole('button'));
}

/** How large the picture on show is drawn, and the room it has. */
export type Drawn = { width: number; height: number; room: { width: number; height: number } };

// The box of the <img> is the room: `object-fit` says how the picture is drawn inside it, from the
// size the browser takes the picture to be. The drawn size is 0 until the picture is there.
export function drawn(): Cypress.Chainable<Drawn> {
  return read.reading(image(), (found) => {
    const img = found as HTMLImageElement;
    const { width, height } = img.getBoundingClientRect();
    const fit = read.inPage(img).getComputedStyle(img).objectFit;
    if (fit !== 'contain' && fit !== 'scale-down') throw new Error(`object-fit is ${fit}`);
    const whole = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const scale = fit === 'scale-down' ? Math.min(whole, 1) : whole;
    return {
      width: img.naturalWidth * scale,
      height: img.naturalHeight * scale,
      room: { width, height },
    };
  });
}

// The file the browser chose for the picture on show: '' until it has chosen.
export function shownAddress(): Cypress.Chainable<string> {
  return image().invoke('prop', 'currentSrc') as Cypress.Chainable<string>;
}

// How wide each source of the picture on show says it is drawn, the AVIF's first.
export function shownSizes(): Cypress.Chainable<string[]> {
  return read.attributes(dialog().find<HTMLElement>('source'), 'sizes');
}

// The same of each preload, in order.
export function preloadSizes(): Cypress.Chainable<string[]> {
  return read.attributes(preloadLinks(), 'imagesizes');
}

// The address of every file the page has fetched since lightboxActions.noteFetches(), by its own
// record, which has a file taken from the browser's cache too, where the server hears of none.
export function fetched(): Cypress.Chainable<string[]> {
  return cy
    .window()
    .its('performance')
    .invoke('getEntriesByType', 'resource')
    .invoke('map', (entry: PerformanceEntry) => entry.name) as unknown as Cypress.Chainable<
    string[]
  >;
}
