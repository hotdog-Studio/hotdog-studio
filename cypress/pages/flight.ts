// A cartridge on its way to the slot, or home from it: what the page marks, what its scripts play,
// and where the eye would find the thing that flies.
import type { Play, Recording } from '../support/plays';
import * as slotBarPage from './slot-bar';

/** A card of a list, by where its link leads. */
export function cardLink(href: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.getOne<HTMLElement>(`[data-plug-card] a[href="${href}"]`);
}

/** What a shelf of a list says under its title, which the title's link covers. */
export function shelfText(href: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cardLink(href)
    .closest<HTMLElement>('[data-plug-card]')
    .findOne<HTMLElement>('.cart-shelf-summary');
}

export type Marks = { stages: string[]; cards: string[]; flying: string[]; returning: boolean };

export const NOTHING_MARKED: Marks = { stages: [], cards: [], flying: [], returning: false };

const nameOf = (stage: Element): string =>
  stage.id || (stage.getAttribute('aria-labelledby') ?? stage.classList.item(0) ?? '');

/** Every attribute of a flight that is on the page, and where. */
export function marks(): Cypress.Chainable<Marks> {
  return cy.document().then((page) => {
    const all = (selector: string): Element[] => [...page.querySelectorAll(selector)];
    return {
      stages: all('[data-plugging]').map(nameOf),
      cards: all('[data-plug-active]').map(
        (card) => card.querySelector('a[href]')?.getAttribute('href') ?? '',
      ),
      flying: all('[data-plug-flying]').map(
        (flyer) => flyer.getAttribute('data-plug-flying') ?? '',
      ),
      returning: page.querySelector('[data-slot-bar]')?.hasAttribute('data-returning') ?? false,
    };
  });
}

export type Played = { of: string; frames: number; duration: number; direction: string };

function subject(element: Element): string {
  if (element.matches('[data-slot-cart]')) return 'own cartridge';
  if (element.parentElement?.matches('[data-plug-carrier]')) return 'carrier';
  return element.hasAttribute('data-plug-flying') ? 'flyer' : element.localName;
}

/** How many animations the page's scripts have started since it loaded. Retried until it holds. */
export function playCount(): Cypress.Chainable<number> {
  return cy.window().its('plays.length') as unknown as Cypress.Chainable<number>;
}

const played = ({ element, frames, duration, direction }: Play): Played => ({
  of: subject(element),
  frames,
  duration: Math.round(duration * 10) / 10,
  direction,
});

/**
 * Those animations, in the order they were started. Retried until it holds: a flight starts a moment
 * after its click.
 */
export function plays(): Cypress.Chainable<Played[]> {
  return cy.window().its('plays').invoke('map', played) as unknown as Cypress.Chainable<Played[]>;
}

const flyerIn = (page: Document): HTMLElement => {
  const flyer = page.querySelector<HTMLElement>('[data-plug-flying]');
  if (!flyer) throw new Error('Nothing is flying');
  return flyer;
};

const cartridgeIn = (flyer: Element): Element => {
  const cartridge = flyer.matches('.cart') ? flyer : flyer.querySelector('.cart');
  if (!cartridge) throw new Error('What flies holds no cartridge');
  return cartridge;
};

/**
 * Where what flies is, against the slot: how far its foot is above the slot's top edge, how far its
 * middle is from the slot's, and how much of the slot's width it takes.
 */
export function overTheSlot(): Cypress.Chainable<{ above: number; off: number; wide: number }> {
  return cy.document().then((page) => {
    const slot = page.querySelector('[data-slot]')?.getBoundingClientRect();
    if (!slot) throw new Error('The page has no slot');
    const flyer = flyerIn(page).getBoundingClientRect();
    return {
      above: slot.top - flyer.bottom,
      off: flyer.left + flyer.width / 2 - (slot.left + slot.width / 2),
      wide: flyer.width / slot.width,
    };
  });
}

/** The boxes about what flies, from its own parent up to the body, which is the page's. */
function around(flyer: Element): HTMLElement[] {
  const boxes: HTMLElement[] = [];
  for (let box = flyer.parentElement; box && box.localName !== 'body'; box = box.parentElement) {
    boxes.push(box);
  }
  return boxes;
}

/**
 * The boxes about what flies that cut something off and have rounded corners. There should be none:
 * WebKit cuts at such a box in every direction, also where it clips its sides alone, and a hit test
 * does not show it.
 */
export function roundedCuts(): Cypress.Chainable<string[]> {
  return cy.document().then((page) =>
    around(flyerIn(page))
      .filter((box) => {
        const style = box.ownerDocument.defaultView?.getComputedStyle(box);
        return (
          style !== undefined &&
          (style.overflowX !== 'visible' || style.overflowY !== 'visible') &&
          style.borderRadius !== '0px'
        );
      })
      .map((box) => box.classList[0] ?? box.localName),
  );
}

/**
 * Whether what flies is there to be seen near its top, in its middle and near its foot: a pointer
 * there finds it, so nothing cuts it off, with nothing over it but the link of its own card, which
 * on a shelf lies over the whole of it and cannot be seen. Chrome's hit test cuts in every direction
 * at a box that clips its sides alone, though it paints past it: such a box is let be while the page
 * is asked. One that cuts up or down is left as it is, and found.
 */
export function uncovered(): Cypress.Chainable<boolean[]> {
  return cy.document().then((page) => {
    const flyer = flyerIn(page);
    const link = page.querySelector('[data-plug-active] a[href]');
    const box = flyer.getBoundingClientRect();
    const sideways = around(flyer).filter((element) => {
      const style = element.ownerDocument.defaultView?.getComputedStyle(element);
      return style?.overflowX === 'clip' && style.overflowY === 'visible';
    });
    for (const element of sideways) element.style.overflowX = 'visible';
    try {
      return [0.08, 0.5, 0.92].map((down) => {
        const found = page.elementsFromPoint(box.left + box.width / 2, box.top + box.height * down);
        const at = found.findIndex((element) => flyer.contains(element));
        return at >= 0 && found.slice(0, at).every((element) => element === link);
      });
    } finally {
      for (const element of sideways) element.style.removeProperty('overflow-x');
    }
  });
}

/** The name and colour of the cartridge that flies. */
export function flying(): Cypress.Chainable<{ title: string; hue: string }> {
  return cy.document().then((page) => {
    const { title, hue } = slotBarPage.cartridgeFacts(cartridgeIn(flyerIn(page)));
    return { title, hue };
  });
}

/** The animation the bar's light has while a cartridge goes home: its name and how long it takes. */
export function lightFade(): Cypress.Chainable<{ name: string; duration: string }> {
  return cy.getOne<HTMLElement>('.slot-bar-light').then(($light) => {
    const light = $light[0];
    const page = light?.ownerDocument.defaultView;
    if (!light || !page) throw new Error('The bar has no light');
    const { animationName, animationDuration } = page.getComputedStyle(light);
    // Astro scopes the name of a component's keyframes.
    return { name: animationName.replace(/^astro-[^-]+-/, ''), duration: animationDuration };
  });
}

/** How a card lies: how far it is turned and drawn larger, and where its middle is. */
export function pose(
  href: string,
): Cypress.Chainable<{ rotate: string; scale: string; x: number; y: number }> {
  return cardLink(href)
    .closest<HTMLElement>('[data-plug-card]')
    .then(($card) => {
      const card = $card[0];
      const page = card?.ownerDocument.defaultView;
      if (!card || !page) throw new Error(`There is no card for ${href}`);
      const { rotate, scale } = page.getComputedStyle(card);
      const box = card.getBoundingClientRect();
      return { rotate, scale, x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
}

/** The stage of the shelf a card stands on or in: how large and how strong it is drawn. */
export function stage(href: string): Cypress.Chainable<{ scale: number; opacity: number }> {
  return cardLink(href)
    .closest<HTMLElement>('[data-shelf]')
    .findOne<HTMLElement>('.shelf-stage')
    .then(($stage) => {
      const element = $stage[0];
      const page = element?.ownerDocument.defaultView;
      if (!element || !page) throw new Error(`There is no stage for ${href}`);
      const style = page.getComputedStyle(element);
      return {
        scale: style.scale === 'none' ? 1 : Number.parseFloat(style.scale),
        opacity: Number(style.opacity),
      };
    });
}

/** How far the page is scrolled, and how tall and how wide it is. */
export function position(): Cypress.Chainable<{
  scrollY: number;
  height: number;
  width: number;
}> {
  return cy.window().then((page) => ({
    scrollY: Math.round(page.scrollY),
    height: page.document.documentElement.scrollHeight,
    width: page.document.documentElement.scrollWidth,
  }));
}

/** Who puts this history entry back where it was scrolled to: the browser (`auto`) or the page. */
export function scrollRestoration(): Cypress.Chainable<ScrollRestoration> {
  return cy.window().its('history.scrollRestoration');
}

/** What the page's scripts keep with this history entry. */
export function historyState(): Cypress.Chainable<unknown> {
  return cy.window().its('history').its('state');
}

/** Whether this browser says which page a visitor has come back from. */
export function tellsTraversals(): Cypress.Chainable<boolean> {
  return cy.window().then((page) => {
    const { navigation } = page as unknown as { navigation?: object };
    return navigation !== undefined && 'activation' in navigation;
  });
}

/** Whether any animation a script started is still on the page. */
export function playing(): Cypress.Chainable<number> {
  return cy
    .window()
    .then(
      (window) =>
        ((window as unknown as Recording).plays ?? []).filter(
          ({ animation }) => animation.playState !== 'idle',
        ).length,
    );
}

/** Where the carrier of a list stands: in a card, or back in its own place. */
export function carrierIsInACard(): Cypress.Chainable<boolean> {
  return cy
    .getOne<HTMLElement>('[data-plug-carrier]')
    .then(($carrier) => $carrier[0]?.parentElement?.matches('[data-plug-card]') ?? false);
}
