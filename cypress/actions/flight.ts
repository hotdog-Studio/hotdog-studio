// What a visitor does that sends a cartridge to the slot or brings one home, and the animations of
// it moved to where a test wants them.
import * as flightPage from '../pages/flight';
import * as shelvesPage from '../pages/shelves';
import type { ShelfName } from '../pages/shelves';
import { holdPlays, type Recording } from '../support/plays';

/** From the next page load on, every animation a script starts waits for the test. */
export function holdTheFlights(): void {
  holdPlays();
}

export function clickCard(href: string): void {
  flightPage.cardLink(href).click({ scrollBehavior: 'center' });
}

/** A click on a card where it stands, which may be only partly in view. */
export function clickCardWhereItIs(href: string): void {
  flightPage.cardLink(href).click({ scrollBehavior: false });
}

/** Scrolls so that a card's link is low in the window, and no lower: what is below it is out of view. */
export function showLow(href: string): void {
  flightPage.cardLink(href).then(($link) => {
    const link = $link[0];
    const page = link?.ownerDocument.defaultView;
    if (!link || !page) throw new Error(`There is no card for ${href}`);
    page.scrollBy({
      top: link.getBoundingClientRect().top - page.innerHeight * 0.7,
      behavior: 'instant',
    });
  });
}

export function clickCardWithControl(href: string): void {
  flightPage.cardLink(href).click({ ctrlKey: true, scrollBehavior: 'center' });
}

/** A click with the pointer on what a shelf says of its entry: it lands on the title's link. */
export function clickShelfText(href: string): void {
  flightPage.cardLink(href).scrollIntoView();
  flightPage.shelfText(href).then(($text) => {
    const text = $text[0]?.getBoundingClientRect();
    flightPage.cardLink(href).then(($link) => {
      const link = $link[0]?.getBoundingClientRect();
      if (!text || !link) throw new Error(`There is no shelf for ${href}`);
      cy.wrap($link, { log: false }).click(
        text.left + text.width / 2 - link.left,
        text.top + text.height / 2 - link.top,
        { scrollBehavior: false },
      );
    });
  });
}

/** Every animation a script has started is held at this much of its own length. */
export function holdFlightsAt(fraction: number): void {
  cy.window().then((window) => {
    for (const { animation, duration } of (window as unknown as Recording).plays ?? []) {
      animation.pause();
      animation.currentTime = duration * fraction;
    }
  });
}

// One that ends may start another, which is held as it begins: each is let end in its turn.
async function finishAll(page: Window & Recording): Promise<void> {
  const plays = page.plays ?? [];
  for (let done = 0; done < plays.length;) {
    const waits = plays
      .slice(done)
      .filter(({ animation }) => animation.playState !== 'idle')
      .map(({ animation }) => {
        animation.finish();
        return animation.finished;
      });
    done = plays.length;
    await Promise.all(waits);
    // The page's own handlers have had their turn by the next frame.
    await new Promise((resolve) => page.requestAnimationFrame(resolve));
  }
}

export function finishFlights(): void {
  cy.window().then((window) => finishAll(window as unknown as Window & Recording));
}

export function goBack(): void {
  cy.go('back');
}

export function goForward(): void {
  cy.go('forward');
}

/** A light of the rail activated by a script, which every window size can be given. */
export function activateLight(name: ShelfName): void {
  shelvesPage.light(name).then(($light) => $light[0]?.click());
}

/**
 * A card's link activated while the page is still scrolling smoothly to its end, and then the wait
 * for the page to be still.
 */
export function followCardWhileScrolling(href: string): void {
  flightPage.cardLink(href).then(($link) => {
    const link = $link[0];
    const page = link?.ownerDocument.defaultView;
    if (!link || !page) throw new Error(`There is no card for ${href}`);
    return new Cypress.Promise<void>((resolve) => {
      const from = page.scrollY;
      let last = from;
      let still = 0;
      let followed = false;
      const look = (): void => {
        const here = page.scrollY;
        if (!followed && here !== from) {
          followed = true;
          link.click();
        }
        still = followed && here === last ? still + 1 : 0;
        last = here;
        if (still >= 30) resolve();
        else page.requestAnimationFrame(look);
      };
      page.scrollTo({ top: page.document.documentElement.scrollHeight, behavior: 'smooth' });
      page.requestAnimationFrame(look);
    });
  });
}
