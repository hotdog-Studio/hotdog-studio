# hotdog.studio

The source of [hotdog.studio](https://hotdog.studio), Thomas Southcott's portfolio. It is a static [Astro](https://astro.build) site of product pages, side projects, an About page, photography albums and a public quality report, built to be evidence for its own message: the repository carries a real test suite and quality gates. The design is in the [design spec](docs/superpowers/specs/2026-10-14-hotdog-studio-portfolio-design.md), as changed since by the designs for the [Cypress tests](docs/superpowers/specs/2026-12-24-cypress-e2e-design.md), the [product pages](docs/superpowers/specs/2026-12-24-product-pages-design.md), the [About page and side projects](docs/superpowers/specs/2026-12-25-about-and-side-projects-design.md) and the [remaining pages, the container and the gates](docs/superpowers/specs/2026-12-25-finishing-design.md).

## Prerequisites

- Node 24.22, the version pinned in `.node-version`. The minimum is 24.16, because `eslint-plugin-astro` and `astro-eslint-parser` need it. `.npmrc` sets `engine-strict=true`, so `npm ci` and `npm install` refuse to run on anything older, rather than installing a lint toolchain on a Node it does not support.
- Install the dependencies with `npm ci`.
- `npm ci` also downloads Cypress and Playwright's WebKit build. If npm has not run the install scripts of `cypress` and `playwright-webkit` (npm 11 warns that they are "not yet covered by allowScripts"), `npx cypress install` and `npx playwright install webkit` fetch the same downloads.
- `npm run test:e2e` also needs Chrome, and Firefox 140 or newer, installed on the machine.
- On Linux, Cypress needs the system packages that its documentation lists (the `cypress/included` Docker image has them), and the `webkit` pass also needs those that `npx playwright install-deps webkit` installs. The suite has only been run on Windows so far.

## Build modes

`SITE_MODE` selects what a build reads and where it writes. `real` is the default, and an unset or empty value means the same. It builds into `dist/`. `fixtures` builds into `dist-fixtures/`, so it never overwrites the real build. Any other value fails the build rather than silently falling back to the real site.

## Scripts

| Script                      | What it does                                                                                                                                                                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`               | Processes the photos (drafts included), then starts the Astro dev server on <http://localhost:4321>. Drafts show here and nowhere else. Without `PHOTOS_DIR` it uses the fixture photos.                                                                         |
| `npm run build`             | Runs `npm run check:content` and `npm run photos`, then builds the real site into `dist/`. Drafts are left out. It needs `PHOTOS_DIR`.                                                                                                                           |
| `npm run build:fixtures`    | Runs the same build with `SITE_MODE=fixtures`, reading `fixtures/` (photos included) and writing `dist-fixtures/`.                                                                                                                                               |
| `npm run photos`            | Runs only the photo pipeline: scans the albums, writes the derivatives to `public/photos/` and the manifest to `src/generated/`. In real mode it needs `PHOTOS_DIR`, and it leaves drafts out (only `npm run dev` includes them).                                |
| `npm run fixtures:photos`   | Regenerates the committed fixture photos in `fixtures/photos/`. You rarely need this.                                                                                                                                                                            |
| `npm run fixtures:products` | Regenerates the committed fixture screenshots in `fixtures/content/products/`. You rarely need this.                                                                                                                                                             |
| `npm run icons`             | Draws `public/apple-touch-icon.png` and `public/og-default.png` from `public/favicon.svg`. Run it after changing the icon, or your name in `src/site.config.ts`. The name is drawn in the machine's own sans-serif, so look at the picture before committing it. |
| `npm run preview:fixtures`  | Serves `dist-fixtures/` on <http://localhost:4321>. Build it first.                                                                                                                                                                                              |
| `npm run lint`              | Runs `astro check`, a type check of `cypress/`, ESLint (no warnings allowed) and Prettier's check, then checks the case studies and the products.                                                                                                                |
| `npm run format`            | Rewrites every file with Prettier.                                                                                                                                                                                                                               |
| `npm run test:unit`         | Runs the Vitest unit and component tests and writes a JUnit report to `reports/junit/unit.xml`.                                                                                                                                                                  |
| `npm run test:e2e`          | Runs the Cypress suite against the fixture build in four passes and writes `reports/junit/e2e-<pass>.<hash>.xml`.                                                                                                                                                |
| `npm run e2e:open`          | Serves the fixture build and opens Cypress's interactive runner.                                                                                                                                                                                                 |
| `npm run check:content`     | Checks the current mode's case studies and products against the content rules and fails on any error.                                                                                                                                                            |

## CI order

CI runs these steps in order, and each exits non-zero on failure. They are steps 1 to 6 of the CI contract in section 9 of the design spec. The contract's later steps (container images, tests against the running site and the quality report) are not built yet.

1. `npm ci` installs the locked dependencies.
2. `npm run lint` runs the static checks.
3. `npm run test:unit` runs the unit tests.
4. `npm run build:fixtures` builds the fixture site.
5. `npm run test:e2e` tests that fixture build in the browser.
6. `npm run build` builds the real site. It needs `PHOTOS_DIR` set (see [Photos](#photos)) and fails before building without it.

Step 5 serves what step 4 built, so keep that order.

## Viewing the site

- **Fixture build.** Run `npm run build:fixtures`, then `npm run preview:fixtures`, and open <http://localhost:4321>. It uses made-up products, side projects, case studies that cover every source label and a made-up work history, so the site looks complete without any real content. It also ships a made-up pipeline summary, so `/quality` shows a passing run there. The real build ships none, and `/quality` says so and links to the repository.
- **Real content, drafts included.** Run `npm run dev`, which uses real mode. A case study marked `draft: true` in its front matter shows under `npm run dev` and nowhere else, because `npm run build` and `npm run build:fixtures` both leave drafts out.

`astro dev` keeps its content store in `.astro/`, which every mode shares, so switching `SITE_MODE` between dev sessions can print a harmless duplicate-slug warning.

Astro keeps what it has parsed from the content files between runs. It parses a file again when that file changes, and starts again from nothing when `src/content.config.ts`, the Astro config or the Astro version changes. A change to a schema in `src/lib/content-schemas.ts` is none of those, so after one, build once with `npm run build -- --force`, or delete `.astro/` and the two `node_modules/.astro-*` folders, which also covers the fixture build. Without that, a build can fail on an entry still held as the old schema parsed it.

## Writing content

The site's words live in two places:

- `src/content/` holds the product pages (`src/content/products/`, one Markdown file each, named by its address under `/products`, with the product's screenshots in a folder of the same name beside it), the side projects (`src/content/side-projects.yaml`, a list of names, descriptions and repositories, and `src/content/case-studies/`, one Markdown file for each side project that has a write-up, named by its address under `/side-projects`) and the About page (`src/content/about.md`: the work history and the skills in its front matter, the bio in its body).
- `src/site.config.ts` holds your name, job title, tagline, pitch, email, links, CV path, the repository's address (`repository`, which `/quality` links to when no results were published with a build) and the open-to-work banner.

When you write a case study:

- Keep `draft: true` in its front matter until it is finished. A draft shows under `npm run dev` and nowhere else, so you can preview it without publishing it.
- Before a study leaves draft, remove every `<!-- prompt: … -->` comment and every `TODO(thomas)` placeholder. The content check fails the build while a published study still has either.
- Front matter keys are strict. A misspelt key, such as `liveURL` for `liveUrl` or `Draft` for `draft`, fails the build instead of being ignored.
- Quote any YAML value that contains `: `, as the scaffolded summaries are, for example `summary: 'Flaky tests: how I fixed them'`. Inside single quotes, write an apostrophe as `''`. An unquoted `: ` fails the build, which names the line and column.
- The body has no required sections. `order` places the study in the side-project list, lowest first, ahead of the projects from `side-projects.yaml`.
- Keep at least one file in `src/content/case-studies/`, even a draft. The content check fails on a folder with none.

When you write a product page:

- The front matter keys are in §5.1 of the [design](docs/superpowers/specs/2026-12-24-product-pages-design.md). They are strict, as a case study's are. `licence` is spelt the British way and is required with `repo`. A product with no `repo` is shown as private source.
- The body has exactly three sections, in this order: `## What it does`, `## How it's built`, `## How it's tested`.
- Give every product its own `order`. The content check fails when two published products share one.
- `draft: true`, the prompt comments and the `TODO(thomas)` placeholders work as they do for a case study.
- Screenshots are PNG files in the product's folder, listed under `screenshots` with their alt text. The first is the lead. The build turns them into AVIF and WebP, and the PNG is the full-size picture a visitor can open. A unit test fails on a screenshot that carries anything but the picture (a text chunk, EXIF, a timestamp, a colour profile), so save them without. Each folder's `README.md` says how its pictures were taken.

When you edit the About page:

- `history` is a list of roles, shown in file order, so put the newest first. A role needs `employer`, `title` and `period`. `summary` and `points`, a list, are optional.
- `skills` is a list of groups. A group needs a `group` name and at least one of `items`.
- The keys are strict, as a case study's are.
- Nothing checks `about.md` or `side-projects.yaml` for `TODO(thomas)`, and the pages show one where they find it. Read both pages before a deploy.

In any of these Markdown files, a table may have aligned columns (`:---`, `:---:` or `---:`). The build puts every Markdown table in a box that scrolls sideways and turns the alignment into a class (`src/lib/scrollable-tables.ts`). A table written as HTML gets neither, so write tables in Markdown.

After editing, run `npm run format`. `npm run lint` checks the formatting too, Markdown included, and fails on any file that Prettier would change.

## Search engines and link previews

- Every page gets its Open Graph tags from the layout, and a canonical link unless it asks not to be indexed.
- The picture a link preview shows is a product page's lead screenshot, a case study's `cover` when it has one, or an album's cover photo. Every other page's is `public/og-default.png`. A case study's `cover` must be a PNG or a JPEG, because the picture for link previews is made from it and an SVG stops the build.
- The home page carries a JSON-LD description of the person, from the site config.
- `@astrojs/sitemap` writes the sitemap, and `public/robots.txt` names it at the site's own address, which a unit test holds.
- The 404 page is left out of the sitemap, asks not to be indexed and has no canonical link and no `og:url`.

## Photos

Photos never live in the repository. They sit in a folder outside it, with one sub-folder per album, and `PHOTOS_DIR` points at that folder. The pipeline (`scripts/photos/`) turns each album into resized AVIF and WebP files with all metadata stripped, plus a manifest the pages read. Run it on its own with `npm run photos`; `npm run dev` and `npm run build` run it first.

```
D:\Photos\hotdog-studio\
  iceland-2025\
    album.yaml
    DSC01234.jpg
    DSC01240.jpg
```

The folder name is the album's URL slug, so it may only use lower-case letters, digits and hyphens. Each album needs an `album.yaml`:

```yaml
title: Iceland 2025
date: 2025-06-14 # orders albums, newest first
description: Optional one-liner
cover: DSC01234.jpg # optional; defaults to the first photo
showExif: true # optional, default true
draft: false # optional, default false
photos: # optional per-photo metadata, keyed by filename
  DSC01234.jpg:
    alt: Black sand beach at Reynisfjara under low cloud
    caption: Optional caption
```

- **Formats.** `.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff` and `.webp`, in any letter case. Anything else, RAW and HEIC included, fails the build with a list of the files, so export those as JPEG from your editor first.
- **Alt text.** A photo without `alt` gets `<Album title>, photo <n> of <m>` and the build prints a warning naming the album and the files. Write real alt text for every photo before publishing.
- **Drafts.** An album with `draft: true` shows under `npm run dev` and nowhere else. A build never publishes it, but its folder and `album.yaml` must still be valid, so a HEIC file or a bad `album.yaml` inside a draft album still fails the build.
- **Privacy.** The derivatives carry no EXIF, location or camera serial number. Only the camera, lens, focal length, aperture, shutter speed, ISO and date go into the manifest, and the lightbox shows the camera, focal length, aperture, shutter speed and ISO (not the lens or the date) unless `showExif: false`.
- **Problems.** The pipeline reports every problem it finds in a pass, and writes nothing until they are fixed. Folder and `album.yaml` problems come first; unreadable and duplicate photos (two identical files in one album) come in the next pass.
- **Cache.** Encoding AVIF is slow, so finished derivatives are cached in `.cache/photos/`, keyed by the photo's content. Set `PHOTOS_CACHE_DIR` to keep the cache somewhere else, such as a folder that survives CI workspace clean-ups. Delete the folder to force a full re-encode.
- **Fixtures.** `npm run build:fixtures` always uses the made-up photos in `fixtures/photos/`, whatever `PHOTOS_DIR` says. `npm run dev` falls back to them when `PHOTOS_DIR` is unset, but `npm run build` never does, because it would publish them as yours. `npm run fixtures:photos` regenerates them.

In PowerShell, set the variables for the current window, then run the commands:

```powershell
$env:PHOTOS_DIR = 'D:\Photos\hotdog-studio'
$env:PHOTOS_CACHE_DIR = 'D:\Photos\.cache'
npm run build
```

## End-to-end tests

The browser tests are written in Cypress and took over from a Playwright suite. The reasons, and what the change costs in coverage, are in the [design](docs/superpowers/specs/2026-12-24-cypress-e2e-design.md).

They test the fixture build, never the real site or the dev server.

1. Build the fixtures with `npm run build:fixtures`. The suite serves whatever is in `dist-fixtures/`, so run this first, and again after any change to the site.
2. Run the suite with `npm run test:e2e`. The runner (`scripts/e2e/`) starts its own preview server on port 4321 and stops it at the end. It refuses to start if anything already answers there, so stop `npm run dev` or `npm run preview:fixtures` first. It also refuses to start while `CYPRESS_BASE_URL` or `CYPRESS_RETRIES` is set in the environment: Cypress lets the environment beat a project's own settings, and either would change what a run means. Once its server answers, it refuses to run unless the home page served there is, byte for byte, the one in `dist-fixtures/`.

### Passes

A full run is four passes, one after another, and each runs every spec. On the Windows machine the suite was written on, two full runs on 2026-12-24 took 142 and 202 seconds from start to finish. The WebKit pass made the difference: 37 seconds in the quicker run and 91 in the slower.

| Pass           | Browser                                              | Viewport |
| -------------- | ---------------------------------------------------- | -------- |
| `chrome`       | Chrome                                               | 1280×720 |
| `firefox`      | Firefox                                              | 1280×720 |
| `chrome-phone` | Chrome                                               | 390×844  |
| `webkit`       | WebKit, Playwright's build (experimental in Cypress) | 1280×720 |

`chrome-phone` is a phone-sized window, not an emulated phone. A pass fails if a test fails, if it cannot start, if it runs no tests, or if a failed hook makes it skip tests. It also fails if Cypress reports that it ran at a viewport other than its own, against an address other than the runner's server, or with retries on. In a run of the whole suite it fails as well if the number of pending tests is not the one given under "What is simulated".

```
npm run test:e2e -- --pass chrome
npm run test:e2e -- --spec cypress/e2e/home.cy.ts
```

The first runs one pass, and `--pass` can be given more than once. The second runs one spec in every pass. To work on a test, `npm run e2e:open` serves the fixture build and opens Cypress's interactive runner. It opens at the desktop size, 1280×720, whichever pass a failure came from.

### Three layers

- **Pages** (`cypress/pages/`) only say what is there: elements, and facts read from the page. Selectors and roles live here.
- **Actions** (`cypress/actions/`) only do what a visitor does, such as visiting, clicking, pressing a key or resizing the window.
- **Specs** (`cypress/e2e/`) only say what should happen: they call actions and assert on what pages return.

ESLint keeps them apart, and `tests/unit/cypress-layers.test.ts` proves that each layer rule can fail, by linting a deliberate breach of it. A spec may not read from the page itself either: a size or an attribute is a fact that a page yields, and lint reports `.invoke()` in a spec. Nor may a spec or an action pick from what a page yields (`.first()`, `.eq()` and the like): which element is meant is for the page to say. A test cannot set its own retries or switch test isolation off, and `.only`, `.skip` and `this.skip()` are reported. A failed test is never retried, and lint bans fixed waits and `force: true`.

To add a test:

1. Ask a page for what you need, adding a function to `cypress/pages/` if none yields it.
2. If the visitor does something new, add an action to `cypress/actions/`.
3. Write the spec from those two. Import each module as a namespace whose name ends in `Page` or `Actions`, because lint goes by that name: it leaves `siteActions.visit()` and `lightboxActions.next()` alone as calls to the suite's own functions, and reports an act or a pick further along a chain, as in `sitePage.main().click()`. It goes no further than that, so a function of your own that is named after a Cypress command can still be reported: `sitePage.viewport()` as an act, and `photosActions.filter('x')` as a query.

### One thing, one match

A Cypress query yields every element that matches, so an assertion meant for one element can pass on whichever of several suits it. A page function that names one thing therefore ends in a strict query from `cypress/support/strict-queries.ts` (`oneByRole`, `oneByText`, `getOne` or `findOne`), which fails on two. A function that yields many has a plural name, and the spec asserts how many. Where position is the point, such as the second thumbnail, the page picks by position.

### What is simulated

- Cypress simulates clicks, and a simulated click does not always move focus where a visitor's would.
- Real keys come from `cy.press()`, which WebKit does not support, so the four tests that need a real key are pending there. In Chrome, Esc goes through the DevTools protocol instead, because Chrome does not close a dialog on the Esc that `cy.press()` sends.
- The test of a held arrow key sends synthetic `keydown` events.
- One test needs a real click, which only Chromium browsers can be given, so it is pending in Firefox and WebKit.
- That makes 1 test pending in `firefox` and 5 in `webkit`, out of more than a hundred in each pass. So nothing here tests Safari's keyboard behaviour, or what it does with focus on a real click. The runner holds those two numbers (`scripts/e2e/passes.ts`), so a test that dropped out of a browser would fail the run.
- The checks that pages ship no JavaScript or inline styles read the HTML as served, because Cypress adds a script of its own to every page it loads. A block of JSON-LD is data, which no browser runs, so it is not counted as a script, and `servedPage.dataBlocks()` yields the text of each block.
- Chrome runs with its scrollbars hidden (`--hide-scrollbars`), and Firefox is told to draw overlay scrollbars (`ui.useOverlayScrollbars`), both in `cypress.config.ts`, so a page is as wide as its viewport, as it was in Playwright's Chromium. Every sideways-scroll test asserts that first.

### Guards

Every test gets two guards, from `cypress/support/guards.ts`:

- It fails if its page calls `console.error`. Cypress itself fails a test on an uncaught error in the page.
- It fails if its page asks another origin for anything, or gets a response of 400 or above from the site. An unexpected request never reaches the network: the test answers it. A badge image from `img.shields.io`, or an `.svg` from `github.com`, is answered with a 1×1 placeholder and is not a failure.

A test that needs a failed response says so first, with `siteActions.expectFailedResponse(status, path)`, where `path` includes any query. That one response passes, a second one does not, and the test fails if it never comes. A response that `cy.intercept` stubs counts as a real one.

### Reports

JUnit goes to `reports/junit/`, one file for each spec in each pass, and each class name starts with its pass. Failure screenshots go to `reports/cypress/<pass>/`. There is no video and no HTML report. `npm run test:e2e` and `npm run e2e:open` both begin by removing the reports of the last browser run.

### Known limits

- The console guard hears calls to `console.error` only. A message the browser writes to the console itself, such as a refused MIME type or a Content Security Policy violation, is not heard. A response of 400 or above is caught by the second guard.
- The guards can miss a console error or a request that comes after a test's last command.
- A guard that fires inside a hook fails the hook, and Cypress then skips the rest of that spec. The guards' own last check after each test is such a hook. The run still fails.
- Requests made in a `before` hook are not guarded. No spec has one.
- A role query sees native elements only. An element that has its role only from a `role` attribute is neither found nor counted as a second match.
- On a machine where WebKit draws a scrollbar that takes room from the page, every sideways-scroll test fails on its check of the layout width until WebKit is told to hide it. Firefox's setting has only been tried on Windows.
- The scrollbar flag applies to `npm run e2e:open` too, so Chrome shows no scrollbars there.
- Lint reports the usual ways to cross a layer, not every one. A spec can still read from the page through `.its()` or inside a `.then()`, for example.
- In the `webkit` pass, the tests of one spec share WebKit's allowance of 100 history updates in 10 seconds: WebKit counts them on the top frame, and Cypress keeps that frame for the whole spec. The lightbox spec stays well under it. A spec that used it up would fail in WebKit alone, on updates the browser refused.
- The runner guards three of Cypress's settings against the environment, and no others. It refuses to start while the base URL or the retries are set there, and `npm run test:e2e` fails a pass that Cypress reports as run at another viewport, against another address or with retries on. An interactive run has no result to read back, so only the refusal covers `npm run e2e:open`. Both commands follow every other `CYPRESS_*` variable. When the suite had seven specs and 66 tests, a full run with `CYPRESS_SPEC_PATTERN` set to two of them passed on 22 tests, and only the counts in its summary showed it. Closing that is in the [follow-ups note](docs/superpowers/notes/2026-10-17-m1-followups.md).
- Nothing committed proves that the guards and the strict queries still refuse. They were proved by hand in each engine, and a self-check is listed as still to do in the [follow-ups note](docs/superpowers/notes/2026-10-17-m1-followups.md).
