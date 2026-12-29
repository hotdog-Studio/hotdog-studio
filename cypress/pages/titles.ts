// The titles of the page now open, whatever page it is: how each is set, the room under each, and
// whether each stays where it is put (the roles are in the README, under Titles).

/** What a title, or a line set as one, is on its page. */
export type Role =
  | 'page title'
  | 'section title'
  | 'section title in a long text'
  | 'smaller title'
  | 'cartridge title'
  | 'one-line lead'
  | 'lead of a few lines'
  | 'site name';

/** How one is set, as computed. Line height and letter spacing are shares of the type's size. */
export type Setting = {
  role: Role;
  text: string;
  size: number;
  weight: number;
  lineHeight: number;
  spacing: number;
  wrap: string;
  colour: string;
};

/**
 * The room under one heading, in pixels: `gap` from the foot of its box to where what stands under
 * it begins, less than nothing where that is pulled up into the title, and `tails` what is left of
 * the gap under the letters that hang below the line (g, j, p, q, y).
 */
export type Room = { title: string; gap: number; tails: number };

// Selectors, because a role is a matter of where a thing stands, and the cartridge's title, the
// leads and the site's name have no role or name of their own. The first that matches is the role.
const ROLES: readonly [selector: string, role: Role][] = [
  ['.site-header .home', 'site name'],
  ['.cart .title', 'cartridge title'],
  ['.prose h2', 'section title in a long text'],
  ['h1', 'page title'],
  ['h2', 'section title'],
  ['h3, h4', 'smaller title'],
  ['.project-header .tagline', 'one-line lead'],
  ['.study-header .summary, .bio > p:first-child', 'lead of a few lines'],
];
const EVERY = ROLES.map(([selector]) => selector).join(', ');
const HEADINGS = 'h1, h2, h3, h4';

// Read once: nothing about a title's type or place changes after the page has loaded.
function ofPage<T>(take: (page: Window) => T): Cypress.Chainable<T> {
  return cy.window().then((page) => cy.wrap(take(page), { log: false }));
}

const share = (value: number): number => Math.round(value * 1000) / 1000;
const hundredth = (value: number): number => Math.round(value * 100) / 100;
// A size to a tenth of a pixel: browsers differ by less than that on a fluid one.
const tenth = (value: number): number => Math.round(value * 10) / 10;

// An element that is not drawn, as the copy of a title on a cartridge's back face is not, may give
// its line height as the bare number, which is the share already.
function lineShare(lineHeight: string, size: number): number {
  return share(lineHeight.endsWith('px') ? parseFloat(lineHeight) / size : parseFloat(lineHeight));
}

const words = (element: Element): string =>
  (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);

const drawn = (element: Element): boolean => element.getClientRects().length > 0;

export function settings(): Cypress.Chainable<Setting[]> {
  return ofPage((page) =>
    [...page.document.querySelectorAll(EVERY)].map((element) => {
      const style = page.getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      return {
        role: ROLES.find(([selector]) => element.matches(selector))?.[1] as Role,
        text: words(element),
        size: tenth(size),
        weight: Number(style.fontWeight),
        lineHeight: lineShare(style.lineHeight, size),
        spacing: share((parseFloat(style.letterSpacing) || 0) / size),
        wrap: style.getPropertyValue('text-wrap-style') || style.getPropertyValue('text-wrap'),
        colour: style.color,
      };
    }),
  );
}

/** The colour of the page's ordinary text. */
export function textColour(): Cypress.Chainable<string> {
  return ofPage((page) => page.getComputedStyle(page.document.body).color);
}

// How far below the foot of its line box the last line of a heading hangs its tails. The letters are
// measured large and put to scale, because a canvas gives the bounds of ink in whole pixels.
function overhang(page: Window, title: Element): number {
  const canvas = page.document.createElement('canvas').getContext('2d');
  if (!canvas) throw new Error('No canvas to measure letters with');
  const style = page.getComputedStyle(title);
  canvas.font = `${style.fontWeight} 1000px ${style.fontFamily}`;
  const letters = canvas.measureText('gjpqy');
  const scale = parseFloat(style.fontSize) / 1000;
  // The baseline lies half the leading, and then the font's ascent, under the head of the line.
  const baselineToFoot =
    (parseFloat(style.lineHeight) -
      (letters.fontBoundingBoxAscent - letters.fontBoundingBoxDescent) * scale) /
    2;
  return letters.actualBoundingBoxDescent * scale - baselineToFoot;
}

function inFlow(page: Window, element: Element): boolean {
  const { position } = page.getComputedStyle(element);
  return position !== 'fixed' && position !== 'absolute' && drawn(element);
}

// A deck's stage turns its cards in space, where a box on the screen says nothing about the room in
// it: what is inside one is left out.
const STAGE = '.deck-stage';

// Where what is in `element` begins: under its own border and padding and those of the first block
// in it, and of the first in that, down to the one with words of its own. One that is pulled up out of
// what holds it begins where it is drawn.
function contentHead(page: Window, element: Element): number {
  const style = page.getComputedStyle(element);
  const head =
    element.getBoundingClientRect().top +
    parseFloat(style.borderTopWidth) +
    parseFloat(style.paddingTop);
  const wordsOfItsOwn = [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
  );
  const first = [...element.children].find((child) => inFlow(page, child));
  if (element.matches(STAGE) || wordsOfItsOwn || !first) return head;
  if (page.getComputedStyle(first).display === 'inline') return head;
  return contentHead(page, first);
}

// What stands next under a heading: the first thing after it, in it or in what holds it, that is
// drawn neither wholly above it, as a period's tag is, nor beside it, as a shelf's rule is. One that
// is pulled up into the title is under it all the same.
function under(page: Window, title: Element): Element | undefined {
  const box = title.getBoundingClientRect();
  const aboveOrBeside = (other: DOMRect): boolean => {
    const above = other.bottom <= box.top + 1;
    const level = other.top < box.bottom - 1 && other.bottom > box.top + 1;
    const aside = other.left >= box.right - 1 || other.right <= box.left + 1;
    return above || (level && aside);
  };
  for (let held: Element | null = title; held && held !== page.document.body;) {
    for (let next = held.nextElementSibling; next; next = next.nextElementSibling) {
      if (inFlow(page, next) && !aboveOrBeside(next.getBoundingClientRect())) return next;
    }
    held = held.parentElement;
  }
  return undefined;
}

/** The room under each heading of the page that has something under it, outside a deck's stage. */
export function room(): Cypress.Chainable<Room[]> {
  return ofPage((page) => {
    const headings = [...page.document.querySelectorAll(`main :is(${HEADINGS})`)].filter(
      (title) => drawn(title) && !title.closest(STAGE),
    );
    return headings.flatMap((title) => {
      const next = under(page, title);
      if (!next) return [];
      const bottom =
        title.getBoundingClientRect().bottom -
        parseFloat(page.getComputedStyle(title).paddingBottom);
      const gap = contentHead(page, next) - bottom;
      const tails = gap - overhang(page, title);
      return [{ title: words(title), gap: hundredth(gap), tails: hundredth(tails) }];
    });
  });
}

/**
 * How many titles of the page were looked at, and those that leave the window or their box: a
 * heading or a cartridge's title wider than itself or, on a cartridge, than its label. A card of a
 * deck may lie past the window's edge, fanned out behind, so only its box is judged.
 */
export function fit(): Cypress.Chainable<{ titles: number; leaving: string[] }> {
  return ofPage((page) => {
    const titles = [
      ...page.document.querySelectorAll<HTMLElement>(`${HEADINGS}, .cart .title`),
    ].filter(drawn);
    const leaving = titles.filter((title) => {
      // An inline box has no width of its own to be wider than.
      const spills = title.clientWidth > 0 && title.scrollWidth > title.clientWidth;
      const label = title.closest<HTMLElement>('.cart-label');
      if (label && title.matches('.cart .title')) {
        return spills || title.offsetWidth > label.clientWidth;
      }
      const box = title.getBoundingClientRect();
      const outside = box.left < -0.5 || box.right > page.innerWidth + 0.5;
      return spills || (outside && !title.closest('.deck-card'));
    });
    return { titles: titles.length, leaving: leaving.map(words) };
  });
}

/** The titles and leads that come from a content file, so that any words may stand in them. */
export function fromContent(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy
    .getOne<HTMLElement>('body')
    .find<HTMLElement>(
      'main h1, .cart-shelf h2 a, .cart .title:not(:has(a)), .cart .title a, .prose h2, main h3:not(.title), .tagline, .lead-text, .lead-opening > p:first-child',
    );
}
