// A page as a visitor without scripting has it: the one in the frame that
// cypress/actions/without-scripting.ts puts into a page of the site. No script runs in it, and the
// test reads it from outside. Every reading here is taken again until it is what is asked for.
import { coveredLines } from './polaroids';
import * as read from './read';

/** A cartridge or a polaroid in its place on the page. */
export type Placed = {
  name: string;
  box: read.Box;
  /** How much of itself it shows, with all that holds it: 1 where nothing is faint. */
  opacity: number;
  /** Whether a pointer in the middle of it is on its link. */
  link: boolean;
};

/** An entry of a list: the cartridge, and where the words about it stand. */
export type Row = { name: string; text: 'beside' | 'under' | 'elsewhere'; faint: boolean };

function reading<T>(take: (page: Window & typeof globalThis) => T): Cypress.Chainable<T> {
  return cy
    .getOne<HTMLElement>('iframe[data-without-scripting]')
    .invoke('map', (_index: number, frame: HTMLElement) => {
      const page = (frame as HTMLIFrameElement).contentWindow;
      if (!page) throw new Error('The frame holds no page');
      return { value: take(page as Window & typeof globalThis) };
    })
    .invoke('get', 0)
    .its('value') as unknown as Cypress.Chainable<T>;
}

const one = <E extends Element = HTMLElement>(within: ParentNode, selector: string): E => {
  const found = within.querySelector<E>(selector);
  if (!found) throw new Error(`The page has no ${selector}`);
  return found;
};

const boxOf = (element: Element): read.Box => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

const words = (element: Element): string => read.collapse(element.textContent ?? '');

function opacity(page: Window, element: Element): number {
  let shown = 1;
  for (let held: Element | null = element; held; held = held.parentElement) {
    shown *= Number(page.getComputedStyle(held).opacity);
  }
  return shown;
}

const drawn = (element: Element): boolean => element.getClientRects().length > 0;

/** Whether a page may run scripts, as its own media query says: the suite's page, and the frame's. */
export function scripting(): Cypress.Chainable<{ outside: boolean; inside: boolean }> {
  return reading((page) => ({
    outside: page.parent.matchMedia('(scripting: enabled)').matches,
    inside: page.matchMedia('(scripting: enabled)').matches,
  }));
}

/** Each cartridge or polaroid of a shelf of the home page, by its title or its picture's text. */
export function cards(shelf: string): Cypress.Chainable<Placed[]> {
  return reading((page) =>
    [...one(page.document, `#${shelf}`).querySelectorAll('[data-plug-card]')].map((card) => {
      const link = one(card, 'a');
      // A card is as tall as its row, and what lies on it may be less.
      const box = boxOf(one(card, '.cart, .polaroid'));
      const hit = page.document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return {
        name: words(link) || (link.querySelector('img')?.alt ?? ''),
        box,
        opacity: opacity(page, card),
        link: hit?.closest('a') === link,
      };
    }),
  );
}

/** Of a deck's cards and their cartridges, how many are turned, moved or drawn at another size. */
export function turned(shelf: string): Cypress.Chainable<number> {
  return reading(
    (page) =>
      [...one(page.document, `#${shelf}`).querySelectorAll('.deck-card, .deck-card .cart')].filter(
        (part) => {
          const { transform, rotate, scale, translate } = page.getComputedStyle(part);
          return [transform, rotate, scale, translate].some((value) => value !== 'none');
        },
      ).length,
  );
}

/** What the home page's polaroids say of their cameras that another of them lies over. */
export function coveredData(): Cypress.Chainable<string[]> {
  return reading((page) => coveredLines(one(page.document, '#latest-photos')));
}

/** What only a script can serve, and how the page scrolls. */
export function movingParts(): Cypress.Chainable<{
  rail: boolean;
  backdrops: boolean;
  paged: boolean;
  snap: string;
}> {
  return reading((page) => {
    const root = page.document.documentElement;
    return {
      rail: drawn(one(page.document, '.shelf-rail')),
      backdrops: [...page.document.querySelectorAll('.deck-backdrops')].some(drawn),
      paged: root.hasAttribute('data-paged'),
      snap: page.getComputedStyle(root).scrollSnapType,
    };
  });
}

export function scrolled(): Cypress.Chainable<number> {
  return reading((page) => page.scrollY);
}

export function rows(): Cypress.Chainable<Row[]> {
  return reading((page) =>
    [...page.document.querySelectorAll('.cart-shelf')].map((row) => {
      const cartridge = one(row, '.cart');
      const text = one(row, '.cart-shelf-text');
      const [cart, about] = [boxOf(cartridge), boxOf(text)];
      const beside = about.x >= cart.x + cart.width && about.y < cart.y + cart.height;
      return {
        name: words(one(row, 'h2')),
        text: beside ? 'beside' : about.y >= cart.y + cart.height ? 'under' : 'elsewhere',
        faint: [cartridge, text].some((part) => opacity(page, part) < 1),
      };
    }),
  );
}

/** How much of itself what the page holds shows, and what is still on its way there. */
export function arrival(): Cypress.Chainable<{
  content: number;
  cartridgeInSlot: boolean;
  light: string;
  running: number;
}> {
  return reading((page) => {
    const cartridge = boxOf(one(page.document, '[data-slot-cart]'));
    const bar = boxOf(one(page.document, '[data-slot-bar]'));
    return {
      content: opacity(page, one(page.document, 'main')),
      cartridgeInSlot: cartridge.y < bar.y && cartridge.y + cartridge.height > bar.y,
      light: page.getComputedStyle(one(page.document, '.slot-bar-light')).backgroundColor,
      running: page.document.getAnimations().filter(({ playState }) => playState === 'running')
        .length,
    };
  });
}

/** The address of the page in the frame, after the site's own. */
export function address(): Cypress.Chainable<string> {
  return reading((page) => page.location.pathname);
}

/** The page in the frame itself, for an action to use. */
export function page(): Cypress.Chainable<Window> {
  return cy.getOne<HTMLIFrameElement>('iframe[data-without-scripting]').its('0.contentWindow');
}

const linkIn = (page: Window, name: string): HTMLAnchorElement => {
  const found = [...page.document.querySelectorAll('main a')].filter((a) => words(a) === name);
  if (found.length !== 1) throw new Error(`Expected one link "${name}", found ${found.length}`);
  return found[0] as HTMLAnchorElement;
};

/** A link of the page's content, by its text. */
export function link(name: string): Cypress.Chainable<JQuery<HTMLAnchorElement>> {
  return page().then((inside) => cy.wrap(Cypress.$(linkIn(inside, name)), { log: false }));
}

/** How far the link of an entry, and the cartridge that it names, reach below the top of the bar. */
export function underBar(name: string): Cypress.Chainable<{ link: number; cartridge: number }> {
  return reading((inside) => {
    const { y: bar } = boxOf(one(inside.document, '[data-slot-bar]'));
    const found = linkIn(inside, name);
    const cartridge = found.closest('.cart');
    if (!cartridge) throw new Error(`"${name}" is on no cartridge`);
    return {
      link: found.getBoundingClientRect().bottom - bar,
      cartridge: cartridge.getBoundingClientRect().bottom - bar,
    };
  });
}
