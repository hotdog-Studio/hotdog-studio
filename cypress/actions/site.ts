// What a visitor does on any page of the site.
import * as sitePage from '../pages/site';

export function visit(path: string): void {
  cy.visit(path);
}

export function followNavLink(label: 'Products' | 'Side projects' | 'Photos' | 'About'): void {
  sitePage.navLink(label).click();
}

export function followHomeLink(): void {
  sitePage.homeLink().click();
}

export function resizeTo(width: number, height: number): void {
  cy.viewport(width, height);
}

// cy.press() sends the key through the browser itself, so focus moves as it would for a visitor.
export function pressTab(): void {
  cy.press(Cypress.Keyboard.Keys.TAB);
}

export function pressEnter(): void {
  cy.press(Cypress.Keyboard.Keys.ENTER);
}
