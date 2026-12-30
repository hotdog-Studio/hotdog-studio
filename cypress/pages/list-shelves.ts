// A list's page, a page of shelves: the title and its line over the first shelf, a shelf for each
// entry (CartShelf.astro) and the rail at the side.
import * as read from './read';
import * as sitePage from './site';
import { cartridgeFacts, type CartridgeFacts } from './slot-bar';

/** A part of a shelf that a pointer can be on, away from the words of its link. */
export type ShelfPart = 'title line' | 'cartridge' | 'text';

const PARTS: Record<ShelfPart, string> = {
  'title line': '.shelf-tag',
  cartridge: '.cart',
  text: '.cart-shelf-summary',
};

export type ShelfContent = {
  id: string;
  no: string;
  name: string;
  to: string;
  cartridge: Pick<CartridgeFacts, 'title' | 'kind' | 'badge' | 'emblem' | 'hue'>;
  lead: string;
  summary: string;
  stack: string[];
};

/** Where the page has come to rest, beside what it rests on. */
export type Rest = {
  paged: boolean;
  /** Whether the first shelf is seen with what is over it, and so has no stop of its own. */
  together: boolean;
  /** How far down the window a shelf's top comes to rest. */
  lead: number;
  scrolled: number;
  atEnd: boolean;
  /** How far down the window each shelf's top is now. */
  tops: number[];
  /** How far down the window the last of the first shelf is, and where the bar begins. */
  firstFoot: number;
  barTop: number;
};

function shelves(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().find<HTMLElement>('[data-shelf]');
}

/**
 * How much narrower the room for the line under the title is than the shelves, in whole pixels. The
 * room, not the words: a short line does not fill it.
 */
export function lineShortOfTheShelves(): Cypress.Chainable<number> {
  return read.reading(sitePage.main(), (main) => {
    const line = main.querySelector('[data-shelf-over] p');
    const list = main.querySelector('[data-plug-stage]');
    if (!line || !list) throw new Error('There is no line over a list');
    return Math.round(list.getBoundingClientRect().width - line.getBoundingClientRect().width);
  });
}

/** The shelf whose heading's whole name is the entry's. */
export function shelf(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('heading', { name }).closest<HTMLElement>('li');
}

export function cartridge(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shelf(name).findOne<HTMLElement>('.cart');
}

/**
 * The link on an entry's shelf. The rail has a link of the same name, which goes to the shelf and
 * not to the entry's page.
 */
export function entryLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().findOne<HTMLElement>('ul.cart-shelves').oneByRole('link', { name });
}

export function names(): Cypress.Chainable<string[]> {
  return read.texts(shelves().find<HTMLElement>('h2 a'));
}

// A selector, because where the paragraph sits is the point: straight after the title.
export function line(): Cypress.Chainable<string> {
  return read.text(sitePage.main().findOne<HTMLElement>('[data-shelf-over] > h1 + p'));
}

const words = (within: Element, selector: string): string =>
  read.collapse(within.querySelector(selector)?.textContent ?? '');

function contentOf(item: Element): ShelfContent {
  const cart = item.querySelector('.cart');
  if (!cart) throw new Error('A shelf has no cartridge');
  const { title, kind, badge, emblem, hue } = cartridgeFacts(cart);
  return {
    id: item.id,
    no: words(item, '.shelf-no'),
    name: words(item, 'h2 a'),
    to: item.querySelector('h2 a')?.getAttribute('href') ?? '',
    cartridge: { title, kind, badge, emblem, hue },
    lead: words(item, '.cart-shelf-lead'),
    summary: words(item, '.cart-shelf-summary'),
    stack: [...item.querySelectorAll('.stack-tags > li')].map((tag) =>
      read.collapse(tag.textContent ?? ''),
    ),
  };
}

/** What each shelf holds, from the top down. */
export function contents(): Cypress.Chainable<ShelfContent[]> {
  return shelves()
    .invoke('map', (_index: number, item: HTMLElement) => contentOf(item))
    .invoke('toArray') as unknown as Cypress.Chainable<ShelfContent[]>;
}

/** What a screen reader is told of one shelf: every run of text that is not hidden from it. */
export function announced(name: string): Cypress.Chainable<string[]> {
  const runs = (node: Node): string[] => {
    if (node.nodeType === Node.TEXT_NODE) return [read.collapse(node.textContent ?? '')];
    if ((node as Element).getAttribute?.('aria-hidden') === 'true') return [];
    return [...node.childNodes].flatMap(runs);
  };
  return shelf(name)
    .invoke('map', (_index: number, item: HTMLElement) => runs(item).filter((run) => run !== ''))
    .invoke('toArray') as unknown as Cypress.Chainable<string[]>;
}

const ofPage = <T>(take: (page: Window, root: HTMLElement) => T): Cypress.Chainable<T> =>
  read.reading(cy.getOne<HTMLElement>('html'), (root) => take(read.inPage(root), root));

export function rest(): Cypress.Chainable<Rest> {
  return ofPage((page, root) => {
    const found = [...page.document.querySelectorAll('[data-shelf]')];
    const bar = page.document.querySelector('[data-slot-bar]');
    const first = found[0];
    if (!first || !bar) throw new Error('This is no page of shelves');
    return {
      paged: root.hasAttribute('data-paged'),
      together: first.hasAttribute('data-shelf-under'),
      lead: parseFloat(page.getComputedStyle(root).scrollPaddingTop),
      scrolled: Math.round(page.scrollY),
      atEnd: page.scrollY >= root.scrollHeight - page.innerHeight - 1,
      tops: found.map((one) => one.getBoundingClientRect().top),
      firstFoot: first.getBoundingClientRect().bottom,
      barTop: bar.getBoundingClientRect().top,
    };
  });
}

/** Whether the page says it moves a shelf at a time, the tallest of what it would rest on, and the room. */
export function room(): Cypress.Chainable<{ paged: boolean; tallest: number; room: number }> {
  return ofPage((page, root) => {
    const style = page.getComputedStyle(root);
    const stands = [
      ...page.document.querySelectorAll<HTMLElement>('[data-shelf-over], [data-shelf]'),
    ];
    return {
      paged: root.hasAttribute('data-paged'),
      tallest: Math.max(...stands.map((one) => one.offsetHeight)),
      room:
        page.innerHeight -
        parseFloat(style.scrollPaddingTop) -
        parseFloat(style.scrollPaddingBottom),
    };
  });
}

/** Whether this is Chrome, which draws a stage smaller while its shelf is coming into view. */
export function inChrome(): boolean {
  return Cypress.isBrowser('chrome');
}

/** How large a shelf's stage is drawn now: 1 where it is its own size. */
export function stageScale(name: string): Cypress.Chainable<number> {
  return read.reading(shelf(name).findOne<HTMLElement>('.shelf-stage'), (stage) => {
    const { scale } = read.inPage(stage).getComputedStyle(stage);
    return scale === 'none' ? 1 : parseFloat(scale);
  });
}

/**
 * The middle of what shows of one part of a shelf between the header and the bar, measured from the
 * shelf's top left corner. It fails when nothing of it shows.
 */
export function pointIn(
  name: string,
  part: ShelfPart,
): Cypress.Chainable<{ x: number; y: number }> {
  return shelf(name).then(($shelf) => {
    const item = $shelf[0];
    const target = item?.querySelector(PARTS[part]);
    if (!item || !target) throw new Error(`The shelf has no ${part}`);
    const page = read.inPage(item);
    const header = page.document.querySelector('header.site-header')?.getBoundingClientRect();
    const bar = page.document.querySelector('[data-slot-bar]')?.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const top = Math.max(box.top, header?.bottom ?? 0, 0);
    const foot = Math.min(box.bottom, bar?.top ?? page.innerHeight);
    if (foot - top < 4) throw new Error(`Nothing of the ${part} shows`);
    const from = item.getBoundingClientRect();
    return { x: box.left + box.width / 2 - from.left, y: (top + foot) / 2 - from.top };
  });
}

/** Whether the text stands under the cartridge, as in one column, and not beside it. */
export function stacked(name: string): Cypress.Chainable<boolean> {
  return read.reading(shelf(name), (item) => {
    const boxOf = (selector: string): read.Box => {
      const found = item.querySelector<HTMLElement>(selector);
      if (!found) throw new Error(`The shelf has no ${selector}`);
      return read.box(Cypress.$(found));
    };
    const cart = boxOf('.cart');
    return cart.y + cart.height <= boxOf('.cart-shelf-text').y;
  });
}

export function rail(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('nav.shelf-rail');
}

/** How far to the right of the shelves the rail begins, in pixels: less than nothing lies over them. */
export function railBesideTheShelves(): Cypress.Chainable<number> {
  return read.reading(rail(), (lights) => {
    const shelves = lights.ownerDocument.querySelector('[data-shelves]');
    if (!shelves) throw new Error('The page has no shelves');
    return lights.getBoundingClientRect().left - shelves.getBoundingClientRect().right;
  });
}

export function lightNames(): Cypress.Chainable<string[]> {
  return read.texts(rail().find<HTMLElement>('a'));
}

export function litNames(): Cypress.Chainable<string[]> {
  return read.texts(rail().find<HTMLElement>('a[aria-current]'));
}

export function light(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return rail().oneByRole('link', { name });
}

/** The entry's name on the shelf that says the page is on it. */
export function currentEntry(): Cypress.Chainable<string> {
  return read.text(sitePage.main().findOne<HTMLElement>('[data-shelf-current] h2'));
}

/** The entry's name on the shelf that holds what has the focus. */
export function focusedShelf(): Cypress.Chainable<string> {
  return read.text(cy.focused().closest<HTMLElement>('[data-shelf]').findOne<HTMLElement>('h2'));
}

/** The line drawn round a shelf, and round its link, as computed: 'none' where there is none. */
export function outlines(name: string): Cypress.Chainable<{ shelf: string; link: string }> {
  return read.reading(shelf(name), (item) => {
    const link = item.querySelector('h2 a');
    if (!link) throw new Error('The shelf has no link');
    const styleOf = (element: Element): string =>
      read.inPage(element).getComputedStyle(element).outlineStyle;
    return { shelf: styleOf(item), link: styleOf(link) };
  });
}

/** Whether a shelf is drawn whole between the lead and the bar. */
export function wholeShelf(name: string): Cypress.Chainable<boolean> {
  return read.reading(shelf(name), (item) => {
    const page = read.inPage(item);
    const lead = parseFloat(page.getComputedStyle(page.document.documentElement).scrollPaddingTop);
    const bar = page.document.querySelector('[data-slot-bar]')?.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    return box.top >= lead - 8 && box.bottom <= (bar?.top ?? page.innerHeight) + 1;
  });
}

/** The shape the picture on a shelf's cartridge is drawn in: its width over its height. */
export function shape(name: string): Cypress.Chainable<number> {
  return read.reading(shelf(name).findOne<HTMLElement>('img'), read.shape);
}

export function cover(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shelf(name).oneByRole('img');
}

// How wide the picture is that the browser loaded for a shelf: 0 until it has one.
export function imageWidth(name: string): Cypress.Chainable<number> {
  return shelf(name).findOne<HTMLImageElement>('img').its(0).its('naturalWidth');
}
