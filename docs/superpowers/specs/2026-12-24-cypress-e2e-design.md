# Browser tests on Cypress, with pages and actions kept apart: design

- **Date:** 2026-12-24
- **Status:** Approach approved by Thomas in conversation on 2026-12-23. The calls made without his explicit sign-off are listed in §11.
- **Owner:** Thomas Southcott
- **Amends:** the [portfolio design spec](2026-10-14-hotdog-studio-portfolio-design.md). §10 lists the sections it replaces.

## 1. Intent

Move the site's browser tests from Playwright to Cypress, and split the test code into three layers that never mix: pages, actions and specs.

Why, as far as Thomas has said: he asked for Cypress "with a proper page / action separation model". Cypress is what he uses on his own products (Reel Raffle and AIM both carry Cypress suites). The suite is part of the portfolio's evidence (spec §1 and §8), so it should be in the tool he would be hired to use, structured the way he would defend in an interview. The second sentence onwards is Claude's reading, not his words.

Success looks like this:

1. Every behaviour the Playwright suite checks today (66 tests) is still checked, or §8 says exactly how its check changed.
2. A spec reads as behaviour only. It holds no selector and never calls `cy`.
3. Lint enforces the layers, and a test proves the lint rules can fail.
4. `npm run test:e2e` stays the one command the CI contract calls (spec §9, step 5), still against the fixture build.
5. Playwright is gone from the repository, apart from the `playwright-webkit` package that Cypress itself needs to run WebKit (§7).

## 2. Goals, non-goals and anti-goals

**Goals**

- Port the seven spec files test for test, keeping each test's title so old and new can be compared line by line.
- Keep the suite's standards: `retries: 0`, no fixed waits, role-based queries, and the two automatic guards (console errors, unexpected network requests).
- Keep the tests honest about what Cypress simulates (§4). A test must not pass because of the simulation.

**Non-goals**

- The gates that are not built yet: visual regression, accessibility, smoke, links, Lighthouse, container and release tests. §10 records how each moves off Playwright; their own plans decide the detail.
- A self-check run that proves the guards can fail. It was already deferred to the gates milestone in the follow-ups note, and stays there.
- An HTML report, parallel workers, Cypress Cloud.

**Anti-goals.** These would make the work a failure even if every test passed:

- Vacuous passes: a keyboard test that passes because Cypress moved the focus itself, or a "no JavaScript" check that reads a page Cypress has added a script to.
- Test-only hooks in the shipped HTML. No `data-test` attributes: the tests find things the way a visitor or a screen reader does.
- Two browser-test frameworks to maintain.

## 3. Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Replace Playwright with Cypress for everything | One framework, in the tool Thomas uses. Loses device emulation and JavaScript-off contexts, and Safari's engine gets lighter coverage (§7, §8). |
| B | Cypress for behaviour, Playwright kept for a Safari pass | Keeps full WebKit coverage with real input, at the price of two frameworks, two sets of page code and two lint presets for one small static site. |
| C | Keep Playwright, and restructure it into pages and actions | Keeps every bit of coverage, but it is not what was asked for: the tool is the point. |

Thomas chose A on 2026-12-23, accepting the lighter Safari coverage.

Within A there were two more choices:

- **How pages find things.** Cypress 16 has built-in `cy.getByRole()` and `cy.getByText()`. They find everything today's page objects find (§4.5), so the port keeps role-based queries with no extra dependency. Rejected: Testing Library (a dependency for what is now built in) and `data-test` attributes (an anti-goal).
- **How the layers are written.** Plain TypeScript modules of functions: one module of queries and one module of actions per area of the site. Rejected: custom `cy.` commands (global, and they blur the layers) and classes (nothing here has state).

## 4. What Cypress can and cannot do here

These were checked on 2026-12-23 and 2026-12-24 with a throwaway probe against the fixture build: Cypress 16.7.0, Chrome 159, Firefox 159 and WebKit 27 (`playwright-webkit` 1.66.1) on Windows 11. They are the constraints the design works within.

1. **Cypress adds a script to every page it loads.** The live DOM of the home page has one inline `<script>`; the server sent none. So "ships no JavaScript" and "no inline script" are asserted on the HTML as served, fetched with `cy.request()`, never on the live DOM. Cypress adds no `style` attributes and no `<style>` elements, so "sets no inline styles while the lightbox is open" can still read the live DOM.
2. **Clicks are simulated.** After a simulated click on the lightbox photo, focus is on `<body>` and an arrow key does nothing. After a real click, focus is on the dialog and the arrow key moves, which is what a visitor gets. A real click needs the DevTools protocol, which Cypress exposes for Chromium browsers only (`Cypress.automation('remote:debugger:protocol', …)`). The protocol takes a point in the browser window, and the page under test sits inside a frame that the runner scales and offsets (to 0.61 at 1280×720 and 0.63 at 390×844 in a headless run). Cypress also hides `frameElement` from the page. So the point is worked out from the runner's side: find the frame whose window is the page's, and convert through its box.
3. **`cy.press()` sends real keys in Chrome and Firefox.** Tab moves focus, Enter follows a link or opens the lightbox, and the arrows move it. In Firefox, Esc closes the dialog. In Chrome the events carry `keyCode` 0, and Chrome does not take such an Esc as a request to close a dialog. An Esc sent through the DevTools protocol with its key code (27) does close it.
4. **`cy.press()` is not supported in WebKit**: it throws. Everything else tried in WebKit works, behind `experimentalWebKitSupport`. WebKit is also the only engine here that picks the WebP sources, so it alone exercises that fallback.
5. **Built-in role queries are enough.** `cy.getByRole()` found every region, navigation, list, term, definition, image, article, dialog and button the current page objects use, in all three engines. It has no `level` option, so a heading level is a tag (`h1`, `h2`). A string name must match the whole accessible name. A closed dialog is found with `hidden: true` and no name, because a hidden element has no accessible name.
6. **`cy.intercept()` sees what the page asks for and nothing else.** On a case study with a badge it saw one external request (the badge) in every engine, and no background requests from the browser. `resourceType` is deprecated, so a request is classified by its URL. `cy.request()` is not intercepted.
7. **A modified click's default action differs by engine under simulation.** WebKit navigates the frame to the image; Chrome and Firefox do nothing. The test must not depend on it.
8. **A listener on `command:end` can fail the running test.** That is how the guards fail the right test at the step that caused the failure. An error logged after a test's last command otherwise surfaces in the next test.
9. **There is no JavaScript-off switch and no device emulation.** `cy.viewport()` only resizes.
10. **Cypress strips `Content-Security-Policy` headers by default.** Nothing in this piece of work needs them, because the preview server sends none, but the smoke gate will (§10).
11. **Per-test browser rules work**: `it(title, { browser: '!webkit' }, fn)` reports the test as pending in WebKit.
12. **A pass's viewport has to be passed under the `e2e` key.** A root-level `viewportWidth` given to the Module API loses to the one in the config file's `e2e` block: the run stayed at 1280×720.
13. **An unexpected request is refused with a stubbed reply, not `req.destroy()`.** Firefox asked ten times for a request that was destroyed. A stubbed 403 was asked for once in every engine.
14. **The JUnit reporter leaves the pass out of a test's class name, and leaves pending tests out altogether** unless `includePending` is set. With `jenkinsMode` the class name is the `describe` title alone, so the four passes would report four identical results.

## 5. The model

```
cypress/
  e2e/        what should happen     one spec per area of the site
  actions/    what a visitor does    the only place that clicks, presses, visits or resizes
  pages/      what is on the page    the only place that knows a role, a name or a selector
  support/    plumbing               guards, real keys, real clicks
```

**Pages** answer "what is there?". A page module exports functions that return a Cypress chain: elements (`lightboxPage.counter()`), or facts read from the page (the photo ids, the URL, the title, where a box sits, the HTML as served, a path's status code). A page never acts and never asserts.

**Actions** answer "what does a visitor do?". An action module exports functions named in a visitor's words (`albumActions.openPhoto(2)`, `lightboxActions.closeWithEsc()`). An action finds its target through a page and acts. An action never asserts and never holds a selector.

**Specs** answer "what should happen?". A spec calls actions, then asserts on what pages return, with `.should(...)`. A spec never uses `cy`, so it cannot hold a selector or act on its own.

```ts
it('Esc closes it, clears the hash and returns focus to the thumbnail that opened it', { browser: '!webkit' }, () => {
  albumActions.visit('album-newer');
  albumActions.openPhoto(1);
  lightboxActions.pressRight();
  lightboxPage.counter().should('have.text', '2 / 3');
  lightboxActions.closeWithEsc();
  lightboxPage.dialog().should('not.be.visible');
  albumPage.thumbnail(1).should('have.focus');
  sitePage.path().should('eq', '/photos/album-newer');
});
```

The names in this example are illustrations. The rules are the design.

**Enforced by lint.** ESLint fails when:

- a spec uses the `cy` or `Cypress` globals, acts or queries on a chain a page gave it, imports plumbing from `support/`, or carries `.only` or `.skip`;
- an action asserts (`should`, `and`, `expect`, `assert`), queries for itself (`cy.get`, `cy.getByRole`, `cy.getByText`, `cy.contains`, `.find` and the like), or chains a second command off an acting one;
- a page acts (`click`, `type`, `press`, `visit`, `viewport`, `trigger`, `focus` and the like), asserts, or imports an action.

A unit test runs ESLint over one deliberate violation per layer and expects each to be reported, so a mistyped file pattern cannot switch the rules off unnoticed. The same test checks that the rules leave ordinary code alone: an array's own `find` or `filter` is not a query. The recommended rules of `eslint-plugin-cypress` apply to the whole `cypress/` folder, with its rules against `force`, `pause` and `debug` added; among other things they ban fixed waits. The ban on `.only` replaces Playwright's `forbidOnly`.

## 6. Running it

`npm run test:e2e` runs `scripts/e2e/run.ts`, which:

1. fails at once if `dist-fixtures/` has not been built, or if anything already answers on port 4321 (as today: a running dev server must never be tested by mistake);
2. removes the JUnit files and screenshots an earlier run of this suite left behind, so a report can only describe this run;
3. starts the fixture preview server and waits until it answers;
4. runs the passes below in order through Cypress's Module API, each writing its own JUnit files;
5. stops the server, prints one line per pass with what passed, failed and was pending, lists each failed test, and exits non-zero if any test failed, any pass could not start, or any pass ran no tests. A pass in which every test was pending ran no tests.

| Pass | Browser | Viewport | Specs |
|---|---|---|---|
| `chrome` | Chrome | 1280×720 | all |
| `firefox` | Firefox | 1280×720 | all |
| `chrome-phone` | Chrome | 390×844 | all |
| `webkit` | WebKit (experimental) | 1280×720 | all; keyboard tests skip themselves |

`npm run test:e2e -- --pass chrome` runs one pass, `-- --spec cypress/e2e/home.cy.ts` runs one spec in every pass, and `npm run e2e:open` starts the server and opens Cypress's interactive runner. An unknown pass name is an error that lists the passes. The pass table and the argument parsing are pure functions with unit tests.

**Keys and clicks.** Actions press keys with `cy.press()`. The one exception is Esc in Chromium browsers, which goes through the DevTools protocol with its key code (§4.3). A test that needs a real key carries `{ browser: '!webkit' }`. The one test that needs a real click ("the arrow keys still move after a click on the photo itself") runs in Chromium browsers only, and asserts that focus landed on the dialog before it presses the key, so it cannot pass on a simulated click.

**Guards.** The support file gives every test two guards, as today:

- **Console.** A `console.error` call fails the test. Cypress itself already fails a test on an uncaught error or an unhandled rejection from the page.
- **Network.** A request to another origin is answered by the test and never reaches the network. A badge image gets a 1×1 SVG: that is any URL on `img.shields.io`, or an `.svg` on `github.com`, the two hosts the site's CSP allows images from. Anything else is refused and fails the test, which names the URL. A same-origin response of 400 or above also fails the test. The rule that sorts a URL into local, badge or unexpected is a pure function with unit tests, lookalike hosts included.

The guards check after every command, so a failure belongs to the test and the step that caused it, and once more in `afterEach`. Known limit, unchanged from the Playwright guards: an error or a request that fires after a test's last command can be missed.

**Reports.** JUnit goes to `reports/junit/`, one file per spec per pass, because Cypress's reporter writes per spec. Each test's class name starts with its pass, so Jenkins can tell the four results of one test apart, and a pending test is written as skipped (§4.14). Failure screenshots go under `reports/cypress/<pass>/`. No video.

**Settings.** `retries: 0`. No fixed waits (lint). Test isolation stays on, which is Cypress's default: every test starts from a blank page.

## 7. WebKit

The pass runs every spec in Playwright's WebKit build through Cypress's experimental support, which needs the `playwright-webkit` package. It covers Safari's layout and JavaScript engines, the WebP fallback, and the history rate limit the lightbox works around. It cannot cover the keyboard (§4.4), or what Safari does with focus on a real click (§4.2).

It stays only if it is stable: five consecutive green runs of the pass on Thomas's machine before the work is called done. If it is not, the pass, the flag and the package are removed, and Safari is checked by hand on a real iPhone and a Mac before launch. The iPhone check is already in the follow-ups note.

## 8. What changes in coverage

| Today (Playwright) | After (Cypress) |
|---|---|
| Five projects: Chromium, Firefox, WebKit, Pixel 7 and iPhone 14 | Four passes (§6). The two phone emulations (touch, user agent, pixel ratio) become one phone-sized Chrome pass, which checks layout only. |
| WebKit runs all 66 tests with real input | WebKit runs the 61 tests that need no real key or real click. The five that do are pending there: the skip link, "opens from the keyboard with Enter", "the arrow keys and the buttons move between photos", "Esc closes it" and the click-on-the-photo test. Clicks are simulated, so Safari's own focus behaviour is no longer tested by a machine. |
| "Ships no JavaScript, no inline styles" read from the live DOM | Read from the HTML as served (§4.1), which is the stricter reading of "ships". |
| A JavaScript-off context: a thumbnail click navigates to the full-size image | The served HTML's thumbnail links are checked, and the image the first one points at is fetched: status 200, `image/webp`. No browser navigates with JavaScript off. |
| "The arrow keys still move after a click on the photo itself" in all five projects | Chromium browsers only, with a real click through the DevTools protocol (§4.2). |
| Esc pressed the same way everywhere | A real key in Chrome and Firefox; Chrome's goes through the DevTools protocol (§4.3). |
| A held key is a second real `keydown` | Every `keydown` in that test is synthetic, the repeat with `repeat: true`. The handler reads only that flag, and the test then runs in every engine. |
| A real Ctrl+click, asserting the lightbox stays closed | A simulated Ctrl+click. The test also asserts that the page did not cancel the default action, which is stricter, then cancels it itself so that no engine navigates (§4.7). |
| Tests that used a key only as a way to move or close | They use the Next and Close buttons, so they run in every engine: "the Close button does the same", the hash test and the preload test. Keys stay where the key is what is being tested. |
| 120 real key presses for the history rate limit, then Esc | 120 moves with the Next button in one burst, then the Close button. Every engine can do it, and a burst is far inside WebKit's ten-second window, so a lost batching fix would show. |
| Parallel workers: 330 runs in 107 s | Serial within a pass, so expect it to be slower. The plan measures it. Cypress 16.7 has a new `--workers` flag if it needs help. |
| A trace kept on failure, and an HTML report | A screenshot on failure, and JUnit only. |

## 9. What changes in the repository

- **Added:** `cypress.config.ts`; `cypress/` (`e2e/`, `actions/`, `pages/`, `support/` and its own `tsconfig.json`); `scripts/e2e/` (the runner); unit tests for the pass table, the request classifier and the lint rules.
- **Removed:** `playwright.config.ts`, `tests/e2e/`, `tests/support/pages/`, `tests/support/fixtures.ts`, and the Playwright entries in `.gitignore`. `tests/unit/` and the unit helpers in `tests/support/` stay.
- **Dependencies:** out go `@playwright/test` and `eslint-plugin-playwright`. In come `cypress` 16.7.0, `eslint-plugin-cypress` and `playwright-webkit`, pinned exactly like the rest.
- **Scripts:** `test:e2e` runs the new runner. `e2e:open` is new. `lint` also type-checks `cypress/` against its own `tsconfig.json`, because the root one cannot see Cypress's globals.
- **Site copy:** the footer line "Built with Astro, tested with Playwright" becomes "Built with Astro, tested with Cypress", with its unit and browser tests.
- **Docs:** the README's prerequisites, scripts table and end-to-end section, which gains the three-layer rules and how to add a test; and the follow-ups note, where the items about the Playwright config and guards are closed or restated for Cypress.

## 10. What this changes in the original spec

| Spec section | Change |
|---|---|
| §8.3 functional tests | Replaced by this document. |
| §8.4 visual regression | Still Chromium only and still inside a pinned Docker image, now `cypress/included`, with screenshots compared by a Cypress plugin. The gates plan picks the plugin. |
| §8.5 accessibility | axe-core driven from Cypress over every route. AIM does this with `cypress-axe`. |
| §8.6 smoke, links, privacy | Smoke becomes a Cypress spec. Cypress strips CSP headers unless `experimentalCspAllowList` is set (§4.10), so the "no CSP violations" check must set it or be made outside Cypress. Links and privacy use no browser framework and are unchanged. |
| §8.7 Lighthouse | Unchanged, except that `CHROME_PATH` points at the Chrome in the Cypress image. |
| §8.8 container, §8.9 release smoke | Header, cache, routing and summary checks are plain HTTP and need no browser framework. The container plan decides between Vitest with `fetch` and `cy.request()`. |
| §9 CI contract | Step 5's output becomes `reports/junit/e2e-*.xml` and `reports/cypress/`. The execution environment becomes `cypress/included:<pinned>` in place of the Playwright image. The WebKit pass needs extra system packages on Linux (`npx playwright install-deps webkit`), so the container plan also decides where that pass runs. |
| §12 repository layout | As §9 above. |
| §13 project 2 | Unchanged: the public Reel Raffle suite is still Cypress. |
| §14 decision 1 | Superseded: Cypress here too. |

One more note for the container plan: `cypress` and `playwright-webkit` download their browsers in npm install scripts, which npm 11 reports as "not yet covered by allowScripts". That is the same pending decision as `esbuild` in the follow-ups note.

## 11. Calls made without Thomas's explicit sign-off

1. **Cypress 16.7.0**, the current release, as spec §3 asks for current versions. AIM and Reel Raffle pin 15.17.0. Cypress 16 removed `Cypress.env()` and deprecated Electron as a test browser; neither is used here.
2. **Built-in role queries**, with no Testing Library and no `data-test` attributes.
3. **The phone-sized Chrome pass**, to keep some of what the phone emulations checked.
4. **WebKit runs every spec**, not only the lightbox as first proposed. The layout tests are worth having in Safari's engine and cost nothing more to write. Keyboard tests are pending there.
5. **Lint-enforced layers**, with a unit test for the rules. The rules go a little further than the three sentences in §5 need: a spec may not use `Cypress` either (its `Cypress.$` is a selector by another route), and may not carry `.only` or `.skip`.
6. **No HTML report.** JUnit and failure screenshots only.
7. **Buttons in place of incidental keys** (§8), so more tests run in WebKit.
8. **Old test titles are kept**, inside one `describe` per file so the JUnit reads well.
9. **The work is on branch `cypress-e2e`** in the main checkout, as M1 and M2 were. Nothing is pushed.
10. **The runner clears earlier reports, names the pass in each JUnit class name, and takes `--spec`** (§6).

## 12. Left to the builder

- The names and the exact split of page and action functions, within the rules in §5.
- The ESLint selectors that express those rules.
- The runner's internals: how it waits for the server, how it stops it on Windows, and the exact JUnit file and suite names.
- How the guards store and report what they saw, and the opt-out a later test will need for an expected failed request (the `/quality` empty state, in the remaining-pages step).
- Whether `--workers` is worth switching on, once the serial run has been timed.
