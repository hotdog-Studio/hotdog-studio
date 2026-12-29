// The bar at the bottom of every page: its slot, its light, and on an item's own page that item's
// cartridge. And what of the page lies under the bar.
import { waitForRest } from '../support/settled';
import * as deckPage from './deck';
import type { DeckName } from './deck';
import * as read from './read';
import * as sitePage from './site';

/** What a cartridge shows. Read the same way in the slot and on the home page, to be compared. */
export type CartridgeFacts = {
  title: string;
  kind: string;
  badge: string;
  emblem: 'window' | 'code' | 'camera' | '';
  hue: string;
  /** The files its picture offers the browser: '' for a cartridge with none. */
  picture: string;
  /** How wide it says the picture is drawn: each thing that any of its parts says, once. */
  sizes: string[];
};

export type WayIn = {
  barTop: number;
  cartTop: number;
  cartFoot: number;
  light: string;
};

// What Tab stops at. What has tabindex -1 takes the focus only from a script.
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function bar(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>('[data-slot-bar]');
}

// A query that finds nothing is an empty list here, so that "none" can be asserted.
export function slotCarts(): Cypress.Chainable<JQuery<HTMLElement>> {
  return bar().find<HTMLElement>('[data-slot-cart]');
}

/** What in the bar could take the focus: nothing should. */
export function barFocusables(): Cypress.Chainable<JQuery<HTMLElement>> {
  return bar().find<HTMLElement>(FOCUSABLE);
}

export function lightColour(): Cypress.Chainable<string> {
  return bar()
    .findOne('.slot-bar-light')
    .invoke('css', 'background-color') as unknown as Cypress.Chainable<string>;
}

export function plugged(): Cypress.Chainable<boolean> {
  return bar().invoke('is', '[data-plugged]') as unknown as Cypress.Chainable<boolean>;
}

function slotCartridge(): Cypress.Chainable<JQuery<HTMLElement>> {
  return bar().findOne<HTMLElement>('[data-slot-cart] .cart');
}

/** What one cartridge shows, wherever it is on the page. */
export function cartridgeFacts(cartridge: Element): CartridgeFacts {
  const words = (selector: string): string =>
    read.collapse(cartridge.querySelector(`.cart-a ${selector}`)?.textContent ?? '');
  const picture = cartridge.querySelector('.cart-a picture');
  return {
    title: words('.title'),
    kind: words('.facts .kind'),
    badge: words('.facts .source-badge'),
    emblem: (cartridge.querySelector('.cart-a .cart-emblem')?.getAttribute('data-emblem') ??
      '') as CartridgeFacts['emblem'],
    hue: cartridge.getAttribute('data-hue') ?? '',
    picture: picture ? deckPage.offered(picture, ':scope', ['src', 'srcset']) : '',
    sizes: picture
      ? [
          ...new Set(
            [...picture.querySelectorAll('source, img')].flatMap(
              (part) => part.getAttribute('sizes') ?? [],
            ),
          ),
        ]
      : [],
  };
}

const factsFrom = (
  cartridge: Cypress.Chainable<JQuery<HTMLElement>>,
): Cypress.Chainable<CartridgeFacts> =>
  cartridge
    .invoke('map', (_index: number, element: HTMLElement) => cartridgeFacts(element))
    .invoke('get', 0) as unknown as Cypress.Chainable<CartridgeFacts>;

export function inTheSlot(): Cypress.Chainable<CartridgeFacts> {
  return factsFrom(slotCartridge());
}

/** The same of the cartridge a card of the home page draws. */
export function onTheHomePage(deck: DeckName, name: string): Cypress.Chainable<CartridgeFacts> {
  return factsFrom(deckPage.card(deck, name));
}

/** The lines that stand for grounds: along the bar's upper edge, and round the slot's cartridge. */
export function edges(): Cypress.Chainable<{ bar: string; cartridge: string }> {
  return bar()
    .invoke('map', (_index: number, element: HTMLElement) => {
      const page = element.ownerDocument.defaultView;
      const face = element.querySelector('[data-slot-cart] .cart-a');
      if (!page || !face) throw new Error('The bar holds no cartridge');
      return {
        bar: page.getComputedStyle(element, '::after').borderTopStyle,
        cartridge: page.getComputedStyle(face).outlineStyle,
      };
    })
    .invoke('get', 0) as unknown as Cypress.Chainable<{ bar: string; cartridge: string }>;
}

/** How many faces the cartridge in the slot has. */
export function slotFaces(): Cypress.Chainable<JQuery<HTMLElement>> {
  return slotCartridge().find<HTMLElement>('.cart-face');
}

export function slotPicture(): Cypress.Chainable<JQuery<HTMLElement>> {
  return slotCartridge().findOne<HTMLElement>('img');
}

/** What the slot's picture offers the browser, files and sizes, as deck.ts says it of a card's. */
export function slotPictureRequest(): Cypress.Chainable<string> {
  return slotCartridge()
    .findOne<HTMLElement>('picture')
    .invoke('map', (_index: number, picture: HTMLElement) => deckPage.asked(picture, ':scope'))
    .invoke('get', 0) as unknown as Cypress.Chainable<string>;
}

/**
 * The names of the bar's CSS animations, in alphabetical order: [] when it has none. A transition is
 * not one: it has no name of that kind.
 */
export function animationNames(): Cypress.Chainable<string[]> {
  return bar().then(($bar) =>
    ($bar[0]?.getAnimations({ subtree: true }) ?? [])
      .flatMap((animation) =>
        'animationName' in animation ? [(animation as CSSAnimation).animationName] : [],
      )
      .sort(),
  );
}

/** What the stylesheet plays of the way in just now: all of it, the cartridge's and the content's. */
export function wayInPlayed(page: Document): Record<'all' | 'cartridge' | 'content', Animation[]> {
  const content = page.querySelector('main')?.getAnimations() ?? [];
  return {
    all: [
      ...(page.querySelector('[data-slot-bar]')?.getAnimations({ subtree: true }) ?? []),
      ...content,
    ],
    cartridge: page.querySelector('[data-slot-cart]')?.getAnimations() ?? [],
    content,
  };
}

/** Where the bar and the cartridge in its slot are, and what colour the light is, as of now. */
export function wayIn(): Cypress.Chainable<WayIn> {
  return bar().then(($bar) => {
    const light = $bar.find('.slot-bar-light')[0];
    const page = light?.ownerDocument.defaultView;
    if (!light || !page) throw new Error('The bar has no light');
    const cart = read.box($bar.find('[data-slot-cart]'));
    return {
      barTop: read.box($bar).y,
      cartTop: cart.y,
      cartFoot: cart.y + cart.height,
      light: page.getComputedStyle(light).backgroundColor,
    };
  });
}

/** Everything on the page that Tab stops at and that is not switched off, seen or not. */
function focusables(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy
    .get<HTMLElement>(FOCUSABLE)
    .filter((_index, element) =>
      element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }),
    );
}

export function focusableCount(): Cypress.Chainable<number> {
  return focusables().its('length');
}

export function focusable(index: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return focusables().eq(index);
}

/**
 * How far below the top of the bar the box of what has the focus reaches, once the page has come to
 * rest: 0 or less when it is clear of the bar.
 */
export function focusedUnderBar(): Cypress.Chainable<{ name: string; below: number }> {
  waitForRest();
  return read.reading(bar(), (slotBar) => {
    const { activeElement: focused, body } = slotBar.ownerDocument;
    if (!focused || focused === body) throw new Error('Nothing has the focus');
    return {
      name: `${focused.tagName} ${read.collapse(focused.textContent ?? '')}`,
      below: focused.getBoundingClientRect().bottom - slotBar.getBoundingClientRect().top,
    };
  });
}

/**
 * The same of the whole polaroid whose link has the focus, which is what its ring goes round: the
 * paper, and the camera data under the photo.
 */
export function focusedPolaroidUnderBar(): Cypress.Chainable<number> {
  waitForRest();
  return read.reading(bar(), (slotBar) => {
    const paper = slotBar.ownerDocument.activeElement?.closest('.polaroid');
    if (!paper) throw new Error('No polaroid has the focus');
    return paper.getBoundingClientRect().bottom - slotBar.getBoundingClientRect().top;
  });
}

/**
 * Where the cartridge whose link has the focus has come to rest, between the header and the bar:
 * how far its ring, which goes round its title, its facts and its pins, reaches into each, and how
 * far the link itself does. 0 or less is clear.
 */
export function focusedCartridge(): Cypress.Chainable<{
  ring: string;
  underBar: number;
  underHeader: number;
  link: { underBar: number; underHeader: number };
  tallerThanRoom: boolean;
}> {
  waitForRest();
  return read.reading(bar(), (slotBar) => {
    const page = slotBar.ownerDocument;
    const header = page.querySelector('header.site-header')?.getBoundingClientRect();
    const focused = page.activeElement;
    const cartridge = focused?.closest('.cart');
    if (!focused || !cartridge) throw new Error('No cartridge has the focus');
    if (!header) throw new Error('The page has no header');
    const style = read.inPage(cartridge).getComputedStyle(cartridge);
    const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const top = header.bottom;
    const foot = slotBar.getBoundingClientRect().top;
    const box = cartridge.getBoundingClientRect();
    const link = focused.getBoundingClientRect();
    return {
      ring: style.outlineStyle,
      underBar: box.bottom + reach - foot,
      underHeader: top - (box.top - reach),
      link: { underBar: link.bottom - foot, underHeader: top - link.top },
      tallerThanRoom: box.height > foot - top,
    };
  });
}

/** The same of the footer, where the page is scrolled to now. */
export function footerUnderBar(): Cypress.Chainable<number> {
  return sitePage.footer().then(($footer) =>
    bar().then(($bar) => {
      const footer = read.box($footer);
      return footer.y + footer.height - read.box($bar).y;
    }),
  );
}

/** What a pointer at the middle of the bar is on: 'bar', 'dialog' or the tag of something else. */
export function onTopOfTheBar(): Cypress.Chainable<string> {
  return bar().then(($bar) => {
    const element = $bar[0];
    if (!element) throw new Error('The page has no bar');
    const { x, y, width, height } = read.box($bar);
    const hit = element.ownerDocument.elementFromPoint(x + width / 2, y + height / 2);
    if (element.contains(hit)) return 'bar';
    return hit?.closest('dialog') ? 'dialog' : (hit?.tagName ?? '');
  });
}

/** The room that the page keeps at its foot for the bar, as computed. */
export function roomAtFoot(): Cypress.Chainable<string> {
  return cy.getOne('body').invoke('css', 'padding-bottom') as unknown as Cypress.Chainable<string>;
}
