// The types of the queries in strict-queries.ts, each the same as its built-in twin's. Not named
// strict-queries.d.ts: TypeScript leaves that out, taking it for the output of the .ts beside it.
declare namespace Cypress {
  interface Chainable<Subject> {
    oneByRole: Chainable<Subject>['getByRole'];
    oneByText: Chainable<Subject>['getByText'];
    getOne: Chainable<Subject>['get'];
    findOne: Chainable<Subject>['find'];
  }
}
