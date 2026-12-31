// What a visitor does in the lightbox.
import * as lightboxPage from '../pages/lightbox';
import { pressEscape, realClick } from '../support/real-input';

export function next(): void {
  lightboxPage.nextButton().click();
}

export function previous(): void {
  lightboxPage.previousButton().click();
}

export function close(): void {
  lightboxPage.closeButton().click();
}

export function download(): void {
  lightboxPage.downloadLink().click();
}

export function focusDownload(): void {
  lightboxPage.downloadLink().focus();
}

// Next, clicked many times over within a few milliseconds, which no run of Cypress clicks could do:
// each of those waits for the element and takes its own turn in the command queue.
export function nextInOneBurst(times: number): void {
  lightboxPage
    .nextButton()
    .its(0)
    .then((button: HTMLElement) => {
      for (let click = 0; click < times; click += 1) button.click();
    });
}

// A real click: only that moves focus as a visitor's does. Chromium only.
export function clickPhoto(): void {
  realClick(lightboxPage.image());
}

export function closeWithEsc(): void {
  pressEscape();
}

export function pressRight(): void {
  cy.press(Cypress.Keyboard.Keys.RIGHT);
}

export function pressLeft(): void {
  cy.press(Cypress.Keyboard.Keys.LEFT);
}

// A synthetic keydown, because a real key cannot be held down. `eventConstructor` makes it a
// KeyboardEvent, without which it has no `repeat`.
export function keyDown(key: 'ArrowLeft' | 'ArrowRight', options?: { repeat?: boolean }): void {
  lightboxPage.dialog().trigger('keydown', {
    key,
    repeat: options?.repeat ?? false,
    eventConstructor: 'KeyboardEvent',
  });
}

/** From now on the page's record of what it fetches starts afresh, for lightboxPage.fetched(). */
export function noteFetches(): void {
  cy.window().then((page) => page.performance.clearResourceTimings());
}
