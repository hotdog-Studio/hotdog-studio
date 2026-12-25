// The type of the command that guards.ts adds. Not named guards.d.ts: TypeScript would leave that
// out, taking it for the output of the .ts beside it.
declare namespace Cypress {
  interface Chainable<Subject> {
    expectFailedResponse(status: number, path: string): Chainable<Subject>;
  }
}
