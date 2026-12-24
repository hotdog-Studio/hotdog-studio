// The two guards every test gets: it fails if its page logs a console error, or asks for something
// it should not.
//
// Known limit (design §6): an error or a request that fires after a test's last command can be
// missed.
import { requestKind } from './request-kind';

// Stands in for a badge, so no test depends on a third-party host and the page still lays out.
const PLACEHOLDER_IMAGE = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';

// What the page has done wrong and no test has yet been failed for.
let problems: string[] = [];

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

export function installGuards(): void {
  // Every page load gets a wrapped console.error. It still prints.
  Cypress.on('window:before:load', (win) => {
    const print = win.console.error.bind(win.console);
    win.console.error = (...args: unknown[]) => {
      problems.push(`console.error: ${args.map(String).join(' ')}`);
      print(...args);
    };
  });
  // Throwing here fails the running test at the step that caused the problem.
  Cypress.on('command:end', failIfAny);

  beforeEach(() => {
    // A problem logged after the last test's final check must not fail this one.
    problems = [];
    // Middleware, so that no intercept a test adds can answer a request before the guard sees it.
    // A regular expression, not the glob '**': the glob skips a URL whose last segment starts with
    // a dot, so such a request would go unseen, and one to another origin would leave the machine.
    cy.intercept({ url: /.*/, middleware: true }, (req) => {
      const siteOrigin = new URL(Cypress.config('baseUrl') ?? '').origin;
      const request = `${req.method} ${req.url}`;
      switch (requestKind(req.url, siteOrigin)) {
        case 'local':
          req.on('response', (res) => {
            if (res.statusCode >= 400) problems.push(`${res.statusCode} from ${request}`);
          });
          break;
        case 'badge':
          req.reply({
            statusCode: 200,
            headers: { 'content-type': 'image/svg+xml' },
            body: PLACEHOLDER_IMAGE,
          });
          break;
        case 'unexpected':
          problems.push(`request to another origin: ${request}`);
          // A stubbed refusal, never req.destroy(): Firefox retries a destroyed request ten times.
          req.reply({ statusCode: 403, body: '' });
          break;
      }
    });
  });

  // Once more, for whatever happened after the test's last command.
  afterEach(failIfAny);
}
