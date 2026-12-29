// What a visitor whose browser runs no scripts does. The suite's own page has to run them, so the
// page they are at stands in a frame of it, which may not: `sandbox` without `allow-scripts`. To the
// browser that is a page without scripting, for its styles too.
import * as withoutScriptingPage from '../pages/without-scripting';
import * as siteActions from './site';

/** Opens a page of the site in a frame that is a window of this size, and waits until it has loaded. */
export function open(path: string, { width = 1280, height = 800 } = {}): void {
  // A page with no script of its own.
  siteActions.visit('/about');
  cy.document().then({ timeout: 30_000 }, (page) => {
    const frame = page.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.setAttribute('data-without-scripting', '');
    // Over the page, at its own size, whatever the window's.
    frame.style.cssText = `position: fixed; inset: 0 auto auto 0; z-index: 99; border: 0; max-width: none; width: ${width}px; height: ${height}px`;
    frame.src = path;
    return new Cypress.Promise<void>((resolve) => {
      frame.addEventListener('load', () => resolve(), { once: true });
      page.body.append(frame);
    });
  });
}

export function scrollTo(pixels: number): void {
  withoutScriptingPage.page().then((page) => page.scrollTo(0, pixels));
}

/** Follows a link of the page's content, by its text. */
export function follow(name: string): void {
  withoutScriptingPage.link(name).then(($link) => $link[0]?.click());
}

/** Gives a link the keyboard's focus, leaving the browser to scroll as it will. */
export function focus(name: string): void {
  withoutScriptingPage.link(name).then(($link) => $link[0]?.focus());
}

/** Scrolls until the foot of a link is `pixels` above the bar at the foot of the window. */
export function scrollUntilAboveBar(name: string, pixels: number): void {
  withoutScriptingPage.underBar(name).then(({ link }) => {
    withoutScriptingPage.page().then((page) => page.scrollBy(0, link + pixels));
  });
}
