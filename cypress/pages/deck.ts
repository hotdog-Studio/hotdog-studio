// A card deck of the home page: its cards, where each sits and how it lies, which face a cartridge
// shows, what stands behind them and what it says.
import {
  nextClickWasLeftToTheBrowser,
  nextKeyWasLeftToTheBrowser,
} from '../support/default-action';
import { settled } from '../support/settled';
import * as read from './read';
import * as sitePage from './site';

export type DeckName = 'Built and shipped' | 'Side projects';

/** The deck's section, which carries `data-deck-live` once its script has run. */
export function deck(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region(name);
}

export function list(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).oneByRole('list');
}

/** What a page with one card in its first deck is sent without: the other cards, and what goes with them. */
export function allButOneCard(page: Document): Element[] {
  const first = page.querySelector('[data-deck]');
  const others =
    '[data-deck-card] ~ [data-deck-card], .deck-backdrop ~ .deck-backdrop, [data-deck-status]';
  return [...(first?.querySelectorAll(others) ?? [])];
}

/** The class that lays a deck out as a pile. Without it a deck is a fan. */
export const PILE = 'deck--pile';

export function piles(page: Document): Element[] {
  return [...page.querySelectorAll(`.${PILE}`)];
}

function cards(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).getByRole('listitem');
}

/** The names on the cards, in the order of the page. */
export function cardNames(name: DeckName): Cypress.Chainable<string[]> {
  return read.texts(list(name).getByRole('link'));
}

/** Where each card sits, in the order of the page: '0' is in front. */
export function positions(name: DeckName): Cypress.Chainable<string[]> {
  return read.attributes(cards(name), 'data-pos');
}

export function frontName(name: DeckName): Cypress.Chainable<string> {
  return read.text(deck(name).findOne('[data-deck-card][data-pos="0"] a'));
}

export function link(name: DeckName, card: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).oneByRole('link', { name: card });
}

/** The cartridge of a card, which is what a click on a card behind lands on. */
export function card(name: DeckName, cardName: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return link(name, cardName).closest<HTMLElement>('article');
}

const styleOf = (element: Element): CSSStyleDeclaration => {
  const page = element.ownerDocument.defaultView;
  if (!page) throw new Error('The element is in no window');
  return page.getComputedStyle(element);
};

// How far a cartridge is turned over, in degrees.
const turned = (cartridge: Element): number =>
  Number(/(-?[\d.]+)deg/.exec(styleOf(cartridge).rotate)?.[1] ?? 0);

// Which face a cartridge shows. 'turning' while it is on its way, when the angle and the faces do not
// yet agree.
function faceShowing(cartridge: Element): 'A' | 'B' | 'turning' {
  const angle = turned(cartridge) % 360;
  const [a, b] = ['.cart-a', '.cart-b'].map((selector) => {
    const face = cartridge.querySelector(selector);
    return face ? styleOf(face).opacity : '0';
  });
  if (angle === 0 && a === '1' && b === '0') return 'A';
  if (angle === 180 && a === '0' && b === '1') return 'B';
  return 'turning';
}

/** The face each cartridge shows, in the order of the page. */
export function faces(name: DeckName): Cypress.Chainable<string[]> {
  return cards(name)
    .invoke('map', (_index: number, item: HTMLElement) => {
      const cartridge = item.querySelector('article');
      return cartridge ? faceShowing(cartridge) : '';
    })
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** Whether the face that carries a card's description is the one showing. */
export function descriptionShows(name: DeckName, cardName: string): Cypress.Chainable<boolean> {
  return card(name, cardName)
    .invoke('map', (_index: number, cartridge: HTMLElement) => {
      const face = cartridge.querySelector('.summary')?.closest('.cart-face');
      return faceShowing(cartridge) === (face?.classList.contains('cart-b') ? 'B' : 'A');
    })
    .invoke('get', 0) as Cypress.Chainable<boolean>;
}

/**
 * How many times each part of a card is drawn, card by card in the order of the page: its title, its
 * facts, its description, and then whatever is the cartridge's alone.
 */
export function partsDrawn(name: DeckName): Cypress.Chainable<string[]> {
  return cards(name)
    .invoke('map', (_index: number, item: HTMLElement) =>
      ['.title', '.facts', '.summary', '.cart-top, .cart-pins']
        .map(
          (part) =>
            [...item.querySelectorAll(part)].filter((found) => found.checkVisibility()).length,
        )
        .join(' '),
    )
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/**
 * How each card's cartridge lies, in the order of the page, once every card is in the window: whether
 * it has its top band and is as wide as its cell; its picture, or '-' for none; where the description
 * is, 'on' the cartridge or 'under' it by 0.75rem; and whether a click on the description is on the
 * card's link.
 */
export function lyingFlat(name: DeckName): Cypress.Chainable<string[]> {
  return cards(name)
    .invoke('map', (_index: number, item: HTMLElement) => {
      const box = (selector: string): DOMRect => {
        const found = item.querySelector(selector);
        if (!found) throw new Error(`A card of the deck ${name} has no ${selector}`);
        return found.getBoundingClientRect();
      };
      const cartridge = box('.cart');
      const face = box('.cart-a');
      const summary = box('.summary');
      const picture = item.querySelector('.cart-a img')?.getBoundingClientRect();
      const under = summary.top - face.bottom;
      const hit = item.ownerDocument.elementFromPoint(
        summary.left + summary.width / 2,
        summary.top + summary.height / 2,
      );
      const onLink = hit?.closest('a') !== null && item.contains(hit ?? null);
      return [
        box('.cart-a .cart-top').height > 0 ? 'band' : 'no band',
        Math.abs(cartridge.width - item.getBoundingClientRect().width) < 0.5 ? 'wide' : 'narrow',
        picture === undefined ? '-' : picture.width > 0 && picture.height > 0 ? 'picture' : 'blank',
        summary.bottom <= face.bottom ? 'on' : Math.abs(under - 12) <= 0.5 ? 'under' : `${under}px`,
        onLink ? 'link' : 'no link',
      ].join(' ');
    })
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** The emblems of each card's cartridge, a word for each face, in the order of the page. */
export function emblems(name: DeckName): Cypress.Chainable<string[]> {
  return cards(name)
    .invoke('map', (_index: number, item: HTMLElement) =>
      [...item.querySelectorAll('.cart-emblem')]
        .map((emblem) => emblem.getAttribute('data-emblem'))
        .join(' '),
    )
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** The colour that each card's cartridge says it has, in the order of the page. */
export function cartridgeHues(name: DeckName): Cypress.Chainable<string[]> {
  return read.attributes(deck(name).find<HTMLElement>('.cart'), 'data-hue');
}

/** The same of each backdrop. */
export function backdropHues(name: DeckName): Cypress.Chainable<string[]> {
  return read.attributes(deck(name).find<HTMLElement>('.deck-backdrop'), 'data-hue');
}

/** How the two faces of the front cartridge are laid out. Each pair is the A side, then the B side. */
export type FrontSides = {
  /** From the emblem to the nearer vertical edge of its face. */
  emblem: [number, number];
  /** From the top of the face to the top of the title, and to the top of the facts. */
  title: [number, number];
  facts: [number, number];
  /** How many strips of pins are drawn on it. */
  pins: [number, number];
  /** Which way round its emblem is drawn on it: 1 as it is, -1 mirrored, left to right. */
  emblemWay: [number, number];
  /** Whether the B side's words are seen mirrored. */
  wordsMirrored: boolean;
  /** The background of the B side's description. */
  panel: string;
  /** The colour of the description's words, and that of the page's. */
  words: string;
  pageWords: string;
  /** The room round the words, inside the panel. */
  inset: string;
};

/** Read once the deck has come to rest. */
export function frontSides(name: DeckName): Cypress.Chainable<FrontSides> {
  return deck(name)
    .findOne('[data-deck-card][data-pos="0"] article')
    .then(($cartridge) => {
      const cartridge = $cartridge[0];
      const page = cartridge?.ownerDocument.defaultView;
      if (!cartridge || !page) throw new Error(`The deck ${name} has no front card`);
      return settled(page).then((): FrontSides => {
        const one = (selector: string): Element => {
          const found = cartridge.querySelector(selector);
          if (!found) throw new Error(`The front card of ${name} has no ${selector}`);
          return found;
        };
        const both = (of: (face: string) => number): [number, number] => [
          of('.cart-a'),
          of('.cart-b'),
        ];
        const fromTheTop = (part: string) => (face: string) =>
          one(`${face} ${part}`).getBoundingClientRect().top -
          one(face).getBoundingClientRect().top;
        // A turn past a quarter mirrors what is on a cartridge, and so does each box round it that is.
        const facing = Math.cos((turned(cartridge) * Math.PI) / 180);
        const roundTheWords = ['', ' .cart-label', ' .cart-body', ' .summary'];
        return {
          emblem: both((face) => {
            const emblem = one(`${face} .cart-emblem`).getBoundingClientRect();
            const edges = one(face).getBoundingClientRect();
            return Math.min(emblem.left - edges.left, edges.right - emblem.right);
          }),
          title: both(fromTheTop('.title')),
          facts: both(fromTheTop('.facts')),
          pins: both(
            (face) =>
              [...cartridge.querySelectorAll(`${face} .cart-pins`)].filter((pins) =>
                pins.checkVisibility(),
              ).length,
          ),
          emblemWay: both((face) => placed(one(`${face} .cart-emblem`)).m11),
          wordsMirrored:
            roundTheWords.reduce((way, box) => way * placed(one(`.cart-b${box}`)).m11, facing) < 0,
          panel: styleOf(one('.cart-b .cart-body')).backgroundColor,
          words: styleOf(one('.cart-b .summary')).color,
          pageWords: styleOf(page.document.body).color,
          inset: styleOf(one('.cart-b .summary')).padding,
        };
      });
    });
}

/** The pictures a card holds: none for a cartridge of one face. */
export function cardPictures(
  name: DeckName,
  cardName: string,
): Cypress.Chainable<JQuery<HTMLElement>> {
  return card(name, cardName).find<HTMLElement>('img');
}

/** The line round a cartridge, which is its focus ring. */
export function ringStyle(name: DeckName, cardName: string): Cypress.Chainable<string> {
  return card(name, cardName).invoke(
    'css',
    'outline-style',
  ) as unknown as Cypress.Chainable<string>;
}

export function backdrops(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).find<HTMLElement>('.deck-backdrop');
}

/** Where each backdrop says its card sits, in the order of the page. */
export function backdropPositions(name: DeckName): Cypress.Chainable<string[]> {
  return read.attributes(deck(name).find<HTMLElement>('.deck-backdrop'), 'data-pos');
}

/** The file of the picture that shows behind the cartridges, or '' while none does. */
export function pictureBehind(name: DeckName): Cypress.Chainable<string> {
  return deck(name)
    .invoke('map', (_index: number, section: HTMLElement) => {
      const picture = section.querySelector('.deck-backdrop[data-pos="0"] picture');
      if (!picture || styleOf(picture).opacity !== '1') return '';
      return picture.querySelector('img')?.getAttribute('src') ?? '';
    })
    .invoke('get', 0) as Cypress.Chainable<string>;
}

/**
 * How much of its stage the picture behind the cartridges leaves free, in pixels, across and down, and
 * how the picture is fitted to its box.
 */
export function leftFreeBehind(
  name: DeckName,
): Cypress.Chainable<{ across: number; down: number; fit: string }> {
  return deck(name).then(($deck) => {
    const stage = $deck.find('.deck-stage')[0]?.getBoundingClientRect();
    const picture = $deck.find('.deck-backdrop[data-pos="0"] img')[0];
    if (!stage || !picture) throw new Error(`Nothing stands behind the deck ${name}`);
    const box = picture.getBoundingClientRect();
    return {
      across: stage.width - box.width,
      down: stage.height - box.height,
      fit: styleOf(picture).objectFit,
    };
  });
}

/** The file of the front card's picture, or '' for a card with none. */
export function frontPicture(name: DeckName): Cypress.Chainable<string> {
  return deck(name)
    .findOne('[data-deck-card][data-pos="0"]')
    .invoke(
      'map',
      (_index: number, item: HTMLElement) => item.querySelector('img')?.getAttribute('src') ?? '',
    )
    .invoke('get', 0) as Cypress.Chainable<string>;
}

/** These attributes of each source and of the img of a picture, in one line. */
export const offered = (holder: Element, within: string, attributes: readonly string[]): string =>
  [...holder.querySelectorAll(`${within} source, ${within} img`)]
    .map((part) => attributes.map((name) => part.getAttribute(name) ?? '').join(' '))
    .join(' | ');

/** What a picture asks the browser for: each of its sources' files and sizes. */
export const asked = (holder: Element, within: string): string =>
  offered(holder, within, ['src', 'srcset', 'sizes']);

function askedOf(
  elements: Cypress.Chainable<JQuery<HTMLElement>>,
  within: string,
): Cypress.Chainable<string[]> {
  return elements
    .invoke('map', (_index: number, holder: HTMLElement) => asked(holder, within))
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** What the picture of each card asks for, in the order of the page: '' for a card with none. */
export function cardPictureRequests(name: DeckName): Cypress.Chainable<string[]> {
  return askedOf(cards(name), '.cart-a picture');
}

/** The same of each backdrop's picture. */
export function backdropPictureRequests(name: DeckName): Cypress.Chainable<string[]> {
  return askedOf(deck(name).find<HTMLElement>('.deck-backdrop'), 'picture');
}

/**
 * How much of the front cartridge a click would open its link from, from 0 to 1, asked at points all
 * over it once the deck has come to rest.
 */
export function frontShareOnItsLink(name: DeckName): Cypress.Chainable<number> {
  return deck(name)
    .findOne('[data-deck-card][data-pos="0"] article')
    .then(($cartridge) => {
      const cartridge = $cartridge[0];
      const page = cartridge?.ownerDocument.defaultView;
      if (!cartridge || !page) throw new Error(`The deck ${name} has no front card`);
      return settled(page).then(() => {
        const { left, width, top, height } = cartridge.getBoundingClientRect();
        // Inside the edges, where the corners are cut off.
        const at = [0.1, 0.3, 0.45, 0.55, 0.7, 0.9];
        const hits = at.flatMap((across) =>
          at.map((down) => {
            const hit = page.document.elementFromPoint(left + across * width, top + down * height);
            return hit?.closest('a') !== null && cartridge.contains(hit);
          }),
        );
        return hits.filter(Boolean).length / hits.length;
      });
    });
}

/**
 * A point of a card's cartridge that is not covered, from its top left corner, once the deck has come
 * to rest: the middle of what shows of it half way down.
 */
export function showingPoint(
  name: DeckName,
  cardName: string,
): Cypress.Chainable<{ x: number; y: number }> {
  return card(name, cardName).then(($card) => {
    const cartridge = $card[0];
    const page = cartridge?.ownerDocument.defaultView;
    if (!cartridge || !page) throw new Error(`The deck ${name} has no card ${cardName}`);
    return settled(page).then(() => {
      const { left, width, top, height } = cartridge.getBoundingClientRect();
      const y = Math.round(height / 2);
      const showing = [];
      for (let x = 1; x < width; x += 2) {
        if (cartridge.contains(page.document.elementFromPoint(left + x, top + y))) showing.push(x);
      }
      const x = showing[Math.floor(showing.length / 2)];
      if (x === undefined) throw new Error(`Nothing shows of the card ${cardName}`);
      return { x, y };
    });
  });
}

/** What in the deck is pressed as a button is: nothing should be. */
export function controls(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).find<HTMLElement>('button, input, [role="button"]');
}

/** What the deck's status says. Not a role query: the paragraph has its role from an attribute. */
export function status(name: DeckName): Cypress.Chainable<string> {
  return read.text(deck(name).findOne('[data-deck-status]'));
}

/** The middle of the front card, across the page. */
export function frontCentre(name: DeckName): Cypress.Chainable<number> {
  return read.reading(deck(name).findOne<HTMLElement>('[data-deck-card][data-pos="0"]'), (card) => {
    const { x, width } = read.box(Cypress.$(card));
    return x + width / 2;
  });
}

/** True if the click watched last was left to the browser. */
export function tapWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextClickWasLeftToTheBrowser();
}

/** True if the key pressed last was left to the browser. */
export function keyWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextKeyWasLeftToTheBrowser();
}

// What `take` says of each card, in the order of the page.
function eachCard<T>(name: DeckName, take: (item: HTMLElement) => T): Cypress.Chainable<T[]> {
  return cards(name)
    .invoke('map', (_index: number, item: HTMLElement) => take(item))
    .invoke('toArray') as Cypress.Chainable<T[]>;
}

// Where the stylesheet has put a card, as the matrix the browser made of it.
const placed = (item: Element): DOMMatrixReadOnly => {
  const page = item.ownerDocument.defaultView;
  if (!page) throw new Error('The card is in no window');
  const { transform } = page.getComputedStyle(item);
  return new page.DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
};

const tenths = (value: number): number => Math.round(value * 10) / 10 || 0;

/** How far each card is turned in the plane of the page, in degrees, clockwise from upright. */
export function tilts(name: DeckName): Cypress.Chainable<number[]> {
  return eachCard(name, (item) => {
    const { m11, m12, m13 } = placed(item);
    return tenths((Math.atan2(m12, Math.hypot(m11, m13)) * 180) / Math.PI);
  });
}

/** How far down each card is moved from its place, in pixels: less than nothing for up. */
export function drops(name: DeckName): Cypress.Chainable<number[]> {
  return eachCard(name, (item) => tenths(placed(item).m42));
}

/** How strong the shade over each card's A side is, as computed. */
export function veils(name: DeckName): Cypress.Chainable<string[]> {
  return eachCard(name, (item) => {
    const face = item.querySelector('.cart-a');
    const page = item.ownerDocument.defaultView;
    if (!face || !page) throw new Error(`A card of the deck ${name} has no face`);
    return page.getComputedStyle(face, '::after').opacity;
  });
}

export type Standing = {
  pos: string;
  /** At how many of the points asked over the card it is what a pointer would be on. */
  showing: number;
  /** Whether its box reaches over that of the front card. */
  overFront: boolean;
};

/**
 * How the cards at the sides stand, once the deck has come to rest, in the order of the page: what of
 * each is in view inside the stage and under no nearer card, asked at points all over it.
 */
export function standing(name: DeckName): Cypress.Chainable<Standing[]> {
  return deck(name).then(($deck) => {
    const section = $deck[0];
    const page = section?.ownerDocument.defaultView;
    if (!section || !page) throw new Error(`There is no deck ${name}`);
    return settled(page).then((): Standing[] => {
      const front = section.querySelector('[data-pos="0"] article')?.getBoundingClientRect();
      if (!front) throw new Error(`The deck ${name} has no front card`);
      const sides = [...section.querySelectorAll<HTMLElement>('[data-deck-card]')].filter(
        (item) => item.dataset['pos'] !== '0' && item.dataset['pos'] !== 'out',
      );
      return sides.map((item) => {
        const cartridge = item.querySelector('article');
        if (!cartridge) throw new Error(`A card of the deck ${name} has no cartridge`);
        const { left, right, top, width, height } = cartridge.getBoundingClientRect();
        const at = Array.from({ length: 24 }, (_, step) => (step + 0.5) / 24);
        const showing = at.flatMap((across) =>
          at.filter((down) =>
            cartridge.contains(
              page.document.elementFromPoint(left + across * width, top + down * height),
            ),
          ),
        ).length;
        return {
          pos: item.dataset['pos'] ?? '',
          showing,
          overFront: left < front.right && right > front.left,
        };
      });
    });
  });
}

/**
 * What each card's turn-over is doing: 'turning' while the stylesheet has it on its way, and
 * 'not turning' otherwise, with 'jump, ' before it on a card that the script has told not to.
 */
export function turnOvers(name: DeckName): Cypress.Chainable<string[]> {
  return eachCard(name, (item) => {
    const turning = item
      .querySelector('article')
      ?.getAnimations()
      .some(
        (animation) =>
          'transitionProperty' in animation &&
          (animation as CSSTransition).transitionProperty === 'rotate',
      );
    const words = turning ? 'turning' : 'not turning';
    return item.hasAttribute('data-deck-jump') ? `jump, ${words}` : words;
  });
}

/**
 * The cards of which a face is shown just now that reads backwards: the A side while its cartridge is
 * turned past a quarter, or the B side, which is drawn mirrored, while it is not. Edge on, within a
 * few degrees of a quarter, neither can be read.
 */
export function readingBackwards(name: DeckName): Cypress.Chainable<string[]> {
  return cards(name).then(($cards) =>
    $cards
      .toArray()
      .filter((item) => item.querySelector('.cart-b') !== null)
      .filter((item) => {
        // 1 with the A side's way towards the visitor, -1 with the B side's.
        const facing = Math.cos((turned(onFace(item, '.cart')) * Math.PI) / 180);
        const shown = (face: string): boolean => Number(styleOf(onFace(item, face)).opacity) > 0;
        return (shown('.cart-a') && facing < -0.1) || (shown('.cart-b') && facing > 0.1);
      })
      .map((item) => read.collapse(onFace(item, '.cart-a .title').textContent ?? '')),
  );
}

// A part of one face of a card, placed as it is laid out, whatever the face is turned to.
const onFace = (item: Element, selector: string): HTMLElement => {
  const found = item.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`A card has no ${selector}`);
  return found;
};

/**
 * How far apart the two faces of each cartridge that has two have their parts, in pixels: the tops
 * of their titles and of their facts, and the height and the width of their boxes, the picture's on
 * the A side and the description's on the B side.
 */
export function betweenTheFaces(
  name: DeckName,
): Cypress.Chainable<{ title: number; facts: number; height: number; width: number }[]> {
  return cards(name).then(($cards) =>
    $cards
      .toArray()
      .filter((item) => item.querySelector('.cart-b') !== null)
      .map((item) => {
        const apart = (a: string, b: string, of: (part: HTMLElement) => number): number =>
          Math.abs(of(onFace(item, a)) - of(onFace(item, b)));
        const picture = '.cart-a picture';
        const body = '.cart-b .cart-body';
        return {
          title: apart('.cart-a .title', '.cart-b .title', (part) => part.offsetTop),
          facts: apart('.cart-a .facts', '.cart-b .facts', (part) => part.offsetTop),
          height: apart(picture, body, (part) => part.offsetHeight),
          width: apart(picture, body, (part) => part.offsetWidth),
        };
      }),
  );
}

/** How tall the box of a card's picture is, and how tall the picture's own shape of 16 by 10 makes it. */
export function boxShape(
  name: DeckName,
  cardName: string,
): Cypress.Chainable<{ picture: number; shape: number }> {
  return card(name, cardName).then(($card) => {
    const picture = onFace($card[0] as Element, '.cart-a picture');
    return { picture: picture.offsetHeight, shape: (picture.offsetWidth * 10) / 16 };
  });
}
