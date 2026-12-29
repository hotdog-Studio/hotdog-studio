// The two guards every test gets: it fails if its page calls `console.error`, or asks for something
// it should not. A test can say that one response will fail, and then it fails if that never comes.
//
// Known limits (design §6): an error or a request that fires after a test's last command can be
// missed. A request made in a spec's `before` hook is not guarded, because the guard starts watching
// requests in `beforeEach`.
import { createExpectedFailures } from './expected-failures';
import { requestKind } from './request-kind';

// Stands in for a badge, so no test depends on a third-party host and the page still lays out.
const PLACEHOLDER_IMAGE = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';

// What a badge host answers in the running test, where that is not the placeholder.
let badgeAnswer: Cypress.BadgeAnswer = {};

// The answers to badges that are kept back, each waiting to be sent.
let heldAnswers: (() => void)[] = [];

function releaseBadges(): void {
  for (const send of heldAnswers) send();
  heldAnswers = [];
  // One asked for from now on is answered at once.
  badgeAnswer = { ...badgeAnswer, held: false };
}

// What the page has done wrong and no test has yet been failed for.
let problems: string[] = [];

// The failed responses the running test has said it expects.
const expected = createExpectedFailures();

function failIfAny(): void {
  if (problems.length === 0) return;
  const found = problems;
  // Emptied first, so that one problem fails one test once.
  problems = [];
  // One line, because the runner's summary prints only the first line of an error. A logged text
  // can hold line breaks of its own.
  const message = found.join('; ').replace(/\s*[\r\n]\s*/g, ' ');
  throw new Error(`The page misbehaved: ${message}`);
}

// What String() makes of it, or a stand-in: String() throws on an object with no prototype, and on
// one whose toString does.
function asText(value: unknown): string {
  try {
    return String(value);
  } catch {
    return '[unprintable]';
  }
}

export function installGuards(): void {
  // A command and not an export: Cypress bundles the support file and each spec apart, so a function
  // that a spec imported would write to another copy of the list.
  Cypress.Commands.add('expectFailedResponse', (status: number, path: string) => {
    expected.expect(status, path);
  });
  Cypress.Commands.add('answerBadges', (answer: Cypress.BadgeAnswer) => {
    badgeAnswer = answer;
  });
  Cypress.Commands.add('releaseBadges', releaseBadges);

  // Every page load gets a wrapped console.error. It still prints. Nothing here may throw: the page
  // made the call, so it would be the page that broke.
  Cypress.on('window:before:load', (win) => {
    const print = win.console.error.bind(win.console);
    win.console.error = (...args: unknown[]) => {
      problems.push(`console.error: ${args.map(asText).join(' ')}`);
      print(...args);
    };
  });
  // Throwing here fails the running test at the next command to finish, which is usually, not
  // always, the step that caused the problem.
  Cypress.on('command:end', failIfAny);

  beforeEach(() => {
    // A problem logged after the last test's final check must not fail this one, and nor must what
    // that test still expected.
    problems = [];
    expected.unmet();
    badgeAnswer = {};
    // Middleware, so that no intercept a test adds can answer a request before the guard sees it.
    // A regular expression, not the glob '**': the glob skips a URL whose last segment starts with
    // a dot, so such a request would go unseen, and one to another origin would leave the machine.
    cy.intercept({ url: /.*/, middleware: true }, (req) => {
      const siteOrigin = new URL(Cypress.config('baseUrl') ?? '').origin;
      const request = `${req.method} ${req.url}`;
      switch (requestKind(req.url, siteOrigin)) {
        case 'local':
          // A response that cy.intercept stubbed is heard here too. One to cy.request is not.
          req.on('response', (res) => {
            if (res.statusCode >= 400 && !expected.take(res.statusCode, req.url)) {
              problems.push(`${res.statusCode} from ${request}`);
            }
          });
          break;
        case 'badge': {
          const { held, ...answer } = badgeAnswer;
          const send = (): void => {
            req.reply({
              statusCode: 200,
              // Not stored, so that a second visit asks again and hears what the test says by then.
              headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' },
              body: PLACEHOLDER_IMAGE,
              ...answer,
            });
          };
          if (!held) return send();
          // Cypress waits for this promise for as long as the test's defaultCommandTimeout.
          return new Promise<void>((resolve) => heldAnswers.push(resolve)).then(send);
        }
        case 'unexpected':
          problems.push(`request to another origin: ${request}`);
          // A stubbed refusal, never req.destroy(): Firefox retries a destroyed request ten times.
          req.reply({ statusCode: 403, body: '' });
          break;
      }
    });
  });

  // Once more, for whatever happened after the test's last command, and for what never happened.
  afterEach(() => {
    // One still kept back would fail a later test, when Cypress gives up on it.
    releaseBadges();
    problems.push(...expected.unmet());
    failIfAny();
  });
}
