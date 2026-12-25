# M1 follow-ups: deferred items and carry-forward notes

M1 (Skeleton) was built on branch `m1-skeleton` from the plan `docs/superpowers/plans/2026-10-17-m1-skeleton.md`. Every task passed a spec and quality review, and a final whole-branch review followed. This note records what those reviews deliberately left for later, so the M2–M5 plans and the M6 content work can pick it up. It adds to the plan's own "Carry-forward notes" section. The note now also records the M1 check-in decisions, what M2 completed, and the carry-forward notes for M3 to M6.

## M1 visual check-in (Thomas, 2026-10-18)

Thomas reviewed the fixture build (`/`, `/work` and the three case-study source labels, at 320, 390 and 1280px in both themes). He approved the visual direction, with the changes below, and asked to discuss something before M2 is planned.

### Changes to make, in the M2 CSS pass and before M4 records the visual baselines

- **Done in M2 (Task 1): fix the mobile gutter at 16px across the phone range,** as spec §7 says. It currently grows to about 19.5px at 390px and 21.5px at 430px (`clamp(var(--gutter), 5vw, 4rem)`). Use `clamp(var(--gutter), 8vw - 2rem, 4rem)` in one shared `--frame-gutter`.
- **Done in M2 (Task 2): "See my work" gets a neutral fill:** solid `--color-text` with `--color-bg` text, in place of the mustard fill. That keeps mustard for links, focus rings and badges, as §7 describes. "Download CV" and "Email me" stay outlined.
- **Done in M2 (Task 2): code blocks scroll sideways instead of wrapping.** Drop `overflow-wrap: anywhere` and `white-space: pre-wrap` from `pre`, and give it `overflow-x: auto`, so identifiers stay whole. The page itself must still never scroll sideways at 320px. Because the block now scrolls, every `<pre>` needs `tabindex="0"` (axe `scrollable-region-focusable`). Prism doesn't add it, so a small rehype plugin must. Assert it in a test, and rewrite the "wrap rather than scroll" comment in `prism.css`.
- **Done in M2 (Task 2): `::selection` becomes a soft mustard tint:** a pale mustard background, with the text keeping its own colour. Check the text's contrast on the tint in both themes.
- **Done in M2 (Task 2): quieter code palette, mustard and greys only.**
  - Keywords stay mustard.
  - Strings, numbers, built-ins, class names and functions use the text colour.
  - Operators and punctuation use the muted grey.
  - Comments stay muted italic.
  - Drop the green and blue `--code-*` values. With fewer colours, distinguish tokens by weight or style only if a sample reads badly.

### Kept as built

- **Both repository links on a case study** ("Repository" in the header and "View the repository" in the source block), as §4.4 mandates.
- **Whole-card links.**
- **One or two featured studies** stretch across the full width, because `auto-fit` collapses the empty tracks. The M2 grid consolidation below already fixes this.

### Not raised at the check-in; the built behaviour stands

- **Duplicate `featuredOrder`** is checked among featured studies only, though §5.2 says "featuredOrder values are unique". This is a deliberate narrowing: the order only matters while a study is featured. **Closed 2026-12-25:** `featured` and `featuredOrder` went with the Work section (the About design, §5.1).
- **Real-mode `/work`** shows no empty-state copy while every study is a draft. The first deploy is in M6, after studies are published. **Closed 2026-12-25:** `/work` is gone, and `/side-projects` always lists the projects of `side-projects.yaml`.

### Noticed while preparing the check-in

- `astro preview` returns 404 for slashed URLs such as `/products/`, because of `trailingSlash: 'never'` (§4.10). The M5 nginx config must 301 them to the slashless form (§10.2), and a container test should cover it.

## M2 (photos)

- **Done in M2 (Task 1): one CSS consolidation pass alongside the album grid.** It must land before M6, because one or two featured studies is a likely real state.
  - Move to a single shared card grid: use `auto-fill` to remove the one-or-two-card stretch and keep the "Other things I build" strip aligned. `.sections`, the heading gap and the grid are currently repeated across `index.astro`, `work/index.astro` and `OtherProjects.astro`.
  - Share one panel recipe (border, radius, surface), currently repeated in SourceBlock, prism.css, CaseStudyCard and ReelRaffleCard. The focus-ring and radius values are also repeated, and the list reset appears in both SiteHeader and SiteFooter.
  - Fix the wrong 24px-target comment at `OtherProjects.astro:48`.
  - Put the tokens and global rules in `@layer base`. The global stylesheet currently loads after component CSS and wins only through scoping specificity.
- **Done in M2 (Task 9):** `src/generated/photos.json` is git-ignored, but §9 runs `lint` (`astro check`) and the unit tests before any build. Don't import it statically from type-checked code, or generate it first.
- **Done in M2 (Task 11):** add browser globals to ESLint for `src/scripts/**`.
- **Done in M2 (Task 11):** script inlining, from the plan's carry-forward. Set `vite.build.assetsInlineLimit` so the lightbox script is never inlined, and assert that there is no inline `<script>`.
- **Done in M2 (Tasks 8 and 9):** dominant-colour placeholders, from the plan's carry-forward. Use a generated stylesheet, not `style` attributes.
- **Done in M2 (Task 10):** make the console guard include the source URL (`message.location().url`), so "Failed to load resource" names the asset.
- **Done in M2 (Task 2):** fix the `astro.config.ts` cacheDir comment: the content store lives in cacheDir for `build` and `check` only, while `astro dev` uses `.astro/`.

## M2 carry-forward notes for M3–M5

- **Re-encoded photos keep their URLs (M5).** Derivative names are `<id>-<width>`, where the id hashes the original. Bumping `PIPELINE_VERSION` re-encodes the derivatives under the same URLs. Under §8.8's `immutable`, one-year cache on `/photos/*`, visitors would keep the old bytes for a year. Before the first deploy, either put the pipeline version in the path, such as `/photos/v1/<album>/…`, or accept that a re-encode needs a cache purge.
- **The real build needs `PHOTOS_DIR` (M5).** `npm run verify` must fall back to `fixtures/photos` with a loud notice (§9). Until Thomas has exports, run the real build locally with `$env:PHOTOS_DIR = 'fixtures/photos'`.
- **URL layout versus the caching rule (M5, final review).** Album pages are built at `dist/photos/<slug>/index.html`, in the same folder as the `<id>-<w>.avif|webp` derivatives. §8.8 gives `/photos/*` `public, max-age=31536000, immutable` and HTML `no-cache`, so a literal `location /photos/` would cache album pages in browsers for a year. In M5, match the derivatives by extension (`location ~* ^/photos/.+\.(avif|webp)$`), or move them under their own prefix. This is separate from the "re-encoded photos keep their URLs" note above.
- **Lighthouse (M5).** Album pages must keep script bytes at or under 15 KB, and the newest album page comes from `src/generated/photos.json` (§8.7).
- **Accessibility (M5).** The axe gate's lightbox-open state (§8.5) should open the first photo of the newest album, by clicking it or with its `#id`.
- **Privacy gate (M4).** `scripts/privacy-scan.ts` can reuse the metadata assertion from `photo-derive.test.ts`.
- **Visual baselines (M4)** should include the lightbox open on `album-newer`.
- **SEO (M3).** An album's `og:image` is its cover's largest WebP. **Closed 2026-12-25.**
- **Quality summary (M4).** `photosWithAlt` comes from the count of photos where `altIsFallback` is false.
- **iOS Safari (Thomas, before M6):** check the full-height lightbox on a real iPhone with Safari's dynamic toolbar. It passes in the iPhone 14 emulation only.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The iPhone 14 emulation went with Playwright. No machine now tests Safari's own focus behaviour or the phone emulations, so this check matters more (design §7 and §8).
- **Lightbox announcements (M5 a11y):** the counter is a polite live region, so screen readers hear "2 / 3" (often read as "2 slash 3"), but not the photo's alt text or caption. Consider announcing "<alt>, photo 2 of 3".
- **Lightbox hash timing:** the hash follows a move after a 250 ms pause, which keeps WebKit's history rate limit at bay. Opening and closing update it at once. A copied URL within 250 ms of a move points at the previous photo.

## M3 (about, 404, quality, SEO)

- **BaseLayout tests:** title composition, the meta description (case studies use `summary`, §4.10), `lang`, and `main#main`. Fold these into the SEO work. **Closed 2026-12-25** in `tests/unit/layout.test.ts`.
- **Wide Markdown tables** (GFM is on) scroll the page sideways at 320px. Add a `.prose` table wrapper or overflow rule before real studies are published. **Closed 2026-12-25** in `src/lib/scrollable-tables.ts`.
- Give the web-URL error message and the non-empty-string helper one shared home. Today they are duplicated across content-schemas.ts and site-config-schema.ts. **Closed 2026-12-25** in `src/lib/schema-helpers.ts`, which four files now import.
- **Console-guard opt-out** (an option fixture), needed for the §8.3 `/quality` test that intercepts a 404. **Closed 2026-12-25** with `siteActions.expectFailedResponse`.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The `/quality` test will need a way to expect one failed request; `cypress/support/guards.ts` has none yet. **Closed 2026-12-25** with `siteActions.expectFailedResponse`.
- Extend the scaffold checks to `src/content/about.md` and `src/content/side-projects.yaml`. The About page shows a `TODO(thomas)` from its front matter, and nothing fails the build on one (the About design, §5.4).
- Copying `fixtures/quality/summary.json` only in fixtures mode needs a build hook or a per-mode `publicDir`. **Closed 2026-12-25** in `scripts/quality/fixture-summary.ts`.
- `Astro.site` inside `getStaticPaths` is deprecated; use `import.meta.env.SITE`. **Closed 2026-12-25**: the layout reads `import.meta.env.SITE`.
- Add a fixture diagram, and assert that Markdown images carry no `style` attribute. **Closed 2026-12-25**: `fixtures/content/case-studies/fixture-public/diagram.svg`, tested in `cypress/e2e/case-study.cy.ts`.
- **Aligned GFM tables carry an inline style (M3, final review).** Sätteri renders `|:--|--:|` as `<th style="text-align: left">`, and `style-src 'self'` blocks it. Right-aligned number columns are likely in the "Results" sections. Fix it with a hast plugin, like `src/lib/focusable-pre.ts`, that turns the style into an `align-left`, `align-center` or `align-right` class. Add an aligned table to a fixture study so the existing `[style]` e2e check covers it. **Closed 2026-12-25** in `src/lib/scrollable-tables.ts`.

## M4 / M5 (gates, container)

- **Playwright config:** one `playwright.config.ts` with a global `webServer` and a single JUnit path won't fit the prod, container and release projects. Use separate config files, or start the `webServer` conditionally.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The runner's pass table (`scripts/e2e/passes.ts`) is where a prod, container or release target would be added. A target's URL would replace `SITE_URL` in `scripts/e2e/server.ts` and `baseUrl` in `cypress.config.ts`, which are two separate constants today.
- **`offlineRouting` treats only `localhost` as local.** Compare against `baseURL`'s origin, so a `TARGET_URL` on `127.0.0.1` or a container host works.
  - **Closed 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The network guard compares origins (`cypress/support/request-kind.ts`).
- **Placeholder gate:** add a release check that fails on `TODO(thomas)` or `linkedin.com/in/TODO`. The links gate skips linkedin.com by design.
- Guard self-tests: use `test.fail()` specs for `consoleGuard` and `offlineRouting`. Document the known limit that an external request fired as a test's very last action can be missed.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). Still deferred to the gates milestone. Cypress has no `test.fail()`, but a test can expect its own failure with `cy.on('fail', …)` and `done`. The final review of the Cypress branch tried that in a scratch copy, in Chrome, Firefox and WebKit, for a strict query, the console guard and the network guard: each test passed when the refusal came with the expected message and failed when it did not. So the self-check can be a small spec in the ordinary run, in a folder and a lint block of its own (it needs `cy`), with a wider `specPattern`. The guards' last check, in `afterEach`, cannot be expected this way. The known limit is documented in `cypress/support/guards.ts`.
- Guard `page.unrouteAll` in the `offlineRouting` teardown with `if (!page.isClosed())`.
  - **Closed 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). Nothing is torn down by hand: Cypress drops intercepts between tests.
- Use `expect.poll` for the skip-link bounding-box read (`layout.spec.ts`).
  - **Closed 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The width is read through `.invoke()`, which retries.
- Make the hero page-object locator independent of the fixture name.
- Move the `linkWithText` test helper into `tests/support/`; it is copied in three component tests.
- Check that the Playwright Docker image's Node is at least 24.16, because `engine-strict` is on. Decide on npm's esbuild `allowScripts` notice when the CI image is set up.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The image is now `cypress/included`: check that its Node is at least 24.16. The `allowScripts` notice now also covers `cypress` and `playwright-webkit`, whose install scripts download what the suite runs in. On Linux the `webkit` pass also needs `npx playwright install-deps webkit`.
- **Code-token contrast:** confirm axe covers a real page with a code block, or add a unit test that parses `tokens.css`.
- Keep `--ignore-lock` wherever a harness starts `astro preview`.
- **Strict queries need the self-check too (2026-12-24,** [Cypress design](../specs/2026-12-24-cypress-e2e-design.md)**).** The self-check that the "Guard self-tests" item defers should cover the strict queries in `cypress/support/strict-queries.ts` as well as the guards. Nothing committed proves that either still refuses.
- **The console guard hears `console.error` only (2026-12-24,** [Cypress design](../specs/2026-12-24-cypress-e2e-design.md)**).** The Playwright guard heard every error the browser's console reported, including the browser's own messages (a CSP violation, a refused MIME type, a failed integrity check). Nothing on the fixture build is known to produce one today: the Playwright suite passed there with that guard, and a failed response or an uncaught error still fails a test, through the network guard or Cypress. The smoke gate's "no CSP violations" check therefore needs another way to hear them. Worth trying there: a `securitypolicyviolation` listener and a capture-phase `error` listener on the window, added where the guard wraps `console.error`. Cypress strips the CSP header unless `experimentalCspAllowList` is set (design §4.10), so such a listener hears a violation only where that setting keeps the policy.
- **The first Linux run of the browser suite (2026-12-24,** [Cypress design](../specs/2026-12-24-cypress-e2e-design.md)**).** The suite has only run on Windows, and none of this has been tried. (1) Scrollbars: `cypress.config.ts` sets Firefox's `ui.useOverlayScrollbars`, and every sideways-scroll test fails on its layout-width line if a platform ignores it. WebKit's are unknown there, and the same line will say. (2) To Cypress, `chrome` is Google Chrome itself, not Chromium or Chrome for Testing, so the image must carry it; `cypress/included` does on x86-64. (3) The WebP fallback is exercised by the `webkit` pass because Playwright's WebKit for Windows asks for WebP. Nothing asserts which format a pass used, so if the Linux build takes AVIF, no pass exercises the fallback and no test says so: add an assertion to the `webkit` pass once CI shows which it takes. (4) A browser's own background requests go through Cypress's proxy, and one would fail whichever test is running, naming the URL. None appeared on Windows. Switch one off in `before:browser:launch`; do not widen the guard. (5) Cypress's own system packages and Xvfb, beside WebKit's.
- **The runner follows every other `CYPRESS_*` setting (2026-12-24,** [Cypress design](../specs/2026-12-24-cypress-e2e-design.md)**).** It refuses to start while the environment sets Cypress's base URL or retries, and `test:e2e` fails a pass that ran at another viewport, against another address or with retries on. Nothing else is checked, so the environment can still change what a green run means. With `CYPRESS_SPEC_PATTERN=cypress/e2e/home.cy.ts`, `npm run test:e2e -- --pass chrome` printed `chrome 9 passed, 0 failed, 0 pending` and exited 0. With `CYPRESS_SPEC_PATTERN='cypress/e2e/{layout,lightbox}.cy.ts'`, a full run exited 0 on 22, 21 + 1, 22 and 17 + 5 tests: those two specs hold every pending test, so each pass's pending count was still right. Close it before CI trusts the exit code alone. There are two ways. One is to pin the number of tests in a run of the whole suite (98 in every pass on 2026-12-24, beside each pass's `pending` in `scripts/e2e/passes.ts`): it also catches a spec that stops matching the pattern, and it costs a changed number whenever a test is added or removed. The other is to refuse more names in `scripts/e2e/environment.ts` (`specPattern`, `excludeSpecPattern`, `testIsolation`): it costs nothing later, and it catches only what is on the list.

## Deferred from the M2 reviews

- **Warm builds (before M6).** Every original is read twice and fully decoded once, even when every derivative is cached (`scripts/photos/pipeline.ts`, `scripts/photos/derive.ts`). On a NAS share, every `npm run dev` start can take minutes. Skip the second read when every `<id>-<w>.<ext>` for `widthLadder(width)` is cached, and optionally cache `describeImage` and the EXIF per id.
- **Unicode filenames (before M6).** Matching `album.yaml` keys and `cover` to filenames doesn't normalise Unicode, so a name stored in NFD (as macOS writes it) won't match a key typed in NFC. Use `.normalize('NFC')` before `.toLowerCase()`.
- **Drafts, defence in depth (M5).** A dev run leaves drafts in `public/photos` and `src/generated/photos.json`, and only the npm `&&` chain stops a bare `astro build` from publishing them. Option: `--dev` writes a marker file that `loadPhotoManifest` refuses in a production build.
- **Lightbox sizes (M5, performance).** `sizes="100vw"` makes a portrait photo on a wide desktop fetch the largest rendition. Use a size based on the aspect ratio.
- **Cache housekeeping.** Old `v<N>` folders in `PHOTOS_CACHE_DIR` are never pruned.
- **README.** Add a sentence saying symlinked folders inside an album are reported as unsupported files.
- **Unrecognised system files.** `ehthumbs.db` and macOS `Icon` files fail as unsupported, because they aren't on the ignore list. Add them if Thomas's share has them.
- **Tests (M4).** Add a clock-based test (Playwright's `page.clock`) proving that closing the lightbox cancels a pending hash write. Assert `aria-atomic` on the counter.
  - **Restated 2026-12-24** ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)). The clock-based test uses `cy.clock()` and `cy.tick()`.
- **Accessibility (M5).** Consider `aria-haspopup="dialog"` on the album thumbnails. Holding Enter on a thumbnail may cycle the lightbox open and closed with history writes, which only leaves a stale hash. The counter announces "2 / 3" but not the alt text (already noted).

## M6 (content), for Thomas

- Supply the inputs in §15, including `public/cv/thomas-southcott-cv.pdf` (the "Download CV" link points there) and the real LinkedIn URL. **2026-12-25:** the Elden-Ring-Fullscreen-Map line is written, from the repository's README, and is his to read.
- When a study leaves draft, the checker and build fail on leftover `<!-- prompt: … -->` markers, `TODO(thomas)` placeholders and misspelt frontmatter keys.
- If a study uses `h4` headings, add `.prose` spacing for them.

## Cypress suite: small things left as they are (2026-12-24)

From the reviews of the Cypress branch ([design](../specs/2026-12-24-cypress-e2e-design.md)). None is known to hide a failure.

- **`e2e:open` takes no pass,** so it always opens at 1280×720. Accept `--pass` with `--open` and hand that pass's viewport to `cypress.open`. It needs a check by hand in the interactive runner.
- **The runner handles no signal.** Killed on its own, it leaves `astro preview` on port 4321. The next run refuses to start and says why.
- **Runner, smaller still.** Cypress's per-spec `run.error` is not read, so a spec that fails to load has no line of its own under the summary. A pass that ran tests and wrote no JUnit file stays green. An unexpected error is printed as its message only, without its stack. A listener on port 4321 that never replies ends in "Nothing answered", which does not say that the port is taken. Only `/` is compared with the build, so a server with the same home page and other pages that differ would be accepted.
- **The runner's tests.** Nothing tests the call to `serves` inside `startPreview`. Give `startPreview` a seam when the pass table gains targets, and make the base URL part of a pass then. The polling test may not prove polling on Windows, where a refused connection takes about two seconds.
- **Lint.** The rules report the usual ways to cross a layer, not every one (the README's known limits give an example). A row in `tests/unit/cypress-layers.test.ts` covers a rule, not every name in its list. `expect(x).to.contains('y')` in a spec is reported with the message for a query. `this.retries(2)` inside a test is not reported, and need not be: Cypress fails such a test itself ("Mocha `this.retries()` syntax is not supported"). An `.eq()` straight after another Chai call, as in `expect(a).to.be.a('string').eq('x')`, is reported as a pick; no spec has one. The ban on `assert` in an action and three of the plugin's preset rules have no row of their own (the fixed-wait row shows that the preset is wired in). `cypress/no-async-before` reports only a hook that has a title, which may be worth a report to `eslint-plugin-cypress`.
- **Served-page checks.** The checks that a page ships no `style` attribute and no `style` element have no committed control that finds one, because no fixture page has either.

## Product pages: carried forward (2026-12-24)

From the [design](../specs/2026-12-24-product-pages-design.md), §11 and §14, and from building it.

- **Reel Raffle's page is written and not in git.** `src/content/products/reel-raffle.md` and its screenshot folder sit in the working tree, untracked, for Thomas to read, change and add (the design, §12.9). The page is marked `draft: true`, so no build shows it, and it holds `TODO(thomas)` placeholders, so the content check refuses it once that flag comes off until he has dealt with each. Until then every build shows three products.
- **Reel Raffle has no screenshots of the app itself.** Its pictures are of the public pages. The hat, a draw and a review are behind a login, and wait for a demo account or for Thomas to take them.
- **The gates of roadmap step 6 should take in a product page**: visual regression, accessibility and Lighthouse, as they take in a case study.
- **A product page's social image is its lead screenshot**, when the SEO work of roadmap step 3 adds social images.
- **No test reads the real pages' HTML.** The browser tests see the fixture build. A real product page that gained a `style` attribute or a script, for example from a table written as HTML inside Markdown, would pass every check here. Each real page was checked by hand when it was added. The checks against the built site in roadmap step 6 should cover it.
- **Nothing checks that a screenshot still matches its product.** Each screenshot folder's `README.md` says how to retake its pictures.
- **A product's `order` is unique among published products only.** A draft may share one, and under `npm run dev` the two then sort by name.
- **No browser test holds a picture back.** A tall lead screenshot takes its height from its `height` attribute, so its box is the same before its picture arrives as after, and the page below it does not jump. The browser test pins the rule that does it (in a window too narrow for the picture, the box keeps that height) and not the moment itself, because Cypress's `visit` waits for the pictures. Measured by hand on 2026-12-24, with the picture held back: on the fixture page in Chrome 159 and Playwright's WebKit, and on a copy of its rules in Firefox 159. The rule's cost is a band above and below the picture wherever the window is too narrow for the width that goes with the capped height. A phone capture meets that only in an unusually tall, narrow window. A tall lead much nearer to square meets it on a phone held upright: by calculation, a picture 1000 by 1100 in a window 390 by 844 is drawn about 356 by 392 inside a box 675 tall. Before this rule that picture had no bands on a phone, and a wide empty panel on a desktop. So far only the fixture product has a tall lead. One way out, not tried: a spacer that has the picture's size from its attributes at once (an empty `<canvas>`), with the picture laid over it.
- **The side-project list repeats a product under its old name.** `src/content/other-projects.yaml` still lists AutoStreamDeck, which is Open Macro Builder under its earlier name, so the real `/work` page names that product twice: in the Products strip and under "Other things I build". import-photos, which has an unwritten case study in `src/content/work/`, is the earlier Python version of AIM, and Thomas is happy to list it as a side project. Both facts are from him (2026-12-24). He asked to settle which side projects the site shows once the product pages were built, so nothing here changes the list or that case study. **Closed 2026-12-25:** AutoStreamDeck was removed from the list.
- **Which icon file a browser asks for was checked by hand (2026-12-24),** in fresh profiles: Chrome 159 asked for `/favicon.svg` and never for `/favicon.ico`; Firefox 159 asked for `/favicon.svg` and `/apple-touch-icon.png` and never for `/favicon.ico`. Safari was not checked, and is reported to take the `.ico` whatever else is declared. `favicon.ico` is the studio's own file, copied byte for byte from the Open Macro Builder repository: nine sizes and 165 KB. If Safari does fetch it, a cut of 16, 32 and 48 pixels would be far smaller.
- **The unit suite has run on Linux once (2026-12-24).** In a `node:24-bookworm-slim` container, on the committed files at `570d9df` after `npm ci`: 688 passed of 688. That is the working tree's 691 less the three checks of the untracked Reel Raffle screenshots. Two tests could have differed there, and did not: the touch icon's pixel comparison and the `en-GB` sort. The browser suite has still only run on Windows.
- **Left by the reviews, none known to hide a failure.** The duplicate-`order` loop in `scripts/content/product-rules.ts` paralleled the `featuredOrder` one in `case-study-rules.ts`, which went on 2026-12-25, so that loop now stands alone. `ProductHeader.astro`'s column and facts row parallel `CaseStudyHeader.astro`'s: share them when a third user appears. Only the filled button's background has a browser test; the outline buttons' border, text colour, missing underline and 44px height have none, and wait for the visual-regression gate. No test renders the home page with no products, so removing the guard in `src/pages/index.astro` would leave every suite green. The full-size PNG a screenshot links to is re-encoded by `getImage` and can be larger than its source (`aim/job.png`: 2.0 MB against 1.37 MB); it is fetched only when a visitor opens it, and linking the original needs a check that the build keeps that file. A screenshot named with an upper-case `.PNG` fails the "holds only Markdown and PNG files" test, whose message then calls a PNG neither. The 320px sideways-scroll test of the product pages sits with the other pages' in `cypress/e2e/case-study.cy.ts`, so a product page that scrolls sideways fails under "Case study", naming its path.

## Tooling on Thomas's machine

- **Vitest and a lower-case drive letter (2026-12-24).** On Windows, Vitest fails to load every test file when it is started from a working directory whose drive letter is lower case (`c:\…`), with `TypeError: Cannot read properties of undefined (reading 'config')`. It was found during the Cypress work ([Cypress design](../specs/2026-12-24-cypress-e2e-design.md)) and is older than it. Start from `C:\…`. Worth a look, and perhaps a report upstream.
- **npm can drop the `playwright` command when the Cypress branch is pulled (2026-12-24).** `@playwright/test` has gone, and `playwright-webkit` now provides the `playwright` command. In a checkout that still has the old packages installed, the first `npm install` removes the command along with the old package, and a second one puts it back. `npm ci` gets it right in one go. Seen with npm 11.19 in a scratch copy. Only the README's fallback commands use it (`npx playwright install webkit`, and `npx playwright install-deps webkit` on Linux). Perhaps worth a report to npm.

## About page and side projects (2026-12-25)

- The headshot is in the schema and is not drawn yet (the About design, §12).
- The 404 page, `/quality`, SEO and metadata are the rest of roadmap step 3. **Closed 2026-12-25.**
- The browser tests never see real content, so a `style` attribute or a script in the real About page or a real case study, such as one from a table written as HTML inside Markdown in the bio, is caught only by the hand check Task 4 of the plan made, until the built-site gates of roadmap step 6.
- The CV button on `/about` and in the hero points at `public/cv/thomas-southcott-cv.pdf`, which is not in the repository yet.
- **A schema change can leave Astro's content store stale.** Task 3 of the plan changed the About schema in `src/lib/content-schemas.ts` and touched neither `src/content.config.ts` nor `src/content/about.md`, and the real build then failed on `/about` with `reading 'length'`: the store still held the entry as it was parsed before the schema gained `history` and `skills`. A fresh checkout is unaffected. After changing a schema, build once with `npm run build -- --force`, or delete `.astro/` and the two `node_modules/.astro-*` folders.
- **The Cypress write-up is written and kept out of git,** in `.superpowers/research/side-projects/cypress-framework/page.md`, a folder git ignores. It is not laid over the committed stub: a changed tracked file is picked up by `git commit -a`, and git will not switch branches over it. To read it as a page, copy it over `src/content/case-studies/cypress-framework.md` and run `npm run dev`. From then on it is a change to commit, or to drop with `git restore`.
- **Three sections of the original spec still name `/work`** and are to be read with `/side-projects` in its place when they are built: §4.9 (the 404 page links to Home, Work and Photos, and the header now has Products, Side projects, Photos and About), §8.7 (Lighthouse takes "the first case-study page found under `dist/work/`", and the real build may have no case-study page at all, so that rule needs another page to fall back on) and §8.8 (the container's routing checks use `/work/<slug>`).
- **Nothing checks that the CV file exists.** `site.cv` is a required path, and `/about` shows its button whatever `openToWork` says. Add "the file `site.cv` points at is in `public/`" to the placeholder gate (M4 / M5 above).
- **Nothing stops a project being listed twice,** once from `side-projects.yaml` and once as a case study. The About design (§3.2) treats the two as exclusive. A content-check rule could compare the names.
- **A cheaper guard for aligned tables.** A content-check rule that fails on a table delimiter row with `:--` or `--:`, in a published Markdown file and in `about.md`, would catch the inline style without a browser. The plugin under M3 above is the fuller fix. **Closed 2026-12-25.**
- **The Jenkinsfile should build with `--force` or on a clean workspace,** because of the stale content store described above: every schema lives in an imported module, so any schema change can leave a kept workspace's store stale.

## Remaining pages (2026-12-25)

- The 404 page has no canonical link and no `og:url`, so the link gate must not expect either there. The container has to answer an unknown address with `404.html` and status 404, as `astro preview` does.
- The browser tests stub the 204 that the container will give for a missing summary. Nothing gives a real one until the container exists.
- The summary's `builtAt` must be a date and time with a zone, which is what `new Date().toISOString()` writes. The parser refuses any other form, because browsers disagree about them. It also checks the fields itself and refuses a date or a time that does not exist, such as 30 February or 24:00, because one engine rolls 30 February over into March and another refuses it.
- `/quality`'s script is about 1.7 KB compressed, against a budget of 15 KB. A unit test stops it importing anything but the three quality modules.
- `public/og-default.png` is drawn in the machine's own sans-serif, so it is drawn by hand with `npm run icons` and committed, and no test compares its letters.
- A table written as HTML inside Markdown is not wrapped and keeps its `style` attribute. A table's box and a code block take focus with no name (the [finishing design](../specs/2026-12-25-finishing-design.md), §9, call 13).
- The JSON-LD on the home page repeats the site config's LinkedIn link, which is still a placeholder.
- `npm install` reports audit findings in the dependency tree as it stands (21 when the sitemap integration was added on 2026-12-25), none of them in a package this work added, and nobody has read them yet.
