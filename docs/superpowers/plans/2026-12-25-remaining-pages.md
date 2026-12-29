# Remaining Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give hotdog.studio what it still lacks before a container is built: a 404 page, the `/quality` page with its three states, canonical and social tags with their pictures, a sitemap, `robots.txt` and JSON-LD, and Markdown tables that neither scroll the page nor break the content policy.

**Architecture:** The layout writes the head and takes a page's social picture, type and structured data as props. Small pure modules hold every rule and are unit-tested (`seo.ts` and the four `quality-*` modules), and pages only join them. `/quality` is static HTML that lists the gates, with one module script that fetches `/quality/summary.json`, checks it with a hand-written parser and fills places that already have their room. The browser tests' guard learns to expect one failed response, through a Cypress command, so that the 404 page and the "no summary" state can be tested.

**Tech Stack:** Astro 7.4 (static output), TypeScript 6, Zod 4 through `astro/zod`, the Sätteri Markdown processor with hast plugins, sharp 0.35, Vitest 5 with the Astro Container API and linkedom, Cypress 16.7, ESLint 10, Prettier 3. One new dependency: `@astrojs/sitemap` 3.7.8, in Task 5.

**Spec:** Part A (§4) of [the finishing design](../specs/2026-12-25-finishing-design.md), which amends [the original site spec](../specs/2026-10-14-hotdog-studio-portfolio-design.md) (its §4.7, §4.9, §4.10, §5.1, §8.3 and §10.2 are what is built here). Parts B and C of the finishing design are later plans: nothing of theirs is built here.

## Global Constraints

These bind every task. A section sign (§) refers to the finishing design; "spec §" refers to the original site spec.

- **The content policy (spec §10.2)** lets scripts, styles and requests come from the site itself and from nowhere else. So served HTML has no `style` attribute and no `<style>` element, no script sets one, and no inline script runs. Text reaches a page as text nodes, never as HTML.
- **Every page:** no client-side JavaScript, except the lightbox on an album page and the one module script that Task 3 gives `/quality`. `lang="en-GB"`. One `h1`. A title of the form `Page · Thomas Southcott`. A 16px gutter and no sideways scroll at 320px. Link targets at least 24px tall.
- **Style:** mustard (`--color-accent`) only for links, focus rings and badges; system fonts; values from `src/styles/tokens.css`. A component styles itself in a scoped `<style>`, which Astro writes to a file. An element that a script creates carries no scope, so style it through `:global()` inside a scoped parent.
- **Addresses:** none ends in a slash except the home page's `/`. The site's address is `https://hotdog.studio`. Code reads it as `import.meta.env.SITE`, because `Astro.site` is undefined when a unit test renders a component on its own.
- **British English** in every page, comment, commit message and document.
- **Never touched:** `src/content/products/reel-raffle.md` and everything under `src/content/products/reel-raffle/` are in the working tree, untracked, and no task opens, changes, stages or commits them. No task opens anything under `.superpowers/research/`, or edits anything under `src/content/` or `docs/superpowers/specs/`.
- **Where to run:** Git Bash, from the repository root. If a tool prints the root with a lower-case drive letter, `cd` to it spelt with an upper-case one first, because Vitest fails to load from a lower-case one. The branch is `remaining-pages`. Stay on it.
- **Test first.** Write the failing test, run it, and see it fail for the reason the step gives before writing the code. The tests a task gives are the ones that pin what this plan decided, not every test the code needs: add the ordinary ones as you write the code (a key left out, a value of the wrong type, an empty list).
- **A test block is short of three things.** It leaves out its `import` lines. Where a comment describes a fixture or a helper, write it. And it is set tighter than Prettier sets it, so let Prettier re-wrap the file.
- **Commits:** a task's last step gives the message, and the files are the ones its Files block names. Name them, `git add <path> <path>`, with a path that has square brackets in double quotes. Never `git add -A`, `git add .`, `git add src`, `git add src/content` or `git commit -a`. Never push. Before each commit, `git status --short` must still show the two Reel Raffle paths as `??`. A message ends with a blank line and the `Co-Authored-By` line of the model that made the commit, which whoever runs the plan gives.
- **Formatting:** `npx prettier --write <path> <path>` on the files you changed, but not on a `.png`, an `.svg` or a `.txt`: Prettier has no parser for them and stops with an error. Do not run `npm run format`.
- **Install nothing,** except with the one command Task 5 gives. Never run `npm ci`: the editor holds a file it would delete. If `node_modules` lacks something, stop and report it.
- **Servers:** never leave one running. `npm run test:e2e` starts and stops its own preview server on port 4321 and refuses to start if anything answers there. That server answers an unknown address with status 404 and the built `404.html`, and an address that ends in a slash with a 404 page of Astro's own.
- **Caches:** `.astro/`, `node_modules/.astro-real/` and `node_modules/.astro-fixtures/`. If a build or a check fails on content after a schema file changed, delete those three folders and run it again. Nothing else under `node_modules` may be touched.
- **The Cypress suite keeps three layers, and lint enforces them:** pages (`cypress/pages/`) only query and read, actions (`cypress/actions/`) only act, specs (`cypress/e2e/`) only assert. A spec never uses `cy` or `Cypress`, never imports from `cypress/support/`, never calls `.invoke()` and never picks by position. Import each module as a namespace whose name ends in `Page` or `Actions`. A page function that names one thing ends in a strict query (`oneByRole`, `oneByText`, `getOne`, `findOne`); one that yields many has a plural name. `cypress/pages/read.ts` has `text`, `texts`, `attributes`, `box` and `collapse` for what a page reads. `cypress/pages/served.ts` reads a page as the server sends it, and yields strings, never elements.

**What passing looks like.** "Run every gate" means `npx prettier --write` on each file the task changed, then these four commands in this order. No task counts tests: a count goes stale with the first test added.

| Command | Passing |
| --- | --- |
| `npm run lint` | Exit code 0. Its last two lines are the content checks', and each ends in `OK`. |
| `npm run test:unit` | Every test passes. |
| `npm run build:fixtures` | Exit code 0. 13 pages before this plan, 14 after Task 1, 15 from Task 3. |
| `npm run test:e2e` | Four passes, 0 failed. Pending tests, as before this plan: 0 in `chrome`, 1 in `firefox`, 0 in `chrome-phone`, 5 in `webkit`. Build the fixtures first: the suite serves `dist-fixtures/`. |

## Review Focus

What the design implies and a person is most likely to trip over, most likely first. Each has a test in the task named.

1. **A table in the bio or on a product page, not in a case study.** It must scroll inside its own box and keep its alignment there too, on a page that never loads the code-block styles. Task 6 gives the fixture bio an aligned table with a cell no phone can hold, and `/about` a test that the page still does not scroll sideways at 320px. The page's standing test of `style` attributes covers the alignment.
2. **A summary from another version of the gate list:** a gate the page does not list, a listed gate the summary lacks, a gate with no figures. The page must draw the first under its own label, say "Not run" for the second and leave the third's figures empty. Task 2 tests each in the drawing module.
3. **A 200 that is not a summary:** a proxy's sign-in page, an empty body, half a file, a summary of a later version. The page must say that the results could not be read and still explain the gates. Task 2 tests each as a state, and Task 3 in the browser.
4. **A build time that only some browsers can read, or one written with an offset.** `Date.parse` takes forms in Node that WebKit refuses, so a parser that leans on it would accept in the pipeline what the page then calls unreadable. Task 2 accepts only a date and time with a zone, and shows it in UTC.
5. **An expected failure that never comes, comes twice, or comes from a slightly different address** (a trailing slash, a query). Only the one response may pass. Task 1 tests each in the ledger, and proves by hand that an unmet expectation fails a test.

## Where the design left a choice, and where this plan departs from it

- **The 404 page has no canonical link and no `og:url`** (§4.3 says every page). It is served for any wrong address and has none of its own, and it carries `noindex`. Task 4 leaves both out of any page marked `noindex`.
- **The allowance of §4.5 is a Cypress command behind `siteActions.expectFailedResponse`.** Cypress bundles the support file and each spec apart, so a function a spec imported would write to another copy of the list.
- **Any status but 200 is "none"** (§4.2 names 404 and 204). The parser drops keys it does not know, refuses an empty string, and takes a build time only as a date and time with a zone.
- **A gate's figures are one line of text, not a list,** because an empty list with a list role is a finding for the accessibility gate of Part C. Every place the script fills keeps its room, and the counts stay hidden with their room kept, so nothing moves.
- **`og:title` is the document's title, and the only Twitter tag is `twitter:card`:** X reads the rest from Open Graph. A case study's cover is described by the study's title, because the schema gives a cover no alt text.
- **The fixture bio gains a table too, and `/about` a test of sideways scroll** (§4.4 names only the case study): no test looked at that page's width at 320px. Each fixture table has one cell that cannot wrap, because a table of ordinary words wraps until it fits a phone.
- **The two helpers of §4.6 had four copies, not two.** All four files import the one home, and the site config's four texts now use the helper.
- The wording of the gate sentences, the 404 sentence, the link texts on `/quality` and the default picture's alt text is this plan's.

### Task 1: The guard expects a failure, and the 404 page

§4.5 and §4.1. The page cannot be tested without the allowance, so they come together.

**Files:**
- Create: `cypress/support/expected-failures.ts`, `cypress/support/guards-types.d.ts`, `tests/unit/expected-failures.test.ts`, `src/pages/404.astro`, `cypress/pages/not-found.ts`, `cypress/actions/not-found.ts`, `cypress/e2e/not-found.cy.ts`
- Modify: `cypress/support/guards.ts`, `cypress/actions/site.ts`, `cypress/pages/site.ts`, `src/layouts/BaseLayout.astro`

**Interfaces:**
- Consumes: `cypress/support/guards.ts` as it is. `installGuards()` has a module-level `problems` list, a `beforeEach` that empties it and installs a middleware intercept whose response handler pushes `` `${res.statusCode} from ${request}` `` for a status of 400 or more from the site, and an `afterEach` that calls `failIfAny()`.
- Produces: `siteActions.expectFailedResponse(status: number, path: string): void`, which calls the command `cy.expectFailedResponse(status, path)` and which Task 3 uses too; the prop `noindex?: boolean` of `BaseLayout.astro`, false by default, which adds `<meta name="robots" content="noindex" />` to the head; and `sitePage.robots()`, which yields the content of each such tag and `[]` for a page with none (read it from `cy.document()`, because a query that finds nothing fails).

- [ ] **Step 1: Write the ledger's failing test,** `tests/unit/expected-failures.test.ts`:
```ts
const SITE = 'http://localhost:4321';
// A ledger that expects each of these [status, path] pairs.
const expecting = (...failures: [number, string][]) => {
  const expected = createExpectedFailures();
  for (const [status, path] of failures) expected.expect(status, path);
  return expected;
};

it('lets through the one response that was expected, and not the same failure again', () => {
  const expected = expecting([404, '/a']);
  expect([1, 2].map(() => expected.take(404, `${SITE}/a`))).toEqual([true, false]);
  expect(expected.unmet()).toEqual([]);
});
it('answers twice for an expectation made twice, and matches a query that the expectation names', () => {
  const expected = expecting([404, '/s?q=x'], [404, '/s?q=x']);
  expect([1, 2, 3].map(() => expected.take(404, `${SITE}/s?q=x`))).toEqual([true, true, false]);
});
it.each([
  ['another status', 500, `${SITE}/a`], ['a deeper path', 404, `${SITE}/a/b`], ['a trailing slash', 404, `${SITE}/a/`],
  ['a query', 404, `${SITE}/a?x=1`], ['an address that does not parse', 404, 'not a url'],
])('does not take %s for the expected one, and reports what never came once, in the order it was expected', (_label, status, url) => {
  const expected = expecting([404, '/a'], [410, '/b']);
  expect(expected.take(status, url)).toBe(false);
  expect([expected.unmet(), expected.unmet()]).toEqual([['the 404 expected from /a never came', 'the 410 expected from /b never came'], []]);
});
```
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run tests/unit/expected-failures.test.ts`. Expected: FAIL, because `cypress/support/expected-failures` does not exist.
- [ ] **Step 3: Write `createExpectedFailures(): ExpectedFailures`** in `cypress/support/expected-failures.ts`, with `expect(status: number, path: string): void`, `take(status: number, url: string): boolean` and `unmet(): string[]`. No Cypress global in the file: a unit test imports it. `take` compares the status, and the path with `pathname + search` of `new URL(url)`, exactly. An address that `URL.canParse` refuses is not taken.
- [ ] **Step 4: Run it to see it pass.** Run the command of Step 2. Expected: PASS.
- [ ] **Step 5: Teach the guard.** In `cypress/support/guards.ts`: at module level, `const expected = createExpectedFailures();`. First thing in `installGuards()`, `Cypress.Commands.add('expectFailedResponse', (status: number, path: string) => { expected.expect(status, path); });`, with a comment that says why it is a command and not an export: Cypress bundles the support file and each spec apart, so a function that a spec imported would write to another copy of the list. The response handler records a problem only `if (res.statusCode >= 400 && !expected.take(res.statusCode, req.url))`. `beforeEach` calls `expected.unmet()` beside `problems = []`, so that one test's leftovers never reach the next. `afterEach` runs `problems.push(...expected.unmet());` before `failIfAny()`. `cypress/support/guards-types.d.ts` declares the command on `Cypress.Chainable`, in the form of `strict-queries-types.d.ts` beside it. Add `siteActions.expectFailedResponse`. The guard hears a response that `cy.intercept` stubbed as it hears a real one, and it does not hear `cy.request`. Run: `npx tsc -p cypress/tsconfig.json` and `npx eslint cypress --max-warnings 0`. Expected: both exit 0.
- [ ] **Step 6: Write the page's browser tests.** Write `cypress/pages/not-found.ts` (`message()` is the text of the one paragraph in main; `linkNames()`, `linkAddresses()` and `linkHeights()` read every link in main, in page order; `link(name)` is one of them), `cypress/actions/not-found.ts` (`visitMissing(path)` expects the 404 and then calls `cy.visit(path, { failOnStatusCode: false })`; `followLink(name)` clicks a link of main), `sitePage.robots()` and `cypress/e2e/not-found.cy.ts`. Beside the tests below, give the spec two standing tests in the form `cypress/e2e/about.cy.ts` has them: `'declares en-GB and ships no client-side JavaScript or inline styles'`, read from `/404.html` (the server gives the built file a 200 under its own name, and those are the bytes an unknown address gets with its 404); and `'fits a 320px window, with each link at least 24px tall'`, where the layout is 320px wide, nothing scrolls sideways and `linkHeights()` has four heights of 24 or more.
```ts
describe('Page not found', () => {
  it('answers an unknown address with a 404 and a page that says so, with no header item current', () => {
    servedPage.status('/no-such-page').should('eq', 404);
    notFoundActions.visitMissing('/no-such-page');
    sitePage.title().should('eq', 'Page not found · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Page not found']);
    notFoundPage.message().should('eq', 'There is no page at this address: it may have moved, or the link that led here may be wrong.');
    // A renamed or removed nav matches nothing and would pass the check after it, so find it first.
    sitePage.navLinks().should('have.length', 4);
    sitePage.currentNavItems().should('have.length', 0);
  });
  it('an old Work address lands on it, a deep one too, and its links lead back into the site: Home, Products, Side projects, Photos', () => {
    notFoundActions.visitMissing('/work/fixture-public');
    sitePage.h1Texts().should('deep.equal', ['Page not found']);
    notFoundPage.linkNames().should('deep.equal', ['Home', 'Products', 'Side projects', 'Photos']);
    notFoundPage.linkAddresses().should('deep.equal', ['/', '/products', '/side-projects', '/photos']);
    notFoundActions.followLink('Products');
    sitePage.address().should('eq', '/products');
  });
  it('asks search engines to leave it out, as an ordinary page does not', () => {
    notFoundActions.visitMissing('/no-such-page');
    sitePage.robots().should('deep.equal', ['noindex']);
    homeActions.visit();
    sitePage.robots().should('deep.equal', []);
  });
});
```
- [ ] **Step 7: Run them to see them fail.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --spec cypress/e2e/not-found.cy.ts`. Expected: FAIL. The first test fails on the title: until `404.astro` exists the server answers a wrong address with a page of Astro's own.
- [ ] **Step 8: Write the page.** `src/pages/404.astro`: `<BaseLayout title="Page not found" description="There is no page at this address." noindex>`, holding a `div.stack` with the `h1` "Page not found", one `p` with the sentence the first test gives, and a `ul.bare-list[role="list"]` of the four links. Each link is an inline block with `padding-block: 0.25rem`, as the footer's links are, which makes it 24px tall. Add the `noindex` prop to the layout.
- [ ] **Step 9: Run them to see them pass.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --spec cypress/e2e/not-found.cy.ts`. Expected: the build lists 14 pages and writes `dist-fixtures/404.html`. Each pass: 0 failed, 0 pending.
- [ ] **Step 10: Prove that the allowance cannot pass on nothing.** Add `siteActions.expectFailedResponse(404, '/never-asked');` as the first line of the first test, and run the chrome pass of Step 7. Expected: `0 passed, 1 failed`, with `The page misbehaved: the 404 expected from /never-asked never came`, and the other tests skipped after a failed hook. Take the line out again.
- [ ] **Step 11: Run every gate.** Expected: the table under "What passing looks like", with 14 pages.
- [ ] **Step 12: Commit:** `feat: add the 404 page, and let a browser test expect one failed response`

### Task 2: The quality summary's schema, the gate list, the two pure modules and the fixture summary

§4.2, without the page. Everything here is tested with Vitest alone.

**Files:**
- Create: `src/lib/quality-schema.ts`, `src/lib/quality-gates.ts`, `src/lib/quality-state.ts`, `src/lib/quality-draw.ts`, `src/components/QualityReport.astro`, `fixtures/quality/summary.json`, `tests/unit/quality-schema.test.ts`, `tests/unit/quality-gates.test.ts`, `tests/unit/quality-state.test.ts`, `tests/unit/components/quality-report.test.ts`

**Interfaces:**
- Consumes: `renderHtml(Component, props)` of `tests/support/render.ts`, which renders a component and parses it with linkedom.
- Produces:
```ts
// src/lib/quality-schema.ts. It imports nothing: the page's script ships it to the browser.
export type GateStatus = 'passed' | 'failed' | 'missing';
export interface Figure { label: string; value: string }
export interface Gate { id: string; label: string; status: GateStatus; figures: Figure[]; detail: Record<string, unknown> }
export interface QualitySummary {
  schemaVersion: 1;
  build: { number: string; commit: string; commitUrl: string; builtAt: string; ci: string };
  gates: Gate[];
  content: { products: number; caseStudies: number; sideProjects: number; albums: number; photos: number; photosWithAlt: number };
}
/** The summary, rebuilt with only the keys above, or `undefined` for anything that is not one. */
export function parseQualitySummary(value: unknown): QualitySummary | undefined;
// src/lib/quality-gates.ts. The page lists these, and Part C's summary script reports on them.
export interface QualityGate { readonly id: string; readonly label: string; readonly description: string }
export const QUALITY_GATES: readonly QualityGate[];
// src/lib/quality-state.ts
export const SUMMARY_PATH = '/quality/summary.json';
export type QualityState = { kind: 'results'; summary: QualitySummary } | { kind: 'none' } | { kind: 'unreadable' };
/** What asking for the summary came to: the answer's status and body, or `undefined` if no answer came. */
export type SummaryAnswer = { status: number; text: string } | undefined;
export function toQualityState(answer: SummaryAnswer): QualityState;
// src/lib/quality-draw.ts
export function formatBuiltAt(builtAt: string): string; // '2026-12-20 14:03 UTC', the same text in every browser
export function drawQuality(root: HTMLElement, state: QualityState): void; // root is the component's [data-quality]
```
- Also produces `QualityReport.astro`, with `interface Props { repository: string }`. It renders `div[data-quality][data-repository={repository}]`, holding in this order: `p[role="status"][data-quality-status]`, empty; a `<noscript>` with the paragraph `The results are filled in by a script. <a href={SUMMARY_PATH}>Read the raw results</a>.`; `ul.bare-list[role="list"][aria-label="Gates"]` with one `li[data-gate={id}]` a gate, each holding `h2` (the label), `p[data-gate-description]` (the sentence), `p[data-gate-status]` and `p[data-gate-figures]`, the last two empty; and `section[aria-labelledby="quality-content-heading"][data-quality-content][hidden]` with `h2#quality-content-heading` "In this build" and a `dl` of six `div`s, each a `dt` and an empty `dd[data-count={key}]`: Products (`products`), Case studies (`caseStudies`), Side projects (`sideProjects`), Albums (`albums`), Photos (`photos`), Photos with alt text (`photosWithAlt`).
- Its scoped styles keep the room of every place the script fills, so that a result moves nothing (the layout-shift budget is 0.05, and Task 3 tests it): `min-block-size: 3lh` on the status line, which is what its longest sentence takes at 320px; `1lh` on a gate's status and on each `dd`; `2lh` on a gate's figures, because three figures wrap once on a phone. While the section has `hidden` it is `display: block; visibility: hidden`, so that showing it does not push the footer down. The gates are one column. A figure's `span` does not wrap (`white-space: nowrap`, through `:global(span)`).

The gates, in order, and what the fixture summary says of each:

| id | label | description | fixture figures |
| --- | --- | --- | --- |
| `unit` | Unit and component tests | Vitest runs the unit and component tests: the content rules, the photo pipeline and each component on its own. | Tests 707, Failed 0, Skipped 0 |
| `e2e` | Browser tests | Cypress drives a build of made-up content in Chrome, Firefox and WebKit, and at a phone's width. | Tests 448, Failed 0, Pending 6 |
| `visual` | Visual regression | Screenshots of each kind of page, in light and dark and at two sizes, are compared with approved pictures. | Screenshots 44, Different 0 |
| `a11y` | Accessibility | Every page of the real build is checked by axe against WCAG 2.2 AA, and none may fail. | Pages 15, Violations 0 |
| `smoke` | Smoke test | Every page of the real build must load with a title and one main heading, and without an error or a blocked resource. | Pages 15, Errors 0 |
| `links` | Links | Every link on the site is followed, and a broken one fails the run. | Links checked 132, Broken 0 |
| `privacy` | Photo privacy | Every image file in the build is read, and one that still carries camera or location data fails the run. | Files scanned 212, With metadata 0 |
| `lighthouse` | Lighthouse | Lighthouse measures performance, accessibility, best practices and SEO against fixed budgets. | Pages 6, Lowest performance 97, Largest layout shift 0.01 |
| `container` | Container | The image that serves the site is checked for its security headers, caching, compression and redirects, and for running without root. | Checks 21, Failed 0 |
| `placeholders` | Placeholders | The built pages are searched for text that was left for the owner to fill in. | Pages read 15, Placeholders 0 |

- [ ] **Step 1: Write the failing tests of the gate list and the parser.** `tests/unit/quality-gates.test.ts` holds the list to the table: the ten ids in its order, and each description one sentence (a capital first, a full stop last, and in between no `.`, `!` or `?` that a space follows, which lets the `2.2` of WCAG stand). `tests/unit/quality-schema.test.ts`:
```ts
// `valid` is a QualitySummary with one gate, `gate`. withBuild(change), withGate(change) and withContent(change) are `valid` with that part changed.
it('returns a summary it accepts, key for key', () => expect(parseQualitySummary(JSON.parse(JSON.stringify(valid)))).toEqual(valid));
it('accepts a gate id it does not know, a gate with no figures and a run with no gates', () => {
  const gates = [{ ...gate, id: 'a-gate-from-the-future' }, { ...gate, status: 'missing', figures: [], detail: {} }];
  expect([parseQualitySummary({ ...valid, gates })?.gates, parseQualitySummary({ ...valid, gates: [] })?.gates]).toEqual([gates, []]);
});
it('drops keys it does not know, and keeps a gate detail whole', () => {
  const detail = { pages: [{ path: '/', performance: 0.99 }] };
  const noisy = { ...withBuild({ extra: 1 }), extra: 1, gates: [{ ...gate, extra: 1, detail }] };
  expect(parseQualitySummary(noisy)).toEqual({ ...valid, gates: [{ ...gate, detail }] });
});
it.each(['2026-12-20T14:03:00Z', '2026-12-20T14:03Z', '2026-12-20T14:03:00.123Z', '2026-12-20T15:03:59+01:00'])('accepts the build time %s', (builtAt) => {
  expect(parseQualitySummary(withBuild({ builtAt }))?.build.builtAt).toBe(builtAt);
});
it.each([
  ['text', JSON.stringify(valid)], ['a later schema version', { ...valid, schemaVersion: 2 }], ['a schema version as text', { ...valid, schemaVersion: '1' }],
  ['an empty commit', withBuild({ commit: '' })], ['a commitUrl that is a script', withBuild({ commitUrl: 'javascript:alert(1)' })],
  ['a build time in words', withBuild({ builtAt: 'December 20, 2026 14:03 UTC' })], ['a build time with no zone', withBuild({ builtAt: '2026-12-20T14:03:00' })],
  ['a build time with no time', withBuild({ builtAt: '2026-12-20' })], ['a build time in a month that does not exist', withBuild({ builtAt: '2026-13-01T00:00:00Z' })],
  ['a status of its own', withGate({ status: 'skipped' })], ['a figure whose value is a number', withGate({ figures: [{ label: 'Tests', value: 12 }] })],
  ['a detail that is a list', withGate({ detail: [12] })], ['a count below zero', withContent({ photos: -1 })], ['a count that is not whole', withContent({ photos: 1.5 })],
])('refuses %s', (_label, value) => expect(parseQualitySummary(value)).toBeUndefined());
it('accepts the fixture summary with nothing dropped: a passing run of all ten gates in order, each with a figure', () => {
  const fixture: unknown = JSON.parse(readFileSync('fixtures/quality/summary.json', 'utf8'));
  const summary = parseQualitySummary(fixture);
  expect(summary).toEqual(fixture);
  expect(summary?.gates.map(({ id, label, status }) => [id, label, status])).toEqual(QUALITY_GATES.map(({ id, label }) => [id, label, 'passed']));
  expect(summary?.gates.filter(({ figures }) => figures.length === 0)).toEqual([]);
});
```
- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run tests/unit/quality-gates.test.ts tests/unit/quality-schema.test.ts`. Expected: FAIL, because neither module exists.
- [ ] **Step 3: Write the gate list, the parser and the fixture summary.** `QUALITY_GATES` is the first three columns of the table above. `parseQualitySummary` builds a new object and copies into it only what it has checked, with `detail` kept as it came. Every key is required and every string non-empty; `commitUrl` is an `http:` or `https:` address (`URL.canParse`, then the protocol); `builtAt` matches `/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/` and `Date.parse` reads it; `detail` is a plain object; a count is a whole number of 0 or more. `fixtures/quality/summary.json` has `schemaVersion` 1; a `build` with number `"128"`, commit `"0123456789abcdef0123456789abcdef01234567"`, commitUrl `"https://github.com/hotdog-Studio/hotdog-studio/commit/0123456789abcdef0123456789abcdef01234567"`, builtAt `"2026-12-20T14:03:00Z"` and ci `"Jenkins"`; the `content` `{ "products": 2, "caseStudies": 4, "sideProjects": 2, "albums": 2, "photos": 5, "photosWithAlt": 4 }`; and the ten `gates` in order, each with its `id`, its `label`, `"status": "passed"`, the figures of the table's last column as `{ "label", "value" }` pairs of strings, and a `detail` that holds the same numbers as numbers under the labels in camel case (for `unit`, `{ "tests": 707, "failed": 0, "skipped": 0 }`).
- [ ] **Step 4: Run them to see them pass.** Run: `npx prettier --write fixtures/quality/summary.json`, then the command of Step 2. Expected: PASS.
- [ ] **Step 5: Write the failing tests of the state and of the drawing.** `tests/unit/quality-state.test.ts`:
```ts
const text = readFileSync('fixtures/quality/summary.json', 'utf8');

it('a 200 the parser accepts is the results', () => expect(toQualityState({ status: 200, text })).toEqual({ kind: 'results', summary: JSON.parse(text) }));
it('a request that failed is "none"', () => expect(toQualityState(undefined)).toEqual({ kind: 'none' }));
// 404 from a build with no summary, 204 from the container (§4.2). The body is a good summary each time, so the status alone decides.
it.each([204, 404, 500, 304, 206])('a %i is "none", whatever its body', (status) => expect(toQualityState({ status, text })).toEqual({ kind: 'none' }));
it.each([
  ['an empty body', ''], ['a page from a proxy', '<!doctype html><title>Sign in</title>'], ['half a file', text.slice(0, 200)],
  ['JSON that is not a summary', 'null'], ['a later schema version', text.replace('"schemaVersion": 1', '"schemaVersion": 2')],
])('a 200 holding %s is "unreadable"', (_label, body) => expect(toQualityState({ status: 200, text: body })).toEqual({ kind: 'unreadable' }));
```
`tests/unit/components/quality-report.test.ts`:
```ts
// REPOSITORY is 'https://github.com/example/site': not the site's own, so a component that hard-codes one cannot pass. IDS is every gate's id.
// gate(id, change?) is a passed gate labelled `Label of ${id}` with the one figure Checked 3. summary(gates) is a run of them with build number '42',
// commit 'abc1234def5678', commitUrl 'https://github.com/example/site/commit/abc1234def5678', builtAt '2026-12-20T15:03:59+01:00', ci 'Jenkins'
// and the counts 3, 1, 4, 2, 30 and 28. report(state?) renders the component with REPOSITORY, draws the state into it if one is given, and returns
// its [data-quality]. texts(root, selector) and attributes(root, selector, name) read every match, with white space collapsed.
const LINE = '[data-quality-status]';
const drawn = (gates: Gate[]) => report({ kind: 'results', summary: summary(gates) });
const hidden = (root: Element) => root.querySelector('[data-quality-content]')?.hasAttribute('hidden');

it('as served: every gate has its name, its sentence and empty places for its result, and the counts are out of sight', async () => {
  const root = await report();
  expect([attributes(root, '[data-gate]', 'data-gate'), texts(root, '[data-gate] > h2')]).toEqual([IDS, QUALITY_GATES.map(({ label }) => label)]);
  expect(texts(root, '[data-gate] > [data-gate-description]')).toEqual(QUALITY_GATES.map(({ description }) => description));
  expect([texts(root, '[data-gate-status]'), texts(root, '[data-gate-figures]')]).toEqual([IDS.map(() => ''), IDS.map(() => '')]);
  expect([attributes(root, LINE, 'role'), texts(root, LINE), hidden(root)]).toEqual([['status'], [''], true]);
  expect(texts(root, '[data-quality-content] dt')).toEqual(['Products', 'Case studies', 'Side projects', 'Albums', 'Photos', 'Photos with alt text']);
  expect(attributes(root, 'noscript a', 'href')).toEqual(['/quality/summary.json']);
});
it('results: names the build, with the commit as a link and the time in UTC, and shows the six counts', async () => {
  const root = await drawn([gate('unit')]);
  expect(texts(root, LINE)).toEqual(['Build 42, commit abc1234, built 2026-12-20 14:03 UTC by Jenkins.']);
  expect([texts(root, `${LINE} a`), attributes(root, `${LINE} a`, 'href')]).toEqual([['abc1234'], ['https://github.com/example/site/commit/abc1234def5678']]);
  expect(attributes(root, `${LINE} time`, 'datetime')).toEqual(['2026-12-20T15:03:59+01:00']);
  expect([hidden(root), texts(root, '[data-quality-content] dd')]).toEqual([false, ['3', '1', '4', '2', '30', '28']]);
});
it('results: gives a gate its status as a word and its figures as they come, and "Not run" to a listed gate the summary lacks', async () => {
  const figures = [{ label: 'Tests', value: '707' }, { label: 'Failed', value: '0' }];
  const root = await drawn([gate('unit', { figures }), gate('e2e', { status: 'failed' }), gate('visual', { status: 'missing', figures: [] })]);
  expect(texts(root, '[data-gate-status]')).toEqual(['Passed', 'Failed', ...IDS.slice(2).map(() => 'Not run')]);
  expect(texts(root, '[data-gate="unit"] [data-gate-figures]')).toEqual(['Tests 707, Failed 0']);
  expect(texts(root, '[data-gate="unit"] [data-gate-figures] > span')).toEqual(['Tests 707', 'Failed 0']);
  expect([texts(root, '[data-gate="visual"] [data-gate-figures]'), texts(root, '[data-gate="a11y"] [data-gate-figures]')]).toEqual([[''], ['']]);
});
it('results: a gate the page does not list follows the others under its own label, with no sentence', async () => {
  const root = await drawn([gate('later-one'), gate('unit'), gate('later-two', { status: 'failed' })]);
  expect(attributes(root, '[data-gate]', 'data-gate')).toEqual([...IDS, 'later-one', 'later-two']);
  expect(texts(root, '[data-gate="later-two"] > *')).toEqual(['Label of later-two', 'Failed', 'Checked 3']);
  // The gate it was copied from keeps its own sentence.
  expect(root.querySelectorAll('[data-gate-description]')).toHaveLength(IDS.length);
});
it('results: puts text in as text, never as markup', async () => {
  const markup = '<img src="x" onerror="alert(1)">';
  const root = await drawn([gate('unit', { figures: [{ label: markup, value: markup }] }), gate('later', { label: markup })]);
  expect([root.querySelector('img'), texts(root, '[data-gate="later"] > h2')]).toEqual([null, [markup]]);
  expect(texts(root, '[data-gate="unit"] [data-gate-figures]')).toEqual([`${markup} ${markup}`]);
});
it.each([
  ['none', 'No pipeline results were published with this build. View the repository', 'View the repository', REPOSITORY],
  ['unreadable', 'The pipeline results published with this build could not be read. Open the raw file', 'Open the raw file', '/quality/summary.json'],
] as const)('%s: says so, links onward and leaves the gates as served', async (kind, sentence, name, href) => {
  const root = await report({ kind });
  expect([texts(root, LINE), texts(root, `${LINE} a`), attributes(root, `${LINE} a`, 'href')]).toEqual([[sentence], [name], [href]]);
  expect([texts(root, '[data-gate-status]'), hidden(root)]).toEqual([IDS.map(() => ''), true]);
});
it.each([
  ['2026-12-20T15:03:59+01:00', '2026-12-20 14:03 UTC'], ['2026-12-31T23:30:00-02:00', '2027-01-01 01:30 UTC'], ['2026-12-20T14:03Z', '2026-12-20 14:03 UTC'],
])('formatBuiltAt writes %s as %s', (builtAt, text) => expect(formatBuiltAt(builtAt)).toBe(text));
```
- [ ] **Step 6: Run them to see them fail.** Run: `npx vitest run tests/unit/quality-state.test.ts tests/unit/components/quality-report.test.ts`. Expected: FAIL, because the modules and the component do not exist.
- [ ] **Step 7: Write `quality-state.ts`, `QualityReport.astro` and `quality-draw.ts`.** `formatBuiltAt` takes the date and the hour and minute from `new Date(builtAt).toISOString()`. `drawQuality` touches only what it finds under `root`, creates elements with `root.ownerDocument`, sets text through `textContent` or text nodes, and never sets `style`. It replaces the status line whole: for `results` the sentence of the test, with the commit's first seven characters as the link's text and `formatBuiltAt(builtAt)` inside `<time datetime={builtAt}>`; for `none` its sentence, a space and a link to `root.dataset.repository`; for `unreadable` its sentence, a space and a link to `SUMMARY_PATH`. Only for `results` does it fill the gates and the counts and take `hidden` off the section. A gate's figures are one `span` reading `{label} {value}` a figure, with the text `, ` between two. A gate the page does not list is added after the last item as a copy of that item, which keeps the scope its styles need, without its `[data-gate-description]`.
- [ ] **Step 8: Run them to see them pass, then every gate.** Run the command of Step 6, then every gate. Expected: PASS, then the table under "What passing looks like", with 14 pages.
- [ ] **Step 9: Commit:** `feat: add the quality summary's schema, the gate list and the modules that read and draw it`

### Task 3: The `/quality` page, its script, the build hook and its browser tests

**Files:**
- Create: `src/pages/quality.astro`, `src/scripts/quality.ts`, `scripts/quality/fixture-summary.ts`, `tests/unit/quality-script.test.ts`, `tests/unit/astro-config.test.ts`, `cypress/pages/quality.ts`, `cypress/actions/quality.ts`, `cypress/e2e/quality.cy.ts`
- Modify: `src/lib/site-config-schema.ts`, `src/site.config.ts`, `fixtures/site.config.ts`, `astro.config.ts`, `cypress/actions/site.ts`, `tests/unit/site-config-schema.test.ts`, `tests/unit/components/hero.test.ts`; `src/components/QualityReport.astro` only if Step 7 shows that something moves

**Interfaces:**
- Consumes: everything Task 2 produces; `siteActions.expectFailedResponse(status, path)` of Task 1; `sitePage.footerLink(name)`, `sitePage.region(name)`, `sitePage.footer()`, `sitePage.styledInline()` and `servedPage.html(path)`, which exist.
- Produces: the site config's `repository`, a web link, which both configs give as `https://github.com/hotdog-Studio/hotdog-studio`; `fixtureSummary(): AstroIntegration` of `scripts/quality/fixture-summary.ts`, an integration named `'fixture-quality-summary'`; and `integrations(mode: '' | 'fixtures'): Promise<string[]>` in `tests/unit/astro-config.test.ts`, the names of the integrations of a real build (`''`) or of a fixture build, which Task 5 uses too.

- [ ] **Step 1: Write the failing unit tests.** In `tests/unit/site-config-schema.test.ts`, give the `valid` object `repository: 'https://github.com/example/site'` (and the config object in `tests/unit/components/hero.test.ts`, which is typed `SiteConfig`), and add the test `'requires the repository, as a web link'`: without it, or with `git@github.com:example/site.git`, `defineSiteConfig` throws an error that names `repository`. `tests/unit/quality-script.test.ts` reads the four files the page's script ships to the browser, `src/scripts/quality.ts`, `src/lib/quality-draw.ts`, `src/lib/quality-state.ts` and `src/lib/quality-schema.ts`, and expects every `from '…'` in them to name `quality-draw`, `quality-state` or `quality-schema` by a relative path: a library there, Zod above all, would spend the page's whole script budget (15 KB compressed, spec §8.7). `tests/unit/astro-config.test.ts`:
```ts
// The config reads SITE_MODE as it loads, so each call loads it afresh. An empty SITE_MODE is the real build.
async function integrations(mode: '' | 'fixtures'): Promise<string[]> {
  vi.resetModules();
  vi.stubEnv('SITE_MODE', mode);
  const { default: config } = await import('../../astro.config');
  return (config.integrations ?? []).flat().map((integration) => (integration ? integration.name : ''));
}
afterEach(() => {
  vi.unstubAllEnvs();
});

it('a fixture build copies the made-up summary in, and a real build ships none', async () => {
  expect(await integrations('fixtures')).toContain('fixture-quality-summary');
  expect(await integrations('')).not.toContain('fixture-quality-summary');
});
```
- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run tests/unit/site-config-schema.test.ts tests/unit/quality-script.test.ts tests/unit/astro-config.test.ts`. Expected: FAIL. The config test fails on `repository`, the second on a file that does not exist, the third on the missing integration.
- [ ] **Step 3: Write the config key, the hook, the script and the page.**
  - `repository: z.httpUrl({ error: WEB_URL_ERROR })` after `links` in the schema, and the address in both site configs. `scripts/quality/fixture-summary.ts`: its `astro:build:done` hook copies `fixtures/quality/summary.json` to `quality/summary.json` under the build's `dir`. In `astro.config.ts`: `integrations: mode === 'fixtures' ? [fixtureSummary()] : [],`
  - `src/scripts/quality.ts` only joins the two modules: it finds `[data-quality]`, fetches `SUMMARY_PATH`, turns the response into `{ status, text }` and a rejected fetch into `undefined`, and calls `drawQuality(root, toQualityState(answer))`.
  - `src/pages/quality.astro`: `<BaseLayout title="Quality" description="The results of the pipeline run that shipped this version of the site, gate by gate.">`, holding a `div.stack` with the `h1` "Quality", a `p.intro` reading `Every version of this site goes through the same pipeline before it ships. These are the results of the run that shipped this exact version, with what each gate checks.`, and `<QualityReport repository={site.repository} />`. After the layout: `<script>import '../scripts/quality';</script>`, the way `Lightbox.astro` includes its script, which Astro ships as a module in a file of its own.
- [ ] **Step 4: Run the unit tests to see them pass.** Run the command of Step 2 with `tests/unit/components/hero.test.ts` added. Expected: PASS.
- [ ] **Step 5: Write the browser tests.** Add `siteActions.followFooterLink(name)`. Write `cypress/actions/quality.ts`: `visit()`; `visitWithSummary(statusCode, body?)`, which stubs the answer to `/quality/summary.json` with `cy.intercept` and, for a status of 400 or more, expects the failure first; `visitWithSummaryUnreachable()`, which stubs it with `{ forceNetworkError: true }`; `visitWithSummaryHeld(answer)`, whose intercept handler returns a promise that the module keeps the `resolve` of, and then replies `{ statusCode: 204 }` for `'nothing'`, or not at all for `'fixture'`, so that the request goes on to the server; and `letSummaryThrough()`, which calls that `resolve` inside `cy.then()`. Write `cypress/pages/quality.ts`: `statusText()` (the line is found by its `data-quality-status` attribute, and reads `''` while it is empty), `statusLink(name)`, `gateNames()`, `gateStatuses()` (`''` where no result is drawn), `gateFigures()` (each gate's figures as one line of text), `counts()` (the `dd` texts of the region "In this build"), `tops()` (where each gate starts and where the footer starts, down the page: the box's `y` plus the window's `scrollY`), and `servedGateSentences()` and `servedNoscriptLinks()`, read from `servedPage.html('/quality')`, the HTML before any script, whose parser reads `<noscript>` as elements. Then `cypress/e2e/quality.cy.ts`:
```ts
const GATE_NAMES = ['Unit and component tests', 'Browser tests', 'Visual regression', 'Accessibility', 'Smoke test', 'Links', 'Photo privacy', 'Lighthouse', 'Container', 'Placeholders'];
const NO_RESULTS = GATE_NAMES.map(() => '');
const REPOSITORY = 'https://github.com/hotdog-Studio/hotdog-studio';
const NONE = 'No pipeline results were published with this build. View the repository';
const UNREADABLE = 'The pipeline results published with this build could not be read. Open the raw file';
const BUILD = 'Build 128, commit 0123456, built 2026-12-20 14:03 UTC by Jenkins.';
// How far the one that moved furthest moved, in pixels. A missing one makes it NaN, which fails.
const furthestMove = (before: number[], after: number[]): number => Math.max(...before.map((top, index) => Math.abs(top - (after[index] ?? Number.NaN))));

describe('Quality', () => {
  it("the footer's link opens it", () => {
    homeActions.visit();
    siteActions.followFooterLink('Built with Astro, tested with Cypress');
    sitePage.address().should('eq', '/quality');
    sitePage.title().should('eq', 'Quality · Thomas Southcott');
    sitePage.h1Texts().should('deep.equal', ['Quality']);
  });
  it('explains all ten gates in the HTML it serves, with one script, a module in a file of its own, and no inline styles', () => {
    qualityPage.servedGateSentences().should((sentences) => {
      expect(sentences.filter((sentence) => sentence.length > 30)).to.have.length(10);
    });
    qualityPage.servedNoscriptLinks().should('deep.equal', ['/quality/summary.json']);
    servedPage.lang('/quality').should('eq', 'en-GB');
    servedPage.moduleScripts('/quality').should('have.length', 1);
    servedPage.scripts('/quality').should('have.length', 1);
    servedPage.styleAttributes('/quality').should('have.length', 0);
    servedPage.styleElements('/quality').should('have.length', 0);
  });
  it("draws the fixture's run: the build, a word and figures for every gate, and the counts", () => {
    qualityActions.visit();
    qualityPage.statusText().should('eq', BUILD);
    qualityPage.statusLink('0123456').should('have.attr', 'href', `${REPOSITORY}/commit/0123456789abcdef0123456789abcdef01234567`);
    qualityPage.gateNames().should('deep.equal', GATE_NAMES);
    qualityPage.gateStatuses().should('deep.equal', GATE_NAMES.map(() => 'Passed'));
    qualityPage.gateFigures().should((figures) => {
      expect([figures.length, figures[0], figures[7]]).to.deep.equal([10, 'Tests 707, Failed 0, Skipped 0', 'Pages 6, Lowest performance 97, Largest layout shift 0.01']);
    });
    qualityPage.counts().should('deep.equal', ['2', '4', '2', '2', '5', '4']);
    // What the script wrote went in without a style attribute, which the content policy would block.
    sitePage.styledInline().should('have.length', 0);
  });
  it('a build with no summary says so, links to the repository and still names the gates', () => {
    qualityActions.visitWithSummary(404);
    qualityPage.statusText().should('eq', NONE);
    qualityPage.statusLink('View the repository').should('have.attr', 'href', REPOSITORY);
    qualityPage.gateNames().should('deep.equal', GATE_NAMES);
    qualityPage.gateStatuses().should('deep.equal', NO_RESULTS);
  });
  it('reads the 204 the container will answer as no summary', () => {
    qualityActions.visitWithSummary(204);
    qualityPage.statusText().should('eq', NONE);
  });
  it('reads a request that fails as no summary', () => {
    qualityActions.visitWithSummaryUnreachable();
    qualityPage.statusText().should('eq', NONE);
  });
  for (const [what, body] of [
    ['a page of HTML', '<!doctype html><title>Sign in</title>'], ['an empty body', ''],
    ['half a file', '{"schemaVersion":1,"build":{"number":"128"'], ['a summary of a later version', '{"schemaVersion":2,"gates":[]}'],
  ] as const) {
    it(`a 200 that is ${what} says the results could not be read`, () => {
      qualityActions.visitWithSummary(200, body);
      qualityPage.statusText().should('eq', UNREADABLE);
      qualityPage.statusLink('Open the raw file').should('have.attr', 'href', '/quality/summary.json');
      qualityPage.gateStatuses().should('deep.equal', NO_RESULTS);
    });
  }
  // The layout-shift budget is 0.05 (§4.2). Under a pixel, because a line of text is a fraction taller than the room kept for it.
  // A width of 0 is the pass's own.
  for (const [answer, line, width] of [['fixture', BUILD, 0], ['nothing', NONE, 0], ['fixture', BUILD, 320]] as const) {
    it(`nothing moves when the answer comes: ${answer}${width === 0 ? '' : `, at ${width}px`}`, () => {
      if (width !== 0) siteActions.resizeTo(width, 640);
      qualityActions.visitWithSummaryHeld(answer);
      qualityPage.statusText().should('eq', '');
      qualityPage.tops().then((before) => {
        expect(before).to.have.length(11);
        qualityActions.letSummaryThrough();
        qualityPage.statusText().should('eq', line);
        qualityPage.tops().should((after) => {
          expect(furthestMove(before, after)).to.be.below(1);
        });
      });
      if (width !== 0) {
        sitePage.layoutWidth().should('eq', width);
        sitePage.scrollWidth().should('be.at.most', width);
      }
    });
  }
});
```
- [ ] **Step 6: Run them to see them fail.** Run: `npm run test:e2e -- --pass chrome --spec cypress/e2e/quality.cy.ts`, against the build that Task 2 left. Expected: FAIL, every test: `/quality` answers 404.
- [ ] **Step 7: Build, and run them to see them pass.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --spec cypress/e2e/quality.cy.ts`. Expected: the build lists 15 pages and writes `dist-fixtures/quality/summary.json`. Each pass: 0 failed, 0 pending. If a "nothing moves" test fails, the room kept in `QualityReport.astro` is too small for that width: raise it there, and change no test.
- [ ] **Step 8: See that a real build ships no summary.** Run: `PHOTOS_DIR=fixtures/photos npm run build`, then `ls dist/quality`. Expected: the build exits 0, and the folder holds `index.html` and nothing else. The gates of the next step build the fixtures again, which must be the last build.
- [ ] **Step 9: Run every gate.** Expected: the table under "What passing looks like", with 15 pages.
- [ ] **Step 10: Commit:** `feat: add the quality page, which draws the summary of the run that shipped the build`

### Task 4: The head: canonical link, social tags and pictures, and the home page's title

§4.3, without the sitemap and the JSON-LD.

**Files:**
- Create: `src/lib/seo.ts`, `src/lib/social-image.ts`, `scripts/brand/social-image.ts`, `public/og-default.png`, `tests/unit/seo.test.ts`, `tests/unit/layout.test.ts`, `tests/unit/social-image.test.ts`, `cypress/e2e/seo.cy.ts`
- Modify: `src/layouts/BaseLayout.astro`, `src/pages/products/[slug].astro`, `src/pages/side-projects/[slug].astro`, `src/pages/photos/[album].astro`, `scripts/brand/make-icons.ts`, `tests/support/render.ts`, `cypress/pages/served.ts`, `cypress/e2e/layout.cy.ts`, `fixtures/content/case-studies/fixture-public.md`

**Interfaces:**
- Consumes: the layout's `noindex` prop (Task 1); `leadScreenshot(screenshots)` of `src/lib/products.ts`, whose result has `src` and `alt`; `coverPhoto(album)` and `largestWebp(photo)` of `src/lib/photos.ts`; `TOUCH_ICON_GROUND` of `scripts/brand/touch-icon.ts`; `fakeShot(name, width, height)` and `queryOf(address)` of `tests/support/product-shots.ts`; `metadataChunks(png)` of `tests/support/png-chunks.ts`; `servedPage.html(path)` and `servedPage.contentType(path)`.
- Produces:
```ts
// src/lib/seo.ts. Pure.
/** A picture for a link preview. `src` is a whole address, or a path from this site's root. */
export interface SocialImage { src: string; alt: string }
export function defaultSocialImage(name: string): SocialImage; // '/og-default.png', with the alt text `The hotdog.studio icon above the name ${name}`
export function pageTitle(site: Pick<SiteConfig, 'name' | 'jobTitle'>, title?: string): string; // `Page · Name`, and `Name · Job title` with no title
export function canonicalUrl(site: string, pathname: string): string; // the site, then the path without a trailing slash; the home page keeps its own
export function absoluteUrl(site: string, address: string): string; // a path on this site as a whole address; a whole address as it is
// src/lib/social-image.ts. A content image as a PNG at most 1200 pixels wide, never enlarged: getImage({ src: image, format: 'png', width: Math.min(1200, image.width) }).
export async function socialImage(image: ImageMetadata, alt: string): Promise<SocialImage>;
// src/layouts/BaseLayout.astro: new props
image?: SocialImage | undefined; // without one, defaultSocialImage(site.name)
type?: 'website' | 'article'; // 'website' by default
// scripts/brand/social-image.ts
export const SOCIAL_IMAGE_INK = '#ededed'; // --color-text of the dark scheme
export async function renderSocialImage(svg: Buffer, name: string): Promise<Buffer>; // a 1200 by 630 PNG
// tests/support/render.ts. Renders a whole page, such as the layout, as the page at `path`, with `body` in its slot.
export async function renderPage(Component: AstroComponentFactory, options?: { props?: Record<string, unknown>; path?: string; body?: string }): Promise<Document>;
// cypress/pages/served.ts
export function metas(path: string, key: string): Cypress.Chainable<string[]>; // the content of every meta whose property or name is `key`
export function canonicals(path: string): Cypress.Chainable<string[]>; // the href of every canonical link
export function pngWidth(path: string): Cypress.Chainable<number>; // bytes 16 to 19 of the file, read with cy.request({ url, encoding: 'binary' })
```
- `renderPage` passes `slots: { default: body }` and `request: new Request(new URL(path, 'https://unit.test'))` to the container's `renderToString`, and parses the result with `parseHTML(html).document`. The address is not the site's own, so a tag that echoes the request cannot pass for the canonical.

- [ ] **Step 1: Write the failing tests of the pure module and of the layout.** `tests/unit/seo.test.ts` gives the pure functions their ordinary tests (a path with and without a trailing slash, a site address with and without one, a whole address left alone), and this one:
```ts
it('socialImage asks for a PNG 1200 pixels wide of a wider picture, keeps the alt text, and never enlarges a narrower one', async () => {
  const [wide, tall] = [await socialImage(fakeShot('wide', 1600, 1000), 'The dashboard.'), await socialImage(fakeShot('tall', 780, 1688), 'A phone.')];
  expect([wide.alt, queryOf(wide.src).get('f'), queryOf(wide.src).get('w'), queryOf(tall.src).get('w')]).toEqual(['The dashboard.', 'png', '1200', '780']);
});
```
`tests/unit/layout.test.ts` (`site` is the default export of `src/site.config.ts`, which is what `@site-config` means in a unit test). The layout never had tests, so give it the ordinary ones too: its title, its one description, `lang`, and the one `main#main` with `tabindex="-1"` that holds the slot.
```ts
const SITE = 'https://hotdog.studio';
const DESCRIPTION = 'What the page is about, in a sentence.';
// A page called About at /about, unless a test says otherwise.
const page = (props: Record<string, unknown> = {}, path = '/about') =>
  renderPage(BaseLayout, { props: { title: 'About', description: DESCRIPTION, ...props }, path, body: '<p id="slotted">The page.</p>' });
// og(doc, key) is the content of every meta whose property is `og:${key}`, named(doc, name) of every meta with that name,
// and canonicals(doc) is the href of every canonical link.

it('titles the home page with the name and the job title, in the tab and in a preview', async () => {
  const doc = await renderPage(BaseLayout, { props: { description: DESCRIPTION }, path: '/' });
  expect([doc.querySelector('title')?.textContent, og(doc, 'title')]).toEqual([`${site.name} · ${site.jobTitle}`, [`${site.name} · ${site.jobTitle}`]]);
});
it.each([['/about', `${SITE}/about`], ['/about/', `${SITE}/about`], ['/', `${SITE}/`]])('gives the page at %s the address %s, as its canonical link and as og:url', async (path, address) => {
  const doc = await page({}, path);
  expect([canonicals(doc), og(doc, 'url')]).toEqual([[address], [address]]);
});
it("carries each social tag once, with the site's own picture when the page names none", async () => {
  const doc = await page();
  expect(['title', 'description', 'site_name', 'locale', 'type'].map((key) => og(doc, key))).toEqual([[`About · ${site.name}`], [DESCRIPTION], [site.name], ['en_GB'], ['website']]);
  expect([og(doc, 'image'), og(doc, 'image:alt')]).toEqual([[`${SITE}/og-default.png`], [`The hotdog.studio icon above the name ${site.name}`]]);
  expect(named(doc, 'twitter:card')).toEqual(['summary_large_image']);
});
it("shows the page's picture with a whole address and its alt text, and calls the page an article when it is told to", async () => {
  const doc = await page({ type: 'article', image: { src: '/_astro/shot.abc123.png', alt: 'The dashboard.' } });
  expect([og(doc, 'type'), og(doc, 'image'), og(doc, 'image:alt')]).toEqual([['article'], [`${SITE}/_astro/shot.abc123.png`], ['The dashboard.']]);
});
it('asks search engines to leave a page out only when told to, and gives such a page no address of its own', async () => {
  const [kept, left] = [await page(), await page({ noindex: true }, '/404')];
  expect([named(kept, 'robots'), named(left, 'robots'), canonicals(left), og(left, 'url')]).toEqual([[], ['noindex'], [], []]);
  // The rest of its preview stays.
  expect([og(left, 'title'), og(left, 'image')]).toEqual([[`About · ${site.name}`], [`${SITE}/og-default.png`]]);
});
```
- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run tests/unit/seo.test.ts tests/unit/layout.test.ts`. Expected: FAIL, because `src/lib/seo.ts` and `renderPage` do not exist.
- [ ] **Step 3: Write `seo.ts`, `social-image.ts`, `renderPage` and the layout's head.** The layout's title becomes `pageTitle(site, title)`. After the description it writes, in this order: the robots tag when `noindex`, and otherwise `<link rel="canonical">` with `canonicalUrl(import.meta.env.SITE, Astro.url.pathname)`; then `meta` tags with `property` `og:title` (the document's title), `og:description`, `og:url` (the canonical address, and left out when `noindex`), `og:site_name` (`site.name`), `og:locale` (`en_GB`), `og:type`, `og:image` (`absoluteUrl` of the picture's `src`) and `og:image:alt`; then `<meta name="twitter:card" content="summary_large_image" />`.
- [ ] **Step 4: Run them to see them pass.** Run the command of Step 2. Expected: PASS.
- [ ] **Step 5: Write the failing test of the default picture,** `tests/unit/social-image.test.ts`, as `tests/unit/site-icons.test.ts` tests the touch icon. `public/og-default.png` is 1200 by 630, opaque, with no metadata chunks (`metadataChunks`), and its four corners are `TOUCH_ICON_GROUND`. Every square of the icon inside it is whole and in the drawing's own colours: 14 pixels to a unit, 20 units square, from the corner at (460, 110). Below row 400 it has more than 2000 pixels of exactly `SOCIAL_IMAGE_INK`: the name, in whatever sans-serif the machine has, so no test compares its letters. Above row 400 it equals, byte for byte, what `renderSocialImage(svg, 'Thomas Southcott')` draws today, so that whoever edits the SVG and forgets `npm run icons` fails. And `renderSocialImage(svg, 'Fish & <Chips>')` still gives a picture 1200 pixels wide. Run: `npx vitest run tests/unit/social-image.test.ts`. Expected: FAIL, because the script and the file do not exist.
- [ ] **Step 6: Draw the default picture.** `renderSocialImage` composes one SVG, 1200 by 630, and renders it with sharp (`flatten` on the ground, then `png()`): a rectangle of `TOUCH_ICON_GROUND` over all of it; the icon's own drawing (what is between the outer `<svg …>` and `</svg>` of `public/favicon.svg`) inside `<svg x="460" y="110" width="280" height="280" viewBox="-1 -1 20 20" shape-rendering="crispEdges">`; and a `<text x="600" y="500" text-anchor="middle" font-family="Segoe UI, Helvetica Neue, Arial, DejaVu Sans, sans-serif" font-size="84" font-weight="700">` filled with `SOCIAL_IMAGE_INK`, holding the name with `&`, `<` and `>` escaped. `scripts/brand/make-icons.ts` also writes `public/og-default.png`, from `renderSocialImage(svg, site.name)` with `site` imported from `src/site.config.ts`, and logs it as it logs the touch icon. Run: `npm run icons`, then `git status --short`, then `npx vitest run tests/unit/social-image.test.ts tests/unit/site-icons.test.ts`. Expected: the script logs both files; the status shows `public/og-default.png` as new and `public/apple-touch-icon.png` as unchanged; both test files PASS. Open the picture and look at it: the icon above the name, on a dark ground.
- [ ] **Step 7: Write the browser tests.** Add `metas`, `canonicals` and `pngWidth` to `cypress/pages/served.ts`. In `cypress/e2e/layout.cy.ts`, the test `'the home page is titled with the site name'` becomes `'the home page is titled with the name and the job title'` and expects `'Thomas Southcott · Fixture QA Engineer'`. In `fixtures/content/case-studies/fixture-public.md`, add `cover: ../products/fixture-app/wide.png` after `order: 1`. Write `cypress/e2e/seo.cy.ts`:
```ts
const SITE = 'https://hotdog.studio';
// Every page of the fixture build but the 404 page. A page added to the site is added here.
const PAGES = [
  '/', '/about', '/photos', '/photos/album-newer', '/photos/album-older', '/products', '/products/fixture-app', '/products/fixture-private',
  '/quality', '/side-projects', '/side-projects/fixture-live', '/side-projects/fixture-private', '/side-projects/fixture-public', '/side-projects/fixture-sanitized',
];
// The path of an address on the site, which is where the test server has the same file.
const pathOf = (address: string): string => new URL(address).pathname;

describe('Search engines and link previews', () => {
  it('every page but the 404 page names its own address, with no trailing slash, as canonical and as og:url, and only a case study is an article', () => {
    for (const path of PAGES) {
      servedPage.canonicals(path).should('deep.equal', [`${SITE}${path}`]);
      servedPage.metas(path, 'og:url').should('deep.equal', [`${SITE}${path}`]);
      servedPage.metas(path, 'og:type').should('deep.equal', [path.startsWith('/side-projects/') ? 'article' : 'website']);
    }
    servedPage.canonicals('/404.html').should('deep.equal', []);
    servedPage.metas('/404.html', 'og:url').should('deep.equal', []);
  });
  it("a page with no picture of its own previews with the site's, which the server has, 1200 pixels wide", () => {
    for (const path of ['/', '/about', '/photos', '/products', '/quality', '/side-projects', '/side-projects/fixture-live']) {
      servedPage.metas(path, 'og:image').should('deep.equal', [`${SITE}/og-default.png`]);
    }
    servedPage.metas('/', 'og:title').should('deep.equal', ['Thomas Southcott · Fixture QA Engineer']);
    servedPage.contentType('/og-default.png').should('eq', 'image/png');
    servedPage.pngWidth('/og-default.png').should('eq', 1200);
  });
  // A page with a picture of its own: its alt text, the picture's path on the site, what the server calls it, and a PNG's width.
  // The wide lead is 1600 pixels across as it was taken and the tall one 780. The older album's cover is its second photo.
  for (const [path, alt, address, type, width] of [
    ['/products/fixture-app', 'Fixture: the wide lead screenshot', /^\/_astro\/wide\.[\w-]+\.png$/, 'image/png', 1200],
    ['/products/fixture-private', 'Fixture: a tall screenshot that is the only one', /^\/_astro\/tall-only\.[\w-]+\.png$/, 'image/png', 780],
    ['/side-projects/fixture-public', 'Fixture public study', /^\/_astro\/wide\.[\w-]+\.png$/, 'image/png', 1200],
    ['/photos/album-older', 'Fixture: older photo two', /^\/photos\/album-older\/[0-9a-f]{10}-\d+\.webp$/, 'image/webp', undefined],
  ] as const) {
    it(`${path} previews with a picture of its own: a PNG no wider than 1200 pixels and never enlarged, or an album cover's largest WebP`, () => {
      servedPage.metas(path, 'og:image:alt').should('deep.equal', [alt]);
      servedPage.metas(path, 'og:image').then(([image = '', ...more]) => {
        expect([more.length, image.startsWith(`${SITE}/`), address.test(pathOf(image))]).to.deep.equal([0, true, true]);
        servedPage.contentType(pathOf(image)).should('eq', type);
        if (width !== undefined) servedPage.pngWidth(pathOf(image)).should('eq', width);
      });
    });
  }
});
```
- [ ] **Step 8: Run them to see them fail.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --spec cypress/e2e/seo.cy.ts`. Expected: FAIL in the first test (a case study is not an article yet) and in the four tests of a page with a picture of its own: no page passes one yet.
- [ ] **Step 9: Give the three kinds of page their picture.** `src/pages/products/[slug].astro`: `image={await socialImage(lead.src, lead.alt)}`, where `lead` is `leadScreenshot(data.screenshots)`. `src/pages/side-projects/[slug].astro`: `type="article"`, and `image` is `await socialImage(data.cover, data.title)` when the study has a cover and `undefined` when it has none. `src/pages/photos/[album].astro`: `image={{ src: largestWebp(cover), alt: cover.alt }}`, where `cover` is `coverPhoto(album)`.
- [ ] **Step 10: Run every gate.** Expected: the table under "What passing looks like".
- [ ] **Step 11: Commit:** `feat: give every page a canonical link, social tags and a picture for link previews`

### Task 5: The sitemap, `robots.txt`, JSON-LD and the rule about inline scripts

The rest of §4.3.

**Files:**
- Create: `public/robots.txt`, `tests/unit/robots.test.ts`
- Modify: `package.json`, `package-lock.json`, `astro.config.ts`, `src/lib/seo.ts`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `cypress/pages/served.ts`, `cypress/e2e/seo.cy.ts`, `tests/unit/seo.test.ts`, `tests/unit/layout.test.ts`, `tests/unit/astro-config.test.ts`

**Interfaces:**
- Consumes: `canonicalUrl(site, pathname)` and the layout of Task 4; `integrations(mode)` in `tests/unit/astro-config.test.ts` and `fixtureSummary()` of Task 3; `page(props, path)` in `tests/unit/layout.test.ts`; `PAGES` and `SITE` in `cypress/e2e/seo.cy.ts`.
- Produces: in `src/lib/seo.ts`, `personJsonLd(site: Pick<SiteConfig, 'name' | 'jobTitle' | 'links'>, url: string): Record<string, unknown>`, which is schema.org's Person (`@context`, `@type`, `name`, `url`, `jobTitle`, and `sameAs` for GitHub, LinkedIn and Reel Raffle, in that order), and `jsonLdText(value: unknown): string`, which is JSON with every `<` written as `\u003c`, so that no value can close the element; the layout's prop `jsonLd?: Record<string, unknown> | undefined`, written after the Twitter tag as `<script type="application/ld+json" set:html={jsonLdText(jsonLd)} />`; and in `cypress/pages/served.ts`, `dataBlocks(path)`, the text of each JSON-LD block, and `sitemapAddresses(path)`, the text of each `<loc>` of an XML file, read with `DOMParser` as `'application/xml'`. `scripts()` and `inlineScripts()` there now leave out `script[type="application/ld+json"]`, which is data.

- [ ] **Step 1: Install the sitemap integration.** Run: `npm install --save-exact @astrojs/sitemap@3.7.8`, then `git status --short` and `npm ls @astrojs/sitemap`. Expected: only `package.json` and `package-lock.json` changed. `package.json` has `"@astrojs/sitemap": "3.7.8"` in `dependencies`, beside `astro`. The lockfile gains `@astrojs/sitemap`, `sitemap` and `@types/sax`. If anything else changed, stop and report it.
- [ ] **Step 2: Write the failing unit tests,** each in the file its comment names:
```ts
// tests/unit/robots.test.ts. The file is static, so nothing else ties its one address to the site's.
it("robots.txt allows everything and names the sitemap at the site's own address", () => {
  expect(import.meta.env.SITE).toBe('https://hotdog.studio');
  expect(readFileSync('public/robots.txt', 'utf8').trimEnd().split(/\r?\n/)).toEqual(['User-agent: *', 'Allow: /', '', `Sitemap: ${import.meta.env.SITE}/sitemap-index.xml`]);
});
// tests/unit/astro-config.test.ts
it('both builds write a sitemap', async () => {
  expect([await integrations(''), await integrations('fixtures')].map((names) => names.includes('@astrojs/sitemap'))).toEqual([true, true]);
});
// tests/unit/seo.test.ts
it('jsonLdText writes no "<", and still reads back as the value', () => {
  const value = { name: '</script><script>alert(1)</script>', note: '<!-- a comment', sameAs: ['https://github.com/example'] };
  expect([jsonLdText(value).includes('<'), JSON.parse(jsonLdText(value))]).toEqual([false, value]);
});
// tests/unit/layout.test.ts
it('carries no script unless it is given structured data, and then one block of JSON-LD in the head, which a value cannot close', async () => {
  const data = { '@type': 'Person', name: '</script><script>alert(1)</script>' };
  const [plain, doc] = [await page(), await page({ jsonLd: data })];
  expect([plain.querySelectorAll('script').length, doc.querySelectorAll('script').length]).toEqual([0, 1]);
  expect(JSON.parse(doc.querySelector('head script[type="application/ld+json"]')?.textContent ?? '')).toEqual(data);
});
```
Run: `npx vitest run tests/unit/robots.test.ts tests/unit/astro-config.test.ts tests/unit/seo.test.ts tests/unit/layout.test.ts`. Expected: FAIL in each new test.
- [ ] **Step 3: Write the sitemap, the file and the structured data.** `astro.config.ts`: `import sitemap from '@astrojs/sitemap';` and `integrations: [sitemap(), ...(mode === 'fixtures' ? [fixtureSummary()] : [])],`. With no options it writes `sitemap-index.xml` and `sitemap-0.xml`, and leaves the 404 page out by itself. `public/robots.txt`: the four lines of the test, with `https://hotdog.studio` written out. `personJsonLd`, `jsonLdText` and the layout's `jsonLd` prop. `src/pages/index.astro` passes `jsonLd={personJsonLd(site, canonicalUrl(import.meta.env.SITE, '/'))}`, and no other page passes one. Run the command of Step 2. Expected: PASS.
- [ ] **Step 4: Write the browser tests.** In `cypress/pages/served.ts`, change `scripts` and `inlineScripts` and add the two functions of the Interfaces block. Add to `cypress/e2e/seo.cy.ts`, inside its `describe`:
```ts
it('the sitemap lists every page once, and neither the 404 page nor a draft, and robots.txt is served as text', () => {
  servedPage.sitemapAddresses('/sitemap-index.xml').should('deep.equal', [`${SITE}/sitemap-0.xml`]);
  servedPage.sitemapAddresses('/sitemap-0.xml').should((addresses) => {
    expect([...addresses].sort()).to.deep.equal(PAGES.map((path) => `${SITE}${path}`).sort());
  });
  servedPage.contentType('/robots.txt').should('include', 'text/plain');
});
it('only the home page describes the person, in one block of JSON-LD, and no page carries an inline script that runs', () => {
  servedPage.dataBlocks('/').should((blocks) => {
    expect(blocks.map((block) => JSON.parse(block) as unknown)).to.deep.equal([{
      '@context': 'https://schema.org', '@type': 'Person', name: 'Thomas Southcott', url: 'https://hotdog.studio/', jobTitle: 'Fixture QA Engineer',
      sameAs: ['https://github.com/thomassouthcott', 'https://www.linkedin.com/in/fixture', 'https://reelraffle.org'],
    }]);
  });
  for (const path of [...PAGES.slice(1), '/404.html']) servedPage.dataBlocks(path).should('have.length', 0);
  for (const path of [...PAGES, '/404.html']) servedPage.inlineScripts(path).should('have.length', 0);
});
```
- [ ] **Step 5: Build, and run them to see them pass.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --spec cypress/e2e/seo.cy.ts`, then `npm run test:e2e -- --pass chrome --spec cypress/e2e/home.cy.ts`. Expected: the build's log has a line from `@astrojs/sitemap`. Each pass: 0 failed, 0 pending. The home page's own test that it ships no script still passes, because `scripts()` leaves the block out.
- [ ] **Step 6: Run every gate.** Expected: the table under "What passing looks like".
- [ ] **Step 7: Commit:** `feat: add the sitemap, robots.txt and the home page's JSON-LD`

### Task 6: Markdown tables, the fixture table and diagram, and one home for two schema helpers

§4.4 and the first point of §4.6.

**Files:**
- Create: `src/lib/scrollable-tables.ts`, `src/lib/schema-helpers.ts`, `fixtures/content/case-studies/fixture-public/diagram.svg`, `tests/unit/scrollable-tables.test.ts`, `tests/unit/schema-helpers.test.ts`
- Modify: `astro.config.ts`, `src/styles/global.css`, `fixtures/content/case-studies/fixture-public.md`, `fixtures/content/about.md`, `src/lib/content-schemas.ts`, `src/lib/site-config-schema.ts`, `src/lib/photos-schema.ts`, `scripts/photos/scan.ts`, `cypress/pages/case-study.ts`, `cypress/actions/case-study.ts`, `cypress/e2e/case-study.cy.ts`, `cypress/pages/about.ts`, `cypress/e2e/about.cy.ts`

**Interfaces:**
- Consumes: `focusablePre` of `src/lib/focusable-pre.ts`, which is the pattern for a plugin and, in `tests/unit/focusable-pre.test.ts`, for its test; `body()` and `firstCodeBlock()` in `cypress/pages/case-study.ts`; `sitePage.styledInline()`; `servedPage.contentType(path)`.
- Produces: `scrollableTables` in `src/lib/scrollable-tables.ts`, a Sätteri hast plugin named `'scrollable-tables'` and typed as `focusablePre` is; and in `src/lib/schema-helpers.ts`, `WEB_URL_ERROR`, which is `'Must be a web link starting with http:// or https://'`, and `nonEmpty`, which is `() => z.string().min(1, { error: 'Must not be empty' })`.
- What the plugin can do, settled by experiment: `element` may be a list of visitors, each `{ filter, visit(node, ctx) }`. `ctx.wrapNode(node, { type: 'element', tagName: 'div', properties: { className: ['table-scroll'], tabIndex: 0 }, children: [] })` puts the node inside a new element. An aligned cell arrives with `node.properties.style` equal to `'text-align: left'`, `'text-align: center'` or `'text-align: right'`; `ctx.setProperty(node, 'style', undefined)` removes the attribute and `ctx.setProperty(node, 'className', ['align-left'])` writes the class. A table written as HTML inside Markdown is not visited at all.

- [ ] **Step 1: Write the plugin's failing test,** `tests/unit/scrollable-tables.test.ts`, in the form of `tests/unit/focusable-pre.test.ts` and through the pipeline of `astro.config.ts`, `createSatteriMarkdownProcessor({ syntaxHighlight: 'prism', hastPlugins: [focusablePre, scrollableTables] })`. For a table of two rows with a plain, a left, a centre and a right column: the table's parent is a `div` with the class `table-scroll`, `tabindex="0"` and no other child, and two tables get a box each; every cell of a column, its heading too, has no class, or `align-left`, `align-center` or `align-right`; nothing in the output has a `style` attribute; and the cells keep their text. For Markdown with no table: no `.table-scroll`, and a code block's `pre` still has `tabindex="0"`. Run: `npx vitest run tests/unit/scrollable-tables.test.ts`. Expected: FAIL, because the plugin does not exist.
- [ ] **Step 2: Write the plugin, add it to the pipeline and style the box.** `src/lib/scrollable-tables.ts`: one visitor for `table`, one for `th` and `td`; a `style` that is not one of the three alignments is left alone. `astro.config.ts`: `hastPlugins: [focusablePre, scrollableTables]`. `src/styles/global.css`, in the base layer beside the `.prose` rules, and not in `prism.css`, which the About page does not load: `.table-scroll` scrolls sideways (`overflow-x: auto`) with the bottom margin a paragraph has; its cells have padding, a bottom border of `--color-border` and `text-align: start`; and `.table-scroll .align-left`, `.table-scroll .align-center` and `.table-scroll .align-right` set `text-align`. The two-class selectors are what beat the cells' own rule. Run: `npx vitest run tests/unit/scrollable-tables.test.ts tests/unit/focusable-pre.test.ts`. Expected: PASS.
- [ ] **Step 3: Give the fixtures a table and a diagram, and write the browser tests.** Each table has one cell that cannot wrap, a name written as code with underscores: a table of ordinary words wraps until it fits a phone, and then proves nothing. In `fixtures/content/case-studies/fixture-public.md`, after the sentence "The fixture renders all six sections in order.":
```markdown
| Fixture suite | What the fixture suite is called                       | Result | Tests |
| ------------- | :----------------------------------------------------- | :----: | ----: |
| Unit          | `fixture_unit_suite_with_a_name_wider_than_any_phone`  | Passed |   707 |
| Browser       | `fixture_browser_suite_with_a_name_wider_than_a_phone` | Passed |   448 |

![Fixture: a diagram of three boxes joined by two lines](./fixture-public/diagram.svg)
```
`fixtures/content/case-studies/fixture-public/diagram.svg`: an `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="120" viewBox="0 0 480 120">` with three outlined rectangles in a row and two lines that join them, and no script, style or link. At the end of `fixtures/content/about.md`, for a table outside a case study (Review Focus 1):
```markdown
| Fixture year | What the fixture bio calls that year                   | Fixture count |
| :----------- | :----------------------------------------------------- | ------------: |
| 2024         | `fixture_year_with_a_name_wider_than_any_phone_screen` |            12 |
```
In `cypress/pages/case-study.ts` add `firstTableBox()` (the first `.table-scroll` in the body), `firstTableBoxOverflows()` (its `scrollWidth` is more than its `clientWidth`), `firstTableAlignments()` (the computed `text-align` of each heading cell of the first table, then of each cell of its first row), and `bodyImages()` and `bodyImageAddresses()` (every `img` in the body, and their `src` attributes); in `cypress/actions/case-study.ts`, `focusFirstTableBox()`; and in `cypress/pages/about.ts`, `bioTableBoxOverflows()` (the same, of the one `.table-scroll` inside `.bio`, found with `findOne`). Add these tests, each inside the `describe` of the file its comment names:
```ts
// cypress/e2e/about.cy.ts
it('a table in the bio that is wider than a phone scrolls inside its own box, and the page does not scroll sideways', () => {
  siteActions.resizeTo(320, 640);
  aboutActions.visit();
  sitePage.layoutWidth().should('eq', 320);
  sitePage.scrollWidth().should('be.at.most', 320);
  // And that means something only because the table is wider than its box.
  aboutPage.bioTableBoxOverflows().should('eq', true);
});
// cypress/e2e/case-study.cy.ts
it('a wide table scrolls inside its own box, which keyboard users can focus', () => {
  siteActions.resizeTo(320, 640);
  caseStudyActions.visit('fixture-public');
  caseStudyPage.firstTableBox().should('have.attr', 'tabindex', '0');
  caseStudyPage.firstTableBoxOverflows().should('eq', true);
  // The next line only means something if the layout is 320px wide.
  sitePage.layoutWidth().should('eq', 320);
  sitePage.scrollWidth().should('be.at.most', 320);
  caseStudyActions.focusFirstTableBox();
  caseStudyPage.firstTableBox().should('have.focus');
});
it("a table's columns keep the alignment the Markdown gave them, with no style attribute", () => {
  caseStudyActions.visit('fixture-public');
  // The heading row, then the first row: a plain column, then left, centre and right.
  caseStudyPage.firstTableAlignments().should('deep.equal', ['start', 'left', 'center', 'right', 'start', 'left', 'center', 'right']);
  sitePage.styledInline().should('have.length', 0);
});
it('a diagram in the Markdown is served as a file of its own, with no style attribute', () => {
  caseStudyActions.visit('fixture-public');
  caseStudyPage.bodyImages().should('have.length', 1).and('have.attr', 'alt', 'Fixture: a diagram of three boxes joined by two lines').and('not.have.attr', 'style');
  caseStudyPage.bodyImageAddresses().then(([address = '']) => {
    expect(address).to.match(/^\/_astro\/diagram\.[\w-]+\.svg$/);
    servedPage.contentType(address).should('eq', 'image/svg+xml');
  });
});
```
- [ ] **Step 4: Build, and run the browser tests.** Run: `npm run build:fixtures`, then `npm run test:e2e -- --spec "cypress/e2e/case-study.cy.ts,cypress/e2e/about.cy.ts"`. Expected: 0 failed in each pass. To see that the older checks cover the tables too, as §4.4 means them to, take `scrollableTables` out of `astro.config.ts`, build, and run the same command with `--pass chrome`. Expected: FAIL. On both pages the standing test of inline styles finds `style` attributes. Both pages are more than 500 pixels wide at 320px, which fails this step's test of the bio and, on the case study, `'no page scrolls sideways at 320px'` and `'a long code line scrolls inside its block, which keyboard users can focus'`. This step's first two tests of the case study find no `.table-scroll`. Put the plugin back and build again.
- [ ] **Step 5: Write the helpers' failing test,** `tests/unit/schema-helpers.test.ts`. `nonEmpty()` takes `'x'` and refuses `''` with `Must not be empty`, and the site config's schema now refuses an empty `name` in the same words. Each of the two sentences, that one and `WEB_URL_ERROR`'s, is written in exactly one `.ts` or `.astro` file under `src` and `scripts`, which is `src/lib/schema-helpers.ts`: a second copy is a second rule waiting to drift. Run: `npx vitest run tests/unit/schema-helpers.test.ts`. Expected: FAIL, because `src/lib/schema-helpers.ts` does not exist.
- [ ] **Step 6: Give the two helpers one home.** Write `src/lib/schema-helpers.ts` with the two exports and their comments, which move with them. `content-schemas.ts` and `site-config-schema.ts` lose their own `WEB_URL_ERROR` and import it; `content-schemas.ts`, `photos-schema.ts` (whose copy is called `text`) and `scripts/photos/scan.ts` lose their own helper and import `nonEmpty`. In `site-config-schema.ts`, `name`, `jobTitle`, `tagline` and `pitch` become `nonEmpty()`. Run: `npx vitest run tests/unit/schema-helpers.test.ts tests/unit/site-config-schema.test.ts tests/unit/content-schemas.test.ts tests/unit/photos-schema.test.ts tests/unit/photo-scan.test.ts`. Expected: PASS.
- [ ] **Step 7: Run every gate.** Expected: the table under "What passing looks like". A schema file changed, so if the build fails on content, delete the three cache folders and build again.
- [ ] **Step 8: Commit:** `feat: let a Markdown table scroll in its own box and keep its alignment, and give two schema helpers one home`

### Task 7: The documents

The second point of §4.6. No code and no test changes. The gate is `npm run lint`, which checks the README's formatting.

**Files:**
- Modify: `README.md`, `docs/superpowers/notes/2026-12-24-roadmap.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`

**Interfaces:** none. It describes what Tasks 1 to 6 built, and nothing uses what it writes.

- [ ] **Step 1: Bring the README into line.** Do not count tests by hand anywhere in it.
  - **Scripts**, the row of `npm run icons`: it draws `public/apple-touch-icon.png` and `public/og-default.png` from `public/favicon.svg`; run it after changing the icon or the site's name; the name is drawn in the machine's own sans-serif, so look at the picture before committing it.
  - **Viewing the site**, the bullet on the fixture build: it also ships a made-up pipeline summary, so `/quality` shows a passing run there. The real build ships none, and `/quality` says so and links to the repository.
  - **Writing content**: the paragraph that begins "In any of these Markdown files, do not use a table with aligned columns" is replaced by one that says: a Markdown table may have aligned columns; the build puts every table in a box that scrolls sideways and turns the alignment into a class (`src/lib/scrollable-tables.ts`); a table written as HTML gets neither, so write tables in Markdown.
  - After "Writing content", a new section **Search engines and link previews**: every page has a canonical link and Open Graph tags from the layout; a product page's picture is its lead screenshot, a case study's is its `cover` when it has one, an album's is its cover photo, and every other page's is `public/og-default.png`; the home page carries a JSON-LD description of the person, from the site config; `@astrojs/sitemap` writes the sitemap, and `public/robots.txt` names it at the site's own address, which a unit test holds; the 404 page is left out of the sitemap, asks not to be indexed and has no canonical link.
  - **End-to-end tests, Guards**: after the two bullets, add that a test which needs a failed response says so first with `siteActions.expectFailedResponse(status, path)`; that one response passes, a second one does not, and the test fails if it never comes; a stubbed response counts as a real one.
  - **End-to-end tests, What is simulated**, the bullet on pages that ship no JavaScript: add that a block of JSON-LD is data and is not counted as a script, and that `servedPage.dataBlocks()` counts it.
- [ ] **Step 2: Bring the roadmap into line.** In `docs/superpowers/notes/2026-12-24-roadmap.md`, the "State" cells of rows 2 and 3 still say that merging is theirs, and both branches have since been merged on their say. Row 2: "Built on branch `product-pages` (2026-12-24)." becomes "Built 2026-12-24 and merged into local `main` on 2026-12-25, when Thomas chose to merge.", and its last sentence, "Merging and pushing are theirs.", becomes "Pushing `main` is theirs." Row 3: "on branch `about-and-side-projects` (2026-12-25)" becomes "(2026-12-25, merged into local `main` the same day)", with the comma before it dropped; its sentence "Merging and pushing are theirs." is taken out; and its last sentence, "The 404 page, `/quality`, SEO and metadata remain.", becomes: `The 404 page, /quality, SEO and metadata, and Markdown tables are built too (2026-12-25), as Part A of the [finishing design](../specs/2026-12-25-finishing-design.md), whose §9 lists the calls Claude made alone. Pushing main is theirs.` Put `/quality` and `main` in backticks. Change nothing else in the table.
- [ ] **Step 3: Bring the follow-ups note into line.** In `docs/superpowers/notes/2026-10-17-m1-followups.md`, under "M3 (about, 404, quality, SEO)", each of these bullets gains `**Closed 2026-12-25**` and where it was closed: the BaseLayout tests (`tests/unit/layout.test.ts`); wide Markdown tables and aligned tables (`src/lib/scrollable-tables.ts`); the shared home for the two helpers (`src/lib/schema-helpers.ts`, which four files now import); the console-guard opt-out and its restatement (`siteActions.expectFailedResponse`); the build hook (`scripts/quality/fixture-summary.ts`); `Astro.site` (the layout reads `import.meta.env.SITE`); the fixture diagram. The bullet about the scaffold checks stays open: the placeholder gate of the finishing design's §6.6 covers it. Under "M2 carry-forward notes", the bullet "SEO (M3)" gains `**Closed 2026-12-25.**` Under "About page and side projects", the bullets "The 404 page, `/quality`, SEO and metadata are the rest of roadmap step 3" and "A cheaper guard for aligned tables" gain `**Closed 2026-12-25.**` At the end of the file, add a section headed `## Remaining pages (2026-12-25)` with these bullets, keeping each path and placeholder in backticks as the rest of the note does:
  - The 404 page has no canonical link and no `og:url`, so the link gate must not expect either there. The container has to answer an unknown address with `404.html` and status 404, as `astro preview` does.
  - The browser tests stub the 204 that the container will give for a missing summary. Nothing gives a real one until the container exists.
  - The summary's `builtAt` must be a date and time with a zone, which is what `new Date().toISOString()` writes. The parser refuses any other form, because browsers disagree about them.
  - `/quality`'s script is about 1.6 KB compressed, against a budget of 15 KB. A unit test stops it importing anything but the three quality modules.
  - `public/og-default.png` is drawn in the machine's own sans-serif, so it is drawn by hand with `npm run icons` and committed, and no test compares its letters.
  - A table written as HTML inside Markdown is not wrapped and keeps its `style` attribute. A table's box and a code block take focus with no name (the finishing design, §9, call 13).
  - The JSON-LD on the home page repeats the site config's LinkedIn link, which is still a placeholder.
- [ ] **Step 4: Check and commit.** Run: `npx prettier --write README.md`, then `npm run lint`. Expected: lint exits 0. `docs/` is outside Prettier's reach, so only the README is formatted. Commit: `docs: describe the remaining pages, the link previews and the guard's allowance`

## After the last task

These are for the person running the plan, not for a task's implementer.

1. The whole-branch review, its one fix pass and a scoped re-review.
2. Every gate once more on the final tree, then `PHOTOS_DIR=fixtures/photos npm run build` to see the real pages build, then `npm run build:fixtures` again so that the fixture build is the last one.
3. Parts B and C of the finishing design are amended, before their plans are written, with what the last section of the follow-ups note records.
