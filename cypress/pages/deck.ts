// A card deck of the home page: its cards, where each sits, its controls and what it says.
import { nextClickWasLeftToTheBrowser } from '../support/click-default';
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

/** The whole card, which is what a click on a card behind lands on. */
export function card(name: DeckName, cardName: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return link(name, cardName).closest<HTMLElement>('li');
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
