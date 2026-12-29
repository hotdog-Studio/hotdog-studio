// The other entries at the foot of a product's or a side project's page (CartMore.astro), read from
// the region that holds them.
import * as read from './read';
import * as slotBarPage from './slot-bar';

type Region = Cypress.Chainable<JQuery<HTMLElement>>;

/** What each cartridge shows, in order. */
export function cartridges(region: Region): Cypress.Chainable<slotBarPage.CartridgeFacts[]> {
  return region
    .find<HTMLElement>('.cart')
    .invoke('map', (_index: number, element: HTMLElement) => slotBarPage.cartridgeFacts(element))
    .invoke('toArray') as unknown as Cypress.Chainable<slotBarPage.CartridgeFacts[]>;
}

/** Where each cartridge's shell is drawn, in order. */
export function shells(region: Region): Cypress.Chainable<read.Box[]> {
  return region
    .find<HTMLElement>('.cart-face')
    .invoke('map', (_index: number, face: HTMLElement) => read.box(Cypress.$(face)))
    .invoke('toArray') as unknown as Cypress.Chainable<read.Box[]>;
}

/** The cartridge of one entry: the whole of it, and not only the link that names it. */
export function cartridge(region: Region, name: string): Region {
  return region.oneByRole('link', { name }).closest('.cart') as unknown as Region;
}

/** How far the cartridge of one entry stands from its place, as computed: `none` at rest. */
export function lift(region: Region, name: string): Cypress.Chainable<string> {
  return cartridge(region, name).invoke('css', 'translate') as unknown as Cypress.Chainable<string>;
}
