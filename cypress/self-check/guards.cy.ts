// The two guards still fail a test for what they should (cypress/support/guards.ts), during a test
// and after its last command, and an expected failure behaves as the guard says it does.
import { expectFailure, nothingFailed } from './expect-failure';

const MISBEHAVED = 'The page misbehaved: ';
// A name that resolves nowhere. The guard answers for it, so nothing leaves the machine.
const ELSEWHERE = 'https://elsewhere.invalid/picture.png';

describe('during a test, a guard fails it for', () => {
  it('a console error', (done) => {
    expectFailure(`${MISBEHAVED}console.error: loud and clear`, done);
    cy.visit('/');
    cy.window().then((page) => page.console.error('loud', 'and clear'));
    nothingFailed(done);
  });

  it('a failed response', (done) => {
    expectFailure(`${MISBEHAVED}404 from GET `, done);
    cy.visit('/');
    cy.window().then((page) => page.fetch('/no-such-file').then(() => undefined));
    nothingFailed(done);
  });

  it('a request to another origin', (done) => {
    expectFailure(`${MISBEHAVED}request to another origin: GET ${ELSEWHERE}`, done);
    cy.visit('/');
    cy.window().then((page) =>
      page.fetch(ELSEWHERE, { mode: 'no-cors' }).then(
        () => undefined,
        () => undefined,
      ),
    );
    nothingFailed(done);
  });
});

// What the guard raises in its own afterEach cannot be expected from inside the test, which is over
// by then. A listener that outlives the test hears it, and the test after says what was heard.
describe('after a test, the guard fails it for', () => {
  let heard: string[] = [];
  let late: (() => void | Promise<void>) | undefined;
  const listener = (error: Error): false => {
    if (!error.message.startsWith(MISBEHAVED)) throw error;
    heard.push(error.message);
    return false;
  };
  before(() => {
    Cypress.on('fail', listener);
  });
  after(() => {
    Cypress.off('fail', listener);
  });
  // Before the guard's own afterEach, and with no command in it: so after the test's last command
  // has ended and before the guard looks, every time.
  afterEach(() => {
    const act = late;
    late = undefined;
    return act?.();
  });
  const heardThenForgotten = (): string[] => {
    const messages = heard;
    heard = [];
    return messages;
  };

  it('(a test that expects a 404 which never comes)', () => {
    cy.visit('/');
    cy.expectFailedResponse(404, '/never-asked');
  });
  it('an expected failure that never came', () => {
    expect(heardThenForgotten()).to.deep.equal([
      `${MISBEHAVED}the 404 expected from /never-asked never came`,
    ]);
  });

  it('(a test whose page logs an error after its last command)', () => {
    cy.visit('/');
    cy.window().then((page) => {
      late = () => page.console.error('late and loud');
    });
  });
  it('a console error after its last command', () => {
    expect(heardThenForgotten()).to.deep.equal([`${MISBEHAVED}console.error: late and loud`]);
  });

  it('(a test whose page is refused a file after its last command)', () => {
    cy.visit('/');
    cy.window().then((page) => {
      late = () => page.fetch('/no-such-file-late').then(() => undefined);
    });
  });
  it('a failed response after its last command', () => {
    const messages = heardThenForgotten();
    expect(messages).to.have.length(1);
    expect(messages[0]).to.match(/^The page misbehaved: 404 from GET \S+\/no-such-file-late$/);
  });

  it('(a test that does nothing wrong)', () => {
    cy.visit('/');
  });
  it('and for nothing else', () => {
    expect(heardThenForgotten()).to.deep.equal([]);
  });
});

describe('an expected failure made outside a test', () => {
  before(() => {
    cy.expectFailedResponse(404, '/no-such-page');
  });

  it('does not leak into the test that follows: its 404 is still refused', (done) => {
    expectFailure(`${MISBEHAVED}404 from GET `, done);
    cy.visit('/no-such-page', { failOnStatusCode: false });
    nothingFailed(done);
  });
});
