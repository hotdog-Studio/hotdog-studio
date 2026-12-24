// A Cypress query yields every match, where a Playwright locator refuses more than one, and an
// assertion on several can pass on any one of them: `have.focus` on whichever has focus, `have.attr`
// on the first. These are the built-in queries with that refusal, for a page that names one thing.

// The twin's inner function, which is the part of a query that Cypress runs again and again.
type Find = (subject: unknown) => JQuery;

function strict(twin: string) {
  return function (...args: unknown[]) {
    const find = cy.now(twin, ...args) as Find;
    return (subject: unknown) => {
      const found = find(subject);
      // Thrown in here, so that Cypress retries: a second match can be on its way out. Finding
      // nothing is left to the twin, for its own message and for `should('not.exist')`.
      if (found.length > 1) {
        const list = Cypress.dom.stringify(found, 'short');
        throw new Error(`Expected one element, found ${found.length}: ${list}`);
      }
      return found;
    };
  };
}

export function installStrictQueries(): void {
  Cypress.Commands.addQuery('oneByRole', strict('getByRole'));
  Cypress.Commands.addQuery('oneByText', strict('getByText'));
  Cypress.Commands.addQuery('getOne', strict('get'));
  Cypress.Commands.addQuery('findOne', strict('find'));
}
