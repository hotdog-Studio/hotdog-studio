// What a visitor does that takes a cartridge out of the slot, and the animations of it held where a
// test wants them.
import { scripted } from '../pages/plug-in';
import * as projectPage from '../pages/project';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';
import * as click from '../support/default-action';
import { watchForDeparture } from '../support/departure';
import { holdAtStart } from './slot-bar';

/**
 * A page with a cartridge of its own, held as its way in begins. The stylesheet starts it with the
 * page's first frame, so each frame is asked for it until it is there.
 */
export function visitHeldAtTheStart(path: string): void {
  cy.visit(path, {
    onBeforeLoad: (page) => {
      const hold = (): void => {
        const { all, cartridge, content } = slotBarPage.wayInPlayed(page.document);
        if (content.length === 0 || cartridge.length === 0) page.requestAnimationFrame(hold);
        else all.forEach(holdAtStart);
      };
      page.requestAnimationFrame(hold);
    },
  });
}

export function watchForLeaving(): void {
  watchForDeparture();
}

/** Watches the next click once every handler of the page's own has had it, the window's too. */
export function watchNextClick(): void {
  cy.window().then((page) => click.watchNextClick(page));
}

/**
 * Follows a link of the header to an address that the page can be asked for without being left, as
 * a navigation that the visitor stops, or that a server answers with nothing, leaves it: once the
 * page has had the click, it is given the link's own path, and the link asks for a part of that.
 */
export function followNavLinkThatGoesNowhere(label: 'Photos'): void {
  sitePage.navLink(label).then(($link) => {
    const link = $link[0] as HTMLAnchorElement;
    const page = link.ownerDocument.defaultView;
    const path = link.getAttribute('href') ?? '';
    link.setAttribute('href', `${path}#main`);
    // Added after the page's own listener, and so heard after it, in the same click.
    page?.addEventListener('click', () => page.history.replaceState(null, '', path), {
      once: true,
    });
  });
  sitePage.navLink(label).click();
}

/** From now on a handler of the link's own takes its clicks, as the decks take some of theirs. */
export function takeClicksOnNavLink(label: 'Photos'): void {
  sitePage.navLink(label).then(($link) => {
    $link[0]?.addEventListener('click', (event) => event.preventDefault());
  });
}

/**
 * From now on the page is as in a browser that can start an animation and cannot say which an
 * element has.
 */
export function forgetGetAnimations(): void {
  cy.window().then((page) => {
    const element = (page as unknown as typeof globalThis).Element.prototype;
    delete (element as Partial<Element>).getAnimations;
  });
}

function failToAnimate(page: Window): void {
  const element = (page as unknown as typeof globalThis).Element.prototype;
  element.animate = () => {
    throw new Error('No animation here');
  };
}

/** From now on the page is as in a browser that fails at the animation it is asked for. */
export function breakAnimate(): void {
  cy.window().then(failToAnimate);
}

/** The same from the next page load on, before any script of the page has run. */
export function breakAnimateFromTheNextPageOn(): void {
  // Listened for once the test has come this far, not as its commands are lined up.
  cy.window().then(() => {
    cy.on('window:before:load', failToAnimate);
  });
}

/** Three frames of the page go by, which is past what a flight waits for before it starts. */
export function letFramesPass(): void {
  cy.window().then(
    (page) =>
      new Cypress.Promise<void>((resolve) => {
        const frame = (left: number): void => {
          if (left === 0) resolve();
          else page.requestAnimationFrame(() => frame(left - 1));
        };
        frame(3);
      }),
  );
}

export function followSkipLink(): void {
  // It is not seen, and so cannot be clicked, until it has the focus.
  sitePage.skipLink().focus();
  sitePage.skipLink().click();
}

export function followRepositoryLink(): void {
  projectPage.headerLink('Repository').click();
}

/**
 * A link to a file that nothing on the page takes: a screenshot's, put back as a copy, which has none
 * of the picture viewer's listeners.
 */
export function followFileLink(): void {
  projectPage.leadScreenshotLink().then(($link) => {
    $link[0]?.replaceWith($link[0].cloneNode(true));
  });
  projectPage.leadScreenshotLink().click();
}

export function followNavLinkWithControl(label: 'Photos'): void {
  sitePage.navLink(label).click({ ctrlKey: true });
}

/**
 * Holds the eject of the next click as it starts: this listener is added to the window after the
 * page's own, and so runs after it, in the same click. An eject left to run is over in a third of a
 * second, and the page then waits only a moment more.
 */
export function holdEjectAsItStarts(): void {
  slotBarPage.slotCarts().then(($cart) => {
    const page = $cart[0]?.ownerDocument.defaultView;
    page?.addEventListener(
      'click',
      () =>
        $cart
          .toArray()
          .flatMap(scripted)
          .forEach((animation) => animation.pause()),
      { once: true },
    );
  });
}

function eachEject(move: (animation: Animation) => unknown): void {
  slotBarPage.slotCarts().then(($cart) => Promise.all($cart.toArray().flatMap(scripted).map(move)));
}

/**
 * Holds the cartridge at this much of its way out, by what its keyframes count and not by the clock:
 * the eject eases, so the time that gets there is searched for.
 */
export function holdEjectAt(progress: number): void {
  eachEject((animation) => {
    animation.pause();
    let [early, late] = [0, Number(animation.effect?.getTiming().duration)];
    for (let halvings = 0; halvings < 30; halvings += 1) {
      const middle = (early + late) / 2;
      animation.currentTime = middle;
      if ((animation.effect?.getComputedTiming().progress ?? 1) < progress) early = middle;
      else late = middle;
    }
  });
}

export function finishEject(): void {
  eachEject((animation) => {
    animation.finish();
    // Resolved after the page's own wait for it, which was asked for first.
    return animation.finished;
  });
}

/** The page is told that it is being left, and stays. */
export function tellLeft(): void {
  cy.window().then((page) => {
    page.dispatchEvent(new page.PageTransitionEvent('pagehide'));
  });
}

/** The same word to the page, with nothing done about what it starts in answer. */
export function tellShownAgain(): void {
  cy.window().then((page) => {
    page.dispatchEvent(new page.PageTransitionEvent('pageshow', { persisted: true }));
  });
}

/**
 * The page is told that it is shown again from the back-forward cache, which no page inside a frame,
 * as these are, ever is. What starts in answer is stopped where it is, before a frame has passed.
 */
export function showAgain(): void {
  cy.window().then((page) => {
    page.dispatchEvent(new page.PageTransitionEvent('pageshow', { persisted: true }));
    for (const animation of slotBarPage.wayInPlayed(page.document).all) {
      if ('animationName' in animation) animation.pause();
    }
  });
}
