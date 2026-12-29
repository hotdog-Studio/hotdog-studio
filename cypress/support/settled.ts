// Waits until nothing on the page is still on its way to a new style. With motion turned down, a
// change of scheme or of media type is a transition of 0.01ms (global.css), which still takes a frame,
// and an inherited colour takes one for each element down: axe would read a value from half way there.
// An animation that has ended and holds its last frame is not one that is running, and one that goes
// with the scrolling, not with time, is where it is until the page is scrolled.
//
// A smooth scroll is no such change: for that there is atRest(), below.
export function settled(page: Window): Promise<void> {
  return new Promise((resolve) => {
    const wait = (): void => {
      page.requestAnimationFrame(() => {
        const moving = page.document
          .getAnimations()
          .some((one) => one.playState === 'running' && one.timeline === page.document.timeline);
        if (moving) wait();
        else resolve();
      });
    };
    wait();
  });
}

// How many frames in a row a page at rest has stayed where it is and said nothing of a scroll: one
// that has been asked for, or that a script asks for once a card has turned, begins a frame or two
// later, and one within a pixel of its end may still have a frame to go.
const STILL_FRAMES = 10;

/** Waits until the page has settled and has stopped scrolling, whoever set it going. */
export async function atRest(page: Window): Promise<void> {
  let at = page.scrollY;
  let still = 0;
  const stir = (): void => {
    still = 0;
  };
  page.addEventListener('scroll', stir, { passive: true });
  while (still < STILL_FRAMES) {
    // A frame at the least.
    await settled(page);
    still = page.scrollY === at ? still + 1 : 0;
    at = page.scrollY;
  }
  page.removeEventListener('scroll', stir);
}

/** For a step that waits for a scroll to end: Cypress's own four seconds are few on a busy computer. */
export const TIME_TO_SCROLL = { timeout: 30_000 };

/** atRest() as a step of a test. What is read after it can be asked for again by `.should()`. */
export function waitForRest(): void {
  cy.window({ log: false }).then(TIME_TO_SCROLL, (page) => atRest(page));
}
