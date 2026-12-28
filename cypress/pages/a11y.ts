// What axe finds on the page in front of it.
import type { AxeResults, NodeResult, Result, RunOptions } from 'axe-core';
import { judge } from '../support/a11y-audit';
import { emulateMedia, type Scheme } from '../support/emulate-media';

const AXE = 'node_modules/axe-core/axe.min.js';
// WCAG 2.2 at level AA, and everything below it (spec §8.5).
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
// With the elements themselves in the results, so that judge() can tell which are on a deck's card.
const OPTIONS: RunOptions = { runOnly: { type: 'tag', values: TAGS }, elementRef: true };

type WithAxe = Window & {
  eval(code: string): void;
  axe?: { run(context: Document, options: RunOptions): Promise<AxeResults> };
};

export interface Audit {
  route: string;
  scheme: Scheme;
  state: 'as opened' | 'lightbox open' | 'control';
}

// The scheme the page itself sees, so that an audit said to be dark was one.
export function scheme(): Cypress.Chainable<'light' | 'dark'> {
  return cy.window().then((page) => {
    return page.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
}

// A rule that axe reports, as the report holds it. `why` says what axe gives as the reason for one
// element.
function finding(result: Result, why: (node: NodeResult) => string | undefined) {
  return {
    rule: result.id,
    impact: result.impact ?? 'unknown',
    help: result.help,
    elements: result.nodes.map((node) => ({
      target: node.target.join(' '),
      why: (why(node) ?? '').replace(/\s+/g, ' '),
    })),
  };
}

// For a violation axe sums up what to mend. For a check that it could not decide, the reason is in
// what each part of the check said.
const summary = (node: NodeResult) => node.failureSummary;
const reasons = (node: NodeResult) =>
  [...node.any, ...node.all, ...node.none].map(({ message }) => message).join(' ');

// One rule and where, in a few words: 'image-alt: .stack > img', or with `said` after the rule.
const inWords = ({ rule, elements }: ReturnType<typeof finding>, said = '') =>
  `${rule}${said}: ${elements.map(({ target }) => target).join(', ')}`;

// Waits until nothing on the page is still on its way to a new style. With motion turned down, a
// change of scheme or of media type is a transition of 0.01ms (global.css), which still takes a frame,
// and an inherited colour takes one for each element down: axe would read a value from half way there.
// An animation that has ended and holds its last frame is not one that is running.
function settled(page: Window): Promise<void> {
  return new Promise((resolve) => {
    const wait = (): void => {
      page.requestAnimationFrame(() => {
        const moving = page.document.getAnimations().some((one) => one.playState === 'running');
        if (moving) wait();
        else resolve();
      });
    };
    wait();
  });
}

// axe on the page as it is shown now. It is put into the page from node_modules: cypress-axe would do
// it, and does not take Cypress 16.
function look(): Cypress.Chainable<AxeResults> {
  return cy.readFile(AXE, { log: false }).then((source: string) =>
    cy.window({ log: false }).then((window) => {
      const page = window as WithAxe;
      if (page.axe === undefined) page.eval(source);
      const { axe } = page;
      if (axe === undefined) throw new Error('axe did not load into the page');
      return settled(page).then(() => axe.run(page.document, OPTIONS));
    }),
  );
}

// Writes down what counts against the page, and says it in words.
function record(audit: Audit, screen: AxeResults, grid: AxeResults | undefined) {
  const { violations, undecided, setAside } = judge<Result>(screen, grid);
  const found = violations.map((result) => finding(result, summary));
  const left = undecided.map((result) => finding(result, reasons));
  const entry = {
    ...audit,
    rulesPassed: screen.passes.length,
    grid: grid !== undefined,
    setAside,
    violations: found,
    undecided: left,
  };
  const lines = [
    ...found.map((rule) => inWords(rule)),
    ...left.map((rule) => inWords(rule, ', undecided')),
  ];
  const said = lines.length === 0 ? 'none' : lines.join('; ');
  return cy.task('a11yResult', entry, { log: false }).then(() => ({ said, setAside }));
}

// One audit of the page. A page with a deck of cards is looked at a second time as it would be
// printed, where the deck is the plain grid, and judge() sets nothing aside without that second look.
// The media are put back as showIn() had them.
function audited(audit: Audit): Cypress.Chainable<{ said: string; setAside: number }> {
  let grid: AxeResults | undefined;
  return look().then((screen) => {
    cy.document({ log: false }).then((page) => {
      if (audit.state === 'lightbox open' || page.querySelector('[data-deck-card]') === null)
        return;
      emulateMedia(audit.scheme, 'print');
      cy.window({ log: false }).then((window) => {
        if (!window.matchMedia('print').matches)
          throw new Error('The page was not shown as printed');
      });
      look().then((found) => {
        grid = found;
      });
      emulateMedia(audit.scheme);
    });
    return cy.then(() => record(audit, screen, grid));
  });
}

// Every violation on the page as it stands, and every check that axe could not decide, in words that
// a failed test shows whole: each rule, then where, the violations first, or 'none' when there is
// neither. A check that was not made is not a pass, except for what judge() sets aside. All that axe
// said of both goes to the report, with `audit`.
export function violations(audit: Audit): Cypress.Chainable<string> {
  return audited(audit).its('said', { log: false });
}

// How many checks judge() set aside in an audit of the page as it stands.
export function setAside(audit: Audit): Cypress.Chainable<number> {
  return audited(audit).its('setAside', { log: false });
}
