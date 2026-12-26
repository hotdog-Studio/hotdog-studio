import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints made-up files with the repository's own eslint.config.js. A file need not exist: only its
// path matters, because the path is what picks a layer's rules.
const eslint = new ESLint();

async function lint(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(`${code}\n`, { filePath });
  return (result?.messages ?? []).map(({ ruleId, message }) => `${ruleId}: ${message}`);
}

const SPEC = 'cypress/e2e/example.cy.ts';
const ACTION = 'cypress/actions/example.ts';
const PAGE = 'cypress/pages/example.ts';
const PLUMBING = 'cypress/support/example.ts';
const SELF_CHECK = 'cypress/self-check/example.cy.ts';
const page = "import * as sitePage from '../pages/site';\n";
const actions = "import * as siteActions from '../actions/site';\n";
const lightbox = "import * as lightboxActions from '../actions/lightbox';\n";
const inTest = (body: string) => `it('a', () => {\n  ${body}\n});`;
const inAction = (body: string) => `export function go(): void {\n  ${body}\n}`;

describe('the lint rules that keep pages, actions and specs apart', { timeout: 30_000 }, () => {
  it.each([
    [
      'a spec that uses cy',
      SPEC,
      inTest("cy.title().should('eq', 'x');"),
      'A spec never uses cy or Cypress',
    ],
    [
      'a spec that uses Cypress',
      SPEC,
      inTest("expect(Cypress.$('h1')).to.have.length(1);"),
      'A spec never uses cy or Cypress',
    ],
    ['a spec that acts', SPEC, page + inTest('sitePage.main().click();'), 'A spec never acts'],
    [
      'a spec that queries',
      SPEC,
      page + inTest("sitePage.main().find('a').should('exist');"),
      'A spec never queries',
    ],
    [
      'a spec that imports plumbing',
      SPEC,
      "import { pressEscape } from '../support/real-input';\n" + inTest('pressEscape();'),
      'A spec never imports from support/. Call an action or ask a page.',
    ],
    ['a spec with it.only', SPEC, "it.only('a', () => {});", 'No .only, .skip'],
    ['a spec with describe.skip', SPEC, "describe.skip('a', () => {});", 'No .only, .skip'],
    ['a spec with xit', SPEC, "xit('a', () => {});", 'No .only, .skip'],
    [
      'an action that asserts with should',
      ACTION,
      page + inAction("sitePage.main().should('be.visible');"),
      'An action never asserts',
    ],
    [
      'an action that asserts with expect',
      ACTION,
      inAction('expect(1).to.equal(1);'),
      'An action never asserts',
    ],
    [
      'an action that queries with a selector',
      ACTION,
      inAction("cy.get('a').click();"),
      'An action never queries',
    ],
    [
      'an action that queries with a variable',
      ACTION,
      'export function go(selector: string): void {\n  cy.get(selector).click();\n}',
      'An action never queries',
    ],
    [
      'an action that queries inside a page chain',
      ACTION,
      page + inAction("sitePage.main().find('a').click();"),
      'An action never queries',
    ],
    [
      'an action that chains off an act',
      ACTION,
      page + inAction("sitePage.main().click().type('x');"),
      'Do not chain off a command that acts',
    ],
    [
      'an action that forces',
      ACTION,
      page + inAction('sitePage.main().click({ force: true });'),
      'No forced actions',
    ],
    [
      'an action that waits a fixed time',
      ACTION,
      inAction('cy.wait(500);'),
      'Do not wait for arbitrary time periods',
    ],
    [
      'a page that acts',
      PAGE,
      "export const link = () => cy.get('a').click();",
      'A page never acts',
    ],
    ['a page that visits', PAGE, "export const open = () => cy.visit('/');", 'A page never acts'],
    [
      'a page that asserts',
      PAGE,
      "export const link = () => cy.get('a').should('be.visible');",
      'A page never asserts',
    ],
    [
      'a page that imports an action',
      PAGE,
      actions + 'export const all = () => siteActions;',
      'A page never imports an action',
    ],
    [
      'a page that asserts with expect',
      PAGE,
      inAction('expect(1).to.equal(1);'),
      'A page never asserts',
    ],
    [
      'a page that asserts with assert',
      PAGE,
      inAction('assert.equal(1, 1);'),
      'A page never asserts',
    ],
    [
      'an action that asserts with and',
      ACTION,
      page + inAction("sitePage.main().and('be.visible');"),
      'An action never asserts',
    ],
    [
      'a spec that forces',
      SPEC,
      actions + inTest('siteActions.open({ force: true });'),
      'No forced actions',
    ],
    [
      'a page that forces',
      PAGE,
      "export const link = () => cy.get('a').click({ force: true });",
      'No forced actions',
    ],
    [
      'plumbing that forces',
      PLUMBING,
      inAction("cy.get('a').click({ force: true });"),
      'No forced actions',
    ],
    ['plumbing that pauses', PLUMBING, inAction('cy.pause();'), 'cypress/no-pause: '],
    ['plumbing that debugs', PLUMBING, inAction('cy.debug();'), 'cypress/no-debug: '],
    // The plugin's rule sees only a titled hook that uses cy, so the sample has to be one.
    [
      'an async before hook',
      PLUMBING,
      "before('a', async () => {\n  cy.wrap(1);\n});",
      'cypress/no-async-before: ',
    ],
    [
      'a spec that queries with a strict query',
      SPEC,
      page + inTest("sitePage.main().findOne('a').should('exist');"),
      'A spec never queries',
    ],
    [
      'an action that queries with a strict query',
      ACTION,
      inAction("cy.oneByRole('link').click();"),
      'An action never queries',
    ],
    [
      'a spec that reads from the page with invoke',
      SPEC,
      page + inTest("sitePage.skipLink().invoke('outerWidth').should('be.greaterThan', 1);"),
      'A spec never reads from the page itself',
    ],
    ...['first()', 'last()', 'eq(1)', 'next()', 'prev()', 'parent()', 'children()'].map((call) => [
      `a spec that picks by position with ${call}`,
      SPEC,
      page + inTest(`sitePage.navLinks().${call}.should('exist');`),
      'A spec never picks from what a page yields. Put this in a page.',
    ]),
    [
      'an action that picks by position',
      ACTION,
      page + inAction('sitePage.navLinks().first().click();'),
      'An action never picks an element. Ask a page for it.',
    ],
    [
      'a test that sets its own retries',
      SPEC,
      "it('a', { retries: 3 }, () => {});",
      'A test never sets its own retries or test isolation',
    ],
    [
      'a suite that switches test isolation off',
      SPEC,
      "describe('a', { testIsolation: false }, () => {});",
      'A test never sets its own retries or test isolation',
    ],
    [
      'a test that skips itself',
      SPEC,
      "it('a', function () {\n  this.skip();\n});",
      'No .only, .skip',
    ],
    ['a self-check spec with it.only', SELF_CHECK, "it.only('a', () => {});", 'No .only, .skip'],
    [
      'a self-check test that sets its own retries',
      SELF_CHECK,
      "it('a', { retries: 3 }, () => {});",
      'A test never sets its own retries or test isolation',
    ],
    [
      'a visual spec that uses cy',
      'cypress/visual/example.cy.ts',
      inTest("cy.screenshot('home');"),
      'A spec never uses cy or Cypress',
    ],
    [
      'a spec of the candidate that uses cy',
      'cypress/candidate/example.cy.ts',
      inTest("cy.visit('/');"),
      'A spec never uses cy or Cypress',
    ],
  ])('report %s', async (_label, filePath, code, fragment) => {
    expect((await lint(filePath, code)).join('\n')).toContain(fragment);
  });

  it.each([
    [
      'a spec that calls actions and asserts on pages',
      SPEC,
      `${actions}${page}describe('Layout', () => {\n  it('a', { browser: '!webkit' }, () => {\n    siteActions.visit('/');\n    sitePage.title().should('eq', 'x').and('not.be.empty');\n  });\n});`,
    ],
    [
      'a spec that filters an array',
      SPEC,
      page +
        inTest(
          "sitePage.title().then((title) => {\n    expect([title].filter((part) => part !== '').find((part) => part.length > 1)).to.equal('xy');\n  });",
        ),
    ],
    [
      'an action that acts through a page and presses a key',
      ACTION,
      page +
        inAction(
          "cy.visit('/');\n  sitePage.main().click();\n  sitePage.main().trigger('keydown', { key: 'ArrowRight' });\n  cy.press(Cypress.Keyboard.Keys.TAB);",
        ),
    ],
    [
      'an action that filters an array',
      ACTION,
      "export function longest(ids: readonly string[]): string | undefined {\n  return ids.filter((id) => id !== '').find((id) => id.length === 10);\n}",
    ],
    [
      'a page that queries',
      PAGE,
      "export const links = () => cy.getByRole('navigation', { name: 'Main' }).find('a');\nexport const title = () => cy.title();\nexport const status = (path: string) =>\n  cy.request({ url: path, failOnStatusCode: false }).its('status');",
    ],
    [
      'a page that uses the strict queries',
      PAGE,
      "export const link = () => cy.oneByRole('navigation', { name: 'Main' }).findOne('a');\nexport const stamp = () => cy.getOne('footer').oneByText('local build');",
    ],
    [
      'a page that reads a fact with invoke',
      PAGE,
      "export const width = () => cy.getOne('main').invoke('outerWidth');",
    ],
    [
      'a spec that takes its and then from what a page yields',
      SPEC,
      page +
        inTest(
          "sitePage.navLinks().its(0).should('exist');\n  sitePage.title().then((title) => {\n    expect(title).to.equal('x');\n  });",
        ),
    ],
    [
      'a spec that calls an action named like a pick',
      SPEC,
      lightbox + inTest('lightboxActions.next();'),
    ],
    [
      'a spec that compares with eq',
      SPEC,
      inTest('expect(1).to.eq(1);\n  expect(1).eq(1);\n  expect(1).to.not.eq(2);'),
    ],
    [
      'a self-check spec that uses cy, to prove what cy refuses',
      SELF_CHECK,
      "it('a', (done) => {\n  cy.on('fail', () => done());\n  cy.visit('/');\n  cy.getOne('a');\n});",
    ],
    ['a test with a browser rule', SPEC, "it('a', { browser: '!webkit' }, () => {});"],
    ['a page that picks by position', PAGE, "export const link = () => cy.get('a').first();"],
  ])('leave %s alone', async (_label, filePath, code) => {
    expect(await lint(filePath, code)).toEqual([]);
  });
});
