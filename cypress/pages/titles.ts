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
 * The room under one heading, in pixels: `gap` from the foot of its box to where what stands next
 * under it begins, and `tails` from the foot of its letters that hang below the line (g, j, p, q, y)
 * to the head of the tallest letters of the first words under it.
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
  ['.product-header .tagline', 'one-line lead'],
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
        lineHeight: share(parseFloat(style.lineHeight) / size),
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

// What the type of `element` measures on a canvas, of the letters given.
function letters(page: Window, element: Element, sample: string): TextMetrics {
  const canvas = page.document.createElement('canvas').getContext('2d');
  if (!canvas) throw new Error('No canvas to measure letters with');
  const style = page.getComputedStyle(element);
  canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return canvas.measureText(sample);
}

// The rectangles of the words in a node, one for a line. Each is as tall as the font's ascent and
// descent, so the baseline is the descent over its foot.
function lines(page: Window, node: Node): DOMRect[] {
  const range = page.document.createRange();
  range.selectNodeContents(node);
  return [...range.getClientRects()];
}

// How far down the lowest of a heading's hanging letters would reach on its last line.
function tailFoot(page: Window, title: Element): number {
  const measured = letters(page, title, 'gjpqy');
  const foot = Math.max(...lines(page, title).map((line) => line.bottom));
  return foot - measured.fontBoundingBoxDescent + measured.actualBoundingBoxDescent;
}

// Where the tallest letters of the first words in `element` would begin, if it has words.
function wordsHead(page: Window, element: Element): number | undefined {
  const walker = page.document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const [line] = node.textContent?.trim() ? lines(page, node) : [];
    if (!line || !node.parentElement) continue;
    const measured = letters(page, node.parentElement, 'bdfhkl');
    return line.top + measured.fontBoundingBoxAscent - measured.actualBoundingBoxAscent;
  }
  return undefined;
}

function inFlow(page: Window, element: Element): boolean {
  const { position } = page.getComputedStyle(element);
  return position !== 'fixed' && position !== 'absolute' && drawn(element);
}

// Where what is in `element` begins: under its own border and padding and those of the first block
// in it, and of the first in that, down to the one with words of its own.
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
  if (wordsOfItsOwn || !first || page.getComputedStyle(first).display === 'inline') return head;
  return Math.max(head, contentHead(page, first));
}

// What stands next under a heading: the first thing after it, in it or in what holds it, that is
// drawn wholly below. A period's tag stands above its heading, and a shelf's rule beside it.
function under(page: Window, title: Element): Element | undefined {
  const foot = title.getBoundingClientRect().bottom;
  for (let held: Element | null = title; held && held !== page.document.body;) {
    for (let next = held.nextElementSibling; next; next = next.nextElementSibling) {
      if (inFlow(page, next) && next.getBoundingClientRect().top >= foot - 1) return next;
    }
    held = held.parentElement;
  }
  return undefined;
}

// A cartridge turned away at a deck's side is the front one seen at a slant.
const turnedAway = (element: Element): boolean =>
  element.closest('[data-deck-card]:not([data-pos="0"])') !== null;

/**
 * The room under each heading of the page that has something under it, at the heading's own size: a
 * shelf that is not yet in view is drawn smaller.
 */
export function room(): Cypress.Chainable<Room[]> {
  return ofPage((page) => {
    const headings = [...page.document.querySelectorAll(`main :is(${HEADINGS})`)].filter(
      (title) => drawn(title) && !turnedAway(title),
    );
    return headings.flatMap((title) => {
      const next = under(page, title);
      if (!next) return [];
      const bottom =
        title.getBoundingClientRect().bottom -
        parseFloat(page.getComputedStyle(title).paddingBottom);
      const gap = contentHead(page, next) - bottom;
      const head = wordsHead(page, next);
      const tails = head === undefined ? gap : head - tailFoot(page, title);
      const drawnAt =
        title.getBoundingClientRect().height / parseFloat(page.getComputedStyle(title).height);
      return [
        { title: words(title), gap: hundredth(gap / drawnAt), tails: hundredth(tails / drawnAt) },
      ];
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
      'main h1, .cart-shelf h2 a, .cart .title:not(:has(a)), .cart .title a, .prose :is(h2, h3), .tagline',
    );
}
