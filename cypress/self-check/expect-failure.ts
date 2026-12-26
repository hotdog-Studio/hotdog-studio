// How a self-check test expects its own failure.

/**
 * The running test passes if it fails with an error whose message holds `text`, and fails as it
 * would have for any other. Call it first, and call `nothingFailed(done)` last.
 */
export function expectFailure(text: string, done: Mocha.Done): void {
  cy.on('fail', (error) => {
    if (!error.message.includes(text)) throw error;
    done();
  });
}

/** The last line of such a test: reached only if nothing failed, which is the failure. */
export function nothingFailed(done: Mocha.Done): void {
  cy.then(() => done(new Error('Nothing failed, and something should have')));
}
