# Browser tests on Cypress, with pages and actions kept apart: design

- **Date:** 2026-12-24
- **Status:** Built on branch `cypress-e2e` on 2026-12-24. Thomas approved the approach in conversation on 2026-12-23 and then said to get started, so they have not reviewed this document or the plan: the calls made without their explicit sign-off are listed in §11. Where the build proved this document wrong, or found a constraint it did not know, the text was corrected on 2026-12-24 and says so.
- **Owner:** Thomas Southcott
- **Amends:** the [portfolio design spec](2026-10-14-hotdog-studio-portfolio-design.md). §10 lists the sections it replaces.

## 1. Intent

Move the site's browser tests from Playwright to Cypress, and split the test code into three layers that never mix: pages, actions and specs.

Why, as far as Thomas has said: they asked for Cypress "with a proper page / action separation model". Cypress is what they use on their own products (Reel Raffle and AIM both carry Cypress suites). The suite is part of the portfolio's evidence (spec §1 and §8), so it should be in the tool they would be hired to use, structured the way they would defend in an interview. The second sentence onwards is Claude's reading, not their words.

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
- A self-check that proves the guards can fail. It was already deferred to the gates milestone in the follow-ups note, and stays there. The note says how it can run inside the ordinary run. The strict queries of §5 are in the same position: each was seen to refuse by hand in every engine, and nothing committed proves that it still does.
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

These were checked on 2026-12-23 and 2026-12-24 with a throwaway probe against the fixture build: Cypress 16.7.0, Chrome 159, Firefox 159 and WebKit 27 (`playwright-webkit` 1.66.1) on Windows 11. They are the constraints the design works within. Items 1 to 14 were checked before the build. Items 15 to 23 were found during it. The build also corrected item 5 and added to items 2 and 8.

1. **Cypress adds a script to every page it loads.** The live DOM of the home page has one inline `<script>`; the server sent none. So "ships no JavaScript" and "no inline script" are asserted on the HTML as served, fetched with `cy.request()`, never on the live DOM. Cypress adds no `style` attributes and no `<style>` elements, so "sets no inline styles while the lightbox is open" can still read the live DOM.
2. **Clicks are simulated.** After a simulated click on the lightbox photo, focus is on `<body>` and an arrow key does nothing. After a real click, focus is on the dialog and the arrow key moves, which is what a visitor gets. A real click needs the DevTools protocol, which Cypress exposes for Chromium browsers only (`Cypress.automation('remote:debugger:protocol', …)`). The protocol takes a point in the browser window, and the page under test sits inside a frame that the runner scales and offsets (to 0.61 at 1280×720 and 0.63 at 390×844 in a headless run). Cypress also hides `frameElement` from the page. So the point is worked out from the runner's side: find the frame whose window is the page's, and convert through its box. The protocol clicks whatever is at that point, where a Playwright click refused a target that was covered or had no box. So the click is checked: it fails unless the element itself receives a trusted `click` event. This check was added during the build, after a review showed that a covered photo left the test green.
3. **`cy.press()` sends real keys in Chrome and Firefox.** Tab moves focus, Enter follows a link or opens the lightbox, and the arrows move it. In Firefox, Esc closes the dialog. In Chrome the events carry `keyCode` 0, and Chrome does not take such an Esc as a request to close a dialog. An Esc sent through the DevTools protocol with its key code (27) does close it.
4. **`cy.press()` is not supported in WebKit**: it throws. Everything else tried in WebKit works, behind `experimentalWebKitSupport`. WebKit is also the only engine here that picks the WebP sources, so it alone exercises that fallback.
5. **Built-in role queries are enough, within two limits.** `cy.getByRole()` found every region, navigation, list, term, definition, image, article, dialog and button the current page objects use, in all three engines. It has no `level` option, so a heading level is a tag (`h1`, `h2`). A string name must match the whole accessible name, in the same case, where Playwright accepted a name that contains the string in any case. The query sees native elements only: an element that has its role from a `role` attribute alone (a `div` with `role="button"`) is not found unless `native: false` is passed. A closed dialog is found with `hidden: true`, by its name like any other element. This item first said that a hidden element has no accessible name. That was wrong: a probe on 2026-12-24 found the closed dialog by its `aria-label` in all four passes, and found nothing under a wrong name.
6. **`cy.intercept()` sees what the page asks for and nothing else.** On a case study with a badge it saw one external request (the badge) in every engine, and no background requests from the browser. `resourceType` is deprecated, so a request is classified by its URL. `cy.request()` is not intercepted.
7. **A modified click's default action differs by engine under simulation.** WebKit navigates the frame to the image; Chrome and Firefox do nothing. The test must not depend on it.
8. **A listener on `command:end` can fail the running test.** That is how the guards fail the right test, at the next command to finish after the problem. An error logged after a test's last command otherwise surfaces in the next test.
9. **There is no JavaScript-off switch and no device emulation.** `cy.viewport()` only resizes.
10. **Cypress strips `Content-Security-Policy` headers by default.** Nothing in this piece of work needs them, because the preview server sends none, but the smoke gate will (§10).
11. **Per-test browser rules work**: `it(title, { browser: '!webkit' }, fn)` reports the test as pending in WebKit.
12. **A pass's viewport has to be passed under the `e2e` key.** A root-level `viewportWidth` given to the Module API loses to the one in the config file's `e2e` block: the run stayed at 1280×720.
13. **An unexpected request is refused with a stubbed reply, not `req.destroy()`.** Firefox asked ten times for a request that was destroyed. A stubbed 403 was asked for once in every engine.
14. **The JUnit reporter leaves the pass out of a test's class name, and leaves pending tests out altogether** unless `includePending` is set. With `jenkinsMode` the class name is the `describe` title alone, so the four passes would report four identical results.
15. **A query yields every element that matches.** A Playwright locator fails when it matches two. A Cypress assertion on several elements can pass on any one of them (`have.focus`) or read only the first (`have.attr`). So a page function that means one thing has to refuse a second match itself (§5).
16. **`cy.getByText()` matches an element's own text.** Text that child elements split (`Fixture <em>draft</em> study`) is not found, where Playwright found it. An absence check built on it would pass whatever the page said.
17. **In a chain of queries, only the last may find nothing.** A query that finds nothing fails the chain, even when another query and `should('have.length', 0)` follow it. A fact such as "the level-1 headings" therefore fails, and does not yield an empty list, on a page with no heading at all.
18. **An element parsed from fetched HTML is not safe as a subject.** `should('have.length', 0)` passed on a list that held a `<script>` parsed from the served page, because Cypress does not count an element that is in no window. A fact from the served HTML is therefore plain data: start tags and attribute values, as strings.
19. **Chrome draws a scrollbar that takes room from the page.** Under Cypress, a 320px viewport was laid out 305px wide in Chrome, and the phone pass 375px of its 390. Firefox and WebKit on this machine laid out the full width. Playwright's Chromium hid its scrollbars, and the old tests were written for that. `--hide-scrollbars`, added in a `before:browser:launch` handler, restores it for Chromium browsers. Cypress's documentation says launch arguments have no effect on Electron, which is not one of the passes.
20. **The glob `**` in `cy.intercept()` skips a URL whose last segment starts with a dot.** A request for `/.missing.png` went unseen in Chrome, and `/.well-known/…` is a real case. A regular expression that matches everything sees it.
21. **A failed hook skips the rest of the spec.** A failure in a root-level `afterEach`, which is where the guards make their last check, is reported against the test that had just run. Cypress then skips every test after it in that file.
22. **`astro preview` moves to the next port when its own is taken.** It answered on 4322 while something else held 4321. So an answer on 4321 does not prove that the fixture build is what answers.
23. **The typed chainers take no message, and lint rejects a property-style assertion in a callback.** `should('be.closeTo', n, delta, 'message')` works at runtime and fails the type check, so an assertion that needs a message is a callback around `expect(value, 'message')`. In a callback, `expect(element).to.be.visible` is an unused expression to `@typescript-eslint/no-unused-expressions`. `to.match(':visible')` and `to.match(':hidden')` say the same, and Cypress gives the two selectors its own visibility rules.

## 5. The model

```
cypress/
  e2e/        what should happen     one spec per area of the site
  actions/    what a visitor does    the only place that clicks, presses, visits or resizes
  pages/      what is on the page    the only place that knows a role, a name or a selector
  support/    plumbing               guards, real keys, real clicks
```

**Pages** answer "what is there?". A page module exports functions that return a Cypress chain: elements (`lightboxPage.counter()`), or facts read from the page (the photo ids, the URL, the title, where a box sits, the HTML as served, a path's status code). A page never acts and never asserts.

A page function that names one thing refuses two. A Cypress query yields every match (§4.15), so such a function ends in a strict query from `cypress/support/strict-queries.ts`: `oneByRole`, `oneByText`, `getOne` or `findOne`. Each is the built-in query (`getByRole`, `getByText`, `get`, `find`) with one more rule: more than one match fails, after the usual retries, with `Expected one element, found <n>`. Finding nothing is left to Cypress, so `should('not.exist')` works as before. A function that yields many has a plural name, and the spec asserts how many. `.first()`, `.last()` and `.eq()` pick one of many without saying how many there were, so they are used only where the position is the point: the first focusable element, the second thumbnail. This paragraph was added during the build, when the review of the first ported spec found that a second match went unnoticed.

**Actions** answer "what does a visitor do?". An action module exports functions named in a visitor's words (`albumActions.openPhoto(2)`, `lightboxActions.closeWithEsc()`). An action finds its target through a page and acts. An action never asserts and never holds a selector.

**Specs** answer "what should happen?". A spec calls actions, then asserts on what pages return, with `.should(...)`. A spec never uses `cy`, so it cannot hold a selector or act on its own. Nor does it read from the page itself: a size, an attribute or a property is a fact that a page yields. It may take an item from a list of values that a page yielded (`.its(0)`) and carry a value into the next assertion with `.then()`, but it may not pick an element by its position: which one is meant is for the page to say.

```ts
it(
  'Esc closes it, clears the hash and returns focus to the thumbnail that opened it',
  { browser: '!webkit' },
  () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxActions.pressRight();
    lightboxPage.counter().should('have.text', '2 / 3');
    lightboxActions.closeWithEsc();
    lightboxPage.dialog().should('not.be.visible');
    albumPage.thumbnail(1).should('have.focus');
    sitePage.address().should('eq', '/photos/album-newer');
  },
);
```

This is the test as built, in `cypress/e2e/lightbox.cy.ts`. The rules are the design; the names were left to the builder.

**Enforced by lint.** ESLint fails when:

- a spec uses the `cy` or `Cypress` globals, acts or queries on a chain a page gave it, reads from the page with `.invoke()`, picks by position from what a page yields (`.first()`, `.last()`, `.eq()`, `.next()`, `.prev()`, `.parent()`, or `.children()` with no selector), imports plumbing from `support/`, sets a test's own `retries` or `testIsolation`, or carries `.only`, `.skip` or `this.skip()`;
- an action asserts (`should`, `and`, `expect`, `assert`), queries for itself (`cy.get`, `cy.getByRole`, `cy.getByText`, `cy.contains`, `.find` and the like), picks by position in any of the same ways, or chains a second command off an acting one;
- a page acts (`click`, `type`, `press`, `visit`, `viewport`, `trigger`, `focus` and the like), asserts, or imports an action.

A unit test runs ESLint over a deliberate violation of each rule and expects each to be reported, so a mistyped file pattern cannot switch a rule off unnoticed. The same test checks that the rules leave ordinary code alone: an array's own `find` or `filter` is not a query. The recommended rules of `eslint-plugin-cypress` apply to the whole `cypress/` folder, with its rules against `pause`, `debug` and an `async` `before` hook added; among other things they ban fixed waits. `force: true` is banned by a rule of our own, because the plugin's rule only follows a chain that starts at `cy`. The ban on `.only` replaces Playwright's `forbidOnly`.

## 6. Running it

`npm run test:e2e` runs `scripts/e2e/run.ts`, which:

1. removes the JUnit files and screenshots an earlier run of this suite left behind, so a report can only describe this run. It does this first, so that a run which then fails to start leaves no earlier report for CI to read;
2. fails at once if the environment sets Cypress's `baseUrl` or `retries` (`CYPRESS_BASE_URL` or `CYPRESS_RETRIES`, however the part after `CYPRESS_` is cased or punctuated), because Cypress lets the environment beat both the config file and what the runner passes to it. It also fails at once if `dist-fixtures/` has not been built, or if anything already answers on port 4321 (as today: a running dev server must never be tested by mistake);
3. starts the fixture preview server, waits until it answers, and checks that what answers is the fixture build: the page served at `/` has to be `dist-fixtures/index.html`, byte for byte. An answer alone does not prove it (§4.22);
4. runs the passes below in order through Cypress's Module API, each writing its own JUnit files;
5. stops the server, prints one line per pass with what passed, failed and was pending and with everything that was wrong with the pass, not only the first thing, lists each failed test under its pass with the first line of its error, and exits non-zero if any test failed, any pass could not start, any pass ran no tests, any pass ran at a viewport that is not its own (§4.12), Cypress reports that any pass ran against another address or with retries on, or any pass left tests skipped after a failed hook (§4.21). In a run of the whole suite, a pass whose number of pending tests is not its own (§8) does the same. A pass in which every test was pending ran no tests.

| Pass | Browser | Viewport | Specs |
|---|---|---|---|
| `chrome` | Chrome | 1280×720 | all |
| `firefox` | Firefox | 1280×720 | all |
| `chrome-phone` | Chrome | 390×844 | all |
| `webkit` | WebKit (experimental) | 1280×720 | all; keyboard tests skip themselves |

`npm run test:e2e -- --pass chrome` runs one pass, `-- --spec cypress/e2e/home.cy.ts` runs one spec in every pass, and `npm run e2e:open` starts the server and opens Cypress's interactive runner. An unknown pass name is an error that lists the passes. The pass table and the argument parsing are pure functions with unit tests.

**Keys and clicks.** Actions press keys with `cy.press()`. The one exception is Esc in Chromium browsers, which goes through the DevTools protocol with its key code (§4.3). A test that needs a real key carries `{ browser: '!webkit' }`. The one test that needs a real click ("the arrow keys still move after a click on the photo itself") runs in Chromium browsers only, and asserts that focus landed on the dialog before it presses the key, so it cannot pass on a simulated click. The real click fails unless the photo itself received it (§4.2), so a click that landed elsewhere in the dialog cannot pass either.

**Scrollbars.** Chrome runs with its scrollbars hidden, as Playwright's Chromium did (§4.19), and Firefox is told to draw its scrollbars over the page, through its `ui.useOverlayScrollbars` preference in the same hook. So a page is laid out as wide as its viewport. A test whose meaning depends on that says so first: each sideways-scroll check asserts that the layout is 320px wide, then that nothing is wider than 320px. The first line is the test of the flag. It also fails, where the check would otherwise weaken without a word, on a machine whose WebKit draws a scrollbar that takes room, or whose Firefox ignores the preference and draws one.

**Guards.** The support file gives every test two guards, as today:

- **Console.** A `console.error` call fails the test. Cypress itself already fails a test on an uncaught error or an unhandled rejection from the page. A message the browser writes to the console itself is not heard (§8).
- **Network.** A request to another origin is answered by the test and never reaches the network. A badge image gets a 1×1 SVG: that is any URL on `img.shields.io`, or an `.svg` on `github.com`, the two hosts the site's CSP allows images from. Anything else is refused and fails the test, which names the URL. A same-origin response of 400 or above also fails the test. The rule that sorts a URL into local, badge or unexpected is a pure function with unit tests, lookalike hosts included. The guard matches requests with a regular expression, because the glob `**` misses some (§4.20).

The guards check after every command, so a failure belongs to the test that caused it, and once more in `afterEach`. A failure is one line, `The page misbehaved: <problem>; <problem>`, because the runner prints only the first line of an error.

Known limits:

- An error or a request that fires after a test's last command can be missed. This is unchanged from the Playwright guards.
- The failure lands on the next command to finish, which is not always the step that caused it.
- A guard that fires inside a hook fails the hook, and Cypress then skips the rest of that spec (§4.21). The runner fails the pass.
- A request made in a spec's `before` hook is not guarded: the guard starts watching requests in `beforeEach`. No spec has a `before` hook.
- The console guard hears calls to `console.error` only. The Playwright guard heard every error the console reported, the browser's own messages included (§8).
- Nothing committed proves that the guards still refuse (§2).

**Reports.** JUnit goes to `reports/junit/`, one file per spec per pass, because Cypress's reporter writes per spec. Each test's class name starts with its pass, so Jenkins can tell the four results of one test apart, and a pending test is written as skipped (§4.14). Failure screenshots go under `reports/cypress/<pass>/`. No video.

**Settings.** `retries: 0`. No fixed waits (lint). Test isolation stays on, which is Cypress's default: every test starts from a blank page.

## 7. WebKit

The pass runs every spec in Playwright's WebKit build through Cypress's experimental support, which needs the `playwright-webkit` package. It covers Safari's layout and JavaScript engines, the WebP fallback, and the history rate limit the lightbox works around. It cannot cover the keyboard (§4.4), or what Safari does with focus on a real click (§4.2).

It stays only if it is stable: five consecutive green runs of the pass on Thomas's machine before the work is called done. If it is not, the pass, the flag and the package are removed, and Safari is checked by hand on a real iPhone and a Mac before launch. The iPhone check is already in the follow-ups note.

Only this pass can catch the loss of the lightbox's batching, which is what the rate-limit test ("closing still works after more moves than the history rate limit allows") is there for: its 120 moves are more than WebKit allows in ten seconds and fewer than Firefox does. The final review took the batching away in a scratch copy and saw the test fail in WebKit, on the address, and pass in Chrome and Firefox. So if this pass is ever removed, the burst has to grow past Firefox's limit of about 200 (239 moves also end on the third photo), or no pass can catch that loss. The test's other assertions (the counter, the dialog closing and where focus goes) can fail in any engine.

**Result, 2026-12-24.** The `webkit` pass ran five times in a row on Thomas's machine and was green every time: 61 passed, 0 failed and 5 pending, in 42 to 44 s a run. The pass stays.

## 8. What changes in coverage

| Today (Playwright) | After (Cypress) |
|---|---|
| Five projects: Chromium, Firefox, WebKit, Pixel 7 and iPhone 14 | Four passes (§6). The two phone emulations (touch, user agent, pixel ratio) become one phone-sized Chrome pass, which checks layout only. |
| WebKit runs all 66 tests with real input | WebKit runs the 61 tests that need no real key or real click. The five that do are pending there: the skip link, "opens from the keyboard with Enter", "the arrow keys and the buttons move between photos", "Esc closes it" and the click-on-the-photo test. Clicks are simulated, so Safari's own focus behaviour is no longer tested by a machine. |
| "Ships no JavaScript, no inline styles" read from the live DOM | Read from the HTML as served (§4.1), which is the stricter reading of "ships". It is also the narrower one: a script or a style that a page gave itself after it loaded would not be counted. The site's one script is the lightbox's, and a test of its own asserts that it sets no inline styles while it is open. |
| A JavaScript-off context: a thumbnail click navigates to the full-size image | The served HTML's thumbnail links are checked, and the image the first one points at is fetched: status 200, `image/webp`. No browser navigates with JavaScript off. |
| "The arrow keys still move after a click on the photo itself" in all five projects | Chromium browsers only, with a real click through the DevTools protocol (§4.2). The click does not wait for the photo to become clickable, as Playwright's did: it fails at once if the photo does not receive it. |
| Esc pressed the same way everywhere | A real key in Chrome and Firefox; Chrome's goes through the DevTools protocol (§4.3). |
| A held key is a second real `keydown` | Every `keydown` in that test is synthetic, the repeat with `repeat: true`. The handler reads only that flag, and the test then runs in every engine. |
| A real Ctrl+click, asserting the lightbox stays closed | A simulated Ctrl+click. The test also asserts that the page did not cancel the default action, which is stricter, then cancels it itself so that no engine navigates (§4.7). |
| Tests that used a key only as a way to move or close | They use the Next and Close buttons, so they run in every engine: "the Close button does the same", the hash test and the preload test. Keys stay where the key is what is being tested. |
| 120 real key presses for the history rate limit, then Esc | 120 moves with the Next button, then the Close button: 119 in one burst, a check that the counter reads `3 / 3`, which shows that the burst happened, then one more. Every engine can do it, and a burst is far inside WebKit's ten-second window, so a lost batching fix would show. |
| Parallel workers: 330 runs in 107 s | Serial within a pass. Measured on 2026-12-24 on Thomas's machine: `npm run test:e2e` took 105 s for its four passes (264 runs, 6 of them pending), against 107 s for the old suite's 330 runs. That is far inside the five minutes at which the plan would have tried `--workers`, so the passes stay serial. |
| A locator refused a second match | A page function that names one thing ends in a strict query, which refuses a second match (§5). A function that yields many is asserted by count. |
| A role name matched if it contained the string, in any case, unless `exact: true` | The whole name, in the same case (§4.5): stricter. |
| An element with its role from a `role` attribute was found, and counted as a second match | Role queries see native elements only (§4.5). The site's markup is native throughout, so nothing is missed today. A `div` with a role beside the real element would no longer be refused; a page that swapped a native element for one would now fail, where the old suite passed it. |
| The draft study was looked for with `getByText`, which found text however elements split it | `getByText` misses split text (§4.16), so the check reads the whole page's text: `true` for a study that is listed, then `false` for the draft. |
| "Does not build the draft album" asserted the 404 alone | It first asserts that the published album answers 200, as the case-study version of the test already did. |
| `scrollWidth` at most 320, in a Chromium that hid its scrollbars | The same line, after one that asserts the layout is 320px wide (§6, scrollbars). |
| `toBeCloseTo(n, 0)` refused a difference of exactly 0.5 | `be.closeTo(n, 0.5)` accepts it: Chai's bound is inclusive. Every value compared is a whole pixel or the same grid track, so no value sits on that edge. |
| A trace kept on failure, and an HTML report | A screenshot on failure, and JUnit only. |
| The console guard heard every error the browser's console reported, including the messages the browser writes itself: a CSP violation, a refused MIME type, a failed integrity check | The guard hears calls to `console.error`. Cypress fails a test on an uncaught error or an unhandled rejection, and the network guard catches a response of 400 or above. A message the browser writes itself is not heard. None is known on the fixture build: the Playwright suite passed there with its guard on. The smoke gate's check for CSP violations needs another way to hear them (§10, and the follow-ups note). |
| The network guard answered any image request to another host with a placeholder, and failed the test for any other request to another host. "Another host" meant any host but `localhost`, on any port | A request to another origin fails the test unless its URL is on `img.shields.io` or is an `.svg` on `github.com` (§6). Stricter in two ways: an image from any other host now fails, and another port on `localhost` is another origin. Weaker in one: the two badge hosts are judged by URL alone, so a script or a `fetch` to one of them would be answered with the placeholder and pass. |
| No environment variable could change the base URL or the retries that the config file set | Cypress also reads them from the environment (`CYPRESS_BASE_URL`, `CYPRESS_RETRIES`) and lets it win. The runner refuses to start while either is set, and fails a pass that Cypress reports as run against another address or with retries on (§6). |
| The private studies were asserted to link no repository | The same, and the public study is asserted to link its two through the same page function, so the check can fail. |

## 9. What changes in the repository

- **Added:** `cypress.config.ts`; `cypress/` (`e2e/`, `actions/`, `pages/`, `support/` and its own `tsconfig.json`); `scripts/e2e/` (the runner); unit tests for the runner's parts (its arguments and pass table, the settings it refuses from the environment, what a pass's result means, the reports it clears, the JUnit class names, its order of work and its server checks), for the request classifier and for the lint rules.
- **Removed:** `playwright.config.ts`, `tests/e2e/`, `tests/support/pages/`, `tests/support/fixtures.ts`, and the Playwright entries in `.gitignore`. `tests/unit/` and the unit helpers in `tests/support/` stay.
- **Dependencies:** out go `@playwright/test` and `eslint-plugin-playwright`. In come `cypress` 16.7.0, `eslint-plugin-cypress` and `playwright-webkit`, pinned exactly like the rest.
- **Scripts:** `test:e2e` runs the new runner. `e2e:open` is new. `lint` also type-checks `cypress/` against its own `tsconfig.json`, because the root one cannot see Cypress's globals.
- **Site copy:** the footer line "Built with Astro, tested with Playwright" becomes "Built with Astro, tested with Cypress", with its unit and browser tests.
- **Docs:** the README's prerequisites, scripts table and end-to-end section, which gains the three-layer rules and how to add a test; and the follow-ups note, where the items about the Playwright config and guards are closed or restated for Cypress.

## 10. What this changes in the original spec

| Spec section | Change |
|---|---|
| §4.1 footer | The line reads "Built with Astro, tested with Cypress" (§9). |
| §8.3 functional tests | Replaced by this document. |
| §8.4 visual regression | Still Chromium only and still inside a pinned Docker image, now `cypress/included`, with screenshots compared by a Cypress plugin. The gates plan picks the plugin. |
| §8.5 accessibility | axe-core driven from Cypress over every route. AIM does this with `cypress-axe`. |
| §8.6 smoke, links, privacy | Smoke becomes a Cypress spec. Cypress strips CSP headers unless `experimentalCspAllowList` is set (§4.10), so the "no CSP violations" check must set it or be made outside Cypress. It cannot lean on the console guard either, which does not hear the browser's own messages (§8). Links and privacy use no browser framework and are unchanged. |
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

Made during the build, on 2026-12-24. The plan's "Decisions the design leaves open" gives sixteen decisions with their reasons. Those that changed what this document says are repeated here, together with the rulings made while the plan ran.

11. **Each commit names the model that made it** in its `Co-Authored-By` trailer: Claude Sonnet 5.6 for the implementers' commits, Claude Fable 5.2 for the controller's. The commits on `main` all name Claude Opus 5.5. One name throughout would cost a rewrite of each message, which is still possible because nothing is pushed.
12. **Reports are cleared before the runner checks anything else**, so a run that fails to start leaves no earlier report behind (§6).
13. **The runner refuses to run unless what answers is the fixture build** (§4.22, §6). It compares the home page only.
14. **A guard failure is one line, and the guard matches requests with a regular expression** (§4.20, §6).
15. **A page function that names one thing refuses two**, through four strict queries (§5).
16. **Lint reports `.invoke()` in a spec** (§5).
17. **Role queries keep Cypress's default and see native elements only** (§4.5, §8). To reverse it, overwrite `getByRole` in `cypress/support/` so that `native` defaults to `false`.
18. **A port is at least as strong as the test it replaces.** Each implementer set every old assertion beside the line that replaced it, and a reviewer checked the list against both files. An assertion that something is absent was proved by changing the page until it failed, because changing the expected value proves nothing when the query can never find anything (§4.18).
19. **Two assertions the plan had weakened were restored**: the footer's build stamp is asserted visible, not merely present in the text, and the gutter check names the width it failed at.
20. **The draft check reads the whole page's text** (§8).
21. **A fact from the served HTML is plain data** (§4.18).
22. **`be.closeTo(n, 0.5)` stands for `toBeCloseTo(n, 0)`**, with its inclusive bound (§8).
23. **Chrome hides its scrollbars, and each sideways-scroll check asserts the layout width first** (§4.19, §6). Asserting `scrollWidth` against the page's own width alone was rejected: it would judge Chrome at 305px, a width nobody asked for.
24. **The closed lightbox is found by its name**, and a visibility assertion that needs a message uses `to.match(':hidden')` (§4.5, §4.23).
25. **The thumbnail links are checked against what the album serves.** Each links to its own photo's largest size (1600, 600 and 1200 pixels wide in the fixtures), so the first is held to the old pattern exactly and every one to the same pattern with any width.
26. **A real click has to prove that it landed** (§4.2). The plan's code sent the click and checked nothing; the review of the lightbox spec found that a click anywhere on the dialog would have passed.
27. **The console guard's narrower hearing is written down, not closed** (§8). The review of the README found it after the suite was built: this document had described the guard correctly in §6 and had not listed the loss in §8. Closing it is new plumbing with its own proof in four engines, and it is in the follow-ups note for the gates plan.
28. **What the final review changed** (2026-12-24). The runner refuses to start while the environment sets Cypress's `baseUrl` or `retries`, and fails a pass that Cypress reports as run against another address or with retries on; a pass's problems are all printed, not only the first; each pass's number of pending tests is pinned (§6). Firefox is told to draw overlay scrollbars (§6). Lint also reports picking by position in a spec or an action, a test that sets its own retries or test isolation, and `this.skip()` (§5). Left as they were, and written in the follow-ups note: the self-check, `e2e:open` at a pass's viewport, signal handling in the runner, and every `CYPRESS_*` setting other than those two, which the runner still follows. The re-review of these changes found the last: `CYPRESS_SPEC_PATTERN` can narrow a run to fewer specs and leave it green.

## 12. Left to the builder

- The names and the exact split of page and action functions, within the rules in §5.
- The ESLint selectors that express those rules.
- The runner's internals: how it waits for the server, how it stops it on Windows, and the exact JUnit file and suite names.
- How the guards store and report what they saw, and the opt-out a later test will need for an expected failed request (the `/quality` empty state, in the remaining-pages step).
- Whether `--workers` is worth switching on, once the serial run has been timed.
