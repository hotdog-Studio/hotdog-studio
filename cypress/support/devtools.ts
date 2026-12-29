// One command to the browser itself, through its DevTools protocol. Chromium only.
export function devtools(command: string, params: Record<string, unknown>): void {
  cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
}
