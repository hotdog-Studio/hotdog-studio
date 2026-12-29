# Finishing the build: remaining pages, the container and the gates: design

2026-12-25. This covers what the [roadmap](../notes/2026-12-24-roadmap.md) still lists before a deploy: the rest of step 3, step 4 without the deploy itself, and step 6. The [original spec](2026-10-14-hotdog-studio-portfolio-design.md) already designs all of it (§4.7, §4.9, §4.10, §8.4 to §8.10, §9 and §10). This document records only where the build departs from that text, and why.

Thomas asked on 2026-12-25 to carry on to the finish and to review everything together afterwards. They did not take part in a design conversation, so every decision below is Claude's unless it says otherwise, and §9 lists each one with what it costs if it is wrong. Nothing here is pushed or deployed without them.

## 1. Intent

The site has its pages for products, side projects, photos and the About page. It still has a footer link that leads nowhere (`/quality`), no page for a wrong address, nothing for a search engine or a link preview beyond a title and a description, no container to serve it from, and none of the checks that run against what ships. The spec's definition of done (§17) is the finish line:

- `npm run verify` passes locally, with Docker available;
- every test in the spec's §8 exists and passes, and every scanning gate proves that it scanned something;
- the Dockerfiles, the compose file and the deploy notes are enough to deploy by;
- the only things left waiting are Thomas's own words and files.

Three things have changed since the spec was written, and they are the reason for this document. The browser tests moved to Cypress (the [Cypress design](2026-12-24-cypress-e2e-design.md), whose §10 says what tooling each later gate now uses). The site's shape changed: products and side projects replaced the Work section. And a few of the spec's rules turn out to collide with each other once they are built; §4 to §6 say where.

## 2. Goals, non-goals and anti-goals

Goals:

- Each of the spec's remaining deliverables exists and is tested as the spec's §8 asks.
- Every gate can run today, while their content is still placeholders, and one gate says plainly that placeholders are there.
- A person can follow `deploy/README.md` from a clean clone to a running container.

Non-goals:

- Deploying, pushing, or creating a Jenkins job.
- Roadmap step 5 (pointing each product's repository at its page): it comes after a deploy and changes other repositories.
- Roadmap step 7 (their content), the headshot, and the two texts that describe the private Reel Raffle repository.

Anti-goals:

- A gate that passes on nothing (spec §8.1).
- A placeholder such as `TODO(thomas)` reaching a release image.
- A real build that cannot run until their content is in: the gates would then prove nothing until the last day.
- A second copy of a rule: one fact has one home, in code as in the documents.

## 3. Approach

1. **Three plans in the roadmap's order, each on its own branch and merged into local `main` when its review is clean.** Chosen. It is how the earlier steps were built, each plan stays small enough to review as a whole, and each later plan can lean on what the earlier one proved (the gates run against the container).
2. One plan for everything. Rejected: about twenty tasks and one review too large to be worth much.
3. The gates before the container. Rejected: five of the gates run against the candidate container.

| Part | Plan | Roadmap step |
|---|---|---|
| A (§4) | Remaining pages: the 404 page, `/quality`, SEO and metadata, Markdown tables | 3 |
| B (§5) | The container and the deploy files, with the container checks | 4, without the deploy |
| C (§6) | The remaining gates, the quality summary, the release image and `verify` | 6 |

## 4. Part A: remaining pages

### 4.1 The 404 page (spec §4.9)

`src/pages/404.astro`, built to `dist/404.html`. `astro preview` serves it with status 404 now; nginx will later (§5).

- Title and `h1`: "Page not found". One sentence, then links to Home, Products, Side projects and Photos. The spec names Home, Work and Photos; the list follows the header as it is now, and About is one click away in the header itself.
- It carries `<meta name="robots" content="noindex">` and stays out of the sitemap.
- `/work` is gone, so an old link to it lands here.

### 4.2 `/quality` (spec §4.7 and §8.10)

**One schema, no library.** `src/lib/quality-schema.ts` holds the types and a hand-written `parseQualitySummary(value: unknown)`, which returns the summary or `undefined`. The spec has the page's script import the schema, and a Zod schema in the browser would spend the page's whole script budget (15 KB compressed, spec §8.7) on validation. So the validator depends on nothing, and both the page's script and, in Part C, the summary script use it.

```ts
interface QualitySummary {
  schemaVersion: 1;
  build: { number: string; commit: string; commitUrl: string; builtAt: string; ci: string };
  gates: Gate[];
  content: {
    products: number;
    caseStudies: number;
    sideProjects: number;
    albums: number;
    photos: number;
    photosWithAlt: number;
  };
}
interface Gate {
  id: string;
  label: string;
  status: 'passed' | 'failed' | 'missing';
  figures: Array<{ label: string; value: string }>;
  detail: Record<string, unknown>;
}
```

What differs from the spec's shape:

- `figures` is new: a gate's key numbers, already worded for a person ("Tests 707", "Files scanned 212"). The page draws them as they come, so it needs no code of its own for each gate and does not break when a gate is added. `detail` stays as the spec has it, the raw numbers for a machine, and the page does not draw it.
- `content` counts products and side projects as well as case studies, because that is what the site now holds.
- The gates are the spec's eight and two more: `visual` (the spec ran the screenshots inside `test:e2e`; a row of its own says more) and `placeholders` (§6.6). In order: `unit`, `e2e`, `visual`, `a11y`, `smoke`, `links`, `privacy`, `lighthouse`, `container`, `placeholders`. Their ids, labels and one-sentence descriptions live in one list, `src/lib/quality-gates.ts`, which the page and the summary script both read.
- The parser refuses a `commitUrl` that is not an `http` or `https` address, because the page makes a link of it. It accepts a gate id it does not know, so an older page can still draw a newer summary. It keeps only the keys it knows, refuses an empty string, and takes a build time only as a date and time with a zone, which is what `new Date().toISOString()` writes: browsers do not agree about the other forms. It checks the fields of that time itself and refuses a date or a time that does not exist, because one engine rolls 30 February over into March and another refuses it.

**The page.** A static page that explains each gate, with one script that fills in the results.

- Served as HTML: the heading, a paragraph saying that these are the results of the run that shipped this exact version, and the list of gates from `quality-gates.ts`, each with its sentence and an empty place for its result. So the explanation is there without the script, and filling in a result moves almost nothing (the layout-shift budget is 0.05).
- The script fetches `/quality/summary.json` from the same origin and fills in: the build (number, commit as a link, time in UTC, CI name), each gate's status and figures, and the content counts. A status is a word ("Passed", "Failed", "Not run"), never a colour alone. A gate's figures are one line of text, not a list, because an empty list would be a finding for the accessibility gate. Text goes in as text nodes, never as HTML.
- Three states. **Results**: a 200 with a summary the parser accepts. **None**: any answer but a 200 (the 404 of `astro preview`, the container's 204) or a failed request shows "No pipeline results were published with this build." and a link to the repository. **Unreadable**: a 200 the parser refuses shows "The pipeline results published with this build could not be read." and a link to the raw file. The spec has the first two.
- A `<noscript>` line links to the raw JSON.
- The logic is two pure modules, unit-tested with the document the tests already use: one turns a fetch result into a state, one draws a state into a document. The page's own script only joins them.

**Why a 204.** The candidate image has no summary by design: the summary is written after the gates have run against that image, and the release image is the candidate plus that one file (spec §10.1). So every gate that opens `/quality` on the candidate would see a failed request, and the smoke gate and Lighthouse both count one as an error. In Part B nginx answers `/quality/summary.json` with 204 when the file is not there. A 204 is not an error to a browser, and the script reads it as "none". Under `astro preview` a missing file is still a 404, and the script reads that the same way.

**The repository link** needs the repository's address, which the site config does not hold. `repository` joins the site config (`https://github.com/hotdog-Studio/hotdog-studio`), in both the real and the fixture config.

**The fixture.** `fixtures/quality/summary.json` holds a passing run of all ten gates. A small build hook copies it to `dist-fixtures/quality/summary.json` in fixture mode only (spec §3.1); the real build ships none. A unit test holds the fixture to the parser.

### 4.3 SEO and metadata (spec §4.10)

- **Canonical link** on every page but one marked `noindex`, from the site address and the page's path, with no trailing slash except on the home page. The 404 page is served for any wrong address and has none of its own, so it carries neither a canonical link nor an `og:url`.
- **Open Graph and Twitter card tags** on every page: title, description, address, site name, locale `en_GB`, type (`article` for a case study, `website` for the rest), image with its alt text, and `summary_large_image` for the card. The title is the document's title. `twitter:card` is the only Twitter tag, because X reads the rest from the Open Graph tags.
- **Images.** The default is `public/og-default.png`, 1200 by 630: the studio's icon and the name, made by the script that makes the icons and committed. A product page uses its lead screenshot as a PNG no wider than 1200 pixels. A case study uses its cover when it has one, described by the study's title, because the schema gives a cover no alt text. An album uses its cover's largest WebP, as the follow-ups note already ruled. Image addresses are absolute.
- **The home page's title** becomes the name and the job title ("Thomas Southcott · QA Automation Engineer"). The config's own comment says the job title is for the page metadata, and nothing used it. Every other page keeps "Page · Thomas Southcott".
- **Sitemap and robots.** `@astrojs/sitemap` (3.7.8, pinned) and a static `public/robots.txt` that allows everything and names the sitemap. Drafts and the 404 page are not in it.
- **JSON-LD `Person`** on the home page only: name, address, job title, and `sameAs` for GitHub, LinkedIn and Reel Raffle (**changed 2026-12-29:** GitHub and LinkedIn alone, because Reel Raffle is a product and not the person). It is an inline `<script type="application/ld+json">`. A browser never runs such a block and the content policy does not apply to it, so the rule "no inline script" becomes "no inline script that runs", and the tests that count inline scripts leave this type out and count it separately: one on the home page, none anywhere else.
- **Tests of the layout** that the follow-ups note left for this step: title, description, `lang`, `main#main`, and now the canonical link, the social tags and `noindex`.

### 4.4 Markdown tables and images

One plugin in the Markdown pipeline, beside the one that makes code blocks focusable:

- it wraps each table in a `div` that scrolls sideways and can take focus, as a code block does, so a wide table no longer scrolls the page at 320 pixels;
- it turns the inline `style="text-align: …"` that an aligned column gets into a class, because the content policy (`style-src 'self'`) blocks a `style` attribute.

A fixture case study gains an aligned table wider than a phone and a small diagram, so the existing checks for `style` attributes and sideways scroll cover both. The fixture bio gains a table too, and `/about` a check of sideways scroll, because a table can be written there as well and that page loads no code-block styles.

### 4.5 The tests' guard learns to expect a failure

Every browser test fails if its page gets a response of 400 or more from the site. The 404 page's own test must visit a wrong address. So a test can now say beforehand that one such response is expected, by status and address. An expected failure that does not come fails the test, so the allowance cannot pass on nothing.

### 4.6 Small things from the follow-ups note

- The message for a bad web address and the "must not be empty" helper get one home, shared by the four files that each had a copy.
- The roadmap, the follow-ups note and the README are brought up to date.

Not in this part, and why: the checks for `TODO(thomas)` in `about.md` and `side-projects.yaml` (§6.6: they are a release gate, not a build failure); the headshot (there is no picture); a rule against listing a project twice (nothing lists one twice).

## 5. Part B: the container and the deploy files

The spec's §10 stands. What is decided here:

- **The container checks are Vitest with `fetch`,** in a config of their own, so the unit tests never need Docker. The Cypress design left this choice to this plan. Headers, caching, compression and routing are plain HTTP, and the runtime checks (not root, healthy, read-only) use the Docker command line. With `TARGET_URL` set, the runtime checks are reported as skipped, since there is no container to inspect.
- **Routing checks use pages that exist.** The spec's `/work/<slug>` becomes `/about` and the first product page.
- **Photo files are matched by their extension,** not by `location /photos/`, so album pages are not cached for a year with their photos (the follow-ups note, M5).
- **Everything that has no hash in its name is `no-cache`:** HTML, the icons, the social image, the CV, `robots.txt`, the sitemap and the summary. The spec names only HTML and the summary.
- **A re-encoded photo keeps its address** and no version goes in the path. A visitor who has the old file sees an older encoding of the same photograph for up to a year, which is not wrong.
- **Redirects are relative** (`absolute_redirect off`), because the container sits behind two proxies and does not know its public address.
- **`/quality/summary.json` answers 204 when the file is not there** (§4.2), with the security headers and `no-cache`, like every other answer.
- **An unknown address answers with the 404 page and status 404** (spec §10.2), which is what Part A's browser tests see under `astro preview`.
- **One harness, `npm run test:prod`, with a list of stages.** It starts the candidate once, as the compose file runs it, runs each stage against it and always removes it. This part gives it the container checks; Part C adds its gates to the same list (spec §9, step 8).
- **The checks do not assume that they run on the Docker host.** By default the candidate is published on `127.0.0.1:8088` (spec §9). A CI agent that is itself a container driving the host's Docker cannot reach that address, so with `CANDIDATE_NETWORK` set the candidate joins that Docker network instead and is addressed by its container name on port 8080. The runtime checks use the container's id either way. `TARGET_URL` keeps the spec's meaning, a site that somebody else runs.
- **Scripts that need the environment are TypeScript run by `tsx`,** as the browser-test runner is, because an npm script cannot read `BUILD_NUMBER` the same way on Windows and Linux. Without `BUILD_NUMBER` the tag is `local`.
- **A dev run can no longer leak drafts into a build:** `--dev` leaves a marker beside the photo manifest, and a production build refuses a manifest that has one (the follow-ups note, M5).
- **Two things before their own photos arrive** (the follow-ups note, "before M6"): file names are normalised to NFC before they are matched, and a warm build does not read every original a second time.

What [the plan for this part](../plans/2026-12-25-container.md) settled by trial, where it goes beyond the lines above or departs from the spec:

- **Only a page's slashed address moves to the slashless one.** The spec's §10.2 says every address but `/`. A rule that moved anything ending in a slash sent `/%5Cexample.com/` to another site and let a carriage return into the `Location` header, so a slash is a 301 only where a page lives, and anything else is the 404 page.
- **The security headers are set in the server as well as in every `location`,** because nginx answers an address it cannot read with a 400 before it has chosen a location.
- **gzip is also given to a request in HTTP/1.0 and to one that carries `Via`,** which is how a proxy may ask, and which nginx's defaults leave uncompressed. How the owner's proxy asks was not looked at.
- **The first health check comes a second after the start** (`--start-interval`), so a test run does not wait half a minute. That option needs Docker Engine 25 or newer.
- **The harness reads the candidate's confinement from the compose file,** and refuses a key it cannot turn into a flag, so the file and the checks cannot drift apart. It never pulls an image, and it compares the home page it is served with the one in `dist/` before any stage runs.
- **With `TARGET_URL`, more than the runtime checks is skipped:** the requests written out by hand, the 400 and the checks of the summary's 204, because a proxy answers the first two itself and a release has the summary. A site whose home page is not the one in `dist/` is refused, since every check compares with that build. `TARGET_URL` and `CANDIDATE_NETWORK` cannot be set together.
- **A build number that no image tag can hold is refused,** and the image built without one is `hotdog-studio:local-candidate`.
- **The marker is `src/generated/photos.json.dev`,** written by any run that includes drafts and removed by the next run without them.

## 6. Part C: the remaining gates

The spec's §8.4 to §8.10 and §9 stand, with the Cypress design's §10 for the tooling. What is decided here:

### 6.1 Where the Linux run happens

The visual gate must run in a pinned Linux image so that its pictures do not depend on the machine (spec §8.4). That image is `cypress/included` at the version of Cypress the repository pins, with what WebKit needs added, built from `docker/ci/Dockerfile`. CI runs every Node stage inside it. On a developer's machine `npm run verify` runs natively and enters the image only for the visual gate. The image works on a copy of the repository and its own `node_modules`, and writes back only the baselines and the reports, so a Linux build never overwrites the machine's own generated files.

This is also the first run of the browser suite on Linux. The follow-ups note lists five things that may differ there; the plan checks each.

### 6.2 Visual regression (spec §8.4)

The pages are the spec's list brought up to the site's shape: home, the products index, a product page, the side-projects index, a case study, the photos index, an album, the lightbox open, About, the 404 page and `/quality`. Each at 1280 by 800 and 390 by 844, in the light and the dark scheme. The plan picks the comparison plugin after checking it against Cypress 16, or uses a small comparer of the repository's own built on `sharp`, which is already a dependency.

### 6.3 Accessibility and smoke (spec §8.5 and §8.6)

Both are Cypress specs against the candidate container, over every route found by walking `dist/` for HTML files, and each fails if it found none.

- Accessibility runs with Cypress's default handling of the content policy, because axe has to be injected into the page.
- Smoke runs with the policy kept (`experimentalCspAllowList`) and listens for `securitypolicyviolation`, because that is the only way a test in Cypress can hear a violation. If Cypress cannot drive the page with the policy kept, that one check is made by a short script that drives Chrome directly.

### 6.4 Links, privacy and Lighthouse (spec §8.6 and §8.7)

- **Links:** the site's own absolute addresses (the canonical link, the social tags, the sitemap) are rewritten to the candidate's address before they are checked. The live site answers 503 until the first deploy, and a gate must check the build in front of it, not the one before. The 404 page has no canonical link and no `og:url` (§4.3), so nothing is expected of it there.
- **Privacy:** as the spec has it.
- **Lighthouse pages:** home, the first product page, the first case study if the build has one, the newest album, About and `/quality`. The spec's "first case-study page under `dist/work/`" may not exist in the real build, so a missing case study is not a failure; a missing product page is.

### 6.5 The quality summary and the release image (spec §8.9, §8.10 and §10.1)

As the spec has them, with the schema of §4.2. The summary script writes the build time with `new Date().toISOString()`, a form the parser takes, never writes two gates with the same id, and words its figures as the fixture summary does. The parser learns to refuse a summary that names a gate twice, so that rule is checked on the page as well as in the script. The sentences that describe the gates on `/quality` (`src/lib/quality-gates.ts`) were written before the gates were: where a gate is built differently from its sentence, the sentence changes in the same task.

The page must not go quiet on a summary it cannot handle, and that matters from the first build that ships one. The parser stops using `URL.canParse`, which browsers from before 2023 do not have, and anything thrown while a summary is read or drawn shows the "unreadable" state of §4.2.

### 6.6 The placeholder gate

A gate of its own, `placeholders`, reads the built pages in `dist/` and fails on `TODO(thomas)`, on `linkedin.com/in/TODO`, on a leftover prompt marker, and when the file the CV button points at is not in the build. It reads what ships, so it covers `about.md`, `side-projects.yaml` and the site config without a rule for each.

It fails today, and that is the point: no release image can be built while a placeholder is there, because the summary script exits non-zero unless every gate passed (spec §8.10). So that everything else can be proved before their content arrives, `npm run verify -- --allow-placeholders` carries on past that one gate, says loudly that it did, and writes a summary in which that gate is marked failed. The release image built that way is for looking at, not for deploying, and its `/quality` page says so in its own row. CI never passes the flag.

Two things follow from the flag. Both were settled after Part B, before the plan for this part was written:

- **The missing CV is also a broken link,** and the link gate (§6.4) meets it before the placeholder gate does. With the flag, and only with it, a link to a file that the placeholder gate's own rule reports as missing from the build is reported by the link gate as a placeholder and not as a failure: it is named in the gate's output and counted in its figures. Without the flag it fails the link gate as any broken link does.
- **A release image built with the flag has a tag of its own,** `hotdog-studio:<n>-placeholders`, and no other: never the plain build number and never `latest`, which is what the compose file runs when no tag is set. `npm run test:release` tests whichever image the run built.

### 6.7 Two things the Cypress design left open

- **The runner refuses more of Cypress's environment settings** (`CYPRESS_SPEC_PATTERN`, `CYPRESS_EXCLUDE_SPEC_PATTERN` and `CYPRESS_TEST_ISOLATION` join the base address and retries), so the environment cannot narrow a run and leave it green. The other way, pinning the number of tests in a run, costs an edit whenever a test is added.
- **A self-check spec** proves that the strict queries and both guards still refuse what they should, as the review of the Cypress branch tried by hand: a test expects its own failure with `cy.on('fail', …)`, in a folder and a lint block of its own. Part A added three things that no committed test covers, and the way the guard and the served-page reader are built decides how each can be proved:
  - **An expectation does not leak into the next test.** The guard empties its list after every test, so what its `beforeEach` drops can only have been made outside a test. The spec makes the expectation in a `before` hook, and its first test expects the guard to refuse the 404.
  - **The reading of a served page finds what it looks for.** The reader fetches with `cy.request`, which a test cannot stub, and the fixture build must not serve a page with an inline script. So the readers in `cypress/pages/served.ts` are split into fetching a document and reading one, and the spec hands the reading half a document parsed in the browser from a literal string that holds an inline script, a JSON-LD block, a script with a `src`, a `style` attribute and a `style` element. That is also the control the follow-ups note asks for under "Served-page checks".
  - **An expected failure that never comes fails the test.** The guard reports it from its `afterEach`, and the technique above cannot expect a failure in a hook (the follow-ups note). The plan finds by trial how to prove it: a listener that outlives the test, if one can expect a hook's failure in every browser; otherwise a run that is meant to fail, which the runner starts on its own outside the ordinary pattern and counts as passed only if it failed with "the 404 expected from … never came", its failed result kept out of the JUnit files that CI publishes. If neither holds up, the plan says so, and this one stays with the unit tests of the list and a proof by hand. The guards' own last check, for a console error or a failed response after a test's last command, has the same limit and may be proved the same way, but only if that can be done without a race.

### 6.8 `verify` and the Jenkinsfile

`npm run verify` runs the spec's steps 2 to 11 in order, falls back to the fixture photos with a loud notice when `PHOTOS_DIR` is not set, and stops at the first failure. The spec leaves the Jenkinsfile to Thomas; the last task of this part drafts one against the spec's §9 for them to read, and it deploys nothing unless a build parameter says so.

### 6.9 What Part B left for this part

The reviews of the container work left these to the gates. The follow-ups note lists them one by one at the end of its section "The container (2026-12-25)". What is decided here:

- **The harness is made fit for a browser before one joins it.** `runNode` waits for the program it started to go, and ends everything that program started, before the candidate is removed. A program ended by a signal is reported by the signal's name, the summary lines are printed even when removing the candidate fails, and a stage cut short says that it was. `SIGHUP` is listened for as `SIGINT` and `SIGTERM` are, and an interruption that comes while the candidate is being created still removes it, by the name the harness gave it.
- **The harness's first Linux runs are this part's.** Part B ran on Windows with Docker Desktop only. In the image of §6.1 the harness is run with `CANDIDATE_NETWORK` from inside a container, and a real `SIGINT` and a real `SIGTERM` are sent to a run, once while it waits for the candidate and once during a stage. No candidate may be left after either.
- **A gate whose report is not there is `missing` in the summary, never passed and never left out,** and the summary script exits non-zero for it as for a failed gate (spec §8.2). A run that stops before its stages (no image, the port taken, a candidate that never becomes healthy) prints no summary line and leaves no report.
- **A stage names only reports of its own,** because a run removes what the stages name before it starts, folders included. A unit test over the list of stages holds that.
- **CI cleans up after a run that was killed.** With `CANDIDATE_NETWORK` a leftover candidate clashes with nothing, so the Jenkinsfile removes, after every build, the containers whose names begin `hotdog-studio-candidate-`, and never by `hotdog-studio` alone, which is the deployed container's name. CI builds through `npm run build` and leaves `NODE_ENV` alone: a shell that sets it to `development` switches off the refusal of a dev run's manifest for `astro build` run on its own.
- **The image that is released stands on a base pinned by digest, and says when it was made.** The release image is built on the candidate (spec §10.1), so it is the candidate's Dockerfile whose `FROM` line takes the digest that was tested, which it has in a comment. A `created` label of the image's own replaces the base image's. The release image's test asks `/quality/summary.json` for a 200, gzip, `no-cache` and the four security headers: it is the first JSON the container serves. The base image's `maintainer` and `licenses` labels are Thomas's to settle before an image leaves the machine.
- **The compose file stays the spec's §10.3.** The review suggested a project name, a limit on the log and a pull policy for it. Each is a change of the spec for Thomas to make, and the deploy notes say what each hazard is.

### 6.10 What the plan settled, and where it departs

[The plan for this part](../plans/2026-12-25-gates.md) was written against a scratch copy of the repository in which each gate was tried, on Windows with Docker Desktop and in the image of §6.1. Its section "Where the design left a choice, and where this plan departs from it" gives each finding with what was measured. What that changes in the sections above:

- **§6.1.** The image also carries a Docker command line, because CI's image and harness stages run in it and drive the host's engine through its socket. On a developer's machine the socket is the only thing mounted, and only when a run asks for it; the Jenkinsfile's container is also given the photo originals, read-only, and a volume for the processed photos. The command that enters the image, `npm run in-image`, names its container and its network `hotdog-studio-ci-<random>`, copies in the files that git tracks or would track, and brings back only the paths it is told to. It removes each of those from the checkout first, so it refuses the repository itself, `.git`, a path outside the repository, and a path that git ignores unless it is under `reports/`. A run inside the image builds its own site and its own candidate, because a photo's bytes differ between a build on Windows and one on Linux. §6.11 says what else `npm run in-image` refuses, and when it brings a path back.
- **The first Linux run** found two faults that nobody foresaw, and both are fixed: the suite asks `http://127.0.0.1:4321` and never `localhost`, and the preview leaves unanswered a websocket handshake that WebKit on Linux sends to the site by way of Cypress's proxy. Of the note's five differences one needed work: on Linux WebKit takes AVIF, so a test now says which format a pass took.
- **§6.2.** The comparer is the repository's own, on `sharp`. A pixel counts as different past 2 levels of 255, and a picture fails past one pixel in ten thousand, which is this part's reading of the spec's "small `maxDiffPixelRatio`". The pictures are only ever taken in the image, by `npm run test:visual` and `npm run test:visual:update`, commands of their own beside `npm run test:e2e` in the contract's step 5. A record of where the baselines were made is committed with them. §6.11 makes the allowance one pixel in a hundred thousand.
- **§6.3.** Cypress drives the pages with the content policy kept, so no script drives Chrome directly. `frame-ancestors` cannot be kept, because Cypress shows the page in a frame; the container checks hold that header. axe is put into the page from `node_modules`, since the plugin for it does not take Cypress 16. The accessibility gate found one fault on the real build, and the page changes for it: the lightbox's dark ground moves from the dialog's backdrop to the dialog itself, where a checker of contrast can read it.
- **§6.4.** The link gate counts addresses, reads the sitemap as well as the pages, and skips LinkedIn, as the spec says. The privacy scan fails on a file of a kind it does not know, and does not look inside an SVG's metadata or inside a PDF. Lighthouse's configuration is generated for each run, where the spec names a `lighthouserc.cjs`; it uses the Chrome the machine has, where the spec names Playwright's Chromium; "15 KB" is 15,000 bytes as they are sent; and inside a container the candidate is measured through a port of the loopback address, because plain HTTP on a container's name fails two audits that the deployed site, behind its proxy, does not.
- **§6.6.** The placeholder gate is a command of its own, `npm run check:placeholders`, between `test:prod` and the summary. The flag is passed down to each step that takes it, and it alone decides the release image's tag.
- **§6.8.** `latest` goes only to a build number that is a number: a run on somebody's own machine makes `hotdog-studio:local`, and a branch's build in CI is named for its branch. For the same reason `verify` refuses to fall back to the fixture photos for a build with a number, where this section had it fall back always. A build number of `latest`, or one that ends `-candidate` or `-placeholders`, is refused. `verify` removes `reports/` before its first step. The Jenkinsfile draft has two parameters, one for the push and one for the deploy, both off unless ticked and both for `main` alone.
- **§6.9.** After a build the Jenkinsfile removes, by id, the containers on the build's own network, where this section has it remove them by the candidate's prefix: a prefix would also take the candidate of another run on the same engine. In the candidate image the whole of `/etc/nginx` is root's, not `conf.d` alone.
- **Not tried:** the Jenkinsfile; the release test against a deployed site; Docker Engine on Linux other than through Docker Desktop.

### 6.11 What building it settled

The plan was carried out a task at a time, and each task was reviewed before the next began. Where a trial or a review showed that a premise of the plan, or code that the plan gave, was wrong, the code changed. What that changes in the sections above:

- **§6.1.** `npm run in-image` refuses an `--out` path that is absolute on Windows, that names the repository or `.git`, that git ignores unless it is under `reports/`, or that holds anything git ignores: the container's copy takes the place of what `--out` names, and none of those would be whole afterwards (what git ignores, for one, never went into the container). A path outside `reports/` is brought back only from a command that passed and was not interrupted, so an update of the baselines that failed or was stopped leaves the baselines as they were. Each path arrives in a temporary folder first, and the checkout's own is replaced only when that copy ended well. The copy into the container fails the run unless both of its programs ended well.
- **The spelling of the drive letter.** On Windows a shell can stand in the checkout with the drive letter in lower case. Node then loads Vitest twice, once under each spelling, and every test file fails before its first test. The two places that start Vitest, `npm run test:unit` and the harness's `runNode`, name it by the path the disk gives.
- **§6.2.** A picture fails past one pixel in a hundred thousand. The plan's reason for one in ten thousand was that a changed letter is about a thousand pixels; one measured 59 to 72, so a changed letter passed at the larger size. An inherited `VISUAL_UPDATE` cannot turn a comparison into an update.
- **§6.3.** A check that axe could not decide fails its page as a violation does, and the summary counts it as one. A count over every rule found none on the real build.
- **§6.4.** The Lighthouse gate works out what it measures before it opens anything, so a build it refuses ends as a failure, where the plan's code never ended. It starts Lighthouse CI without any setting of the environment whose name begins `LHCI`, and names the ones it left out: such a setting could move the reports, send them to public storage or change what is held to a budget.
- **§6.9.** `SIGHUP` is sent to a run in the image as the other two signals are. The interrupt trial fails when its signal came after what it names was over: a trial that interrupted nothing proves nothing.
- **§6.5.** The summary empties its own folder before it reads a report, so a run of it that fails leaves no summary of an earlier run for `npm run image:release` to find, and it names a report that it could not read. Its verdict counts a gate of the page that a summary leaves out as one that did not run. A Lighthouse run whose own report is not there makes that gate missing, where the plan's code published a layout shift of 0 that nobody had measured. What it cannot do, since it reads reports and nothing else: tell the report of an earlier run, of a run that was cut short or of a run of one file from one of a whole run, or see a command that failed without a failed test in its report. `verify` is the answer to both: it removes `reports/` first, runs the steps in order and stops at the first that fails.
- **§6.8.** `verify` was also run without the flag, twice. As the site stands it runs `lint` to `test:prod` and stops there, on the CV that is not in yet, with no summary and no release image. On stand-in content, put into the working tree for that one run and taken out again, all twelve steps pass and the image is `hotdog-studio:local`; that image was removed. On Windows a Ctrl-C returns at once and the step removes what it made in the seconds after: tried during the browser suite, the visual gate and the accessibility stage, with nothing left each time. The Jenkinsfile draft copies the checkout in by way of a file, so that a `tar` that fails stops the build, and looks three times for what a stopped stage left on the build's network, where a removal that fails does not end the clean-up. `npm run in-image` has the same two safeguards by other means: a pipe with both of its ends checked, and eight looks after an interruption.

### 6.12 What the review of the whole branch changed

When the ten tasks were done the whole branch was read once more, as one change, and one round of fixes followed. The review found nothing that it rated Critical, three things that it rated Important (a release name left on an image that had not passed its test, a `verify` that could test another site than the one it built, and a link gate that could wait without end), and ten that it rated Minor. What that changes in the sections above:

- **§6.5 and §6.6.** `npm run image:release` builds the release image under a name that ends `-untested`. `npm run test:release` gives the image its release names when it has passed on it, and takes the untested name off; a run that failed, that was interrupted, or that tested a deployed site by `TARGET_URL` gives none and says so. Until then the build gave the names itself, as the spec's table has it (§9, row 10), so a release test that failed left `latest`, which the compose file runs when no tag is set, on an image that had not passed. A build number that ends `-untested` is refused. It follows that an image which has passed cannot be tested a second time without `npm run image:release` first, that a test which fails leaves the untested name on a developer's machine until the next build of that kind, and that a name which moves leaves the image it was on without a tag.
- **§6.8.** Before its first step, and before it removes `reports/`, `verify` refuses a build number that no image can be named after, a `TARGET_URL` that is set, because the gates would test that site and not the images of the run, and, for a build that would be tagged `latest`, a `PHOTOS_DIR` that names this checkout's fixture photos, as it already refused to fall back to them. Typed one by one the commands still take `TARGET_URL`, which is what it is for; the [follow-ups note](../notes/2026-10-17-m1-followups.md) has the order of commands that can then end with release names on an image whose candidate no gate ran on.
- **§6.4.** The link gate asks an address that answers 429 at most twice more, waits for no wait of more than 60 seconds and ends within five minutes of its start, and it says each wait as it begins. An address it gives up on is counted as broken, and the rest of the site is still checked. Left to itself the checker waited as long and as often as a site asked, without a word; the spec's words are "with 2 retries". The stage's line also counts the addresses that turned the gate away.
- **§6.1 and §6.9.** Two clean-ups stopped at the first removal that failed: that of a candidate whose creation an interruption cut off, and that of `npm run in-image`. Each now tries every removal. A real Ctrl-C to a whole `verify` in the image, sent as its candidate was being made, left nothing behind.
- **§6.3.** The browser runners refuse a Cypress `expose` setting that comes from the environment, as they refused five other settings: for the candidate's gates it holds the list of pages.
- **§6.1, a limit.** That section asks for an image "so that its pictures do not depend on the machine". What is built goes most of the way: every picture is taken in the image. But the image is built on each machine, from a Dockerfile whose base is named by a tag and whose system packages have no versions, so two builds of it can differ, and the baselines belong to the build that made them. The follow-ups note has the remedy, for the day the Jenkins job is made. The first comment of `docker/ci/Dockerfile` said what this section asks for, and now says what is built.

What the reviews rated Minor and left is in the follow-ups note, under "What the reviews of the gates saw and left".

## 7. What this changes in the original spec

| Spec section | Change |
|---|---|
| §4.7 | Three states, not two; the results fill a list that is already on the page (§4.2). |
| §4.9 | The links are Home, Products, Side projects and Photos (§4.1). |
| §4.10 | The home page's title carries the job title; the album's social image is a WebP; a `noindex` page has no canonical link (§4.3). |
| §5.1 | The site config gains `repository` (§4.2). |
| §8.3 | "No inline script" becomes "no inline script that runs" (§4.3). A test may expect one failed response (§4.5). |
| §8.4 | The page list (§6.2). The comparer is the repository's own, with a tolerance, and `test:visual` is a command of its own (§6.10). The allowance is one pixel in a hundred thousand (§6.11). |
| §8.5 | axe is put into the page directly, and one finding changed the lightbox (§6.10). A check that axe could not decide fails its page (§6.11). |
| §8.6 | The site's own absolute addresses are checked on the candidate (§6.4). The smoke gate keeps the content policy but for `frame-ancestors`, and the privacy scan fails on a file of an unknown kind (§6.10). The link gate's waits are bounded, and an address it gives up on is counted as broken (§6.12). |
| §8.7 | The page list and what may be missing (§6.4). The configuration is generated, Chrome is the machine's own, and inside a container the candidate is measured through the loopback address (§6.10). No setting of the environment reaches Lighthouse CI (§6.11). |
| §8.8 | Vitest with `fetch`; the routing pages; photo files by extension; `no-cache` for everything unhashed; the 204; what `TARGET_URL` skips (§5). |
| §8.10 | `figures`, the `content` counts, the gates `visual` and `placeholders`, a validator without a library (§4.2). |
| §9 | `verify` takes `--allow-placeholders`; the placeholder gate runs before the summary (§6.6). The Node stages run in the image of §6.1. `test:prod` takes `CANDIDATE_NETWORK` as well as `TARGET_URL` (§5). With the flag, the link gate lets a link to a missing placeholder file through, and the release image has a tag of its own and is not `latest` (§6.6). Visual regression is a command of its own in step 5, and the placeholder gate one between steps 8 and 9; `latest` goes only to a build number that is a number (§6.10). `image:release` builds under a name that ends `-untested`, and `test:release` gives the image the names of row 10 when it has passed on it; `verify` refuses a `TARGET_URL` that is set (§6.12). |
| §10.1 | The health check's first try comes after a second, which needs Docker Engine 25; a build number must fit an image tag (§5). The base is held by its digest, the image has a `created` label of its own, and `/etc/nginx` is root's (§6.9, §6.10). |
| §10.2 | Relative redirects; the 204; only a page's slashed address is redirected; the security headers in the server too; gzip for the way a proxy may ask (§5). |
| §10.4 | The deploy notes add Always Use HTTPS and a short first max age for HSTS, a build number of its own for every deployed image, and what the container's log holds (§9, calls 32 to 34). |

## 8. What stays as it is

The page list of the site, the content policy's text (spec §10.2), the compose file (spec §10.3), the gates' budgets (spec §8.7), the rule that a behaviour test sees the fixture build and a gate sees the real one (spec §8.1), and everything the earlier designs settled.

## 9. Calls made without Thomas

Each with what it costs if it is wrong.

1. **"Carry on to the finish" is read as roadmap steps 3, 4 (without deploying) and 6.** Cost: work they did not want yet; each part is its own branch and its own merge, so one can be left out.
2. **The answer to the finishing menu, option 1, is read as covering both stacked branches,** so `product-pages` and `about-and-side-projects` are both in local `main`. Cost: `main` moves back to `c8fa660` with one command; nothing was pushed.
3. **The validator is hand-written, not Zod.** Cost: a second way of validating in the repository; it is about sixty lines and has its own tests.
4. **`figures` beside `detail`.** Cost: the summary script words the numbers; a redesign of the page changes the script too.
5. **Ten gates, with `visual` and `placeholders` added.** Cost: two more rows on the page.
6. **Three states on `/quality`.** Cost: one more sentence on the page.
7. **A 204 for a summary that is not there.** Cost: an unusual status for a missing file; the alternative is a known error on every gate that opens the page.
8. **`repository` in the site config.** Cost: one more required field.
9. **The home page's title carries the job title.** Cost: one line, and the job title is still theirs to confirm.
10. **The social image is the icon and their name.** Cost: they draw a better one and replace the file.
11. **An album's social image is a WebP.** Some link previews, LinkedIn's among them, may not draw a WebP. Cost: a shared album link shows no picture there; the pages a hiring manager is sent (home, products) use PNG.
12. **The 404 page's links and its wording.** Cost: a few words.
13. **A table's wrapper takes focus with no label,** as a code block does. Cost: a screen-reader user meets an unnamed stop; naming both is one change later.
14. **Container checks in Vitest.** Cost: they are not in the Cypress showcase; they are plain HTTP either way.
15. **Everything unhashed is `no-cache`.** Cost: a conditional request per icon per visit.
16. **A re-encoded photo keeps its address.** Cost: a visitor may see the older encoding for up to a year.
17. **The placeholder gate fails today, and `--allow-placeholders` exists.** Cost: `npm run verify` on its own is red until their content is in. That is what the gate is for.
18. **The runner refuses three more settings** in place of pinning test counts. Cost: a setting not on the list can still change a run.
19. **A Jenkinsfile is drafted,** though the spec leaves it to them. Cost: they delete it or rewrite it. It deploys nothing by default.
20. **The photo pipeline's two "before M6" items are done in Part B.** Cost: a change to code that is otherwise finished; both have tests.
21. **The 404 page has no canonical link and no `og:url`.** Cost: a checker that wants a canonical link on every page complains about that one.
22. **Any answer but a 200 reads as "no results".** Cost: a server error on the summary reads as "nothing was published", not as an error. The page still explains the gates.
23. **The parser takes a build time only with a zone, and drops keys it does not know.** Cost: a summary written by hand in another date form is called unreadable.
24. **A case study's cover is described by the study's title, and `twitter:card` is the only Twitter tag.** Cost: a preview's alt text names the study, not the picture. A key for the cover's own alt text is a small change later.
25. **The container checks can be run from inside a container** (`CANDIDATE_NETWORK`). Cost: one more setting to know about; without it the harness does what the spec says.
26. **Only a page's slashed address is redirected,** where the spec says every address. Cost: none that a visitor meets, since an address that is not a page ends at the 404 page either way; the spec's sentence is no longer true to the letter.
27. **The image needs Docker Engine 25 or newer,** for a health check that does not keep each test run waiting half a minute. Cost: an older engine on the machine that builds or runs the image is brought up to date, or that one option is taken out and a run waits.
28. **gzip for a request in HTTP/1.0 or with `Via`.** Cost: it is a guess about how Thomas's proxy asks; if the proxy asks otherwise, nothing is lost.
29. **`TARGET_URL` checks a deployed site only from a checkout of the very build it serves,** and skips what a proxy answers by itself. Cost: the live site cannot be checked from any other checkout.
30. **The deploy notes carry three settings read in documentation and not tried:** two of Cloudflare's (Email Address Obfuscation off, Browser Cache TTL set to respect the origin) and one of Nginx Proxy Manager's (its asset cache left off). Cost: they check them when they deploy.
31. **All of the container work was run on Windows with Docker Desktop only.** Cost: its first run on Linux, and the first run of `CANDIDATE_NETWORK` from inside a container, come with the CI image of §6.1, and may find something.
32. **The compose file is left as the spec's §10.3,** though the review of the container work suggested three keys for it: a project name, a limit on the log, and a pull policy. Cost: until they add them, a clash of project names needs `-p` on every Compose command, the log is kept as the engine's driver decides (every line of it holds a visitor's forwarded address and the name of their browser), and a tag that is not on the machine is asked of a registry and refused.
33. **The deploy notes name two Cloudflare settings that the spec does not:** Always Use HTTPS, and a first max age for HSTS that is short. Both were read in Cloudflare's documentation on 2026-12-25 and not tried, as were the two of call 30, which were read again that day. Cost: they check them when they deploy.
34. **Every image that is deployed is to have a build number of its own,** because rolling back needs the earlier tag to be there still. Cost: a number to think of by hand, such as the date, until the Jenkinsfile gives one.
35. **What the review of the container found and did not fix is Part C's** (§6.9): what the harness does when a run is interrupted, CI's clean-up, the release image's labels and its base's digest. Cost: Part C is larger. None of it matters before a second stage, a release image or a CI run exists.
36. **With `--allow-placeholders` the link gate lets the missing CV through,** as a placeholder that it names and counts. The same missing file would otherwise stop the run at the link gate, and nothing after it could be proved before their content arrives. Cost: with the flag, a link to a file that the placeholder gate reports as missing does not fail the link gate. CI never passes the flag.
37. **A release image built with the flag has a tag of its own** (`<n>-placeholders`) and is never `latest`, where the spec gives every release image the build number and `latest`. Cost: one more tag form to know; without it, an image built for looking at would be what `docker compose up` runs when no tag is set.
38. **The departures of the plan for Part C stand, and §6.10 says them.** The agent that wrote the plan settled each by trial in a scratch copy, and I read the plan before anything was built. Cost: each is a choice they did not make. The plan's own section gives the measurement behind each, so one can be undone on its own.
39. **`latest` goes only to a build number that is a number, and `verify` refuses the fixture photos for such a build,** where the spec gives every release image `latest` and §6.8 had `verify` always fall back. Cost: a run on their own machine never makes `latest`, so a deploy from one names its tag; and a build number is a number only by convention (Jenkins's own, or a date typed by hand).
40. **The visual gate needs Docker and the CI image on every machine,** because its pictures are only ever taken there. Cost: the first run pulls and builds an image of about 5.5 GB, and `npm run test:visual` cannot run without Docker.
41. **The lightbox's dark ground moves from the backdrop to the dialog,** so that a checker of contrast can read it. Cost: a change to a finished page for a checker's sake. The visual gate showed no pixel of difference in Chrome; nothing compared the look in Firefox or WebKit.
42. **The CI image can be handed the Docker engine's socket** (`npm run in-image -- --docker`, and every stage of the Jenkinsfile). Cost: whatever runs in that container, the install scripts of the dependencies among it, can do what the engine can. On their own machine that is no more than `npm install` can already do, and their CI node already drives the host's engine.
43. **The link gate asks other people's servers,** as the spec has it. Cost: every run of the gates sends one request to each address the site links to, and a nightly build can fail on somebody else's outage.
44. **Inside a container, Lighthouse measures the candidate through the loopback address.** Cost: its two audits about HTTPS then say nothing about the deployed site, whose HTTPS is the proxy's.
45. **`npm run in-image` refuses an `--out` path that it could not put back.** This one is mine, added to the plan after its trials: the container's copy takes the place of what `--out` names. As the plan had it the command removed that before the copy arrived; since the review of the plan's Task 2 the copy arrives in a temporary folder first. Cost: it was not among the trials, so the plan's Task 2 is its first run; and a path that git ignores can be brought back only from under `reports/`.
46. **The privacy scan does not look inside a PDF or inside an SVG's metadata.** Cost: the CV will be a PDF, and its document properties are theirs to check before they add it.
47. **`verify` removes `reports/` before its first step,** so that the summary can only read the reports of its own run. Cost: the reports of an earlier run are gone as soon as a new one starts.
48. **The Jenkinsfile draft has a parameter for the push as well as one for the deploy, and nobody has run it.** Cost: its Groovy, the job's settings, the volume for the processed photos, the push and the deploy may each be wrong. A unit test holds its npm stages to `verify`'s steps, and nothing else in it is tested.
49. **`npm run in-image` brings a path outside `reports/` back only from a command that passed, and refuses a path that holds anything git ignores.** Cost: a command that fails after making something worth keeping outside `reports/` loses it with its container, and `--out` on a folder with an ignored file in it needs a narrower path.
50. **The copies into and out of the CI image fail loudly.** A file that `tar` cannot read stops the run, and a path comes back by way of a temporary folder. Cost: more code in the one place that deletes; an engine that words a missing path differently leaves a stale report and fails the run, which is the safe side.
51. **The two places that start Vitest name it by the path the disk gives.** Cost: `npm run test:unit` goes through one more program, and `npx vitest run` typed by hand from a folder spelt `c:` still fails; the README says to use `npm run test:unit -- <file>`.
52. **The visual allowance is one pixel in a hundred thousand,** a tenth of what the plan had. Cost: on another machine a few pixels may pass the tolerance, and the gate would fail there on a page nobody changed; the first thing to compare then is the image that took the pictures, and the constant is raised only if the images are the same, with the picture of the difference as the evidence.
53. **A check that axe could not decide fails its page,** which is stricter than the spec's "zero violations", and the summary counts it as a violation. Cost: a later page that axe cannot read fails the gate until the page changes. Undoing it takes two changes: to the condition in `cypress/pages/a11y.ts` that adds the undecided checks to what fails a page, and to the count in `a11yGate` (`scripts/quality/gates.ts`). The control in `cypress/candidate/a11y.cy.ts` and the unit tests in `tests/unit/quality-summary.test.ts` that hold the two go with them.
54. **The interrupt trial fails when its signal came too late.** Cost: a trial fails where a reader of its lines might have let it pass, and its wait is then made shorter.
55. **The Lighthouse gate leaves every inherited setting whose name begins `LHCI` out of what it starts.** Cost: somebody who relies on such a variable finds it ignored, and is told so by the stage; a variable of their own that happens to begin with those four letters goes too.
56. **The summary's verdict fails a summary that leaves a gate out, the summary empties its folder before it reads, and a Lighthouse run with no report of its own is missing.** Cost: `verdict` can no longer be asked about a part of the list; a failed run of the summary deletes the summary of the run before it; a Lighthouse version that left the layout shift out of a good run would make the gate missing until the reader changed.
57. **Steps that have a person press Ctrl-C on Windows were run by me with a script** that starts the command in a hidden console and sends that console a real Ctrl-C. Cost: it is my script's word that the key was pressed; the plan's own trials of the same steps were made the same way.
58. **`verify` was run once without the flag as the site stands,** as the control that it stops at the first step that fails, which the plan had left out. Cost: seven minutes of the machine.
59. **I ran `verify` once without the flag on stand-in content,** to see the path that the first release will take before they have to: stand-in values for the seven placeholders and a stand-in PDF for the CV, in the working tree only, taken out afterwards and the two files compared byte for byte with copies made before. Cost: for about seven minutes the machine held an image, `hotdog-studio:local`, that looked like a release and held stand-in texts, and two of their files were changed on disk. A build number that is a number was not tried, because it would also have tagged that image `latest`, which is what the compose file runs by default.
60. **The Jenkinsfile draft has the two safeguards that its reviews gave `npm run in-image`, by other means,** where the plan's file was written before them: the checkout goes in by way of a file, and what is on the build's network is looked for three times. Cost: shell lines of mine in a file that no job has run. I tried them by hand outside Jenkins, against a container of the CI image.
61. **A removal that fails does not end the Jenkinsfile's clean-up.** The task's review found that Jenkins runs these lines so that the first failure ends them, and that one `docker rm` that failed would leave the network and the build's images behind. I tried it by hand, and it did. The removal line now ends in `|| true`, as the lines after it did already. Cost: a container that could not be removed in three passes no longer fails the build's last stage, and only the build's log says so.
62. **The release image gets its names from its test, and not from its build.** The review of the whole branch found that a release test which failed left `latest` on the image that had failed it. The least fix would have left `hotdog-studio:<n>` there, the name that the deploy notes give to a candidate that passed every gate, so I took the whole of it. It departs from the order of the spec's table (§9, rows 10 and 11). Cost: the command that tests also names; an image that has passed cannot be tested again without a new build; a failed test leaves an `-untested` image on a developer's machine. If it is wrong, three small files and their tests go back.
63. **`verify` refuses `TARGET_URL`, and the container gate still passes with its runtime checks skipped.** The review's deeper answer was to count a skipped check as a gate that did not pass. I did not take it: it reverses a row of the plan's Task 8 and needs a new figure in the summary, in its schema and on `/quality`, whose pictures are baselines. Cost: commands typed by hand, in an order that the README does not give, can end with release names on an image whose candidate no gate ran on. The note has it as open.
64. **The link gate's three bounds are mine:** two more tries, which is the spec's figure, sixty seconds for one wait and five minutes for the stage. Cost: a site that asks for a longer wait, or a third time, fails the gate on a day when waiting would have passed it; and the five minutes were shown with the figure set to eight seconds, not waited out. To hold the checker to the bounds the gate extends its class and calls one method that its types mark private, so an upgrade of the checker can break it; a test that starts the real checker would say so.
65. **`verify` refuses this checkout's fixture photos for a build that would be `latest`,** where it only refused to fall back to them. Cost: a copy of the fixtures in another folder is taken as any other folder is.
66. **One sentence that the review called untrue stays.** `/quality` says that Lighthouse measures five pages. That is true until the first case study is published, when it measures six, and changing the sentence changes four baseline pictures. Cost: on that day the page is wrong until someone changes it and makes the four pictures again. The note says so.
67. **What the reviews left is written into the follow-ups note by me,** and not by the subagent that made the fixes: thirty-five lines, each with the reason it was left. A second reader checked each line against the code first, found seven of them untrue in part and two untrue, and each of those is reworded. Cost: sentences of mine about code, in a public note.
68. **I made five more trials after the fixes,** so that the review of the fixes reads the tree as it will be merged. A real Ctrl-C to a whole `verify` in the image, sent as its candidate was being made: nothing was left. The unit tests in the image: all passed. The release test against a container of my own, by `TARGET_URL`: it passed and gave no name. `verify` without the flag on stand-in content, with a build number that is a number and a copy of the fixture photos: all twelve steps passed, and the release test named the image `hotdog-studio:9001` and `latest`. `verify` with Reel Raffle's page, which is not in git, switched on in the working tree: lint refuses the page while its three markers for Thomas stand, and without them the run passed on thirteen pages. Cost: the stand-in trial changed two of their files on disk for about eight minutes and added a stand-in PDF, all taken out again and the two files compared byte for byte with copies made before; for about two minutes the machine held an image named `latest`, the name the compose file runs by default, with stand-in texts in it, and I removed it; their untracked page differed on disk for about ten minutes and was put back from a byte copy.
69. **The review of the fixes found nothing open, and what it left I settled without a second round of fixes.** Three small things that it found in the link gate stay as they are, and the note has them. Five sentences I put right myself, in the README, the deploy notes and this document: one was contradicted by a trial of my own, one had lost what it referred to, and three were mine. Cost: those five sentences and this call were read by nobody after me.

## 10. Left to the builder

The wording of the gate descriptions and of the deploy notes; the look of `/quality` within the site's existing tokens; the names of files not named here; which plugin compares the screenshots (§6.2); the pinned nginx tag; how the build hook of §4.2 is written. Parts B and C are amended here before their plans are written if Part A teaches something that changes them.
