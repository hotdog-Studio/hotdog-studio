// What a visitor does that sends a cartridge to the slot or brings one home, and the animations of
// it moved to where a test wants them.
import * as flightPage from '../pages/flight';
import * as shelvesPage from '../pages/shelves';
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

/**
 * A click on a card whose page is then asked for and not left, as when a visitor stops it: once the
 * page has had the click, it is given the entry's own path, and the address it goes to is a part of
 * that.
 */
export function clickCardThatGoesNowhere(href: string): void {
  flightPage.cardLink(href).then(($link) => {
    const link = $link[0] as HTMLAnchorElement;
    const page = link.ownerDocument.defaultView;
    link.setAttribute('href', `${href}#main`);
    // Added after the page's own listener, and so heard after it, in the same click.
    page?.addEventListener(
      'click',
      () => {
        page.history.replaceState(null, '', href);
        link.setAttribute('href', href);
      },
      { once: true },
    );
    // The link itself: found again by where it leads, it would not be there.
    cy.wrap($link, { log: false }).click({ scrollBehavior: 'center' });
  });
}

/**
 * A card's link activated by a script, wherever it then lies: on the way home, on a phone, the title
 * of the shelf the cartridge comes back to may be under the header.
 */
export function activateCard(href: string): void {
  flightPage.cardLink(href).then(($link) => $link[0]?.click());
}

/**
 * A card's link activated while the page has yet to come to rest: after the click it goes on by `by`
 * pixels, as under a scroll that the page had not yet said it was making.
 */
export function followCardAsThePageMovesOn(href: string, by: number): void {
  flightPage.cardLink(href).then(($link) => {
    const link = $link[0];
    const page = link?.ownerDocument.defaultView;
    if (!link || !page) throw new Error(`There is no card for ${href}`);
    link.scrollIntoView({ block: 'center' });
    link.click();
    page.scrollBy({ top: by, behavior: 'instant' });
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
export function activateLight(shelf: string): void {
  shelvesPage.lightTo(shelf).then(($light) => $light[0]?.click());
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
