// What axe finds on the page in front of it.
import type { AxeResults, ElementContext, NodeResult, Result, RunOptions } from 'axe-core';
import { judge } from '../support/a11y-audit';
import { emulateMedia, type Scheme } from '../support/emulate-media';
import { settled } from '../support/settled';
import { wordsOfCardsAndPolaroids } from './contrast';

const AXE = 'node_modules/axe-core/axe.min.js';
// WCAG 2.2 at level AA, and everything below it (spec §8.5).
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
// With the elements themselves in the results, so that judge() can tell which are on a deck's card.
const OPTIONS: RunOptions = { runOnly: { type: 'tag', values: TAGS }, elementRef: true };
// How long one look may take, on a machine that is doing other things too.
const LOOK_MS = 30_000;

type WithAxe = Window & {
  eval(code: string): void;
  axe?: { run(context: ElementContext, options: RunOptions): Promise<AxeResults> };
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

// axe on the page as it is shown now: all of it, or what `of` picks. It is put into the page from
// node_modules: cypress-axe would do it, and does not take Cypress 16.
function look(
  of: (page: Window) => ElementContext = (page) => page.document,
  options: RunOptions = OPTIONS,
): Cypress.Chainable<AxeResults> {
  return cy.readFile(AXE, { log: false }).then((source: string) =>
    cy.window({ log: false }).then({ timeout: LOOK_MS }, (window) => {
      const page = window as WithAxe;
      if (page.axe === undefined) page.eval(source);
      const { axe } = page;
      if (axe === undefined) throw new Error('axe did not load into the page');
      return settled(page).then(() => withTimersThatRun(page, () => axe.run(of(page), options)));
    }),
  );
}

// axe keeps time with the page's own timers, and a test may be holding them: while it looks, it has
// the runner's, and the page then has its own again.
function withTimersThatRun<T>(page: Window, work: () => Promise<T>): Promise<T> {
  const held = { setTimeout: page.setTimeout, clearTimeout: page.clearTimeout };
  Object.assign(page, {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
  return work().finally(() => Object.assign(page, held));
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

// What axe made of the colour contrast of the description on the front card of each deck, in the
// deck's own layout: 'passes' and what it took to be behind the words, beside what the label that the
// panel lies on is painted.
export function frontDescriptions(): Cypress.Chainable<
  { said: string; behind: string; label: string }[]
> {
  const painted = (colour: string): string =>
    `#${(colour.match(/\d+/g) ?? [])
      .slice(0, 3)
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')}`;
  return look().then((found) =>
    cy.document({ log: false }).then((page) =>
      [...page.querySelectorAll('[data-deck-card][data-pos="0"] .summary')].map((words) => {
        const label = words.closest('.cart-label');
        if (!label || !page.defaultView) throw new Error('A front card has no label');
        const under = { label: painted(page.defaultView.getComputedStyle(label).backgroundColor) };
        for (const said of ['passes', 'violations', 'incomplete'] as const) {
          const node = found[said]
            .filter(({ id }) => id === 'color-contrast')
            .flatMap(({ nodes }) => nodes)
            .find(({ element }) => element === words);
          if (node) {
            const data = node.any[0]?.data as { bgColor?: string } | undefined;
            return { said, behind: data?.bgColor ?? '', ...under };
          }
        }
        return { said: 'not looked at', behind: '', ...under };
      }),
    ),
  );
}

// How many checks judge() set aside in an audit of the page as it stands.
export function setAside(audit: Audit): Cypress.Chainable<number> {
  return audited(audit).its('setAside', { log: false });
}

// The introduction and the shelves of which the window shows anything.
function shelvesInView(page: Window): HTMLElement[] {
  return [...page.document.querySelectorAll<HTMLElement>('[data-shelf-over], [data-shelf]')].filter(
    (element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return bottom > 0 && top < page.innerHeight;
    },
  );
}

/**
 * The words that have too little contrast between the header and the bar, in the introduction and the
 * shelves that are in view, with the page as it is shown, motion and all. axe judges them, and what it
 * cannot decide counts as failing, but for the cards of the decks and the polaroids: theirs is worked
 * out from the colours (pages/contrast.ts). What is behind the header or the bar cannot be read.
 */
export function faintWordsInView(): Cypress.Chainable<string[]> {
  const options: RunOptions = {
    runOnly: { type: 'rule', values: ['color-contrast'] },
    elementRef: true,
  };
  const between = (element: Element): boolean => {
    const page = element.ownerDocument.defaultView;
    if (!page) return true;
    const { top, bottom } = element.getBoundingClientRect();
    const header = page.document.querySelector('header.site-header');
    const style = page.getComputedStyle(page.document.documentElement);
    return (
      bottom > (header?.getBoundingClientRect().bottom ?? 0) &&
      top < page.innerHeight - Number.parseFloat(style.scrollPaddingBottom)
    );
  };
  const shows = ({ element }: NodeResult): boolean => !element || between(element);
  return look((page) => ({ include: shelvesInView(page) }), options).then(
    ({ violations, incomplete }) => {
      const failed = violations.flatMap((result) => result.nodes).filter(shows);
      const undecided = incomplete
        .flatMap((result) => result.nodes)
        .filter(({ element }) => !element?.closest('[data-deck-card], .polaroid'))
        .filter(shows);
      const said = [...failed, ...undecided].map(
        (node) => `${node.target.join(' ')}: ${summary(node) ?? reasons(node)}`,
      );
      return cy.window({ log: false }).then((page) => [
        ...said,
        ...wordsOfCardsAndPolaroids(page)
          .filter(({ ratio, needs }) => ratio < needs)
          .map(({ words, ratio, needs }) => `${words}: ${ratio}, not ${needs}`),
      ]);
    },
  );
}
