// What a visitor does on any page of the site.

export function visit(path: string): void {
  cy.visit(path);
}
