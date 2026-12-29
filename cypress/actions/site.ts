// What a visitor does on any page of the site.
import * as sitePage from '../pages/site';
import { jumpOnceStyled } from '../support/first-jump';
import { pressTabBack as pressRealTabBack, realWheel } from '../support/real-input';
import { waitForRest } from '../support/settled';
import { visitUntilShown } from '../support/shown';

export function visit(path: string): void {
  visitUntilShown(path, jumpOnceStyled);
}

// Tells the guard that one response with this status is coming from this path. The test fails if it
// never comes.
export function expectFailedResponse(status: number, path: string): void {
  cy.expectFailedResponse(status, path);
}

const badge = (width: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20"/>`;

// A badge is a picture from another host, which no test reaches: the guard answers for it, at once
// and with a stand-in of 1 by 1. Here each badge is a picture of a badge's size instead, `width` by
// 20.
export function sendBadges(width: number): void {
  cy.answerBadges({ body: badge(width) });
}

/** The same, but none comes until releaseBadges() lets them go, or the test is over. */
export function holdBadges(width: number): void {
  cy.answerBadges({ body: badge(width), held: true });
}

export function releaseBadges(): void {
  cy.releaseBadges();
}

// The badge host fails, so that no badge ever comes.
export function refuseBadges(): void {
  cy.answerBadges({ statusCode: 504, body: '' });
}

export function followNavLink(label: 'Products' | 'Side projects' | 'Photos' | 'About'): void {
  sitePage.navLink(label).click();
}

export function followFooterLink(name: string): void {
  sitePage.footerLink(name).click();
}

export function followHomeLink(): void {
  sitePage.homeLink().click();
}

export function resizeTo(width: number, height: number): void {
  cy.viewport(width, height);
}

// One notch of a mouse wheel, downwards, and the scroll it starts seen to its end. Chromium only.
export function wheelOneNotch(): void {
  realWheel(100);
}

// cy.press() sends the key through the browser itself, so focus moves as it would for a visitor.
export function pressTab(): void {
  cy.press(Cypress.Keyboard.Keys.TAB);
}

/** Shift and Tab. Chromium only. */
export function pressTabBack(): void {
  pressRealTabBack();
}

export function pressEnter(): void {
  cy.press(Cypress.Keyboard.Keys.ENTER);
}

export function pressRight(): void {
  cy.press(Cypress.Keyboard.Keys.RIGHT);
}

export function pressLeft(): void {
  cy.press(Cypress.Keyboard.Keys.LEFT);
}

export function scrollDownTo(pixels: number): void {
  cy.scrollTo(0, pixels);
}

/** Puts the keyboard's focus on one of the page's things, leaving the browser to scroll as it will. */
export function focus(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  target.focus();
}

/**
 * Gives the focus to one of the page's things, having first scrolled so that its top is `at` pixels
 * below the top of the window: above the window when that is less than nothing.
 */
export function focusWhereItLies(target: Cypress.Chainable<JQuery<HTMLElement>>, at: number): void {
  target.then(($element) => {
    const element = $element[0];
    const page = element?.ownerDocument.defaultView;
    if (!element || !page) throw new Error('There is nothing to focus');
    page.scrollBy(0, element.getBoundingClientRect().top - at);
    element.focus();
  });
}

/** A jump to the element with this id, as a link to it makes. */
export function jumpTo(id: string): void {
  cy.window().then((page) => {
    page.location.hash = id;
  });
}

export function scrollToEnd(): void {
  cy.scrollTo('bottom', { ensureScrollable: false });
}

/** Waits until nothing on the page moves, nor the page itself. */
export function letThePageComeToRest(): void {
  waitForRest();
}
