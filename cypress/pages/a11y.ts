// What axe finds on the page in front of it.
import type { AxeResults, RunOptions } from 'axe-core';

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

// Every violation on the page as it stands, in words that a failed test shows whole: each rule, then
// where it is broken, or 'none'. All that axe said goes to the report, with `audit`. axe is put
// into the page from node_modules: cypress-axe would do it, and does not take Cypress 16.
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
      const found = results.violations.map((violation) => ({
        rule: violation.id,
        impact: violation.impact ?? 'unknown',
        help: violation.help,
        elements: violation.nodes.map((node) => ({
          target: node.target.join(' '),
          why: (node.failureSummary ?? '').replace(/\s+/g, ' '),
        })),
      }));
      const entry = { ...audit, rulesPassed: results.passes.length, violations: found };
      const lines = found.map(
        ({ rule, elements }) => `${rule}: ${elements.map(({ target }) => target).join(', ')}`,
      );
      const said = lines.length === 0 ? 'none' : lines.join('; ');
      return cy.task('a11yResult', entry, { log: false }).then(() => said);
    });
}
