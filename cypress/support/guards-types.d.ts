// The types of the commands that guards.ts adds. Not named guards.d.ts: TypeScript would leave that
// out, taking it for the output of the .ts beside it.
declare namespace Cypress {
  // What of the guard's answer to a badge a test changes.
  interface BadgeAnswer {
    statusCode?: number;
    body?: string;
    delay?: number;
  }

  interface Chainable<Subject> {
    expectFailedResponse(status: number, path: string): Chainable<Subject>;
    answerBadges(answer: BadgeAnswer): Chainable<Subject>;
  }
}
