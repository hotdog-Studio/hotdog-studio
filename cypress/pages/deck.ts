// A card deck of the home page: its cards, where each sits, which face a cartridge shows, what stands
// behind them, its controls and what it says.
import { nextClickWasLeftToTheBrowser } from '../support/click-default';
import { settled } from '../support/settled';
import * as read from './read';
import * as sitePage from './site';

export type DeckName = 'Built and shipped' | 'Side projects';

/** The deck's section, which carries `data-deck-turning` while it turns by itself. */
export function deck(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region(name);
}

export function list(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).oneByRole('list');
}

function cards(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).getByRole('listitem');
}

/** The names on the cards, in the order of the page. */
export function cardNames(name: DeckName): Cypress.Chainable<string[]> {
  return read.texts(deck(name).getByRole('link'));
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

// Which face a cartridge shows. 'turning' while it is on its way, when the angle and the faces do not
// yet agree.
function faceShowing(cartridge: Element): 'A' | 'B' | 'turning' {
  const angle = Number(/(-?[\d.]+)deg/.exec(styleOf(cartridge).rotate)?.[1] ?? 0) % 360;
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

/** What a picture asks the browser for: each of its sources' files and sizes. */
export const asked = (holder: Element, within: string): string =>
  [...holder.querySelectorAll(`${within} source, ${within} img`)]
    .map((part) =>
      ['src', 'srcset', 'sizes'].map((name) => part.getAttribute(name) ?? '').join(' '),
    )
    .join(' | ');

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

export function controls(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).findOne('[data-deck-controls]');
}

export function previousButton(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).oneByRole('button', { name: 'Previous' });
}

export function nextButton(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).oneByRole('button', { name: 'Next' });
}

/** Pause or Play. Not by its name, which changes, and under reduced motion it is not shown at all. */
export function toggleButton(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).findOne('[data-deck-toggle]');
}

/** What the toggle reads. */
export function toggleText(name: DeckName): Cypress.Chainable<string> {
  return read.text(toggleButton(name));
}

/** Which of the toggle's two icons are drawn, by the class of each. */
export function toggleIcons(name: DeckName): Cypress.Chainable<string[]> {
  return toggleButton(name)
    .find<HTMLElement>('svg:visible')
    .invoke(
      'map',
      (_index: number, icon: HTMLElement) => icon.parentElement?.getAttribute('class') ?? '',
    )
    .invoke('toArray') as Cypress.Chainable<string[]>;
}

/** What has the focus inside the deck. */
export function focused(name: DeckName): Cypress.Chainable<JQuery<HTMLElement>> {
  return deck(name).findOne(':focus');
}

/** What the deck's status says. Not a role query: the paragraph has its role from an attribute. */
export function status(name: DeckName): Cypress.Chainable<string> {
  return read.text(deck(name).findOne('[data-deck-status]'));
}

/** How many presses of Next bring the card to the front. */
export function turnsTo(name: DeckName, cardName: string): Cypress.Chainable<number> {
  return cards(name).then(($cards) => {
    const all = $cards.toArray();
    const front = all.findIndex((item) => item.dataset['pos'] === '0');
    const wanted = all.findIndex(
      (item) => read.collapse(item.querySelector('a')?.textContent ?? '') === cardName,
    );
    if (front < 0 || wanted < 0) throw new Error(`The deck ${name} has no card ${cardName}`);
    return (wanted - front + all.length) % all.length;
  });
}

/** How much of the list of cards is in the window, from 0 to 1, as an IntersectionObserver says. */
export function shareInView(name: DeckName): Cypress.Chainable<number> {
  return list(name).then(($list) => {
    const element = $list[0];
    const page = element?.ownerDocument.defaultView;
    if (!element || !page) throw new Error(`The deck ${name} has no list of cards`);
    return new Cypress.Promise<number>((resolve) => {
      const observer = new page.IntersectionObserver(([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio ?? 0);
      });
      observer.observe(element);
    });
  });
}

/** The middle of the front card, across the page. */
export function frontCentre(name: DeckName): Cypress.Chainable<number> {
  return deck(name)
    .findOne('[data-deck-card][data-pos="0"]')
    .then(($card) => {
      const { x, width } = read.box($card);
      return x + width / 2;
    });
}

/** True if the click watched last was left to the browser. */
export function tapWasLeftToTheBrowser(): Cypress.Chainable<boolean> {
  return nextClickWasLeftToTheBrowser();
}
