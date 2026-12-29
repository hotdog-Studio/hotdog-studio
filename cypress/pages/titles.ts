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
 * The room under one heading, in pixels: `gap` from its foot to what stands next under it, and
 * `tails` what is left of that under the letters that hang below the line.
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
        size: hundredth(size),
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

// How far below the foot of its line box the last line of a heading hangs its tails.
function overhang(page: Window, title: Element): number {
  const style = page.getComputedStyle(title);
  const canvas = page.document.createElement('canvas').getContext('2d');
  if (!canvas) throw new Error('No canvas to measure letters with');
  canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const letters = canvas.measureText('gjpqy');
  // The baseline lies half the leading, and then the font's ascent, under the top of the line.
  const baselineToFoot =
    (parseFloat(style.lineHeight) -
      letters.fontBoundingBoxAscent +
      letters.fontBoundingBoxDescent) /
    2;
  return letters.actualBoundingBoxDescent - baselineToFoot;
}

// What stands next under a heading: the first thing after it, in it or in what holds it, that is
// drawn wholly below. A period's tag stands above its heading, and a shelf's rule beside it.
function under(page: Window, title: Element): Element | undefined {
  const foot = title.getBoundingClientRect().bottom;
  for (let held: Element | null = title; held && held !== page.document.body;) {
    for (let next = held.nextElementSibling; next; next = next.nextElementSibling) {
      const { position } = page.getComputedStyle(next);
      if (position === 'fixed' || position === 'absolute' || !drawn(next)) continue;
      if (next.getBoundingClientRect().top >= foot - 1) return next;
    }
    held = held.parentElement;
  }
  return undefined;
}

/** The room under each heading of the page that has something under it. */
export function room(): Cypress.Chainable<Room[]> {
  return ofPage((page) =>
    [...page.document.querySelectorAll(`main :is(${HEADINGS})`)].filter(drawn).flatMap((title) => {
      const next = under(page, title);
      if (!next) return [];
      // From the foot of the title's words to the head of the next, their padding not counted.
      const style = page.getComputedStyle(next);
      const top =
        next.getBoundingClientRect().top +
        parseFloat(style.paddingTop) +
        parseFloat(style.borderTopWidth);
      const bottom =
        title.getBoundingClientRect().bottom -
        parseFloat(page.getComputedStyle(title).paddingBottom);
      const gap = top - bottom;
      return [
        {
          title: words(title),
          gap: hundredth(gap),
          tails: hundredth(gap - overhang(page, title)),
        },
      ];
    }),
  );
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
