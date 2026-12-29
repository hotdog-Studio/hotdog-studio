// What every page of the site has.
import { waitForRest } from '../support/settled';
import * as read from './read';

export function title(): Cypress.Chainable<string> {
  return cy.title();
}

// Whether the browser of this pass takes AVIF. Playwright's WebKit for Windows does not, and draws
// the WebP that every picture offers after it. On Linux it takes AVIF, as Chrome and Firefox do
// everywhere.
export function takesAvif(): boolean {
  return !(Cypress.browser.name === 'webkit' && Cypress.platform === 'win32');
}

// Everything after the origin: path, query and fragment. The site's own origin is taken off the
// whole address, so a page on another origin keeps its own and matches no path.
export function address(): Cypress.Chainable<string> {
  const siteOrigin = new URL(Cypress.config('baseUrl') ?? '').origin;
  return cy.location('href').invoke('replace', siteOrigin, '');
}

// A role query first and then the tag, because role queries have no `level` option. It leaves out an
// h1 that is hidden, so a page whose only h1 is hidden does not pass for having one.
export function h1Texts(): Cypress.Chainable<string[]> {
  return read.texts(cy.getByRole('heading').filter<HTMLElement>('h1'));
}

// The content of each robots tag, and [] for a page with none. Read from the document, because a
// query that finds nothing fails.
export function robots(): Cypress.Chainable<string[]> {
  return cy.document().then((page) =>
    Array.from(page.querySelectorAll('meta[name="robots"]'), (tag) => {
      return tag.getAttribute('content') ?? '';
    }),
  );
}

export function main(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('main');
}

// A landmark region, by its accessible name.
export function region(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name });
}

// Whether the page's text contains `text`, in any case. The whole page's and not one element's,
// because a check that something is nowhere has to find it however the markup splits it, as in
// `Fixture <em>draft</em> study`, and even where it is hidden.
export function mentions(text: string): Cypress.Chainable<boolean> {
  const wanted = read.collapse(text).toLowerCase();
  return read.text(cy.getOne<HTMLElement>('body')).invoke('toLowerCase').invoke('includes', wanted);
}

// The text colour of the page, as computed.
export function bodyColour(): Cypress.Chainable<string> {
  return cy.getOne('body').invoke('css', 'color');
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

export function navLink(
  label: 'Products' | 'Side projects' | 'Photos' | 'About',
): Cypress.Chainable<JQuery<HTMLElement>> {
  return nav().oneByRole('link', { name: label });
}

// The header's link texts, in order.
export function navLabels(): Cypress.Chainable<string[]> {
  return read.texts(navLinks());
}

// Each header link's drawn height: more for one whose label has wrapped.
export function navLinkHeights(): Cypress.Chainable<number[]> {
  return navLinks().then(($links) =>
    $links.toArray().map((link) => read.box(Cypress.$(link)).height),
  );
}

// Every h2 that heads a section, in page order: one that sits straight inside it, or in the title
// line of a shelf. A selector, because a card's heading is an h2 too on some pages.
export function sectionHeadings(): Cypress.Chainable<string[]> {
  return read.texts(main().find<HTMLElement>('section > h2, section > .shelf-line > h2'));
}

/** How far the page is scrolled down, in pixels. */
export function scrolled(): Cypress.Chainable<number> {
  return cy.window().its('scrollY');
}

// The site name in the header, which leads home.
export function homeLink(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('link', { name: 'Thomas Southcott' });
}

// Whether the browser could draw the icon inside the home link. decode() is asked and not the
// natural width: the SVG has a view box and no size of its own, so its natural width is the
// browser's default (150 in Chrome and WebKit) and says nothing about the file.
export function homeIconDecodes(): Cypress.Chainable<boolean> {
  return homeLink()
    .findOne<HTMLImageElement>('img')
    .then(($icon) => {
      const icon = $icon[0];
      if (icon === undefined) throw new Error('the home link has no icon');
      return icon.decode().then(
        () => true,
        () => false,
      );
    });
}

export function homeIconBox(): Cypress.Chainable<read.Box> {
  return homeLink()
    .findOne<HTMLElement>('img')
    .then(($icon) => read.box($icon));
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

/** A link in the page's content, by its exact name. */
export function mainLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return main().oneByRole('link', { name });
}

export function mainLeftEdge(): Cypress.Chainable<number> {
  return main().its(0).invoke('getBoundingClientRect').its('x');
}

// How wide the page's content is: more than the viewport's width means it scrolls sideways.
export function scrollWidth(): Cypress.Chainable<number> {
  return cy.document().its('documentElement.scrollWidth');
}

// The width the page is laid out in: the viewport's, less any scrollbar that takes room.
export function layoutWidth(): Cypress.Chainable<number> {
  return cy.document().its('documentElement.clientWidth');
}

// Every element with a `style` attribute, in the live DOM: what a script has set as well as what
// the server sent.
export function styledInline(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get<HTMLElement>('[style]');
}

// The page's window, which is the viewport the test runs at.
export function viewportSize(): Cypress.Chainable<{ width: number; height: number }> {
  return cy.window().then((page) => ({ width: page.innerWidth, height: page.innerHeight }));
}

// The site's header, which stays at the top of the window. A selector: a role query gives a page's own
// header, inside `main`, the banner role too.
export function header(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('header.site-header');
}

export function headerBox(): Cypress.Chainable<read.Box> {
  return header().then(($header) => read.box($header));
}

export function homeLinkBox(): Cypress.Chainable<read.Box> {
  return homeLink().then(($link) => read.box($link));
}

export function navLinkBoxes(): Cypress.Chainable<read.Box[]> {
  return navLinks().then(($links) => $links.toArray().map((link) => read.box(Cypress.$(link))));
}

export function mainBox(): Cypress.Chainable<read.Box> {
  return main().then(($main) => read.box($main));
}

/** How the header is placed, as computed: 'sticky', or 'static' where it goes with the page. */
export function headerPlacing(): Cypress.Chainable<string> {
  return header().invoke('css', 'position') as unknown as Cypress.Chainable<string>;
}

const whatIsAt = (page: Document, x: number, y: number): string => {
  const hit = page.elementFromPoint(x, y);
  if (hit?.closest('dialog')) return 'dialog';
  return hit?.closest('header.site-header') ? 'header' : (hit?.tagName ?? '');
};

/** What a pointer half way across the window, `y` pixels down, is on: 'header', 'dialog' or a tag. */
export function onTopAt(y: number): Cypress.Chainable<string> {
  return cy.document().then((page) => whatIsAt(page, page.documentElement.clientWidth / 2, y));
}

/** Whether all of the skip link, as it is shown with the focus, is in the window. */
export function skipLinkInWindow(): Cypress.Chainable<boolean> {
  return skipLink().then(($link) => {
    const { x, y, width, height } = read.box($link);
    const page = $link[0]?.ownerDocument.documentElement;
    if (!page) throw new Error('The skip link is on no page');
    return (
      width > 1 &&
      x >= 0 &&
      y >= 0 &&
      x + width <= page.clientWidth &&
      y + height <= page.clientHeight
    );
  });
}

/** Whether a pointer at the middle of the skip link is on it, and not on something over it. */
export function skipLinkOnTop(): Cypress.Chainable<boolean> {
  return skipLink().then(($link) => {
    const { x, y, width, height } = read.box($link);
    const hit = $link[0]?.ownerDocument.elementFromPoint(x + width / 2, y + height / 2);
    return hit === $link[0];
  });
}

export type UnderHeader = { name: string; top: number; headerFoot: number };

// How far down the window an element's top is, and how far down the header reaches, once the page
// has come to rest.
function underHeader(find: (page: Document) => Element | null): Cypress.Chainable<UnderHeader> {
  waitForRest();
  return read.reading(header(), (siteHeader) => {
    const found = find(siteHeader.ownerDocument);
    if (!found) throw new Error('There is nothing to measure');
    return {
      name: `${found.tagName} ${read.collapse(found.textContent ?? '')}`,
      top: found.getBoundingClientRect().top,
      headerFoot: siteHeader.getBoundingClientRect().bottom,
    };
  });
}

/** Where what has the focus came to rest, beside the foot of the header. */
export function focusedUnderHeader(): Cypress.Chainable<UnderHeader> {
  return underHeader((page) => (page.activeElement === page.body ? null : page.activeElement));
}

/** The same of the element with this id, after a jump to it. */
export function targetUnderHeader(id: string): Cypress.Chainable<UnderHeader> {
  return underHeader((page) => page.getElementById(id));
}
