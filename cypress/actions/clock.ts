// The page's timers in the test's hands.

/** From the next page load on, the page's timers are the test's: none runs until it is passed. */
export function takeClock(): void {
  cy.clock(0, ['setTimeout', 'clearTimeout']);
}

export function passTime(milliseconds: number): void {
  cy.tick(milliseconds);
}
