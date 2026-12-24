// The photos index: one card per published album.
import * as read from './read';
import * as sitePage from './site';

// The article round the heading whose whole name is the album's title. The strict query is on the
// heading, and closest() yields at most one element for one.
function card(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('heading', { name: title }).closest<HTMLElement>('article');
}

export function albumTitles(): Cypress.Chainable<string[]> {
  return read.texts(
    sitePage.main().getByRole('article').getByRole('heading').filter<HTMLElement>('h2'),
  );
}

export function albumText(title: string): Cypress.Chainable<string> {
  return read.text(card(title));
}

export function albumCover(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return card(title).oneByRole('img');
}

// A link anywhere on the page whose whole name is the album's title.
export function albumLink(title: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('link', { name: title });
}

// The computed colour behind the first image in `main`, which is the first card's cover: position is
// the point. jQuery's css() reads the computed style.
export function firstCoverBackground(): Cypress.Chainable<string> {
  return sitePage.main().getByRole('img').first().invoke('css', 'background-color');
}
