// What axe finds on the page in front of it.
import type { AxeResults, NodeResult, Result, RunOptions } from 'axe-core';

const AXE = 'node_modules/axe-core/axe.min.js';
// WCAG 2.2 at level AA, and everything below it (spec §8.5).
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

type WithAxe = Window & {
  eval(code: string): void;
  axe?: { run(context: Document, options: RunOptions): Promise<AxeResults> };
};

export interface Audit {
  route: string;
  scheme: string;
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

// Every violation on the page as it stands, and every check that axe could not decide, in words that
// a failed test shows whole: each rule, then where, the violations first, or 'none' when there is
// neither. A check that was not made is not a pass. All that axe said of both goes to the report,
// with `audit`. axe is put into the page from node_modules: cypress-axe would do it, and does not
// take Cypress 16.
export function violations(audit: Audit): Cypress.Chainable<string> {
  return cy
    .readFile(AXE, { log: false })
    .then((source: string) =>
      cy.window({ log: false }).then((window) => {
        const page = window as WithAxe;
        if (page.axe === undefined) page.eval(source);
        if (page.axe === undefined) throw new Error('axe did not load into the page');
        return page.axe.run(page.document, { runOnly: { type: 'tag', values: TAGS } });
      }),
    )
    .then((results) => {
      const found = results.violations.map((result) => finding(result, summary));
      const undecided = results.incomplete.map((result) => finding(result, reasons));
      const entry = { ...audit, rulesPassed: results.passes.length, violations: found, undecided };
      const lines = [
        ...found.map((rule) => inWords(rule)),
        ...undecided.map((rule) => inWords(rule, ', undecided')),
      ];
      const said = lines.length === 0 ? 'none' : lines.join('; ');
      return cy.task('a11yResult', entry, { log: false }).then(() => said);
    });
}
