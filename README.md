# hotdog.studio

[![Latest release](https://img.shields.io/github/v/release/hotdog-Studio/hotdog-studio)](https://github.com/hotdog-Studio/hotdog-studio/releases)
[![Browser tests](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fgithub.com%2Fhotdog-Studio%2Fhotdog-studio%2Freleases%2Flatest%2Fdownload%2Fsummary.json&query=%24.gates%5B%2A%5D.detail.pending%5E.tests&label=browser%20tests)](https://hotdog.studio/quality)

The source of [hotdog.studio](https://hotdog.studio), Thomas Southcott's portfolio: project pages, side quests, an About page, photo albums, and a public report of the tests that each release passed. It is a static [Astro](https://astro.build) site.

It was built with Claude Code, Anthropic's coding assistant, under its owner's direction, and [`docs/superpowers/`](docs/superpowers) is the record of the designs, the plans and the calls that were made.

## What to look at

- **The browser tests**, in [`cypress/`](cypress). The specs assert, the pages read and the actions act, and lint keeps [the three layers](#three-layers) apart. They run in Chrome, Firefox and WebKit.
- **The unit and component tests**, in [`tests/unit/`](tests/unit), and **the container tests**, in [`tests/container/`](tests/container), which check the image that serves the site.
- **The gates**: accessibility, a smoke test, links and Lighthouse, run from [`scripts/prod/`](scripts/prod) against the built site in its container, and a [privacy scan](scripts/privacy-scan.ts) of every picture in the build. [The container](#the-container) says what each one demands.
- **The pipeline**, in the [`Jenkinsfile`](Jenkinsfile), which runs every step of the [CI order](#ci-order) and releases what passed.
- **The report**, at [hotdog.studio/quality](https://hotdog.studio/quality): the results of the run that released the version which is live.
- **The design documents.** The [design spec](docs/superpowers/specs/2026-10-14-hotdog-studio-portfolio-design.md) came first, and was changed by the designs for the [Cypress tests](docs/superpowers/specs/2026-12-24-cypress-e2e-design.md), the [project pages](docs/superpowers/specs/2026-12-24-product-pages-design.md), the [About page and side quests](docs/superpowers/specs/2026-12-25-about-and-side-projects-design.md) and the [remaining pages, the container and the gates](docs/superpowers/specs/2026-12-25-finishing-design.md). They were written while the two sections were called Products and Side projects.

## Running it

With the [prerequisites](#prerequisites) in place, this builds the site with made-up content and serves it on <http://localhost:4321>:

```
npm ci
npm run build:fixtures
npm run preview:fixtures
```

[Viewing the site](#viewing-the-site) says how to see the real content, and [Scripts](#scripts) lists every command.

## Prerequisites

- Node 24.22, the version pinned in `.node-version`. The minimum is 24.16, because `eslint-plugin-astro` and `astro-eslint-parser` need it. `.npmrc` sets `engine-strict=true`, so `npm ci` and `npm install` refuse to run on anything older, rather than installing a lint toolchain on a Node it does not support.
- Install the dependencies with `npm ci`.
- `npm ci` also downloads Cypress and Playwright's WebKit build. If npm has not run the install scripts of `cypress` and `playwright-webkit` (npm 11 warns that they are "not yet covered by allowScripts"), `npx cypress install` and `npx playwright install webkit` fetch the same downloads.
- `npm run test:e2e` also needs Chrome, and Firefox 140 or newer, installed on the machine. `npm run test:prod` needs Chrome too, for its accessibility, smoke and Lighthouse gates, and [`npm run verify`](#verify) needs all that these two do.
- On Linux, Cypress needs the system packages that its documentation lists (the `cypress/included` Docker image has them), and the `webkit` pass also needs those that `npx playwright install-deps webkit` installs. The suite runs on Windows and, in [the CI image](#the-ci-image), on Linux.
- `npm run image:candidate`, `npm run test:prod`, `npm run image:release`, `npm run test:release`, `npm run verify` and `npm run in-image` need Docker with BuildKit: Docker Desktop on Windows, or Docker Engine 25 or newer on Linux, because the image's health check uses an option that came with it. The harness runs on Windows and, in the CI image, on Linux.

## Build modes

`SITE_MODE` selects what a build reads and where it writes. `real` is the default, and an unset or empty value means the same. It builds into `dist/`. `fixtures` builds into `dist-fixtures/`, so it never overwrites the real build. Any other value fails the build rather than silently falling back to the real site.

## Scripts

| Script                       | What it does                                                                                                                                                                                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                | Processes the photos (drafts included), then starts the Astro dev server on <http://localhost:4321>. Drafts show here and nowhere else. Without `PHOTOS_DIR` it uses the fixture photos.                                                                                                               |
| `npm run build`              | Runs `npm run check:content` and `npm run photos`, then builds the real site into `dist/`. Drafts are left out. It needs `PHOTOS_DIR`.                                                                                                                                                                 |
| `npm run build:fixtures`     | Runs the same build with `SITE_MODE=fixtures`, reading `fixtures/` (photos included) and writing `dist-fixtures/`.                                                                                                                                                                                     |
| `npm run photos`             | Runs only the photo pipeline: scans the albums, writes the derivatives to `public/photos/` and the manifest to `src/generated/`. In real mode it needs `PHOTOS_DIR`, and it leaves drafts out (only `npm run dev` includes them).                                                                      |
| `npm run fixtures:photos`    | Regenerates the committed fixture photos in `fixtures/photos/`. You rarely need this.                                                                                                                                                                                                                  |
| `npm run fixtures:projects`  | Regenerates the committed fixture screenshots in `fixtures/content/projects/` and `fixtures/content/side-quests/`. You rarely need this.                                                                                                                                                               |
| `npm run icons`              | Draws `public/apple-touch-icon.png` and `public/og-default.png` from `public/favicon.svg`, and copies that file to `src/assets/logo.svg`, the header's logo. Run it after changing the icon, or your name in `src/site.config.ts`. The name is drawn in the machine's font, so look before committing. |
| `npm run preview:fixtures`   | Serves `dist-fixtures/` on <http://localhost:4321>. Build it first.                                                                                                                                                                                                                                    |
| `npm run lint`               | Runs `astro check`, a type check of `cypress/`, ESLint (no warnings allowed) and Prettier's check, then checks the case studies, the projects and the side quests.                                                                                                                                     |
| `npm run format`             | Rewrites every file with Prettier.                                                                                                                                                                                                                                                                     |
| `npm run test:unit`          | Runs the Vitest unit and component tests and writes a JUnit report to `reports/junit/unit.xml`. One file: `npm run test:unit -- tests/unit/<name>.test.ts`.                                                                                                                                            |
| `npm run test:e2e`           | Runs the Cypress suite against the fixture build in four passes and writes `reports/junit/e2e-<pass>.<hash>.xml`.                                                                                                                                                                                      |
| `npm run e2e:open`           | Serves the fixture build and opens Cypress's interactive runner.                                                                                                                                                                                                                                       |
| `npm run test:visual`        | Compares pictures of the fixture build with the committed baselines, in [the CI image](#the-ci-image) whatever the machine. It needs Docker. See [Visual regression](#visual-regression).                                                                                                              |
| `npm run test:visual:update` | Makes every baseline again, in the CI image whatever the machine. It needs Docker.                                                                                                                                                                                                                     |
| `npm run image:candidate`    | Builds the candidate image from `dist/` and `docker/nginx/`, as `hotdog-studio:<BUILD_NUMBER>-candidate`, or `hotdog-studio:local-candidate` without a build number. Run `npm run build` first. It needs Docker.                                                                                       |
| `npm run test:prod`          | Starts the candidate as `deploy/docker-compose.yml` confines the site, on `127.0.0.1:8088`, runs the container, accessibility, smoke, link, privacy and Lighthouse gates against it and removes it. It needs Docker and Chrome. See [The container](#the-container).                                   |
| `npm run check:placeholders` | Fails while a page of `dist/` holds what was left for the owner, or a file the site links to is not there. Run `npm run build` first. See [Placeholders](#placeholders).                                                                                                                               |
| `npm run quality:summary`    | Writes `reports/quality/summary.json`, the file that `/quality` draws, from what the gates left under `reports/`, and fails unless every gate passed. See [The quality summary](#the-quality-summary).                                                                                                 |
| `npm run github:release`     | Publishes the GitHub release of `VERSION` with the reports under `reports/`. The Jenkinsfile runs it after a release. It needs a token and what [its comment](scripts/ci/github-release.ts) lists. See [What is posted to GitHub](#what-is-posted-to-github).                                          |
| `npm run image:release`      | Builds the release image: the candidate of the same build, with the summary of a run that passed. Its name ends `-untested` until its test has passed. It needs Docker. See [The release image](#the-release-image).                                                                                   |
| `npm run test:release`       | Starts the release image as `npm run test:prod` starts the candidate, checks what it has over the candidate and removes the container. An image that passes is given its release names. It needs Docker.                                                                                               |
| `npm run verify`             | Runs every step of the CI contract after the install, in order, and stops at the first that fails. It needs Docker, Chrome and Firefox. See [`verify`](#verify).                                                                                                                                       |
| `npm run in-image`           | Runs a command in [the CI image](#the-ci-image), on a copy of the checkout. It needs Docker.                                                                                                                                                                                                           |
| `npm run check:content`      | Checks the current mode's case studies, projects and side quests against the content rules and fails on any error.                                                                                                                                                                                     |

Run one file of the unit tests through `npm run test:unit`, as above, and not with `npx vitest run`. On Windows a folder answers to either case of its drive letter. A console keeps the case that was typed (`cd /d c:\…` in `cmd`), and so does a program that starts a shell there. Node takes a path as it is given, so it then loads Vitest once as `c:` and once as `C:`, and every test file fails before its first test with `Vitest failed to find the current suite`, `Vitest failed to find the runner` or `Cannot read properties of undefined (reading 'config')`. `npm run test:unit` and `npm run test:prod` name Vitest by the path that the disk gives, so neither minds how the folder was typed. PowerShell corrects the drive letter itself.

## CI order

These are steps 1 to 11 of the CI contract in section 9 of the design spec, in order, and each exits non-zero on failure. Every step is built. [`npm run verify`](#verify) runs steps 2 to 11 on a developer's machine. [The Jenkinsfile](#the-jenkinsfile) runs each of them inside [the CI image](#the-ci-image).

1. `npm ci` installs the locked dependencies.
2. `npm run lint` runs the static checks.
3. `npm run test:unit` runs the unit tests.
4. `npm run build:fixtures` builds the fixture site.
5. `npm run test:e2e` tests that fixture build in the browser, then `npm run test:visual` compares its pictures (see [Visual regression](#visual-regression)).
6. `npm run build` builds the real site. It needs `PHOTOS_DIR` set (see [Photos](#photos)) and fails before building without it.
7. `npm run image:candidate` builds the candidate image from `dist/`.
8. `npm run test:prod` starts that image and checks it, then `npm run check:placeholders` reads `dist/` for what is still to come from the owner (see [Placeholders](#placeholders)).
9. `npm run quality:summary` writes the summary of the run from the reports of the gates (see [The quality summary](#the-quality-summary)).
10. `npm run image:release` adds that summary to the candidate, if the run passed, under a name that ends `-untested` (see [The release image](#the-release-image)).
11. `npm run test:release` starts the release image and checks it, and gives it its release names when it passes.

Step 5 serves what step 4 built, so keep that order. Step 8 tests the image that step 7 made from step 6's `dist/`, step 10 builds on that image with the summary of step 9, and step 11 tests what step 10 built. So run steps 6 to 11 in order too, on one checkout, with one `BUILD_NUMBER` and `GIT_COMMIT` for all of them. The summary reads whatever is under `reports/` and cannot tell an earlier run's report from this run's, so only this run's may be there: `npm run verify` removes the folder before its first step.

## Versions

Every release has a version, `MAJOR.MINOR.PATCH`. `scripts/ci-version.sh` works it out from the newest `v*` git tag that the commit can reach and the commits since that tag, and `bash scripts/ci-version.sh` prints the next one for any checkout. Their Conventional Commit prefixes are the step: a breaking change (`feat!:`, `fix(scope)!:`, or a line that starts `BREAKING CHANGE: `) is a major one, a `feat:` a minor one, and anything else a patch. One build is one step, the biggest that its commits ask for. A new build of a commit that already has the newest tag is the next patch version: the photos are not in git, so it can hold other photos, and two releases never share a number.

Only a commit that comes after the newest release is released. [The Jenkinsfile](#the-jenkinsfile) stops a build of `main` unless the tag that its version is counted from is the highest `v<major>.<minor>.<patch>` tag of all (`bash scripts/ci-version.sh --base` and `--newest` name the two): a build of an old commit, such as a replay, would put older code on the server, even where its own number is free. Build the newest commit of `main`.

Git tags are the source of truth, and nothing is written back to the repository. [The Jenkinsfile](#the-jenkinsfile) makes each tag as it releases, so nobody writes a version into a file or makes a tag by hand after the first one. The first is made by hand, because the script counts from a tag:

```
git tag -a v0.1.0 -m "hotdog.studio v0.1.0"
git push origin v0.1.0
```

The number shows in the build's name, the git tag, the registry's tag, the image's `org.opencontainers.image.version` label and the footer of every page (`v0.2.0 · abc1234`).

## What is posted to GitHub

The tests run on a Jenkins that nobody outside can open, so it posts their results here, where the repository is. Nothing that it posts names that Jenkins or links to it.

**A release.** Every version that [the Jenkinsfile](#the-jenkinsfile) releases gets a GitHub release on its tag, named `hotdog.studio v<version>`, unless that notice was skipped or failed. It holds a table of the gates of that build with their figures, the commits since the tag before with a link that compares the two, and two files. The first, `hotdog-studio-v<version>-test-reports.tar.gz`, holds the JUnit XML files, Lighthouse's HTML reports, the results of the accessibility, smoke, link, photo-privacy and placeholder checks as JSON, the [quality summary](#the-quality-summary) and a `README.txt` that says what each is. The second, `summary.json`, is the quality summary once more, by itself, which the badge of the browser tests reads. No picture of a page is in either: Lighthouse, whose HTML reports would otherwise hold pictures of each page that it measures, is told to take none. `npm run github:release` (`scripts/ci/github-release.ts`) makes it, in the CI container.

It is the **notice** of a release and not the release: the git tag and the image are. So nothing about it fails a build or takes anything back. A credential that is missing or refused skips it, with a line in the log that says which, and any other failure makes the build unstable. The two files go together: where the guard below keeps the archive back, the summary is not attached either. Where a file cannot be attached (the guard keeps both back, or GitHub does not take one), the body says that the reports are kept on the build server; where it is the summary that GitHub does not take, the archive stays attached all the same. Running it again replaces the body and both files.

Nothing makes a notice later by itself. Once what stopped it is put right, start a build by hand: it releases the next version, not the one that has no GitHub release, and its notes begin at the tag before it, which is that one's. So the commits of the version without a notice are listed in no release; its tag, whose message lists them, is in the repository.

**The guard.** Before anything is sent, every text is searched for a name on a tailnet, an address of a private network, the Jenkins' host name and a path with a user's name, and for a picture: a raster picture as data (`data:image/` and JPEG, PNG, WebP, AVIF or GIF in base64), or a `fullPageScreenshot` with anything in it. A hit in a report keeps both files back, and a hit in the body keeps the whole release back. Either makes the build unstable, and the log says which file and which kind of thing, never the text itself.

**The commit status**, the tick or the cross beside a commit, is posted for every build that checked one out: as `jenkins` for `main`, as `jenkins/<branch>` for another branch and as `jenkins/weekly` for [the weekly run](#the-jenkinsfile). The last two can build a commit which a release has marked already, so their status stands beside that one, which keeps its version and its link. A success says `v0.2.0: every gate passed`, or `every gate passed, nothing released` (the weekly run, and another branch). An unstable build counts as a success and says that it is unstable, because every gate passed. A failure says `stopped at: <stage>`. A build that was stopped is an error, and so is one with a stage that ran out of time, which Jenkins ends the same way: it says `stopped, or out of time, at: <stage>`. It links to the GitHub release where the build made one.

**The credential.** The Jenkins global `HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID` names a "Username with password" credential: a GitHub user and a token that may write the repository's releases and commit statuses (of a fine-grained token, read and write of "Contents" and of "Commit statuses"). Only the token is used. Without the global nothing is asked of GitHub: the log says so, and the build goes on.

**The badges** at the top show the latest release, and the number of browser tests of that release's build, from the `summary.json` attached to it. The live site serves a summary too, at `/quality/summary.json`, but the badge does not read it there: Cloudflare's bot protection turned shields.io away from it on 29 December 2026. Where the latest release has no `summary.json`, the badge shows no figure. shields.io runs no filter, so the query cannot ask for the gate by its `id`: it takes the figure from the gate that counts pending tests, which the browser tests alone do (seen on 29 December 2026). `tests/unit/readme-badges.test.ts` holds that no other gate has such a count.

## The Jenkinsfile

The `Jenkinsfile` at the root of the repository runs every step of the [CI order](#ci-order) inside [the CI image](#the-ci-image) and, for a build of `main`, releases what passed. Its comment says what its stages are and where they run. It copies the checkout into its container by way of a file, so that a `tar` which fails stops the build, and it looks three times for what a stopped stage left on the build's network: the two safeguards that `npm run in-image` has in its own way.

The job is a multibranch pipeline that scans the repository itself and checks it out over SSH. It must never build a pull request from a fork: the repository is public, and a pull request can change the file that refuses one.

**A release.** Once the release image has passed its test, a build of `main` pushes the git tag `v<version>` (see [Versions](#versions)) and then the image to a private registry, as `<registry>/<repository>:<version>` and then as `:latest`. The tag goes first, because a number is used up only once its tag exists. Nothing is started on the build machine: the server that runs the site follows `:latest` by itself. A build of another branch releases nothing. A release that fails part of the way fails the build, and can leave a gap in the numbers.

**The weekly run.** Once a week `main` is built to find links that have rotted. It checks and releases nothing, and its images are numbered `main-<n>`, as a branch's are, so it takes no name of a release. Jenkins folds builds that wait into one, so a run is the weekly one only where the timer is all that asked for it: one that a push or a person also asked for releases. New photos do not touch git, so they go out with a build that is started by hand, which releases like any other.

The job has no parameters. Its settings are Jenkins globals, of which only the first is required. Where an optional one is missing, the step that needs it is skipped with a line in the log, or its default is used:

- `HOTDOG_STUDIO_PHOTOS_DIR`, the folder of photo originals, as a path on the Docker host.
- `HOTDOG_STUDIO_REGISTRY`, the registry that a release goes to, as `host[:port]`. Without it nothing is tagged and nothing is pushed. No login is made: the registry is on a private network.
- `HOTDOG_STUDIO_REGISTRY_REPO`, the repository there, `hotdogstudio/hotdog-studio` when unset.
- `HOTDOG_STUDIO_NTFY_URL`, an ntfy topic that is told of a build that fails, is stopped or is unstable, and of the first that passes after one.
- `HOTDOG_STUDIO_GIT_CREDENTIALS_ID`, the checkout's credential, for where the pipeline may not read it from the job.
- `HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID`, the credential that posts [to GitHub](#what-is-posted-to-github). Without it there is no GitHub release and no commit status.

It uses three credentials: the job's own SSH checkout credential, which must be allowed to push a tag; `ntfy-ci-token`, a secret text with the token for the topic; and the one that `HOTDOG_STUDIO_GITHUB_CREDENTIALS_ID` names.

The job keeps the results of its last thirty builds and the reports of the last five. Lighthouse's HTML reports are in the `reports/` folder that it archives. No plugin publishes them.

`tests/unit/jenkinsfile.test.ts` holds the file's npm stages to the steps of [`verify`](#verify), and the release to the rules above.

## Viewing the site

- **Fixture build.** Run `npm run build:fixtures`, then `npm run preview:fixtures`, and open <http://localhost:4321>. It uses made-up projects, side quests, case studies that cover every source label and a made-up work history, so the site looks complete without any real content. It also ships a made-up pipeline summary, so `/quality` shows a passing run there. The real build ships none, and `/quality` says so and links to the repository.
- **Real content, drafts included.** Run `npm run dev`, which uses real mode. A case study marked `draft: true` in its front matter shows under `npm run dev` and nowhere else, because `npm run build` and `npm run build:fixtures` both leave drafts out.

`astro dev` keeps its content store in `.astro/`, which every mode shares, so switching `SITE_MODE` between dev sessions can print a harmless duplicate-slug warning.

Astro keeps what it has parsed from the content files between runs. It parses a file again when that file changes, and starts again from nothing when `src/content.config.ts`, the Astro config or the Astro version changes. A change to a schema in `src/lib/content-schemas.ts` is none of those, so after one, build once with `npm run build -- --force`, or delete `.astro/` and the two `node_modules/.astro-*` folders, which also covers the fixture build. Without that, a build can fail on an entry still held as the old schema parsed it.

## Writing content

The site's words live in two places:

- `src/content/` holds the project pages (`src/content/projects/`, one Markdown file each, named by its address under `/projects`, with the project's screenshots in a folder of the same name beside it), the side quests (`src/content/side-quests/`, one Markdown file each, named by its address under `/side-quests`, with any screenshots in a folder of the same name beside it, and `src/content/case-studies/`, one Markdown file for each side quest that has a write-up, named by its address under `/side-quests` too) and the About page (`src/content/about.md`: the work history, the skills and the education and certificates in its front matter, the bio in its body).
- `src/site.config.ts` holds your name, job title, tagline, pitch, email, links (which the footer lists, Open Macro Builder and AIM among them), CV path, the repository's address (`repository`, which `/quality` links to when no results were published with a build) and the open-to-work banner. A site without a CV leaves `cv` out: "Download CV" then stands where it stood as a link that is switched off, and [`npm run check:placeholders`](#placeholders) notes that no CV is set.

When you write a case study:

- Keep `draft: true` in its front matter until it is finished. A draft shows under `npm run dev` and nowhere else, so you can preview it without publishing it.
- Before a study leaves draft, remove every `<!-- prompt: … -->` comment and every `TODO(thomas)` placeholder. The content check fails the build while a published study still has either.
- Front matter keys are strict. A misspelt key, such as `liveURL` for `liveUrl` or `Draft` for `draft`, fails the build instead of being ignored.
- Quote any YAML value that contains `: `, as the scaffolded summaries are, for example `summary: 'Flaky tests: how I fixed them'`. Inside single quotes, write an apostrophe as `''`. An unquoted `: ` fails the build, which names the line and column.
- The body has no required sections. `order` places the study in the side-quest list, which is one list of the studies and the side quests from `src/content/side-quests/`: by `order`, lowest first, an entry with none after the numbered ones, and a tie by name.
- Keep at least one file in `src/content/case-studies/`, even a draft. The content check fails on a folder with none.

When you write a project page:

- The front matter keys are in §5.1 of the [design](docs/superpowers/specs/2026-12-24-product-pages-design.md). They are strict, as a case study's are. `licence` is spelt the British way and is required with `repo`. A project with no `repo` is shown as private source.
- A badge, listed under `badges`, has a `label`, which is its alternative text, a `src` on `img.shields.io` or `github.com`, an `href` and a `width`. The `width` is the picture's own, in pixels, rounded up to the next 10, and at most 250: open the `src` and read it. The page holds a place that wide and 20px tall before the picture comes, and the label stands there at 11px if it never does, so a long label needs a place that takes it. A side quest's and a case study's badges are the same.
- The body has exactly three sections, in this order: `## What it does`, `## How it's built`, `## How it's tested`.
- Give every project its own `order`. The content check fails when two published projects share one.
- `draft: true`, the prompt comments and the `TODO(thomas)` placeholders work as they do for a case study.
- Screenshots are PNG files in the project's folder, listed under `screenshots` with their alt text. The first is the lead. The build turns them into AVIF and WebP. A click on one opens it in the site's viewer (`src/components/Lightbox.astro`, the one that albums use), with its caption, never drawn wider than the picture's own pixels, from files up to the screenshot's own width, and at an address of its own, such as `/projects/<name>#shot-2`. The link round it leads to the PNG, the full-size picture, which opens as a file without scripting or with a modified or middle click. A unit test fails on a screenshot that carries anything but the picture (a text chunk, EXIF, a timestamp, a colour profile), so save them without. Each folder's `README.md` says how its pictures were taken.

When you write a side-quest page:

- The front matter keys are a project page's, and strict as they are, with four differences. `screenshots` is optional, and so is `action`, the main button. `licence` is optional with a `repo`, and is still refused without one. And there is an optional `cover`, a picture for the side quest's cartridge in [the home page's deck](#the-home-pages-card-decks), kept in its folder; the page's own text does not show it, only [its cartridge](#the-bar-at-the-bottom-of-every-page), whose picture is seen as it goes into the slot.
- With a `repo` and no `action`, the button is "View the code" and leads to the repository. With neither there is no button.
- A side quest with a `repo` and a `licence` is shown as open source, one with a `repo` alone as public source, and one with no `repo` as private source.
- The body has a project page's three sections, in the same order.
- Give every side quest its own `order`. It places the side quest in the list, lowest first, among the case studies too, which are numbered in the same run. The content check fails when two published side quests share one.
- `draft: true`, the prompt comments and the `TODO(thomas)` placeholders work as they do for a case study. Screenshots work as they do for a project page, and the same unit test reads them.
- A side quest and a case study cannot have the same file name, drafts included, because both are pages under `/side-quests`. The build stops and names it.
- Keep at least one file in `src/content/side-quests/`, even a draft. The content check fails on a folder with none.

When you edit the About page:

- `history` is a list of roles, shown in file order, so put the newest first. A role needs `employer`, `title` and `period`. `summary` and `points`, a list, are optional. A `period` that ends in the word "now" marks the job you are in: the light in its tag is on.
- `skills` is a list of groups. A group needs a `group` name and at least one of `items`.
- `qualifications` is the list under "Education and certificates", degrees and certificates alike, shown in file order. Each needs `title`, `issuer` and `period`, and a `period` that is a year alone goes in quotes (`'2021'`), because YAML reads it as a number without them. The page has no such section while the list is empty.
- The keys are strict, as a case study's are.
- The content check does not read `about.md` for `TODO(thomas)`, and the page shows one where it finds it. `npm run check:placeholders` finds it in the built page (see [Placeholders](#placeholders)).

In any of these Markdown files, a table may have aligned columns (`:---`, `:---:` or `---:`). The build puts every Markdown table in a box that scrolls sideways and turns the alignment into a class (`src/lib/scrollable-tables.ts`). A table written as HTML gets neither, so write tables in Markdown.

After editing, run `npm run format`. `npm run lint` checks the formatting too, Markdown included, and fails on any file that Prettier would change.

## Titles

The whole site has one set of titles, heavy and tight, in the visitor's own system font: there is no web font. Each role has one rule, in `src/styles/global.css`, and no component repeats it. A component may give a title a size of its own, as the Quality page does its gates and a cartridge its title; the weight, the line height and the letter spacing still come from the role. The weight and the closest spacing are the tokens `--title-weight` and `--title-spacing`.

| Role                                                | Where                                                                                                                                                                                                                              | Size                                                          | Weight | Line height | Letter spacing |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------ | ----------- | -------------- |
| Page title                                          | every `h1`                                                                                                                                                                                                                         | 2.5rem to 4rem with the width; the home page's name is larger | 800    | 0.95        | -0.04em        |
| Section title                                       | every `h2`                                                                                                                                                                                                                         | 1.75rem to 2.5rem with the width                              | 800    | 1           | -0.03em        |
| Section title in a long text                        | `.prose h2`                                                                                                                                                                                                                        | `--step-3`                                                    | 800    | 1.05        | -0.03em        |
| Smaller title                                       | every `h3` and `h4`                                                                                                                                                                                                                | `--step-2` and `--step-1`                                     | 800    | 1.1         | -0.02em        |
| Cartridge's title                                   | `.cart .title`, on both faces and in the slot                                                                                                                                                                                      | its cartridge's                                               | 800    | 1.1         | -0.02em        |
| One-line lead (`.lead-line`)                        | the tagline of a project or a side quest (the home page's keeps a line height of its own, 1.15, and is up to 2px smaller from 1248px to 1344px, where it would just miss one line; a list shelf's is `--step-1`, 1.2 and -0.015em) | `--step-2`                                                    | 700    | 1.2         | -0.02em        |
| Lead of a few lines (`.lead-text`, `.lead-opening`) | a case study's summary, the first paragraph of the About page                                                                                                                                                                      | `--step-1`                                                    | 700    | 1.3         | -0.015em       |
| Site's name                                         | the header                                                                                                                                                                                                                         | the text's                                                    | 800    | the text's  | -0.02em        |

Titles are balanced over their lines. The leads are in the text colour. A line height under 1 lets the letters that hang below a line reach under the title's box, so what follows a title stands at least 0.5rem under it, and clear of those letters. `cypress/e2e/titles.cy.ts` holds every page to all of this: what each title is computed as, the room under it (but for the cards inside a deck's stage, which are turned in space), and that none leaves the window or its box at 320px. There it also writes a longer name than any page has in the titles that come from a content file, of which the Quality page and the 404 page have none.

## The header at the top of every page

Every page begins with the header (`src/components/SiteHeader.astro`): the home link, and the links to About, Projects, Side quests and Photos, in the order of the home page. It stays at the top of the window while the page scrolls under it, over the page and under the bar and the viewer of a photo or a screenshot. On paper it goes with the page.

Its height is fixed, and two tokens in `src/styles/tokens.css` give it: `--head-size`, how tall it is, and `--head`, how much of it stays in view. In a window at least 40rem wide both are 4.5rem. In a narrower one the header has two rows, the name's and under it the links', it is 6.5rem tall, and only the 2.75rem of the links stay: the name's row leaves with the page. Fixed heights let the stylesheet know them with no script measuring anything, and they are in rem, so they grow with the reader's text size. Where that text is too large for the links to fit on one line of a narrow window, the line scrolls sideways in itself.

`html` keeps a scroll padding of `--head` and `--lead` (a rem) more, so that what takes the focus, or is jumped to, comes to rest clear of the header. The header's own links take that room back with a negative `scroll-margin`, because Chrome would otherwise move the page each time one of them got the focus. While the keyboard's focus is on the home link, the name's row comes down into view.

## Shelves

The home page is an introduction and three shelves, each a row of the page: "Built and shipped" and "Side quests", which are [card decks](#the-home-pages-card-decks), and "Latest photos", a row of [polaroids](#photos-as-polaroids). The introduction (the open-to-work note, the name, tagline, pitch and three actions) stands over the first and is not one: it has no number, no light and no rule. A list with nothing in it has no shelf, and the others are numbered without it.

- **A shelf** is a `.shelf` with `data-shelf` and an `id`: its title line and under it a `.shelf-stage`. The element that holds them has `data-shelves`, and what stands over the first has `data-shelf-over`.
- **The title line** (`src/components/ShelfLine.astro`) is a tag with the shelf's light and number, the heading, a rule, and at the far end the way to the whole list. The tag is hidden from assistive technology: the heading names the shelf.
- **The rail** (`src/components/ShelfRail.astro`) is a light for each shelf at the side of the window, each a link to it, the one for the current shelf lit. It is drawn with scripting in a window at least 56.25rem wide and 40rem tall, and comes last in `main`, so a keyboard goes through the shelves first. A light may stand for several shelves, and then leads to the first of them.

**How big a shelf is.** A window should hold nearly two (`--rows`: 1.8, and 1.5 in a window narrower than 40rem). A deck's stage is drawn at the share of its full size, `--z`, that makes a shelf one part in `--rows` of the room between header and bar, no smaller than 0.7 and no larger than 1. `--z` is worked out in `src/styles/tokens.css` from the window's height, with no script; a browser that cannot work it out draws the stage at full size. The number in it for a full stage's height is a measurement: a change to the height of a cartridge needs it measured again.

**When the page moves a shelf at a time.** When every shelf, and the introduction, each fit between the header and the bar, the script sets `data-paged` on `<html>`, and decides again when the window changes size. The page then snaps (`src/styles/shelves.css`): it rests with the introduction at the top of the window, with a shelf's top a `--lead` under the header, or at the end. Touch and keys such as `Page Down` and `End` are the browser's own scrolling and come to rest on a stop by themselves. The script (`src/scripts/shelves.ts`; its decisions are in `src/lib/shelves.ts`) adds four things, and holds still while a [cartridge is on its way](#loading-a-cartridge):

- **The wheel:** one gesture, one stop, at once, also while the page is still on its way. A quick hand goes past several: of a wheel's notches, every two after the first that follow within 35ms go one stop further, and on a trackpad every 800px that it sends at 3px a millisecond or more. A slow wheel that keeps turning, or a finger that keeps pushing on a trackpad, moves the page on whenever a move is over. What a trackpad sends after the fingers have left moves nothing, unless it is still that fast. Where several shelves rest at one stop, as the last ones do at the page's end in a tall window, the page arrives on the first of them, and each further gesture down that begins after a pause, or a quick hand, leads to the next with the page where it is. A gesture up goes to the stop before.
- **The up and down arrows:** one press, one shelf, and the focus goes along, to the link of the card that the shelf shows first: its own on a list, the one in front of a deck, or the first of the photos. So the ring says which it is, and `Enter` opens it. Every shelf has its turn, up as well as down, also where several rest at one stop. Beyond the last there is the end of the page, and above the first the top. A press made during a move goes on from where that is bound, so quick presses add up, and a key that is held down goes on every 160ms, past one shelf after another. With a modifier key held the arrows are the browser's.
- **The focus:** when something that shows the focus is in a shelf that is not wholly in view, the page goes to that shelf's stop; in the introduction or the footer, to the top or the end where the thing itself is not in view. It does so a frame after the focus, because the browser's own scroll to what takes the focus would end a move begun at once, and two frames after it where a move was under way: Chrome does not take up again, before it has drawn the frame, a smooth scroll that has just been stopped. Where that scroll has left the page between two stops, it goes to the stop. For anything else, such as a link in the header, the page starts no move, but one under way goes on to where it was bound, unless a key such as `Home` has scrolled the page elsewhere since. The skip link is in the window wherever the page stands, and followed during a move it leaves the page at its top. A press of the mouse or a finger on a link moves nothing.
- **A light:** to its shelf's stop, and the focus to the shelf itself, so that the next `Tab` goes on from there.

**Enter** opens the card of the shelf the page is on, on any page of shelves, paged or not, just as a click on it does. Pressed on the way to a shelf, it has the page there at once, so that the cartridge flies from its place and Back comes back to that. **The left and right arrows** go along a shelf of several cards, round both ends: from the front card of the deck that the page is on, or from the first of the photos. What has the focus comes first for all three, as long as any of it is in view: `Enter` opens the card with the ring, also where the page is on another shelf, the arrows go on from that card, and a link that is no card, such as one in the header, keeps its keys. With a modifier key held they are the browser's, and so are an `Enter` held down since the page before, and the arrows on a page that a pinch has enlarged, which they move about, unless a card has the focus.

A move begins as the browser's own smooth scroll. Taken further on its way, as by a wheel turned fast or an arrow held down, it goes on as a glide at the speed that the page has (`src/lib/glide.ts`): Chrome starts each smooth scroll from standstill, and for a place that moves on every 50ms the page would only creep. The page snaps to nothing meanwhile (`data-gliding`), as each frame of the glide would. Where less motion is wanted, both are jumps.

A move is over 60ms after the browser says that its scroll has ended. A browser that does not say so, and a visitor who presses `Home` or drags the scrollbar during a move, have the wheel back 150ms after the page last scrolled, at the first frame then that has not scrolled it: a slow machine may take longer than that from one frame to the next. A move for which the page has not scrolled within 1400ms is asked for once more, because a browser can drop one. WebKit does so without a word while it is still loading a page that it has opened at a section. Firefox does so at times right after its own scroll to a link that takes the focus, and says no more than that a scroll has ended.

Whether all of it fits is judged by the height the page is laid out in, so that a phone's toolbar that comes and goes does not switch it in the middle of a scroll. A page that a pinch has enlarged is not paged, whatever fits: the window shows a part of it then and is moved about over the rest, and snapping would take it back to a stop every time. It is paged again, and comes to rest on a stop, once it is back at its own size.

**Under a finger.** A phone's window is often too short for the introduction or for a shelf. So where the main pointer is a finger (`pointer: coarse`), and no pinch has enlarged the page, the script also sets `data-swiped` on `<html>`, and the page snaps to its stops though not all of it fits. The browser does the moving. An ordinary flick is held by the next title, unless the finger itself has gone past it. A fast one goes past several shelves: past one from 2.5px a millisecond, past one more for each 1.5px a millisecond that the finger is faster, and past five at most. The script tells the speed from the page's own frames while the finger moves it, because a phone tells a page of touches only now and then while it scrolls. What a finger is that fast past is marked (`data-shelf-passed`), and is no place for the page to rest until the finger has been still for 50ms or gone for 150ms. How far a browser would take the page by itself is hard to foretell: Chrome takes the same flick one shelf on or four, by how much of a frame was left when the finger let go.

- **What is taller than the room** has a stop at its end as well as at its top. Whether the page also rests where a drag leaves it between the two is the browser's to say: Chrome lets it, and WebKit not in every shelf. So a page is moved like this only where the two views together show all of the introduction and of every shelf, with 48px, a line of text or two, seen in both: none may be taller than two rooms less that. Most phones held upright are within it. Most held sideways are not, nor is one with very large text, and there the page scrolls as any other.
- **The foot** of a shelf more than 1.25 times as tall as the room (`data-shelf-tall="far"`), and the end of the introduction, hold an ordinary flick as a title does. A flick may pass the foot of a shelf that is only a little too tall (`little`).
- **The focus**, from a keyboard or a switch joined to a phone, is brought clear of the header and the bar. Where the page is not paged it goes by the thing itself and not by its shelf: to the shelf's title if the thing shows there, or else to its foot.

Where a page is neither paged nor swiped it is an ordinary one: no snapping, the wheel and the up and down arrows the browser's, and the current shelf still following the scroll, with its light where the window has room for the rail.

**The pictures** of a long list are fetched as they come near (`loading="lazy"`), which in a browser's own time is some three shelves ahead. A fast hand is there sooner. So once the page has loaded, the script asks for the picture that each of the eight shelves to either side of the current one shows first.

**Which shelf the page is on** is the topmost that is wholly in view, or failing that the one with the most of itself in view; at the end of the page it is the last that is wholly in view; and one that the wheel, an arrow key, a light, the focus, a link within the page or the page's address has led to stays the current one while the page rests there, also on a page back from the browser's cache. It has `data-shelf-current`, and the script says so, and whether all of it is in view, with an event on `document`: `shelfchange`, with `detail: { shelf, whole }`.

**Coming and going.** Where the page is paged, the browser has `animation-timeline: view()` and motion is allowed, a stage coming up from under the bar grows as it comes, and one going under the header shrinks and fades, as the introduction does. What is still in view when the page rests at its end (`data-shelf-stays`) only shrinks, as it can be read there. So the next shelf, partly in view at rest, is not yet at its full strength. Under a finger it is, and only grows: a phone's tall window can have a shelf's title in view and its stage not yet, on its way up and faint. One that has yet to come up is at its full strength too, out of sight under the bar or below the window: a tool that reads the page from its top, such as Lighthouse, judges its words too. What can be read at rest keeps the contrast the site promises: a browser test judges what is in view at every stop, with motion allowed, at 1280 by 800, 1280 by 1300 and 390 by 844, in the light scheme and, in Chrome, the dark. axe judges it, and for the words on the front cards and the polaroids, which it cannot decide as they lie, the test works the contrast out from the colours. The words of the cards beside and behind the front one are left out: those are shaded and covered by design, each can be brought to the front, and the accessibility gate judges the same words in the plain grid.

- **Without scripting**, and on paper, it is an ordinary page: the title lines over the plain grids, no rail, no snapping and nothing faint.
- **With reduced motion** asked for, the page still moves a shelf at a time, at once, with nothing faint or small, and no deck turns by itself.
- **Without view timelines** nothing is faint, and everything else works.

## The About page's look

The About page takes the look of a page of shelves (`src/styles/shelves.css`) and none of its moving parts. It has the title lines (`src/components/ShelfLine.astro`) with their tags: each section is a numbered row, its matter on a panel under the line (`src/components/AboutRow.astro`), and the sections that are there are what the numbers count. The period of a job or a certificate is in a tag too, above its heading to the eye and after it in the page, so that a screen reader going from heading to heading hears the employer first.

It has no rail, no stops, no light that follows the page, nothing that grows or shrinks as it scrolls, and no script: the owner found them too much on a page that is read from top to bottom. No row has a `data-shelf`, so the engine has nothing to move there. Its large title is set as [every title](#titles) is. `src/styles/page-title.css`, for any page to use without the shelves, leaves that title no room of its own and starts such a page `--lead` under the header.

## The lists

The Projects, Side quests and Photos pages are each a page of shelves (`src/components/ShelfList.astro`), which the shelves' script (`src/scripts/shelves.ts`) moves a shelf at a time where every shelf fits in the window, and which [a finger](#shelves) moves so on most phones held upright too. The page's title and the line under it stand over the first shelf. Then comes a shelf for each entry, numbered, in the order of the list (`src/components/CartShelf.astro`): a title line with the entry's name, and under it a panel tinted with the entry's colour, which has its cartridge on the left and on the right what it is. That is the tagline, the summary and the stack of a project or a side quest (a write-up has no tagline), and the description of an album, or for one without it how many photos it has and from what month. Where the list is narrower than 48rem the cartridge stands over the text.

The name is the shelf's one link, and its box is stretched over the whole shelf, so that a click anywhere on the shelf opens the entry's page with no script at all. The price is that text on a shelf cannot be selected with a pointer. The cartridge there is no link and has no heading, and the copy of the name on its label is hidden from assistive technology. Its facts are not hidden, because nothing else on the shelf says them.

The rail at the side has a light for each shelf of Projects and of Side quests. The Photos list is long, so its lights are for months, each leading to the first album of its month, and where there would be more than 18 the oldest years become one light each (`albumLights` in `src/lib/photos.ts`). A rail shows only with scripting, in a window at least 56.25rem wide and 40rem tall. Without scripting the lists look the same and scroll as any page does. A list with nothing in it has its title and a line, and no shelves and no rail.

## The home page's card decks

"Built and shipped" and "Side quests" are each a deck: a cover-flow of flat game cartridges on a stage. A cartridge has two sides. The A side has the picture, the title, which is the card's link, and the facts, which are the kind and the source badge. The B side is the cartridge's back, and the same size: the description is where the picture was, on a panel tinted with the cartridge's own colour, and under it are a copy of the title and a copy of the facts, where the A side has them. It has no pins, and its emblem is mirrored, as if seen from behind. A cartridge at the side shows its A side, turned away. The one in the highlight turns over to its B side as it is chosen, the cartridges beside it move apart, and its picture comes up as the backdrop of the stage, which it fills, cut to the stage's shape. A cartridge with no picture has one side, with the title, the description and the facts, and does not turn over; behind it the stage has its colour alone. In its top band a cartridge wears the mark of its kind: a window for a project, the code mark for a side quest or a write-up, and a camera for an album of photos.

The picture is a project's lead screenshot; a side quest's `cover`, or else its lead screenshot; or a case study's `cover`. A backdrop asks for the same files, at the same sizes, as the picture on its cartridge (`src/components/CartPicture.astro` draws both), so it costs no download of its own.

The two faces of a deck's cartridge are one size, part by part. Where a description needs more room than the picture's shape gives, the picture's box grows with it and the picture is cut to fill it, so the title and the facts stand at the same height on both faces.

A deck stands in one of two layouts (`layout` on `src/components/CardDeck.astro`):

- **A fan**, the projects'. Where the deck is at least 40rem wide the cartridges stand close together, each behind the one before it, with two to each side in view. In a narrower one they stand further apart and are turned further.
- **A pile**, the side quests' (`layout="pile"`): closer together at every width, each a little askew, some higher and some lower. The one in the highlight lies straight, on top, and the others part less when it turns over.

The visitor turns a deck with a click on a cartridge behind, with a swipe with a finger or a pen, and as the focus reaches a cartridge behind. While the focus is on a card's link, the right arrow moves it to the next card's link and the left arrow to the one before, round both ends, and the deck follows, so the card with the focus is always the one in front. It is the shelves' script that takes these keys, so with nothing focused they turn [the deck that the page is on](#shelves). A click on a cartridge behind or a swipe takes the focus along to the front, where a card of the deck has it. Where the page [moves a shelf at a time](#shelves), its script moves it for the focus, to where the whole shelf is in view. Elsewhere a browser scrolls to the link that takes the focus while its cartridge is still behind, and the move to the front can carry the link under the bar at the foot of the window, so once the cartridge is at rest the deck's script scrolls to the link again, by no more than it needs, or where a finger moves the page has the shelves' script bring it into view. It does so for a focus that shows, and not for a press of the mouse or a finger.

A deck makes one turn by itself: 900ms after its shelf has become the one the page is on and is wholly in view, to show that it turns. It does not where the pointer is over the deck or something in it has the focus at that moment, where the visitor has turned it already, or with reduced motion asked for; and not a second time until the page has been on another shelf. While a [cartridge is on its way](#loading-a-cartridge) a deck holds still, and one to which a cartridge has come home makes no turn until the page has been on another shelf. Nothing says it. There is no timer that goes on turning, and no button: the owner took the Previous, Pause and Next buttons away so that the headings stand alone.

With two cards a side, a click on a further one takes another card from one side of the deck to the other. The stylesheet counts a cartridge on the left as a whole turn round already, so that card would roll right round on its way and show its A side mirrored. The script marks it (`data-deck-jump`, by `cardJumps` in `src/lib/card-deck.ts`), and its turn-over is given no time: it looks the same at both ends. A cartridge that is still turning over when a second turn of the deck gives it another side is put on that side at once too (`cardJumps`): turned on from where it is, it could go nearly the whole way round, or change its faces at a time that is no longer when it is edge on.

A deck is still a list. Its order in the page never changes, no card is taken from a keyboard or a screen reader, and after a turn that the visitor makes with a click or a swipe, a status says which card is in front, unless the focus went along to it. A cartridge has one link. The B side's title and facts are hidden from assistive technology and its description is not, so a screen reader reads the picture, the title, the facts and the description once each, whichever side is showing.

The script (`src/scripts/card-deck.ts`) sets no style, because the content policy forbids it: it gives each card and its backdrop a `data-pos` (`0`, `1`, `-1`, `2`, `-2` or `out`), and the geometry and the turning over are CSS keyed on it (`src/styles/deck.css`). How one cartridge is drawn, in a deck or out of one, is `src/styles/cartridge.css`. The server sends the first positions, and the stylesheet sizes the stage from the cards and the window alone, so nothing moves when the script starts and turns the first cartridge over. Until then nothing in a deck has a transition: a browser can have styled the page once before the deck's rules applied, and every cartridge would turn from there as the page loaded.

- **Without scripting**, and on paper, each deck is the plain card grid with every card, and no backdrops. Each cartridge then lies flat, as wide as its cell: its A side drawn as a cartridge, and of its B side only the description, as text under it. The title's link covers both, and nothing is there twice. On paper a browser leaves backgrounds out unless it is told otherwise, so there it is not drawn as a cartridge: what shows is its emblem, picture, title and facts, and the description under them.
- **With reduced motion** asked for, a turn does not animate: the cartridges are where they end up, with the same sides showing.

The cards behind are shaded and partly covered, so the accessibility gate cannot judge their contrast as they lie. What it does instead, and what nothing judges, is under [The container](#the-container).

## The bar at the bottom of every page

Every page ends in a narrow bar, fixed to the foot of the window, with a slot in the middle and a light beside it (`src/components/SlotBar.astro`). It is decoration: it is hidden from assistive technology, and nothing in it takes the focus or a click. Where it holds a cartridge it loads the script that [takes that cartridge out again](#loading-a-cartridge). The pages with lists of cards load the same script for themselves.

The page of one item has that item's cartridge in the slot, all of it but the top band out of sight, and the light on. Every other page has an empty slot and the light off.

| Page                     | The cartridge shows                                                     | Emblem    |
| ------------------------ | ----------------------------------------------------------------------- | --------- |
| A project                | name, kind, source badge and lead screenshot                            | window    |
| A side quest or write-up | name, kind (a write-up has none), source badge and its picture, if any  | code mark |
| An album                 | title, month, number of photos and the cover photo, cut from its middle | camera    |

A cartridge's colour is one of five hues, taken in turn down its item's own list: the projects in page order, the side quests and write-ups in theirs, the albums newest first. So a card and the page it leads to have the same colour. The content policy blocks inline styles, so the server writes the choice as `data-hue="1"` to `"5"` (`src/lib/cartridge.ts`), and `src/styles/global.css` says which colour each is.

At the foot of a project's page and of a side quest's page (a write-up's has no such list) the other entries of the page's list are cartridges too (`src/components/CartMore.astro`): the A side of each, with its link, in columns 13rem to 15rem wide. The page's own entry is left out, and the others keep the colours of their places in the whole list. A cartridge there rises a little under the pointer or with the keyboard's focus on it, and one that takes the focus is brought clear of the header and of the bar at the foot of the window, ring and all, by a few lines of script (`src/scripts/cart-more.ts`); without scripting its link asks for room below it, for the rest of the cartridge. One too tall for the window shows its link. Focus that the browser gives back as the visitor returns to the window moves nothing. A list with no other entry has no section.

The cartridge in the slot is the one a deck draws (`src/components/Cartridge.astro`, its A side alone), made small as a whole with `zoom`: 0.4565 of its size, or 0.6 in a window narrower than 44rem. Its picture is asked for at that width, so it is a small file; an album's cover is asked for as [its own polaroid](#photos-as-polaroids) on the page asks for it, so it is a file the page fetches anyway.

As the page loads, the cartridge starts just clear of the bar, waits 100ms and goes down into the slot in 190ms, and the light comes on as it arrives. What the page holds then [comes in](#loading-a-cartridge). The stylesheet does this alone. With reduced motion asked for there is no way in: the cartridge is in the slot and the light on from the start. On paper the bar is not drawn and no room is kept for it.

The page keeps the bar's height (`--slot-bar-size`, in `src/styles/tokens.css`) free at its end, so the foot of the footer can be scrolled above the bar, and as scroll padding, so a browser that scrolls something into view stops above it. Firefox does not scroll to a thing with the focus that already shows in part, and can leave the rest of it under the bar. A dialog, such as the lightbox, covers the bar.

## Loading a cartridge

The bar and the pages together act a game cartridge being loaded. A click on a card sends its cartridge to the slot, the page it opens has that cartridge go in, it comes out again before that page is left, and Back to the list brings it home to its card. Going in is the stylesheet's. The rest is `src/scripts/plug-in.ts`, which `src/components/PlugIn.astro` loads on the home page, the lists and the page of one item. The decisions and the figures are in `src/lib/plug-in.ts`. The script sets no style: it plays animations with the Web Animations API and writes `data-` attributes for the stylesheet.

### The two halves of a load

A click plays the first half: the cartridge flies from its card to just above the slot (593ms of a flight of 780ms), and then the link is followed, 2.5s after the click at the latest. The page arrived at plays the second, its own way in: the cartridge starts just above the slot and goes down into it. So the two pages never have to hand anything over, and a page opened from anywhere else looks the same.

**Going in** is the stylesheet's alone, as [above](#the-bar-at-the-bottom-of-every-page). What the page holds, `main`, which `src/layouts/BaseLayout.astro` marks `data-comes-in`, is not seen until the cartridge is in the slot, and then fades in over 360ms. Its wait is the cartridge's wait and way down, both from `--way-in-wait` and `--way-in-time` in `src/styles/tokens.css`, and its rule is in `src/styles/global.css`. The header, the footer and the bar are there from the start. Nothing of the fade is left when it is over (`animation-fill-mode: backwards`): an element with an animation of its opacity is a stacking context of its own, and the viewer lies in `main`. One that opens with the page, at the address of a photo or of a screenshot, is over everything all the while, because a modal dialog is drawn above the page whatever holds it.

**Coming out** is the script's. A plain click on a link to another page of this site turns the light off, brings the cartridge up out of the slot in 340ms, and then follows the link: 60ms after the cartridge is out, and 1.2s after the click at the latest. On a page of one item that has a list of other entries, a click on one of those does both at once: the page's own cartridge comes out while the other flies.

### What a list of cards says

The script knows nothing of decks or shelves. A list says what it is by attributes:

| Attribute           | On what                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| `data-plug-stage`   | the list: a deck, the row of polaroids, a page's shelves, a page's foot     |
| `data-plug-card`    | a card. A click anywhere on it, but on another link of its, loads its link  |
| `data-plug-flyer`   | the part of a card that flies, where that is not the whole card             |
| `data-plug-carrier` | what flies for a card that stays where it is: the row's one album cartridge |

While a cartridge is on its way the script marks the stage `data-plugging`, its card `data-plug-active` and what flies `data-plug-flying` (`out` or `back`), and, on the way home, the bar `data-returning`. The stylesheets draw each list accordingly, and the card hears `plug:start` and, when a flight is over or called off, `plug:end`. While a list says it is plugging it holds still: a deck does not turn, its arrows move nothing, and the shelves take no wheel and no light of the rail.

A deck's card behind comes to the front on a click, as ever, and only a click on the card in front loads it. A polaroid of the home page does not fly: it straightens where it lies, and the album's cartridge (`src/components/AlbumCartridge.astro`), which the row holds and does not show, appears in the card in 180ms and flies for it. Its picture is loaded with the page, at low priority, so that it is there when it is wanted, and is asked for as the album's own page asks for the cover.

### Back and Forward

Where a browser says which page the visitor came back from (`navigation.activation`), Back or Forward to a list plays the whole flight backwards, from the slot to the card that links to the page left, on a deck in front again, and the light goes off as the cartridge leaves. The page is first scrolled to where it was when the card was clicked, which is kept in the history state. A browser that does not say shows the list as it shows any page. A page with a cartridge of its own puts that one in and takes none back.

A browser may show a page again as it was left, from its back-forward cache (`pageshow` with `persisted`). The script then cancels what it had started and takes its marks off. On the page of one item the way in is played again from its beginning: the cartridge goes in, the light comes on and what the page holds comes in. On a list the cartridge comes home.

### What is left to the browser

As with any link: a link to somewhere on the same page (the skip link, a photo of the album), to another site, to an e-mail address or to a file; a link that opens elsewhere or downloads; a click with a modifier key; and a click that something else on the page has taken, as the viewer takes one on a photo or a screenshot. Until the address has been asked for, another click on a link does nothing; from then on a link is the browser's again, and a page that is still there 5s later, because the visitor stopped it or nothing came back, is put back as it was. A click while a cartridge is on its way home is the browser's too.

With **reduced motion** wanted nothing moves: a link is followed at once, on the page of one item the cartridge is in the slot and what the page holds is there from the start, as it is on paper, and Back brings nothing home. **Without scripting** every link is an ordinary link, and the cartridge still goes in and the page still comes in.

## Photos as polaroids

Where the site lists photos, each is a polaroid (`src/components/Polaroid.astro`): paper, the photo, and in the margin under it what the camera recorded, which is its name, the lens, and then the focal length, aperture, shutter speed and ISO. A line is there only for what the photo recorded, and an album with `showExif: false` leaves every margin empty. The paper is the same in the light and the dark scheme. A polaroid does not show the caption. That is read in the viewer, which a click opens on an album's page and which has under its photo the caption and then the same camera data in one line, and above it a link to [the file to download](#photos). The photo is a polaroid's one link, and the link covers the whole of the paper, so a click on the margin does what a click on the photo does.

- **The home page**'s third shelf shows the first six photos of the newest album, in the order of the album, each cut to 3:2 from its middle and each a link to its place there. They stand six in a row; three and three in a window narrower than 62rem; and two and two in one narrower than 40rem, where the fifth and the sixth are not shown and, being lazy, not fetched.
- **An album's page** lays its polaroids out like prints on a table, each photo whole, at its own proportions and `min(14rem, 46vw)` tall. A photo too wide for the page at that height is drawn smaller. The stylesheet has a photo's proportions from the generated `src/generated/photo-placeholders.css`, beside its placeholder colour, because the content policy blocks a `style` attribute.

Each polaroid lies a little askew, by its place in the list, and straightens and grows under the pointer or with the keyboard's focus on it. **Nothing may cover what a polaroid says of its camera.** At rest no polaroid lies over another's margin text at 1280 and 390 pixels wide, where browser tests in `cypress/e2e/album.cy.ts` and `home.cy.ts` measure it, so widen a gap rather than weaken them. The layouts are in `src/components/PhotoGrid.astro`.

## Search engines and link previews

- Every page gets its Open Graph tags from the layout, and a canonical link unless it asks not to be indexed.
- The picture a link preview shows is a project page's lead screenshot, a side-quest page's lead screenshot when it has one, a case study's `cover` when it has one, or an album's cover photo. Every other page's is `public/og-default.png`. A case study's `cover` is the picture on its cartridge too. It must not be an SVG: the picture for link previews is made from it, and an SVG stops the build.
- The home page carries a JSON-LD description of the person, from the site config.
- `@astrojs/sitemap` writes the sitemap, and `public/robots.txt` names it at the site's own address, which a unit test holds.
- The 404 page is left out of the sitemap, asks not to be indexed and has no canonical link and no `og:url`.

## Photos

Photos never live in the repository. They sit in a folder outside it, with one sub-folder per album, and `PHOTOS_DIR` points at that folder. The pipeline (`scripts/photos/`) turns each album into resized AVIF and WebP files and one full-size JPEG of each photo that may be downloaded, all with their metadata stripped, plus a manifest the pages read. Run it on its own with `npm run photos`; `npm run dev` and `npm run build` run it first.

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
    download: true # optional, default true
```

- **Formats.** `.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff` and `.webp`, in any letter case. Anything else, RAW and HEIC included, fails the build with a list of the files, so export those as JPEG from your editor first.
- **Names.** A `cover` and a key of `photos` match a file whatever the letter case and however an accented letter is stored (a Mac may store `é` as two characters). Two files that differ only in those ways are reported as a problem.
- **Alt text.** A photo without `alt` gets `<Album title>, photo <n> of <m>` and the build prints a warning naming the album and the files. Write real alt text for every photo before publishing.
- **Drafts.** An album with `draft: true` shows under `npm run dev` and nowhere else. A build never publishes it, but its folder and `album.yaml` must still be valid, so a HEIC file or a bad `album.yaml` inside a draft album still fails the build. A run that includes drafts, as `npm run dev` does, leaves `src/generated/photos.json.dev` beside the manifest, and a build refuses a manifest that has it. So `astro build` on its own after `npm run dev` stops, and says to run `npm run build`.
- **Privacy.** The derivatives carry no EXIF, location or camera serial number. Only the camera, lens, focal length, aperture, shutter speed, ISO and date go into the manifest, and the lightbox and [the polaroids](#photos-as-polaroids) show all of them but the date unless `showExif: false`.
- **The file to download.** An album's viewer offers the photo on show at full size: a JPEG with every pixel of the original and the site's mark, `scripts/photos/watermark.svg`, in its bottom right corner. It is saved under the album's name and the photo's place, such as `iceland-2025-01.jpg`. The pictures on the pages have no mark. A photo with `download: false` is shown like any other, but no such file is made of it and the viewer has no link for it. The line has to be there before the photo is published: a browser, and a cache in front of the site, keep a photo file for a year. A part of the file's name stands for the mark and the JPEG's settings (`scripts/photos/derive.ts`): after a change to either, each of these files is a new one, which neither the pipeline's cache nor a browser takes for the old one.
- **Problems.** The pipeline reports every problem it finds in a pass, and writes nothing until they are fixed. Folder and `album.yaml` problems come first; unreadable photos, duplicate ones (two identical files in one album) and a photo that one album keeps back from the download while another offers it come in the next pass.
- **Cache.** Encoding AVIF is slow, so finished derivatives are cached in `.cache/photos/`, keyed by the photo's content. Set `PHOTOS_CACHE_DIR` to keep the cache somewhere else, such as a folder that survives CI workspace clean-ups. Delete the folder to force a full re-encode. With every derivative cached, a build still opens each original once, to recognise it.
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
2. Run the suite with `npm run test:e2e`. The runner (`scripts/e2e/`) starts its own preview server on port 4321 and stops it at the end. It refuses to start if anything already answers there, so stop `npm run dev` or `npm run preview:fixtures` first. It also refuses to start while `CYPRESS_BASE_URL`, `CYPRESS_RETRIES`, `CYPRESS_SPEC_PATTERN`, `CYPRESS_EXCLUDE_SPEC_PATTERN` or `CYPRESS_TEST_ISOLATION` is set in the environment, however the name is spelt: Cypress lets the environment beat a project's own settings, and any of them would change what a run means. Once its server answers, it refuses to run unless the home page served there is, byte for byte, the one in `dist-fixtures/`.

### Passes

A full run is four passes, one after another, and each runs every spec.

| Pass           | Browser                                              | Viewport |
| -------------- | ---------------------------------------------------- | -------- |
| `chrome`       | Chrome                                               | 1280×720 |
| `firefox`      | Firefox                                              | 1280×720 |
| `chrome-phone` | Chrome                                               | 390×844  |
| `webkit`       | WebKit, Playwright's build (experimental in Cypress) | 1280×720 |

`chrome-phone` is a phone-sized window, not an emulated phone. A pass fails if a test fails, if it cannot start, if it runs no tests, or if a failed hook makes it skip tests. It also fails if Cypress reports that it ran at a viewport other than its own, against an address other than the runner's server, or with retries on. In a run of the whole suite it fails as well if the number of pending tests is not the one given under "What is simulated".

Every pass draws AVIF but `webkit` on Windows, which draws the WebP that every picture offers after it, and a test in the album spec says which.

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

What `.should()` asserts is asked of the page again until it holds, for up to four seconds, where a page function is built from Cypress's queries and `.invoke()`, as `reading()` in `cypress/pages/read.ts` is: that is for a fact which the page is still on its way to. A fact read in a `.then()` is read once, for what is only true of one moment, such as an animation that a test holds half way, or of a page that has come to rest. For that, `cypress/support/settled.ts` waits until nothing moves and the page has stopped scrolling.

To add a test:

1. Ask a page for what you need, adding a function to `cypress/pages/` if none yields it.
2. If the visitor does something new, add an action to `cypress/actions/`.
3. Write the spec from those two. Import each module as a namespace whose name ends in `Page` or `Actions`, because lint goes by that name: it leaves `siteActions.visit()` and `lightboxActions.next()` alone as calls to the suite's own functions, and reports an act or a pick further along a chain, as in `sitePage.main().click()`. It goes no further than that, so a function of your own that is named after a Cypress command can still be reported: `sitePage.viewport()` as an act, and `photosActions.filter('x')` as a query.

### One thing, one match

A Cypress query yields every element that matches, so an assertion meant for one element can pass on whichever of several suits it. A page function that names one thing therefore ends in a strict query from `cypress/support/strict-queries.ts` (`oneByRole`, `oneByText`, `getOne` or `findOne`), which fails on two. A function that yields many has a plural name, and the spec asserts how many. Where position is the point, such as the second thumbnail, the page picks by position.

### What is simulated

- Cypress simulates clicks, and a simulated click does not always move focus where a visitor's would.
- Real keys come from `cy.press()`, which WebKit does not support, so the tests that need a real key are pending there. In Chrome, Esc goes through the DevTools protocol instead, because Chrome does not close a dialog on the Esc that `cy.press()` sends. So do End, Home and the up and down arrows, for which it would not scroll.
- The test of a held arrow key in the photo viewer, and those of the keys on a page of shelves that need no real one, send synthetic `keydown` events.
- Some tests need what only a Chromium browser can be given: a real click, a real pointer over a deck, a real turn of the mouse wheel, a real finger, a wish for reduced motion or for one colour scheme, forced colours, another text size, or the word that it is printing. All of these are pending in Firefox and WebKit.
- A finger's flicks and drags are real touches in Chrome. The touches of an ordinary flick each wait until the browser has dealt with the one before, so on a busy machine it is slower and never faster. Those of a fast one keep to their times, and its test allows for a few shelves more or fewer. Which shelves a fast one goes past is also tested in every browser, with touches and frame times that the test makes up. Firefox and WebKit are told that the main pointer is a finger, and the page is scrolled by a script there: that tests where the page comes to rest, and not how far a flick goes. Neither is a real phone.
- One test waits for the browser to say that a scroll has ended (`scrollend`), and is pending in WebKit.
- One test saves a photo and reads the file. It is pending in WebKit, because Playwright's build of it saves no file for Cypress.
- A page shown again from the back-forward cache is told so by a `pageshow` that the test sends: a page inside a frame, as the suite's pages are, is never cached that way. A real restore is tried by hand.
- The card decks' swipes, and their arrow keys in all but one test, are made of synthetic events.
- Cypress runs its page with scripting on, so a page without it is tried in a frame that may run no scripts (`sandbox`, in `cypress/actions/without-scripting.ts`). A browser takes that for a page without scripting, for its media query too, and each of those tests asks that query. In Firefox one of them is pending, about a link that is in view already, to which Firefox does not scroll.
- That makes 46 tests pending in `firefox` and 66 in `webkit`, out of more than six hundred in each pass. So nothing here tests Safari's keyboard behaviour, or what it does with focus on a real click. The runner holds those two numbers (`scripts/e2e/passes.ts`), so a test that dropped out of a browser would fail the run.
- The checks that pages ship no JavaScript or inline styles read the HTML as served, because Cypress adds a script of its own to every page it loads. A block of JSON-LD is data, which no browser runs, so it is not counted as a script, and `servedPage.dataBlocks()` yields the text of each block.
- Chrome runs with its scrollbars hidden (`--hide-scrollbars`), and Firefox is told to draw overlay scrollbars (`ui.useOverlayScrollbars`), both in `cypress.config.ts`, so a page is as wide as its viewport, as it was in Playwright's Chromium. Every sideways-scroll test asserts that first.

### Guards

Every test gets two guards, from `cypress/support/guards.ts`:

- It fails if its page calls `console.error`. Cypress itself fails a test on an uncaught error in the page.
- It fails if its page asks another origin for anything, or gets a response of 400 or above from the site. An unexpected request never reaches the network: the test answers it. A badge image from `img.shields.io`, or an `.svg` from `github.com`, is answered with a 1×1 placeholder and is not a failure. A test can have badges answered otherwise: `siteActions.sendBadges(width)` sends each as a picture of a badge's size, `siteActions.holdBadges(width)` keeps them back until `siteActions.releaseBadges()`, and `siteActions.refuseBadges()` sends none.

A test that needs a failed response says so first, with `siteActions.expectFailedResponse(status, path)`, where `path` includes any query. That one response passes, a second one does not, and the test fails if it never comes. A response that `cy.intercept` stubs counts as a real one.

The self-check in `cypress/self-check/` runs in every pass with the specs. It proves that the strict queries and both guards still refuse what they should, that an expected failure which never comes fails its test, that an expectation made outside a test does not leak into the next one, and that the readers of a served page find what they look for, on a page of its own. A test there that has to fail says which error it expects first, with `expectFailure(text, done)`, and ends with `nothingFailed(done)`, which fails it if nothing did. The guards' last check comes after the test is over, so no test can expect it from inside: a listener bound with `Cypress.on('fail', …)` outlives the test, hears the failure and returns `false`, and the next test says what was heard. These tests are about `cy` itself, so they may use it. The folder has a lint block of its own, which still reports `.only`, `.skip` and a test that sets its own retries.

### Reports

JUnit goes to `reports/junit/`, one file for each spec in each pass, and each class name starts with its pass. Failure screenshots go to `reports/cypress/<pass>/`. There is no video and no HTML report. `npm run test:e2e` and `npm run e2e:open` both begin by removing the reports of the last browser run.

### Known limits

- The console guard hears calls to `console.error` only. A message the browser writes to the console itself, such as a refused MIME type or a Content Security Policy violation, is not heard. A response of 400 or above is caught by the second guard.
- The guards can miss a console error or a request that comes after a test's last command.
- A guard that fires inside a hook fails the hook, and Cypress then skips the rest of that spec. The guards' own last check after each test is such a hook. The run still fails.
- Requests made in a `before` hook are not guarded. No spec has one.
- A role query sees native elements only. An element that has its role only from a `role` attribute is neither found nor counted as a second match.
- In the CI image neither Firefox's scrollbar nor WebKit's takes room from the page. On a machine where WebKit draws one that does, every sideways-scroll test fails on its check of the layout width until WebKit is told to hide it.
- The scrollbar flag applies to `npm run e2e:open` too, so Chrome shows no scrollbars there.
- Lint reports the usual ways to cross a layer, not every one. A spec can still read from the page through `.its()` or inside a `.then()`, for example.
- In the `webkit` pass, the tests of one spec share WebKit's allowance of 100 history updates in 10 seconds: WebKit counts them on the top frame, and Cypress keeps that frame for the whole spec. The lightbox spec stays well under it. A spec that used it up would fail in WebKit alone, on updates the browser refused.
- The runner does not start while one of six of Cypress's settings is set in the environment: `baseUrl`, `retries`, `specPattern`, `excludeSpecPattern`, `testIsolation` or `expose`, the last of which hands the candidate's `a11y` and `smoke` gates their list of pages. It refuses no others. Those two gates and the visual gate refuse the same six. Besides that, `npm run test:e2e` fails a pass that Cypress reports as run at another viewport, against another address or with retries on. An interactive run has no result to read back, so only the refusal covers `npm run e2e:open`.

## The CI image

One Linux image is where CI runs every Node stage, and where [the visual gate](#visual-regression) runs on any machine, so that its pictures do not depend on the machine's own browser and fonts (§6.1 of the [finishing design](docs/superpowers/specs/2026-12-25-finishing-design.md)). They do depend on the build of the image, which each machine makes for itself: the base is named by its tag and not by its digest, and what is installed on top of it, fonts among it, is installed without versions. So two machines, or two builds on different days, can have images that differ under one name. The image is `cypress/included` at the version of Cypress the repository pins, with what WebKit needs and a Docker command line added, and it is built from `docker/ci/Dockerfile`.

`npm run in-image` runs a command in it:

```
npm run in-image -- [--docker] [--env NAME=value]… [--out <path>]… -- <command> [<argument>…]
```

For example, this runs the browser suite on Linux:

```
npm run in-image -- -- bash -c "npm run build:fixtures && npm run test:e2e"
```

- **A copy, not the checkout.** The files that git tracks or would track are copied into the container, and it installs its own `node_modules`. Nothing that git ignores goes in, and nothing of the checkout is mounted.
- **`--out <path>`** brings a path back when the command has ended. The checkout's own is replaced only once the container's copy has arrived. It is first moved aside, and put back if the new one cannot be put in its place, so the path is whole either way. A path that the command did not make is removed, and said, so that a report of an earlier run cannot stand in for this one's. Any other failure to bring a path back leaves the checkout's as it was and fails the run. A path is taken as the disk spells it, letter case included, with either kind of slash. Because `--out` can remove what it names, it refuses the repository itself, `.git`, a path outside the repository or through a link, and a path that git ignores, unless it is under `reports/`. Outside `reports/` it also refuses a path that holds anything git ignores, and says which. After an interruption, or a command that fails, only what is under `reports/` is brought back, and the other `--out` paths stay as they were.
- **`--docker`** is for a command that builds or tests an image. The container is given the engine's socket, so what runs in it can do whatever Docker can on this machine, and a network of its own, named in `CANDIDATE_NETWORK`, where [the harness](#the-container) starts the candidate and asks for it by name.

A run that builds an image is given `--env BUILD_NUMBER=in-image`:

```
npm run in-image -- --docker --env BUILD_NUMBER=in-image -- bash -c "PHOTOS_DIR=fixtures/photos npm run build && npm run image:candidate && npm run test:prod"
```

A photo's bytes differ between a build on Windows and one on Linux, and the container checks compare every file, so a run in the image builds its own site and its own image. With that number the image is `hotdog-studio:in-image-candidate`, and the machine's own `hotdog-studio:local-candidate` stays the one made from the machine's own `dist/`.

The command's containers and networks have names that begin `hotdog-studio-ci-`, and it removes by id what it started. A run that is killed outright can leave things behind. These find them, and each is then removed by its id, with `docker rm --force <id>` or `docker network rm <id>`:

```
docker ps -a --filter name=hotdog-studio-candidate-
docker ps -a --filter name=hotdog-studio-ci-
docker network ls --filter name=hotdog-studio-ci-
```

The image is built the first time it is wanted, which takes a few minutes, and is not built again by itself for the same version of Cypress. After a change to its Dockerfile, build it by hand:

```
docker build --tag hotdog-studio-ci:16.7.0 docker/ci
```

A unit test (`tests/unit/ci-image.test.ts`) holds the Dockerfile to the versions of `cypress` and `playwright-webkit` in `package.json`, so an upgrade of either changes it too.

## Visual regression

`npm run test:visual` compares 64 pictures of the fixture build with the ones that were kept. The pages are home at each of the four places it comes to rest (the top and each shelf), the projects index, a project page, the side-quests index, a side-quest page and its foot, a case study, the photos index, an album, the lightbox open, About, the 404 page and `/quality`, each at 1280 by 800 and at 390 by 844, in the light and the dark scheme, in Chrome. A picture is of the viewport: what is further down a page is not in it.

It runs in [the CI image](#the-ci-image) on any machine, so that a picture does not depend on the machine's own browser and fonts. It does depend on that machine's build of the image, and the baselines belong to the build they were made in. The command copies the checkout into the image, builds the fixtures there and takes the pictures there.

**Baselines.** They are in `cypress/visual/baselines/`, and they are only ever made by `npm run test:visual:update`, never by hand and never on the machine itself. The update makes all of them again; one that fails or is interrupted leaves them as they were. It records in `made-in.json` the image they were made in, the browser, and the SHA-256 of each file, and a unit test (`tests/unit/visual-baselines.test.ts`) holds the files to that record and to the list of pages.

**What counts as a difference.** A pixel differs when one of its channels is more than 2 levels of 255 from the baseline's. A picture fails when more than one pixel in a hundred thousand differs: more than 10 of a picture 1280 by 800, or 3 of one 390 by 844. It also fails if it is of another size, or has no baseline, and the run fails if a baseline is looked at by no test. Two runs of one build can differ by a level in a few pixels, where the browser draws a scaled picture, which is why nothing is asked to match exactly. Chrome is told to draw every tile of a page whole (`--disable-partial-raster`): where it draws again only the part of a tile that changed, the edge of something tilted can differ by more than that from one run to the next, depending on the order in which things arrive. One changed letter in a paragraph (an `s` made a `z`) was measured at 59 pixels at the smaller size and 72 at the larger, so it fails at both.

**When it fails,** `reports/visual/diff/` holds a picture of each difference, red where the two differ, and `reports/visual/actual/` the pictures that were taken. `reports/visual/results.json` has the numbers for every picture, and `reports/junit/visual.xml` the JUnit report.

**When it fails on pages that nobody changed,** compare the image first, and not the allowance. The first of these gives the id and the date of this machine's build, to hold against those of the machine that made the baselines, and the second gives its Chrome, to hold against `browser` in `made-in.json`:

```
docker image inspect --format '{{.Id}} {{.Created}}' hotdog-studio-ci:16.7.0
npm run in-image -- -- google-chrome --version
```

An id that differs says only that it is another build. `made-in.json` records the base's tag and the browser, not the build, so a font that changed between two builds shows in neither.

**After a change to how a page looks,** run `npm run test:visual:update` and review the changed baselines in the diff of the commit. A picture whose look did not change can show as changed too, by that one level.

## The container

The site is served by nginx from a container. The image is the pinned unprivileged nginx image with `dist/` and `docker/nginx/` copied into it, and nothing else from this repository: `.dockerignore` lets only those two folders into a build. The base is held by its digest as well as its tag. The server's configuration belongs to root, so the server cannot rewrite it, and the image's `created` label says when it was made.

The two sections used to have other names, so every address under `/products` and `/side-projects` moves for good (301) to the same address under `/projects` and `/side-quests`: in one hop, without a slash on the end and with its query string.

The photo files (`dist/photos/**/*.avif`, `*.webp` and `*.jpg`) are nearly the whole weight of the image and seldom change, so they have a layer of their own, and a release with new pages pushes and pulls the pages alone. A stage of `docker/Dockerfile` takes them out of the site and gives them one fixed time, because a layer is told apart by the bytes of its archive, the time of every file among them, and each build writes `dist/` anew. An album's page stays with the other pages. The photos are copied straight after `FROM`, before anything that can change: a server that keeps its images in Docker's classic store knows a layer by itself together with everything under it, so the photos' layer depends on the pinned base alone.

To check it, build the site with `PHOTOS_DIR` set (see [Photos](#photos)), make the image and test it:

```
npm run build
npm run image:candidate
npm run test:prod
```

While `cv` names a file that is not in the build, the last of them fails at its `links` stage unless it is given `-- --allow-placeholders` (see [Placeholders](#placeholders)).

Run all three with one `BUILD_NUMBER` and `GIT_COMMIT`, or with neither. After any change to `dist/` or `docker/`, run them again from `npm run image:candidate`. The checks compare the files in the container with those in `dist/` and `docker/nginx/`, so an image made before a change to either fails them. A change to `docker/Dockerfile` alone is not seen, so build the image again after one.

`npm run test:prod` runs six stages against the one candidate, in this order: `container`, `a11y`, `smoke`, `links`, `privacy` and `lighthouse`. A stage that fails does not stop the ones after it.

The `container` stage is Vitest files in `tests/container/`, with a config of their own, `vitest.container.config.ts`, and it writes `reports/junit/container.xml`. They are not part of `npm run test:unit`. They check:

- **The container:** not root, no capability, healthy, a read-only root, a configuration that is not the server's own, the time it was made, and the files of this build and no others.
- **Routing:** a page with and without a slash on the end, the 404 page, the 204 for the missing quality summary, the move of the addresses under the old names of the two sections, and addresses that would lead off the site.
- **Headers:** each of the four security headers, once, on a 200, 204, 206, 301, 304, 400, 404 and 405, HEAD requests among them.
- **Caching:** a year for files with a hash in their name and for photo files, `no-cache, no-transform` for every other file of the build, and no year for a 404 or a 405. The first word has an answer checked every time it is used. The second asks whatever is between the container and the browser to leave the answer as it is, so that Cloudflare neither rewrites the e-mail addresses in a page nor adds a script to it. Every stylesheet, script and picture that a page loads from the site is one of those kept for a year.
- **Compression:** gzip for text, and never for a photo.
- **Health:** `/healthz` answers 200 with `ok`, is never kept and writes no line in the access log, and an address below it is a page that is not there. No page links to it and no sitemap names it. The image's own health check goes on asking for the front page.

The `a11y` and `smoke` stages are Cypress specs in `cypress/candidate/`, in the same three layers as [the browser tests](#three-layers). Both run in Chrome against the candidate, over every page of `dist/`, which they find by walking it, and both fail if they find none. A page must not wait for a file that is asked for again each time: Cypress now and then loses the answer 304 to such a request, and the page's `load` event then never comes. The `container` stage holds that.

- **`a11y`** runs [axe](https://github.com/dequelabs/axe-core) on every page in the light and the dark scheme, and with the lightbox open on the newest album and on the first project by name, for the rules of WCAG 2.2 at level AA and below. Any violation fails it. A check that axe could not decide, such as the contrast of words over a picture, fails it too: a check that was not made is not a pass, with the one exception of the cards of a deck, below. It looks once the page has stopped changing, because even with motion turned down a change of scheme or of media type takes some frames to arrive. It writes `reports/junit/a11y.xml`, and `reports/a11y/results.json` has what axe found in each audit: the violations, and under `undecided` the checks that it could not decide.
- **`smoke`** checks that every page answers 200, has a title and one main heading, and breaks no rule of the content policy it is served with, and the [guards](#guards) fail it for a console error or a failed request. Cypress takes that policy off a page unless it is told otherwise, so this gate is told to leave it in place. One part it cannot keep: `frame-ancestors`, because Cypress shows the page in a frame of its own. The container checks hold that header. It writes `reports/junit/smoke.xml`, and `reports/smoke/results.json` has what each page was refused.

**The cards of a deck.** A card of a [deck](#the-home-pages-card-decks) lies under or over other cards, and axe cannot decide the contrast of text that something overlaps. So `a11y` audits a page with a deck twice in each scheme: as it loads, and told that it is printed, where each deck is the plain card grid with nothing over any card. In the first audit, and only there, it sets aside the colour contrast that axe could not decide inside a card (`[data-deck-card]`). A violation on a card still fails the page, and so does any other check that axe could not decide, on a card or off it. The second audit sets nothing aside, and without it nothing is set aside in the first (`judge()` in `cypress/support/a11y-audit.ts`). Both belong to the page's one result. The stage says how many checks it set aside, by page and scheme, and `results.json` holds the number as `setAside`, with `grid` true where the second audit ran. The front card's title and facts have the same colours in the grid, which judges them. Its description lies on the card's surface in a deck and on the page's background in the grid, so that is what the grid judges it against; `src/styles/tokens.css` holds muted text to 4.5:1 on both. **The shaded text of the cards behind, in the deck layout, is judged by no tool.**

Each of the two has its controls, tests that hand the gate what it must refuse: `a11y` a picture with no text for it, on a page and on a card of a deck, words over a picture, summaries faded in the plain grid alone and words still on their way to a faint colour, `smoke` a script written into a page. Another control of `a11y` checks that the cards' contrast is set aside and counted. The screenshot of a failed test goes to `reports/a11y/screenshots/` or `reports/smoke/screenshots/`.

The `links` and `privacy` stages are programs of their own, `scripts/prod/links.ts` and `scripts/privacy-scan.ts`.

- **`links`** has [linkinator](https://github.com/JustinBeckwith/linkinator) ask for every page in the candidate's sitemap and every link on those pages. The site's own absolute addresses, such as the canonical link and the social tags, are followed on the candidate, because the gate checks the build in front of it and not the site that is live. Links to `https://www.linkedin.com/` are on its skip list and are never asked for, because LinkedIn answers every program with 999, whatever the page. Any other address that answers 999, or with Cloudflare's bot challenge, was asked and turned the gate away. That says nothing about the page behind it, so it is not in the count of links checked and does not fail the stage: the stage's last line says how many there were, and each is printed with what it answered. Any other link that is answered with an error, or not answered, fails the stage, and so does a run that checked no link. The gate looks at whole addresses only: it does not check that the `#anchor` of a link is on the page it points to.

  An address that does not answer, or answers 429 or a server error, is asked at most 2 more times. (One time can be two requests: linkinator follows a `HEAD` that failed with a `GET`.) The gate waits in between, for as long as a 429 asks it to, and says each wait as it begins: the address, the seconds and which try is next. Another address of the same site can be held back by the same wait, and that is not said. An address is reported as broken, with its answer, if it still answers 429 at the third try, if it asks for a wait of more than 60 seconds, or if it is still waited for when the stage's 5 minutes are up. The stage stops then, whatever is left to check, and fails. The three figures are in `scripts/prod/link-waits.ts`.

  It writes `reports/links.json` from what was checked by then: how many addresses it checked, the broken ones with the pages that hold them, those let through as placeholders, those that turned it away and those it never asked. The list of pages can be short: a page that writes a link as the site's own absolute address may not be named, nor may a second page that holds a link which was asked again.

- **`privacy`** reads every picture in `dist/` and fails on one that carries EXIF, XMP or IPTC, the blocks that can say where, when and with what a photo was taken. An `.ico` file is read picture by picture. A picture it cannot read fails it, and so do a file of a kind it does not know (say in `scripts/privacy/scan.ts` whether it is a picture) and a `dist/` with no picture. It does not look inside an SVG's metadata or inside a PDF, so check the CV's document properties before you add it. It writes `reports/privacy.json`.

The `lighthouse` stage is `scripts/prod/lighthouse.ts`, which holds the candidate to the budgets of §8.7 of the design spec with [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci). It emulates a phone, runs each of its pages three times and judges each budget by the median of the three. It is the last stage because it is the slowest. Its pages are the home page, the first project page by name, the first page under `/side-quests` by name when there is one, the newest album, About and `/quality`, and it fails on a build with no project page or no album.

| Budget                                     | Album  | About | Every other page |
| ------------------------------------------ | ------ | ----- | ---------------- |
| Performance, at least                      | 90     | 95    | 95               |
| Accessibility                              | 100    | 100   | 100              |
| Best practices, at least                   | 95     | 95    | 95               |
| SEO, at least                              | 95     | 95    | 95               |
| Cumulative layout shift, at most           | 0.05   | 0.05  | 0.05             |
| Script, at most, in bytes as they are sent | 15,000 | 0     | 15,000           |

- **Chrome.** It drives the Chrome that Lighthouse's own launcher finds on the machine, which in the CI image is the image's. `CHROME_PATH` chooses another.
- **A quiet machine.** Lighthouse measures time, so run it with no other build, browser run or container going. A score that misses its budget on a busy machine says nothing about the page.
- **Inside a container** the candidate is reached by its name on a Docker network. Lighthouse marks a page down under best practices for plain HTTP unless the page is on the machine itself, and the candidate has no HTTPS: the proxy in front of the deployed site adds it. So there the candidate is measured through a port of the container's own loopback address.
- **Reports.** `reports/lighthouse/` has `config.json`, the configuration the run was held to; `manifest.json`, which lists every run with its page, its scores and whether it is the page's representative run; an HTML and a JSON report for each run; and `assertions.json`, what each failed assertion found, an empty list when all passed. Nothing is uploaded anywhere: no token is set and Lighthouse's error reporting is off. Every variable in the environment whose name begins `LHCI` is left out, because Lighthouse CI reads such names as settings of its own, and the stage names those it left out. Lighthouse CI looks for the four letters in capitals. They are left out in any letter case all the same, because on Windows a variable answers to its name in any. Lighthouse CI also keeps its working files in `.lighthouseci/`, which git ignores.

The link gate is the one part of a run that sends requests off the machine, to the addresses that the site's pages link to. So somebody else's outage can fail it.

Two environment variables change what is tested, or where. They cannot be set together.

- `TARGET_URL=<address>` tests a site that somebody else runs, and starts nothing. Give the address with no path. The site must be serving the build in `dist/`. Some checks are then reported as skipped: those that look inside the container, the addresses that climb out of the site, gzip over HTTP/1.0, the 400 and the 204 for the summary.
- `CANDIDATE_NETWORK=<network>` is for a CI agent that is itself a container. The candidate joins that Docker network, publishes no port, and is asked for by its name on port 8080. The network must be one made with `docker network create`, and the container that runs the checks must be on it too.

The candidate's name begins `hotdog-studio-candidate-`, and the harness removes it by id whatever happens to the checks. A run that is killed outright can leave it behind. To find it and remove it:

```
docker ps -a --filter name=hotdog-studio-candidate-
docker rm --force <id>
```

A new gate is a stage added to `scripts/prod/stages.ts`. It is handed the site's address and the container's id, and runs against the same candidate.

Deploying is described in the [deploy notes](deploy/README.md).

## Placeholders

A page can be written before its owner has supplied every word or file. `npm run check:placeholders` reads every page of `dist/` for the texts that were left for them: `TODO(thomas)`, the unfinished LinkedIn address (`linkedin.com/in/TODO`) and a scaffold's `<!-- prompt:` comment. It also names a file that the site links to and the build lacks. It needs a real build and no Docker, and it writes `reports/placeholders.json`.

A site with no CV is a choice and not a placeholder. While `src/site.config.ts` has no `cv`, "Download CV" is not a link: the gate notes that no CV is set (`placeholders: note: …`) and passes, and the site can be released so. When there is a CV, put the PDF in `public/cv/` and set `cv` to its path, `/cv/<name>.pdf`, and from then on the gate fails while the file is not there. No check reads what is in the PDF, so read its text and its properties (author, title, comments) before you put it there: everybody can.

A link to a CV that is not there is also a broken link, so `npm run test:prod` fails its `links` stage for it too. `npm run test:prod -- --allow-placeholders` lets a link to that file through: the link gate names it, counts it and does not fail for it. The flag lets nothing else through, neither another broken link nor another stage, and CI never passes it.

## The quality summary

`npm run quality:summary` writes `reports/quality/summary.json`, the file that `/quality` draws and that [the release image](#the-release-image) ships (§8.10 of the design spec). It reads reports and runs no gate. It gives each gate a status and its key figures, and adds the build (the number and commit from `BUILD_NUMBER` and `GIT_COMMIT`, or `local` and `unknown`, the time, and the CI's name: `CI_NAME`, or `Jenkins` where `JENKINS_URL` is set, or `a local run`) and counts of what the real build holds.

| Gate           | Reads                                                                                                                          | Passes when                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `unit`         | `reports/junit/unit.xml`                                                                                                       | there are tests and none failed                                                       |
| `e2e`          | the `reports/junit/e2e-<pass>.<hash>.xml` files of every pass                                                                  | every pass left a report, there are tests and none failed                             |
| `visual`       | `reports/junit/visual.xml`, `reports/visual/results.json`                                                                      | no test failed or was left out, there are pictures and none differs                   |
| `a11y`         | `reports/junit/a11y.xml`, `reports/a11y/results.json`                                                                          | no test failed or was left out, a page was audited and there is no violation          |
| `smoke`        | `reports/junit/smoke.xml`, `reports/smoke/results.json`                                                                        | no test failed or was left out, and a page was visited                                |
| `links`        | `reports/links.json`                                                                                                           | a link was checked and none is broken                                                 |
| `privacy`      | `reports/privacy.json`                                                                                                         | a file was scanned, and none has metadata, is of an unknown kind or could not be read |
| `lighthouse`   | `manifest.json` and `assertions.json` in `reports/lighthouse/`, and the report of each page's median run, for its layout shift | a page was measured and no assertion failed                                           |
| `container`    | `reports/junit/container.xml`                                                                                                  | there are checks and none failed. A skipped check is no failure                       |
| `placeholders` | `reports/placeholders.json`                                                                                                    | a page was read, and there is no placeholder and no missing file (no CV is neither)   |

For the accessibility gate, a check that axe could not decide counts as a violation, except what the gate [sets aside on the cards of a deck](#the-container). What a control finds does not count, because a control is there to be refused.

A gate whose report is not there did not run. It is `missing` in the summary, never passed and never left out, and the command fails, as it does for a gate that failed. It writes the file all the same, and says that it is of a run that did not pass. A Lighthouse run whose own report is not there, or holds no layout shift, makes the `lighthouse` gate `missing`, so no shift is published that nobody measured.

`npm run quality:summary -- --allow-placeholders` lets one thing through: a `placeholders` gate that ran and failed, when every other gate passed. It says loudly that it did, and the summary still marks that gate as failed, and so does `/quality` in an image built from it. Such an image is for looking at, never for deploying. The flag never lets through a gate that is missing, the placeholder gate among them, or any other gate that failed, and CI never passes it.

The file goes to `reports/quality/summary.json`, in a folder that holds nothing else. The command empties `reports/quality/` before it reads a report, so a summary that is there is the last run's.

The summary reads what is in `reports/`. It cannot tell the report that an earlier run left, or that a run which was cut short left (or a run of one file or one spec), from the report of a whole run that has just ended. So the reports must be those of one run, with each command gone to its end, and passed, apart from `npm run check:placeholders`. A command can fail and leave reports that read as passed: `npm run test:visual` exits 1 for a baseline that no test looks at, and its two reports stay clean. [`npm run verify`](#verify) makes the reports those of one whole run that passed. By hand, the commands run in this order:

```
npm run test:unit
npm run build:fixtures
npm run test:e2e
npm run test:visual
npm run build
npm run image:candidate
npm run test:prod
npm run check:placeholders
npm run quality:summary
```

`npm run build` needs `PHOTOS_DIR`, and comes after the fixture build because both write `src/generated/photos.json`, where the albums and photos are counted. While the placeholder gate fails, `npm run quality:summary` needs `-- --allow-placeholders`, and so does `npm run test:prod` where what is missing is a file that the site links to (see [Placeholders](#placeholders)).

## The release image

The release image is the candidate that was tested, with one file more: the summary of the run that tested it, which `/quality` draws. `npm run image:release` builds it from `docker/Dockerfile.release`, on the candidate of the same `BUILD_NUMBER`, with `reports/quality/` as the whole of the build's context, so nothing else can get in. The image it builds has one name, which ends `-untested`: `npm run test:release` gives it its release names, and only when it has passed.

It refuses, and builds nothing, in six cases:

1. `reports/quality/summary.json` is not there.
2. The file is not a summary that `/quality` can read.
3. The summary is of another build than this one.
4. `reports/quality/` holds anything besides the summary.
5. The run did not pass. `-- --allow-placeholders` lets through what it lets through for [the summary](#the-quality-summary), and no more.
6. The candidate of this build is not on the machine.

The tags:

- `npm run image:release` makes `hotdog-studio:<n>-untested`, or with `-- --allow-placeholders` `hotdog-studio:<n>-placeholders-untested`, and nothing else.
- An image that passed `npm run test:release` is `hotdog-studio:<n>`, and `hotdog-studio:latest` as well when `<n>` is a number (digits and nothing else) or a [version](#versions) `MAJOR.MINOR.PATCH`. `latest` is what the compose file runs when no tag is set, so a run without a build number (`hotdog-studio:local`) and a build named for its branch never move it.
- With `-- --allow-placeholders` an image that passed is `hotdog-studio:<n>-placeholders` alone, whether or not there was a placeholder to let through. Never the plain number, and never `latest`.
- Four kinds of `BUILD_NUMBER` are refused, by every command that names an image: `latest`, one that ends `-candidate`, one that ends `-placeholders` and one that ends `-untested`. Each would give one kind of image the tag of another.

`npm run test:release` starts the image as `npm run test:prod` starts the candidate, and takes the same `TARGET_URL` and `CANDIDATE_NETWORK`. It checks that `/quality/summary.json` is served as JSON, gzipped, never cached and with each security header once; that it is the summary this run wrote, and of this build; and that the image is the candidate, layer for layer, and one layer more, holding the files of `dist/` and the summary. The last two look inside the container, so they are skipped with `TARGET_URL`. It writes `reports/junit/release.xml`, which is no gate of the summary. Give it `-- --allow-placeholders` for an image that was built with it.

When the image has passed, the command gives it its release names, takes the untested one off and says which names it gave. If a name cannot be given or taken off, it fails and says which. A test that fails or is interrupted gives none, so the release names stay on the image of the last run that passed, and the new image keeps its untested name until the next `npm run image:release` moves that name, or until you remove it with `docker image rm`. With `TARGET_URL` the command gives no name either, because it tested a deployed site and no image. An image that has passed has no untested name left to be started by, so to test it again, run `npm run image:release` first.

A release name that moves leaves the image it was on without that name. On the engine that Jenkins builds on, each release moves `hotdog-studio:latest` to its own image and leaves the one before it with no name, and the engine's build cache holds a copy of `dist/` and of the photos for every build, which the engine's own garbage collection keeps within bounds. This project prunes nothing. On a developer's machine every run without a build number gives the same name, so each one that passes leaves the image of the one before it untagged. This lists the site's own, and each is removed by its id with `docker image rm <id>`:

```
docker image ls --filter dangling=true --filter label=org.opencontainers.image.title=hotdog.studio
```

## `verify`

`npm run verify` runs every step of the CI contract after the install, on this machine, and stops at the first that fails:

1. `npm run lint`
2. `npm run test:unit`
3. `npm run build:fixtures`
4. `npm run test:e2e`
5. `npm run test:visual`
6. `npm run build`
7. `npm run image:candidate`
8. `npm run test:prod`
9. `npm run check:placeholders`
10. `npm run quality:summary`
11. `npm run image:release`
12. `npm run test:release`

It removes `reports/` before the first of them, so that no report of an earlier run can stand in for a gate that this one did not reach. So when it passes, the reports are those of one whole run that passed, and its last line names the release image it made, which has that name only because its test passed. It turns off the telemetry of Astro and Cypress for every step.

`npm run verify -- --allow-placeholders` changes two things. The flag is handed to `test:prod`, `quality:summary`, `image:release` and `test:release`, and the run carries on past a `check:placeholders` that failed. No other step may fail. It says so loudly, first and last, and the image is tagged `-placeholders`. CI never passes the flag. While a placeholder is left on a page, a run without it stops at `npm run check:placeholders`; while `cv` names a file that is not in the build, it stops sooner, at `npm run test:prod`.

With no `PHOTOS_DIR`, or a blank one, it builds the real site with the fixture photos and says so loudly, first and last: that image is not one to deploy. One build is refused instead, before any step: without the flag and with a `BUILD_NUMBER` that is a number or a version, the image would be tagged `latest`, so set `PHOTOS_DIR` or leave `BUILD_NUMBER` unset. A `PHOTOS_DIR` that names this checkout's own `fixtures/photos` is refused for that build too. A copy of the fixture photos in another folder is not recognised, and is taken as your own photos would be.

It also stops before any step, and before it removes `reports/`, when `TARGET_URL` is set, because the gates would then test that site and not the images it builds, and for a `BUILD_NUMBER` that [the image scripts refuse](#the-release-image).

**An interruption.** On Linux, Ctrl-C, `SIGTERM` or `SIGHUP` asks the step that is running to stop, once, gives it half a minute to remove what it made, ends whatever is left of it, and says which step it was. On Windows a Ctrl-C in the console reaches every program in it, and npm lets go of its script at once: npm returns straight away, and the step it was in removes what it made in the seconds that follow. Where `npm` is a batch file, as it is in `cmd.exe`, the console then asks `Terminate batch job (Y/N)?`. The question is `cmd.exe`'s own, and what the step removes does not wait for the answer.

It also runs in [the CI image](#the-ci-image):

```
npm run in-image -- --docker --env BUILD_NUMBER=in-image --out reports -- npm run verify -- --allow-placeholders
```
