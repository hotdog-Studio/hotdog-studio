# Container and Deploy Files Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give hotdog.studio the image that serves it and the proof that the image behaves: a candidate image of the built site behind nginx, `npm run image:candidate` to build it, `npm run test:prod` to start it as it is deployed and check its routing, headers, caching, compression and confinement, the compose file and the notes that a deploy needs, and three loose ends of the photo pipeline closed on the way, with nothing deployed.

**Architecture:** The image is the pinned unprivileged nginx image with `dist/` and `docker/nginx/` copied in through an allowlist, and its one nginx server gives every `location` the same snippet of four security headers and one statement of how long its answers are kept. `npm run test:prod` is a harness in `scripts/prod/`: small modules that are handed what they depend on (what to test, read from the environment; how to start and remove the candidate, with its confinement read from the compose file; a list of stages run against one candidate) under one thin entry, so that everything but the entry is unit-tested without Docker. The container checks are Vitest files with a config of their own, which read `dist/` to know what the site should serve and ask the running candidate with `fetch`, with a request written out by hand where `fetch` cannot ask, and with the Docker command line for what only the container knows.

**Tech Stack:** Docker with BuildKit (Docker Desktop on Windows, Docker Engine 25 or newer on Linux), `nginxinc/nginx-unprivileged:1.30.6-alpine` (nginx 1.30), TypeScript 6 run by tsx 4, Vitest 5, `yaml` 2 (a dev dependency already), Astro 7.4, sharp 0.35, ESLint 10, Prettier 3. No new dependency.

**Spec:** Part B (§5) of [the finishing design](../specs/2026-12-25-finishing-design.md), which amends [the original site spec](../specs/2026-10-14-hotdog-studio-portfolio-design.md): its §8.8 (container tests), §9 steps 7 and 8 (the CI contract), §10 (the image, nginx, the compose file and the deploy notes), and §6 with §5.5 for the three photo items. Part C of the finishing design is a later plan: no release image, summary script, accessibility, smoke, links, privacy, Lighthouse or visual gate, `npm run verify`, CI image or Jenkinsfile is built here.

## Global Constraints

These bind every task. A section sign (§) refers to the finishing design; "spec §" refers to the original site spec.

- **Nothing is deployed.** No task pushes an image, runs `docker compose up`, creates a Docker network, publishes a port other than `127.0.0.1:8088` for the candidate, or touches a proxy. The compose file publishes no port.
- **Docker.** A task starts only containers whose names begin with `hotdog-studio-candidate-`, the prefix the harness uses, and removes what it started by id. It never prunes (no `docker system prune`, and no `prune` of images, containers, volumes, networks or the build cache), and never stops, removes or changes another container, image, network or volume on the machine. The only images it makes are `hotdog-studio:local-candidate` and, under a `BUILD_NUMBER`, `hotdog-studio:<n>-candidate`; the only one it pulls is the pinned base image. Where the engine keeps the image that a rebuild replaces, that image is left without a tag: at the end of a task, `docker image ls --filter dangling=true --filter label=org.opencontainers.image.title=hotdog.studio` lists them, and each is removed by its id with `docker image rm <id>`, without `--force`. They carry this site's label, so they are this plan's own. Docker Desktop on Windows listed none when this was planned.
- **Git Bash and Docker.** Git Bash rewrites an argument that looks like a Unix path into a Windows one before a Windows program such as `docker` sees it. `docker run --tmpfs /tmp` then fails with `invalid mount path` (tried). So the scripts start Docker from Node with a list of arguments and no shell (`spawnSync`, `execFile`, `execFileSync`; never `shell: true`, never a command built as one string), which hands each argument over as it is, on Windows and on Linux. A `docker` command that this plan has you type and that names a path inside a container is written with `MSYS_NO_PATHCONV=1`, which switches the rewriting off and means nothing on Linux.
- **Line endings.** `.gitattributes` already says `* text=auto eol=lf`, so the Dockerfile, the nginx files and `.dockerignore` come out with LF on every machine and need no entry of their own. Write them with LF. nginx reads a file with CRLF too (tried), so this is for a Windows build and a Linux build to make the same image.
- **The build under test.** The checks compare the candidate with the real build in `dist/`, so they need that build and the image made from it. Until the owner's photos exist, `PHOTOS_DIR=fixtures/photos npm run build` makes the real build with the made-up photos. "**Build, image, test**" means these three commands in this order: `PHOTOS_DIR=fixtures/photos npm run build`, `npm run image:candidate`, `npm run test:prod`. "**Image, test**" means the last two, and is enough when only a file under `docker/` or a test has changed since the last build. Leave `BUILD_NUMBER` and `GIT_COMMIT` unset for all three: the checks read them again to know which labels the image should carry. An image made this way holds made-up photos and whatever is in the working tree, untracked pages included, so it never leaves the machine.
- **Ports and servers.** `127.0.0.1:8088` is the candidate's (spec §9), and `npm run test:prod` says so and stops if it is taken. 4321 is the browser suite's, which starts and stops its own server. Never leave a server or a container running.
- **British English** in every comment, message, commit message and document.
- **Never touched:** `src/content/products/reel-raffle.md` and everything under `src/content/products/reel-raffle/` are in the working tree, untracked, and no task opens, changes, stages or commits them. No task opens anything under `.superpowers/research/`, or edits anything under `src/content/` or `docs/superpowers/specs/`.
- **Where to run:** Git Bash, from the repository root. If a tool prints the root with a lower-case drive letter, `cd` to it spelt with an upper-case one first, because Vitest fails to load from a lower-case one. The work is on a branch of its own, cut from local `main`: `container`, unless whoever runs the plan names another. Stay on it.
- **Test first.** Write the failing test, run it, and see it fail for the reason the step gives before writing the code. The tests a task gives are the ones that pin what this plan decided, not every test the code needs: add the ordinary ones as you write the code.
- **A test block is short of two things.** It leaves out its `import` lines. And it is set tighter than Prettier sets it, so let Prettier re-wrap the file.
- **Commits:** a task's last step gives the message, and the files are the ones its Files block names. Name them, `git add <path> <path>`, with a path that has square brackets in double quotes. Never `git add -A`, `git add .`, `git add src` or `git commit -a`. Never push. Before each commit, `git status --short` must still show the two Reel Raffle paths as `??`. A message ends with a blank line and the `Co-Authored-By` line of the model that made the commit, which whoever runs the plan gives.
- **Formatting:** `npx prettier --write <path> <path>` on the files you changed, but not on `docker/Dockerfile`, a `.conf` file or `.dockerignore`: Prettier has no parser for them and stops with an error. Do not run `npm run format`.
- **Install nothing.** Never run `npm ci` or `npm install`: the editor holds a file that `npm ci` would delete, and this plan adds no dependency. If `node_modules` lacks something, stop and report it.
- **Caches:** `.astro/`, `node_modules/.astro-real/` and `node_modules/.astro-fixtures/`. If a build fails on content after a schema file changed, delete those three folders and run it again. Nothing else under `node_modules` may be touched.

**What passing looks like.** "Run every gate" means `npx prettier --write` on each file the task changed that Prettier can read, then the commands that the task's gate step names, in this order. No task counts tests: a count goes stale with the first test added.

| Command | Passing |
| --- | --- |
| `npm run lint` | Exit code 0. Its last two lines are the content checks', and each ends in `OK`. |
| `npm run test:unit` | Every test passes. |
| `npm run build:fixtures` | Exit code 0, with 15 pages. Only Task 1 runs it. |
| `npm run test:e2e` | Four passes, 0 failed. Pending tests, as before this plan: 0 in `chrome`, 1 in `firefox`, 0 in `chrome-phone`, 5 in `webkit`. Build the fixtures first: the suite serves `dist-fixtures/`. Only Task 1 runs it. |
| `npm run test:prod` | From Task 3 on, after "build, image" or "image". Exit code 0, every check passes, and the last line is `container     passed (… s)`. Afterwards `docker ps -a --filter name=hotdog-studio-candidate-` lists no container. |

## Review Focus

What the design implies and a person is most likely to trip over, most likely first. Each has a test in the task named.

1. **What is tested is not what was built.** An image from before the last build or the last change to an nginx file, or another program on the port, would let every check pass or fail for the wrong reason. Before any stage runs, the harness compares the home page it is served with `dist/index.html`; two runtime checks then compare every file in the container, the site's and nginx's, with the checkout. Task 3 tests the first with a fake Docker, and proves the second by hand with one byte added to `dist/`.
2. **A header lost on one kind of answer.** nginx drops every `add_header` that a block inherits as soon as the block has one of its own, and sends none on an error without `always`. The four must be on a 200, a 204, a 206, a 301, a 304, a 404 and a 405, on a HEAD request, and on a 400 that is refused before any `location` is chosen. Task 5 asks for each, and a unit test reads the configuration, so that a `location` added without the snippet fails without Docker.
3. **A slash on the end of something that is not a page.** A rule that moved every such address would send `/%5Cexample.com/` to another site and put a `%0D` into a header. Only a page moves; a file, an unknown address and a folder of assets with a slash on the end are 404s. On a page the redirect keeps a deep path and the query, and names no host. Task 4 tests each, and runs the tests against the simple rule to see them catch it.
4. **An error kept for a year.** A hashed file or a photo that is not there, a 405 about one, and an album's page, which lives in the same folder as its photos, must not carry the year; part of a photo and a photo that has not changed must keep it. Task 5 asks for every file of the build and for each of those. One error does keep it, a 416, and the next section says why it is left.
5. **A candidate that cannot start, never becomes healthy, or a run that is interrupted.** Without a `/tmp` to write to, nginx exits at once. The harness must stop waiting, show the end of the log, and still remove what it started, by id, and nothing else. Task 3 tests each path with a fake Docker, and proves the first by hand by taking `tmpfs` out of the compose file.

## Where the design left a choice, and where this plan departs from it

- **Only a page's slashed address moves** (spec §10.2 says every address but `/`). The rule that the sentence suggests answered `/%5Cexample.com/` with a redirect to `/\example.com`, which a browser reads as another site, and put a raw carriage return into `Location` (tried). So a slash is a 301 only where `<address>/index.html` exists, and anything else is the 404 page.
- **The snippet is included in the server as well as in every `location`** (spec §10.2 names the locations), because nginx answers an address it cannot read with a 400 before it has chosen one.
- **`try_files` is the spec's,** so `/404`, `/404.html` and a page's own `/about/index.html` answer 200 as well as the page's address. `astro preview` does the same, and each page's canonical link names the one address.
- **gzip:** `gzip_vary on`, the list of types, and `gzip_http_version 1.0` with `gzip_proxied any`. nginx's defaults compress nothing for a request in HTTP/1.0 or one that carries `Via` (tried), which is how a proxy asks unless it is told otherwise. How the owner's proxy asks was not looked at.
- **The Dockerfile** becomes root for one `rm` of the base image's welcome page, copies with `--chmod=755` so that a Windows build and a Linux build make the same image, replaces four of the base image's own labels and leaves three (`maintainer`, `created`, `licenses`), and takes a first health check after one second (`--start-interval`), which Docker Engine 25 brought.
- **The tag without `BUILD_NUMBER` is `hotdog-studio:local-candidate`,** which is how "the tag is `local`" (§5) is read. The revision is then `unknown`. A `BUILD_NUMBER` that no tag can hold is refused.
- **The harness reads the candidate's confinement from the compose file** ("as the compose file runs it", §5), and refuses a key it cannot turn into a flag, so the file and the checks cannot drift apart. It creates the container, then starts it, so that the id is known before anything can fail, and never pulls an image.
- **`TARGET_URL` with `CANDIDATE_NETWORK` is refused,** and so are Docker's own networks (`bridge`, `host`, `none`), where one container cannot find another by name. `test:prod` takes no arguments.
- **With `TARGET_URL`, more than the runtime checks is skipped** (§5 names those): the requests written out by hand, the 400, and the three checks of the summary's 204, because a proxy answers the first two itself and a release has the summary. The harness also refuses a site whose home page is not the one in `dist/`, since every check compares with that build. This was run against the candidate on another local port, and never through a proxy.
- **`CANDIDATE_NETWORK` is proved by unit tests and by Docker's half** (the candidate joins the network and is removed). The whole path, from inside a container on that network, is first run in Part C's CI image.
- **An interruption reaches the harness as an `AbortSignal`,** and is tested as one. A real Ctrl-C was not tried on either system. A run that is killed outright leaves its container, and the message for a taken port says how to find it.
- **The whole of this was run on Windows with Docker Desktop only.** Its first run on Linux is the implementer's if their machine is one, and Part C's CI otherwise.
- **The marker** is written by any run that includes drafts, which is what `--dev` asks for, as `src/generated/photos.json.dev`. The pages hand `import.meta.env.DEV` to the loader: its module is also loaded by the pipeline, where Vite's `import.meta.env` does not exist, and a test can then say which kind of build it is. The message about two names that clash now speaks of accents too.
- **A warm build still reads each original once,** to recognise it: "not a second time" is what §5 asks. Keeping `describeImage` and the EXIF by id, which the follow-ups note calls optional, is not built.
- **A 416,** the answer to a range that starts past the end of a file, carries each of the four headers twice, and one about a photo keeps the year (tried on nginx 1.30.6). No browser asks for one, so it is written down in the follow-ups note and left.
- **Two Cloudflare settings in the deploy notes** go beyond spec §10.4: Email Address Obfuscation off and Browser Cache TTL set to respect the origin. Both come from Cloudflare's documentation as read on 2026-12-25, and neither was tried.
- The wording of the deploy notes, of the messages the scripts print and of the new README section is this plan's or the implementer's.

---

### Task 1: The photo pipeline's three loose ends

The last two points of §5. A dev run can no longer leak drafts into a build, a file name matches however its accents are stored, and a warm build opens each original once. No Docker.

**Files:**
- Create: `tests/unit/photo-manifest.test.ts`, `tests/unit/photo-pipeline-warm.test.ts`
- Modify: `src/lib/photo-manifest.ts`, `scripts/photos/scan.ts`, `scripts/photos/derive.ts`, `scripts/photos/pipeline.ts`, `scripts/photos/process.ts`, `src/pages/index.astro`, `src/pages/photos/index.astro`, `src/pages/photos/[album].astro`, `tests/unit/photo-scan.test.ts`, `tests/unit/photo-derive.test.ts`, `tests/unit/photo-pipeline.test.ts`

**Interfaces:**
- Consumes: `scanPhotosDir(dir)` and its `problems`; `writeDerivatives(input)`, which today takes the original's `bytes`; `runPhotoPipeline(options)` with `sourceDir`, `includeDrafts`, `outputDir`, `cacheDir`, `manifestPath` and `placeholderCssPath`; `loadPhotoManifest()`, which the three pages call; `makeTempDir` and `writeAlbum` of `tests/support/photo-albums.ts`, `makeAlbum` of `tests/support/photo-manifest.ts`, and `makeFixtureImage` of `scripts/fixtures/fixture-image.ts`.
- Produces:
```ts
// scripts/photos/scan.ts
/** What a file name is matched by: one Unicode form (NFC), then lower case. */
export const nameKey: (name: string) => string;
// scripts/photos/derive.ts. In writeDerivatives' input, `bytes: Buffer` becomes
read: () => Promise<Buffer>; // called once at most, and not at all when every derivative is cached
// src/lib/photo-manifest.ts
export const PHOTO_MANIFEST = 'src/generated/photos.json';
/** The file a run that includes drafts leaves beside its manifest: `<manifestPath>.dev`. */
export const devMarkerFor: (manifestPath: string) => string;
export function loadPhotoManifest(options: { dev: boolean; manifestPath?: string }): Promise<PhotoManifest>;
```

- [ ] **Step 1: Write the failing tests of accented names.** Add this `describe` to `tests/unit/photo-scan.test.ts`, after the last one in the file. It uses the file's own `YAML`, `root` and `problemsOf`. On Windows and on Linux the two names are two files. A Mac's file system keeps them as one, so the last test is skipped there.
```ts
describe('a name with an accent', () => {
  // `é` as one letter (NFC), and as an `e` with a combining accent (NFD), as a Mac may store it.
  const NFC = 'caf\u00e9.jpg';
  const NFD = 'cafe\u0301.jpg';
  it.each([
    ['stored with a combining accent and typed as one letter', NFD, NFC],
    ['stored as one letter and typed with a combining accent', NFC, NFD],
  ])('matches cover and photos keys to a filename %s', async (_what, stored, typed) => {
    await writeAlbum(root, 'paris', { 'album.yaml': `${YAML}cover: ${typed}\nphotos:\n  ${typed}:\n    alt: A table outside\n`, [stored]: '' });
    const [album] = await scanPhotosDir(root);
    // The name as it is stored: the pipeline opens the file by it.
    expect([album?.coverName, album?.photos[0]?.name, album?.photos[0]?.alt]).toEqual([stored, stored, 'A table outside']);
  });
  // A Mac's file system takes the two names for one file, and so has nothing to report.
  it.skipIf(process.platform === 'darwin')('reports two files whose names differ only in how the accent is stored', async () => {
    await writeAlbum(root, 'paris', { 'album.yaml': YAML, [NFC]: '', [NFD]: '' });
    expect(await problemsOf()).toEqual([`paris: these files differ only in letter case, or in how an accented letter is stored: ${NFD}, ${NFC}`]);
  });
});
```
- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run tests/unit/photo-scan.test.ts`. Expected: FAIL in the three new tests. Each row of the first is refused with a `PhotoPipelineError` that calls the cover and the key "not a photo in this album", and the last fails with `expected undefined to be an instance of PhotoPipelineError`, because the scan takes the two files for two names.
- [ ] **Step 3: Match names by `nameKey`.** In `scripts/photos/scan.ts`, export `nameKey`, which is `name.normalize('NFC').toLowerCase()`, with the comment that today sits on the lower-case map (cameras write `DSC01234.JPG` and people write `dsc01234.jpg`) and one more sentence: a Mac may store `é` as an `e` and a combining accent where a person types the single letter. Use it for the map of an album's file names and for looking up `cover` and each key of `photos`, in place of the three `toLowerCase()` calls. The clash message becomes `<slug>: these files differ only in letter case, or in how an accented letter is stored: <names>`. An album keeps each name as it is stored, because the pipeline opens the file by it.
- [ ] **Step 4: Run them to see them pass.** Run the command of Step 2. Expected: PASS.
- [ ] **Step 5: Write the failing tests of a warm build.** In `tests/unit/photo-derive.test.ts`, add this test inside `describe('writeDerivatives')`, and import `vi`:
```ts
it('reads the original once for a photo with nothing cached, and not at all once everything is', async () => {
  const bytes = await makeFixtureImage({ width: 1000, height: 600, label: 'warm' });
  const read = vi.fn(async () => bytes);
  const input = { read, id: photoId(bytes), album: 'demo', width: 1000, outputDir: await temp(), cacheDir: await temp() };
  const cold = await writeDerivatives(input);
  // Three widths in two formats, from one read.
  expect([read.mock.calls.length, cold.avif.length + cold.webp.length]).toEqual([1, 6]);
  await rm(input.outputDir, { recursive: true });
  expect(await writeDerivatives(input)).toEqual(cold);
  expect([read.mock.calls.length, (await readdir(join(input.outputDir, 'demo'))).length]).toEqual([1, 6]);
  // One derivative gone from the cache: one more read, for that one.
  await rm(join(input.cacheDir, `v${PIPELINE_VERSION}`, `${input.id}-480.webp`));
  await writeDerivatives(input);
  expect(read.mock.calls.length).toBe(2);
});
```
And `tests/unit/photo-pipeline-warm.test.ts`, a file of its own because it stands in for `node:fs/promises`:
```ts
// The real module, with its readFile counted. This test has a file of its own so that no other
// test runs against a stand-in.
vi.mock('node:fs/promises', async (importOriginal) => {
  const real = await importOriginal<typeof import('node:fs/promises')>();
  return { ...real, readFile: vi.fn(real.readFile) };
});
const folders: string[] = [];
afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
});
/** How often each original has been opened since this was last asked. */
function opened(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [file] of vi.mocked(readFile).mock.calls) {
    const name = String(file).split(/[\\/]/).at(-1) ?? '';
    if (name.endsWith('.jpg')) counts[name] = (counts[name] ?? 0) + 1;
  }
  vi.mocked(readFile).mockClear();
  return counts;
}

it('a build with a warm cache opens each original once, where a cold one opens it twice', { timeout: 60_000 }, async () => {
  const root = await makeTempDir();
  folders.push(root);
  const image = (label: string) => makeFixtureImage({ width: 120, height: 80, label, exif: false });
  await writeAlbum(join(root, 'src'), 'trip', { 'album.yaml': 'title: Trip\ndate: 2025-06-14\n', 'one.jpg': await image('one'), 'two.jpg': await image('two') });
  const options = {
    sourceDir: join(root, 'src'), includeDrafts: false, outputDir: join(root, 'out'), cacheDir: join(root, 'cache'),
    manifestPath: join(root, 'gen', 'photos.json'), placeholderCssPath: join(root, 'gen', 'photo-placeholders.css'),
  };
  opened();
  const cold = await runPhotoPipeline(options);
  expect(opened()).toEqual({ 'one.jpg': 2, 'two.jpg': 2 });
  const warm = await runPhotoPipeline(options);
  expect(opened()).toEqual({ 'one.jpg': 1, 'two.jpg': 1 });
  expect(warm.manifest).toEqual(cold.manifest);
});
```
- [ ] **Step 6: Run them to see them fail.** Run: `npx vitest run tests/unit/photo-derive.test.ts tests/unit/photo-pipeline-warm.test.ts`. Expected: FAIL. The first new test stops with sharp's `Invalid input`, because `writeDerivatives` still wants the bytes. The second fails with `expected { 'one.jpg': 2, 'two.jpg': 2 } to deeply equal { 'one.jpg': 1, 'two.jpg': 1 }`.
- [ ] **Step 7: Read an original only when the cache lacks a derivative.** In `scripts/photos/derive.ts`, `writeDerivatives` takes `read` in place of `bytes`, and asks for the bytes where it is about to encode a derivative that the cache does not hold: `bytes ??= await read()`. Say in its comment that `read` is called once at most, and not at all when everything is cached. In `scripts/photos/pipeline.ts`, the call hands over a `read` that does what the lines before the call do today: it reads the file again and throws the existing "changed while the pipeline was running; run it again" error when the bytes are no longer the photo the scan saw. Those lines go. In `tests/unit/photo-derive.test.ts`, the helper `run` passes `read: async () => bytes`.
- [ ] **Step 8: Run them to see them pass.** Run the command of Step 6. Expected: PASS.
- [ ] **Step 9: Write the failing tests of the marker.** `tests/unit/photo-manifest.test.ts`:
```ts
const folders: string[] = [];
afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
});
/** A valid manifest of one album in a folder of its own, with or without a dev run's marker. */
async function manifest(marked: boolean): Promise<string> {
  const folder = await makeTempDir();
  folders.push(folder);
  const manifestPath = join(folder, 'photos.json');
  await writeFile(manifestPath, JSON.stringify({ albums: [makeAlbum()] }));
  if (marked) await writeFile(devMarkerFor(manifestPath), '');
  return manifestPath;
}
const slugs = async (dev: boolean, marked: boolean): Promise<string[]> =>
  (await loadPhotoManifest({ dev, manifestPath: await manifest(marked) })).albums.map((album) => album.slug);

it('the marker sits beside the manifest, under its name', () => {
  expect(devMarkerFor('src/generated/photos.json')).toBe('src/generated/photos.json.dev');
});
it('a build refuses a manifest that a dev run wrote, and says what to run', async () => {
  await expect(slugs(false, true)).rejects.toThrow('was written by npm run dev, which includes draft albums, so this build will not publish it. Run npm run build, which processes the photos again first.');
});
it('the dev server reads a manifest that a dev run wrote, and a build reads one with no marker', async () => {
  expect([await slugs(true, true), await slugs(true, false), await slugs(false, false)]).toEqual([['test-album'], ['test-album'], ['test-album']]);
});
```
And in `tests/unit/photo-pipeline.test.ts`, inside `describe('runPhotoPipeline')`, with `existsSync` and `devMarkerFor` imported:
```ts
it('a run that includes drafts leaves a marker beside the manifest, and the next run without them takes it away', async () => {
  const root = await temp();
  await buildSource(join(root, 'src'));
  const options = { sourceDir: join(root, 'src'), ...outputPaths(root) };
  const marked = async (includeDrafts: boolean): Promise<boolean> => {
    await runPhotoPipeline({ ...options, includeDrafts });
    return existsSync(devMarkerFor(options.manifestPath));
  };
  expect([await marked(false), await marked(true), await marked(false)]).toEqual([false, true, false]);
});
it('a run that fails leaves the marker of the dev run before it, beside the manifest it describes', async () => {
  const root = await temp();
  await buildSource(join(root, 'src'));
  const options = { sourceDir: join(root, 'src'), ...outputPaths(root) };
  await runPhotoPipeline({ ...options, includeDrafts: true });
  await writeFile(join(root, 'src', 'trip-a', 'bad.jpg'), 'not an image');
  await expect(runPhotoPipeline({ ...options, includeDrafts: false })).rejects.toThrow(PhotoPipelineError);
  const left = photoManifestSchema.parse(JSON.parse(await readFile(options.manifestPath, 'utf8')));
  expect([existsSync(devMarkerFor(options.manifestPath)), left.albums.map((album) => album.slug)]).toEqual([true, ['trip-draft', 'trip-b', 'trip-a']]);
});
```
- [ ] **Step 10: Run them to see them fail.** Run: `npx vitest run tests/unit/photo-manifest.test.ts tests/unit/photo-pipeline.test.ts`. Expected: FAIL in the new tests, with `devMarkerFor is not a function`.
- [ ] **Step 11: Write the marker, and refuse it in a build.** In `src/lib/photo-manifest.ts`: export `PHOTO_MANIFEST` and `devMarkerFor`; `loadPhotoManifest` takes the options of the Interfaces block, reads `options.manifestPath ?? PHOTO_MANIFEST`, keeps its message for a missing file with that path in it, and, when `dev` is false and the marker is beside the manifest, throws `<manifestPath> was written by npm run dev, which includes draft albums, so this build will not publish it. Run npm run build, which processes the photos again first.` Its comment says why `dev` is passed in: the pipeline loads this module too, where Vite's `import.meta.env` does not exist. The three pages call `loadPhotoManifest({ dev: import.meta.env.DEV })`. `scripts/photos/process.ts` takes its manifest path from `PHOTO_MANIFEST`. In `scripts/photos/pipeline.ts`, a run with `includeDrafts` writes the marker at the point where it starts to change its output, just before it clears the output folder, so that a run which stops half-way has still said what it left behind; a run that stops on a problem before that point has written nothing, and leaves none. Give the file a sentence or two that say what it is and that `npm run build` removes it. A run without drafts removes the marker as its very last step, so that a run which fails leaves the marker of the dev run before it.
- [ ] **Step 12: Run them to see them pass.** Run the command of Step 10. Expected: PASS.
- [ ] **Step 13: Prove it on the real commands.** Run: `SITE_MODE=fixtures npx tsx scripts/photos/process.ts --dev`, then `ls src/generated/photos.json.dev`. Expected: the file is there. Run: `SITE_MODE=fixtures npx astro build`. Expected: the build stops with exit code 1, and its output has the sentence of Step 11 about `src/generated/photos.json`. Run: `npm run build:fixtures`, then `ls src/generated/photos.json.dev`. Expected: the build passes with 15 pages, and `ls` finds no such file.
- [ ] **Step 14: Run every gate.** `npm run lint`, `npm run test:unit`, `npm run build:fixtures`, `npm run test:e2e`. Expected: the table under "What passing looks like".
- [ ] **Step 15: Commit:** `fix: keep a dev run's drafts out of a build, match accented photo names and read each original once when the cache is warm`

### Task 2: The candidate image and `npm run image:candidate`

Spec §10.1 and step 7 of spec §9. The image serves the site and nothing more yet: the routing, the headers and the caching rules come in Tasks 4 and 5, each with its tests.

**Docker:** this task starts one container, `hotdog-studio-candidate-by-hand`, whose name begins with the prefix that the harness uses, and removes it by id. It prunes nothing, and touches no other container, image, network or volume on the machine.

**Files:**
- Create: `.dockerignore`, `docker/Dockerfile`, `docker/nginx/default.conf`, `scripts/image/tag.ts`, `scripts/image/candidate.ts`, `tests/unit/image-tag.test.ts`, `tests/unit/image-files.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `site.repository` of `src/site.config.ts` and `import.meta.env.SITE`, which two of the image's labels must repeat.
- Produces:
```ts
// scripts/image/tag.ts. `npm run image:candidate` and `npm run test:prod` both read the image's name here.
export const IMAGE_NAME = 'hotdog-studio';
type BuildEnv = { BUILD_NUMBER?: string | undefined; GIT_COMMIT?: string | undefined };
/** The build's number and commit, or `local` and `unknown`. */
export function buildIdentity(env: BuildEnv): { version: string; revision: string };
/** `hotdog-studio:<version>-candidate`. */
export function candidateImage(env: BuildEnv): string;
/** The arguments of the `docker` command that builds the candidate, run from the repository root. */
export function candidateBuildArgs(env: BuildEnv): string[];
```
- Also produces the image: `dist/` at `/usr/share/nginx/html/`, `docker/nginx/` at `/etc/nginx/conf.d/`, nginx on port 8080 as user 101, a health check, and the labels `org.opencontainers.image.version` and `org.opencontainers.image.revision` from the build.

- [ ] **Step 1: Write the failing test of the tag.** `tests/unit/image-tag.test.ts`:
```ts
it('a build is named by its number and its commit, and a build with neither says so', () => {
  expect(buildIdentity({ BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234' })).toEqual({ version: '42', revision: 'abc1234' });
  expect(buildIdentity({})).toEqual({ version: 'local', revision: 'unknown' });
});
it('a variable that CI exports empty counts as absent, and a value loses the space around it', () => {
  expect(buildIdentity({ BUILD_NUMBER: '  ', GIT_COMMIT: '' })).toEqual({ version: 'local', revision: 'unknown' });
  expect(buildIdentity({ BUILD_NUMBER: ' 42\n', GIT_COMMIT: ' abc1234 ' })).toEqual({ version: '42', revision: 'abc1234' });
});
it.each(['4 2', '../x', 'a:b', '-1', 'caf\u00e9'])('refuses the build number "%s", which no image tag can hold', (number) => {
  expect(() => buildIdentity({ BUILD_NUMBER: number })).toThrow(`BUILD_NUMBER is "${number}", which cannot be part of an image tag`);
});
it('the candidate is hotdog-studio:<n>-candidate, built from docker/Dockerfile with the repository root as its context', () => {
  expect(candidateImage({})).toBe('hotdog-studio:local-candidate');
  expect(candidateBuildArgs({ BUILD_NUMBER: '42', GIT_COMMIT: 'abc1234' })).toEqual([
    'build', '--file', 'docker/Dockerfile', '--tag', 'hotdog-studio:42-candidate',
    '--build-arg', 'VERSION=42', '--build-arg', 'REVISION=abc1234', '.',
  ]);
});
```
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run tests/unit/image-tag.test.ts`. Expected: FAIL, because `scripts/image/tag` does not exist.
- [ ] **Step 3: Write `scripts/image/tag.ts`.** `buildIdentity` trims both values and takes a blank one for absent, as the footer's build stamp does (`src/lib/build-stamp.ts`), because a CI server can export a variable empty. The version must match `/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}$/`, which is what Docker allows in a tag, less the room that `-candidate` takes. One that does not is refused with `BUILD_NUMBER is "<value>", which cannot be part of an image tag`.
- [ ] **Step 4: Run it to see it pass.** Run the command of Step 2. Expected: PASS.
- [ ] **Step 5: Write the failing test of the image's files.** `tests/unit/image-files.test.ts`, where `site` is the default export of `src/site.config`:
```ts
const lines = (file: string): string[] => readFileSync(file, 'utf8').split(/\r?\n/);
const dockerfile = lines('docker/Dockerfile');
/** The value the Dockerfile gives the label `org.opencontainers.image.<name>`. */
const label = (name: string): string | undefined =>
  dockerfile.map((line) => new RegExp(`org\\.opencontainers\\.image\\.${name}="([^"]*)"`).exec(line)?.[1]).find((value) => value !== undefined);

it('the build context is an allowlist: the built site and the nginx files, and nothing else', () => {
  expect(lines('.dockerignore').filter((line) => line !== '' && !line.startsWith('#'))).toEqual(['*', '!dist/**', '!docker/nginx/**']);
});
it('the image starts from a full version of the unprivileged nginx image, never from a tag that moves', () => {
  expect(dockerfile.filter((line) => line.startsWith('FROM '))).toEqual([expect.stringMatching(/^FROM nginxinc\/nginx-unprivileged:\d+\.\d+\.\d+-alpine$/)]);
});
it('the image is labelled as this site, and takes its build number and commit from the build', () => {
  expect([label('source'), label('url')]).toEqual([site.repository, import.meta.env.SITE]);
  expect([label('version'), label('revision')]).toEqual(['${VERSION}', '${REVISION}']);
});
it('the image runs as the unprivileged user, and checks its own health as the spec has it', () => {
  expect(dockerfile.filter((line) => line.startsWith('USER ')).at(-1)).toBe('USER 101');
  expect(dockerfile.join('\n')).toContain('CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1');
});
```
- [ ] **Step 6: Run it to see it fail.** Run: `npx vitest run tests/unit/image-files.test.ts`. Expected: FAIL, because `docker/Dockerfile` does not exist.
- [ ] **Step 7: Read the base image's digest.** Run: `docker pull nginxinc/nginx-unprivileged:1.30.6-alpine`, then `docker image inspect nginxinc/nginx-unprivileged:1.30.6-alpine --format '{{index .RepoDigests 0}}'`. Expected: `nginxinc/nginx-unprivileged@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03`, which is what the tag named on 2026-12-25. If it prints another digest, the tag has been built again since. Go on with it, write that digest and the day's date into the Dockerfile's comment in the next step, and say so in your report.
- [ ] **Step 8: Write the three files.** `.dockerignore` has three lines: `*`, `!dist/**` and `!docker/nginx/**`. `docker/Dockerfile`:
```dockerfile
# The candidate image (spec §10.1): the built site, its nginx configuration and nothing else.
# The tag is a full version, never a moving one. Its digest when it was chosen, 2026-12-25:
# sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
FROM nginxinc/nginx-unprivileged:1.30.6-alpine

ARG VERSION=local
ARG REVISION=unknown

# The first four replace the base image's own, which describe nginx's image and not this site.
LABEL org.opencontainers.image.title="hotdog.studio" \
      org.opencontainers.image.description="The hotdog.studio site, as static files behind nginx" \
      org.opencontainers.image.url="https://hotdog.studio" \
      org.opencontainers.image.source="https://github.com/hotdog-Studio/hotdog-studio" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}"

# The base image's welcome page and error page are no part of the site. They belong to root.
USER root
RUN rm -rf /usr/share/nginx/html/*
USER 101

# 755 on everything: a build on Windows and one on Linux then make the same image, and a strict
# umask on a build machine cannot leave a file that the server may not read.
COPY --chmod=755 docker/nginx/ /etc/nginx/conf.d/
COPY --chmod=755 dist/ /usr/share/nginx/html/

# The first check comes a second after the start, so a test run does not wait half a minute.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=1s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
```
And `docker/nginx/default.conf`, which only serves:
```nginx
# The site, served and nothing more. The routing, the headers and the caching rules come with
# their tests.
server {
    listen 8080;
    root /usr/share/nginx/html;

    location / {
        try_files $uri $uri/index.html $uri.html =404;
    }
}
```
- [ ] **Step 9: Run it to see it pass.** Run the command of Step 6. Expected: PASS.
- [ ] **Step 10: Write the script.** `scripts/image/candidate.ts`, and `"image:candidate": "tsx scripts/image/candidate.ts"` in `package.json`. It refuses, with ``dist/ has no site in it. Run `npm run build` first`` and exit code 1, when `dist/index.html` is not there. It runs `spawnSync('docker', candidateBuildArgs(process.env), { stdio: 'inherit' })`, prints `Built <image>` when Docker exits with 0, and exits with Docker's code. A `BUILD_NUMBER` that is refused is printed as its message alone, not as a stack. The script has no unit test of its own: it joins what is tested to Docker, and the next step runs it.
- [ ] **Step 11: Build the image, and look at it running.** Run: `PHOTOS_DIR=fixtures/photos npm run build`, then `npm run image:candidate`. Expected: the last line is `Built hotdog-studio:local-candidate`. Then run this as one command. It names the container with the harness's prefix, publishes no port, and removes the container by id:
```bash
export MSYS_NO_PATHCONV=1
id=$(docker create --name hotdog-studio-candidate-by-hand --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true hotdog-studio:local-candidate)
docker start "$id" > /dev/null
for i in $(seq 1 30); do [ "$(docker inspect --format '{{.State.Health.Status}}' "$id")" = healthy ] && break; sleep 1; done
docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' "$id"
docker exec "$id" wget -q -O - http://127.0.0.1:8080/ | head -c 15; echo
docker inspect --format '{{index .Config.Labels "org.opencontainers.image.version"}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$id"
docker rm --force --volumes "$id"
```
Expected, in this order: `running healthy` within a few seconds, `<!DOCTYPE html>`, `local unknown`, and the container's id as it is removed. Then `docker ps -a --filter name=hotdog-studio-candidate-` lists no container. If `docker create` says the name is in use, an earlier try left its container: `docker ps -aq --filter name=hotdog-studio-candidate-by-hand` gives its id, and `docker rm --force --volumes <id>` removes it.
- [ ] **Step 12: Run every gate.** `npm run lint`, `npm run test:unit`. Expected: the table under "What passing looks like".
- [ ] **Step 13: Commit:** `feat: add the candidate image and npm run image:candidate`

### Task 3: `npm run test:prod`: the harness, the compose file and the runtime checks

Step 8 of spec §9 as §5 changes it, spec §10.3, and the "Runtime" point of spec §8.8. The harness starts one candidate as the compose file confines the site, runs a list of stages against it, and always removes it. This task gives the list its one stage and that stage its first checks. Tasks 4 and 5 add checks to the stage, and Part C adds stages to the list.

**Docker:** only the harness starts a container here. It names it `hotdog-studio-candidate-` and eight hex characters, and removes it by id. The task prunes nothing, never runs `docker compose up`, and touches no other container, image, network or volume on the machine.

**Files:**
- Create: `deploy/docker-compose.yml`, `scripts/prod/target.ts`, `scripts/prod/candidate.ts`, `scripts/prod/suite.ts`, `scripts/prod/stages.ts`, `scripts/prod/run.ts`, `vitest.container.config.ts`, `tests/container/site.ts`, `tests/container/runtime.test.ts`, `tests/unit/prod-target.test.ts`, `tests/unit/deploy-compose.test.ts`, `tests/unit/prod-candidate.test.ts`, `tests/unit/prod-suite.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `answers(url)` and `serves(url, file)` of `scripts/e2e/server.ts` (whether anything answers at an address, and whether what answers is a file byte for byte); `candidateImage` and `buildIdentity` of Task 2; `parse` of the `yaml` package.
- Produces:
```ts
// scripts/prod/target.ts
export type Target =
  | { readonly kind: 'local' } // the candidate, started here and published on this machine's own port
  | { readonly kind: 'network'; readonly network: string } // the candidate, started here on a Docker network that this process is on too
  | { readonly kind: 'url'; readonly url: string }; // a site that somebody else runs: nothing is started
export function readTarget(env: { TARGET_URL?: string | undefined; CANDIDATE_NETWORK?: string | undefined }): Target;

// scripts/prod/candidate.ts
export const CONTAINER_PREFIX = 'hotdog-studio-candidate-';
export const LOCAL_PORT = 8088; // on 127.0.0.1 only (spec §9)
export const CONTAINER_PORT = 8080; // spec §10.2
export const BUILT_HOME_PAGE = 'dist/index.html';
/** The site under test, as a stage sees it. `url` has no slash on the end. A site that somebody else runs has no id. */
export interface Candidate { readonly url: string; readonly containerId: string | undefined }
export interface DockerResult { readonly code: number; readonly stdout: string; readonly stderr: string }
export interface CandidateDeps {
  docker(args: readonly string[]): Promise<DockerResult>; // the Docker command line; it never throws
  serves(url: string, file: string): Promise<boolean>;
  answers(url: string): Promise<boolean>;
  suffix(): string; // eight hex characters, new for each container
  readonly healthTimeoutMs: number;
  readonly pollMs: number;
}
/** The `docker create` flags that confine a container as the compose file's service does. */
export function confinement(compose: unknown): string[];
type Started = Exclude<Target, { kind: 'url' }>;
export function createArgs(input: { image: string; name: string; confinement: readonly string[]; target: Started }): string[];
export function candidateUrl(name: string, target: Started): string;
export function startCandidate(
  input: { target: Target; image: string; confinement: readonly string[]; interrupted: AbortSignal },
  deps: CandidateDeps,
): Promise<{ candidate: Candidate; stop(): Promise<void> }>;

// scripts/prod/suite.ts
/** One gate that runs against the candidate. */
export interface Stage {
  readonly name: string;
  readonly reports: readonly string[]; // what it writes under reports/, removed before a run
  /** Resolves to what went wrong, or to undefined. When `interrupted` aborts, the stage stops what it started. */
  run(candidate: Candidate, interrupted: AbortSignal): Promise<string | undefined>;
}
export interface StageOutcome { readonly stage: string; readonly seconds: number; readonly problem: string | undefined }
export interface SuiteDeps {
  start(): Promise<{ candidate: Candidate; stop(): Promise<void> }>;
  clearReports(paths: readonly string[]): void;
}
export function runStages(stages: readonly Stage[], deps: SuiteDeps, interrupted: AbortSignal): Promise<StageOutcome[]>;
export function summaryLine(outcome: StageOutcome): string;
export function exitCode(outcomes: readonly StageOutcome[]): 0 | 1;

// scripts/prod/stages.ts
/** The environment a stage's own process reads the candidate from. */
export function candidateEnv(candidate: Candidate): { CANDIDATE_URL: string; CANDIDATE_CONTAINER: string };
/** Runs one of the repository's own Node programs against the candidate. */
export function runNode(script: string, args: readonly string[], candidate: Candidate, interrupted: AbortSignal): Promise<string | undefined>;
export const STAGES: readonly Stage[]; // the container checks; the gates of roadmap step 6 are added here

// tests/container/site.ts, which Tasks 4 and 5 use too
export const SITE: string; // CANDIDATE_URL
export const CONTAINER: string | undefined; // CANDIDATE_CONTAINER, or undefined for a site that somebody else runs
export const YEAR = 'public, max-age=31536000, immutable';
export const NO_CACHE = 'no-cache';
/** Asks the site for `path` and follows no redirect. */
export function get(path: string, init?: { method?: 'GET' | 'HEAD' | 'POST'; headers?: Record<string, string> }): Promise<Response>;
/** The status line and the headers that come back for a request written out by hand, one line an argument. */
export function ask(...lines: string[]): Promise<string>;
export function builtFiles(): string[]; // every file under dist/, as a path from it with forward slashes, sorted
export function built(file: string): Buffer;
export function addressOf(file: string): string; // 'index.html' is '/', 'about/index.html' is '/about', 'robots.txt' is '/robots.txt'
export const isHashed: (address: string) => boolean; // under /_astro/
export const isPhoto: (address: string) => boolean; // /^\/photos\/.+\.(avif|webp)$/
/** The first built file that `pick` accepts, as an address. With none, it throws `dist/ has no <what>`. */
export function firstAddress(what: string, pick: (address: string) => boolean): string;
/** Runs the Docker command line and returns what it printed, trimmed. */
export function docker(...args: string[]): string;
```

- [ ] **Step 1: Write the failing test of what is tested.** `tests/unit/prod-target.test.ts`:
```ts
it('with nothing set, the candidate is started here, and an empty variable is nothing set', () => {
  expect(readTarget({})).toEqual({ kind: 'local' });
  expect(readTarget({ TARGET_URL: '', CANDIDATE_NETWORK: '  ' })).toEqual({ kind: 'local' });
});
it('TARGET_URL names a site that somebody else runs, by its origin', () => {
  expect(readTarget({ TARGET_URL: 'https://hotdog.studio/' })).toEqual({ kind: 'url', url: 'https://hotdog.studio' });
  expect(readTarget({ TARGET_URL: ' http://127.0.0.1:8088 ' })).toEqual({ kind: 'url', url: 'http://127.0.0.1:8088' });
});
it.each([
  ['hotdog.studio', 'which is not an http or https address'],
  ['ftp://hotdog.studio', 'which is not an http or https address'],
  ['https://hotdog.studio/about', "give the site's address with no path, as in https://hotdog.studio"],
  ['https://hotdog.studio/?x=1', "give the site's address with no path, as in https://hotdog.studio"],
])('refuses the TARGET_URL %s', (url, why) => {
  expect(() => readTarget({ TARGET_URL: url })).toThrow(why);
});
it('CANDIDATE_NETWORK names a Docker network to start the candidate on', () => {
  expect(readTarget({ CANDIDATE_NETWORK: 'ci' })).toEqual({ kind: 'network', network: 'ci' });
});
it.each(['bridge', 'host', 'none'])("refuses Docker's own network %s, where no container finds another by name", (network) => {
  expect(() => readTarget({ CANDIDATE_NETWORK: network })).toThrow(`CANDIDATE_NETWORK is "${network}", one of Docker's own networks`);
});
it('refuses both at once: one tests a running site and the other starts one', () => {
  expect(() => readTarget({ TARGET_URL: 'https://hotdog.studio', CANDIDATE_NETWORK: 'ci' })).toThrow('Set TARGET_URL or CANDIDATE_NETWORK, not both');
});
```
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run tests/unit/prod-target.test.ts`. Expected: FAIL, because `scripts/prod/target` does not exist.
- [ ] **Step 3: Write `readTarget`** in `scripts/prod/target.ts`. Both values are trimmed, and an empty one is not set. The messages, in the order they are checked:
  - both set: `Set TARGET_URL or CANDIDATE_NETWORK, not both: one tests a site that is already running, the other starts the candidate`;
  - a `TARGET_URL` that `URL.canParse` refuses, or whose protocol is neither `http:` nor `https:`: `TARGET_URL is "<value>", which is not an http or https address`;
  - one with a path other than `/`, a query or a fragment: `TARGET_URL is "<value>": give the site's address with no path, as in <origin>`. The target's `url` is the origin, which has no slash on the end;
  - a `CANDIDATE_NETWORK` of `bridge`, `host` or `none`: ``CANDIDATE_NETWORK is "<value>", one of Docker's own networks, where one container cannot find another by name. Name a network that was made with `docker network create` ``.
- [ ] **Step 4: Run it to see it pass.** Run the command of Step 2. Expected: PASS.
- [ ] **Step 5: Write the failing test of the compose file.** `tests/unit/deploy-compose.test.ts`, where `parse` comes from `yaml`:
```ts
const compose: unknown = parse(readFileSync('deploy/docker-compose.yml', 'utf8'));

// Spec §10.3, key for key. A key added here, such as `ports`, is a decision for the spec first.
it('the compose file is the one the spec gives: confined, on the proxy network, with no port of the machine', () => {
  expect(compose).toEqual({
    services: {
      'hotdog-studio': {
        image: 'hotdog-studio:${IMAGE_TAG:-latest}', container_name: 'hotdog-studio', restart: 'unless-stopped',
        read_only: true, tmpfs: ['/tmp'], cap_drop: ['ALL'], security_opt: ['no-new-privileges:true'], networks: ['proxy'],
      },
    },
    networks: { proxy: { external: true, name: '${PROXY_NETWORK:-npm_default}' } },
  });
});
it('the checks start the candidate as that file confines the site (spec §8.8)', () => {
  expect(confinement(compose)).toEqual(['--read-only', '--tmpfs', '/tmp', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true']);
});
it('a key that cannot be turned into a flag is refused, so the file cannot gain one that the checks run without', () => {
  expect(() => confinement({ services: { 'hotdog-studio': { image: 'x', read_only: true, privileged: true } } })).toThrow('The compose file gives the service "privileged"');
  expect(() => confinement({ services: {} })).toThrow('The compose file has no service "hotdog-studio"');
});
```
- [ ] **Step 6: Run it to see it fail.** Run: `npx vitest run tests/unit/deploy-compose.test.ts`. Expected: FAIL, because neither `scripts/prod/candidate` nor `deploy/docker-compose.yml` exists.
- [ ] **Step 7: Write the compose file and `confinement`.** `deploy/docker-compose.yml` is spec §10.3 to the letter:
```yaml
services:
  hotdog-studio:
    image: hotdog-studio:${IMAGE_TAG:-latest}
    container_name: hotdog-studio
    restart: unless-stopped
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: [no-new-privileges:true]
    networks: [proxy]
networks:
  proxy:
    external: true
    name: ${PROXY_NETWORK:-npm_default}
```
In `scripts/prod/candidate.ts`, write the constants and the types of the Interfaces block, and `confinement`. It reads the service `hotdog-studio`. It passes over the four keys that say where the service runs (`image`, `container_name`, `restart`, `networks`), because the harness gives the candidate a name, a port or a network of its own. It turns `read_only: true` into `--read-only`, each entry of `tmpfs` into `--tmpfs <path>`, each of `cap_drop` into `--cap-drop <capability>` and each of `security_opt` into `--security-opt <option>`, in the file's order. Any other key throws ``The compose file gives the service "<key>", and `npm run test:prod` does not know how to start the candidate with it``, and a file without the service throws `The compose file has no service "hotdog-studio"`.
- [ ] **Step 8: Run it to see it pass, and let Compose read the file.** Run the command of Step 6. Expected: PASS. Then run: `docker compose -f deploy/docker-compose.yml config --quiet`. Expected: exit code 0 and no output. It reads the file, starts nothing and needs no network. Never `up`.
- [ ] **Step 9: Write the failing test of the candidate.** `tests/unit/prod-candidate.test.ts`:
```ts
const ok = (stdout = ''): DockerResult => ({ code: 0, stdout, stderr: '' });
const failed = (stderr: string): DockerResult => ({ code: 1, stdout: '', stderr });
const ID = 'c0ffee';
const NAME = 'hotdog-studio-candidate-ab12cd34';
const IMAGE = 'hotdog-studio:local-candidate';
const FLAGS = ['--read-only', '--tmpfs', '/tmp'];
const REMOVED = ['rm', '--force', '--volumes', ID];
/**
 * A Docker that answers each verb from a list, giving the last answer again once the list runs
 * out, and writes down every call. `create` answers with the id, and any other verb succeeds.
 */
function fake(answers: Record<string, DockerResult[]> = {}, site: { answers?: boolean; serves?: boolean } = {}) {
  const calls: string[][] = [];
  const left: Record<string, DockerResult[]> = { create: [ok(`${ID}\n`)], inspect: [ok('running healthy\n')], ...answers };
  const deps: CandidateDeps = {
    docker: async (args) => {
      calls.push([...args]);
      const list = left[args[0] ?? ''] ?? [ok()];
      return (list.length > 1 ? list.shift() : list[0]) ?? ok();
    },
    answers: async () => site.answers ?? true,
    serves: async () => site.serves ?? true,
    suffix: () => 'ab12cd34',
    healthTimeoutMs: 40,
    pollMs: 1,
  };
  return { deps, calls, verbs: () => calls.map(([verb]) => verb) };
}
const start = (deps: CandidateDeps, interrupted = new AbortController().signal) =>
  startCandidate({ target: { kind: 'local' }, image: IMAGE, confinement: FLAGS, interrupted }, deps);

describe('createArgs', () => {
  it('publishes the candidate on this machine only, on 8088, and never pulls an image', () => {
    expect(createArgs({ image: IMAGE, name: NAME, confinement: FLAGS, target: { kind: 'local' } })).toEqual(['create', '--pull', 'never', '--name', NAME, ...FLAGS, '--publish', '127.0.0.1:8088:8080', IMAGE]);
    expect(candidateUrl(NAME, { kind: 'local' })).toBe('http://127.0.0.1:8088');
  });
  it('on a network, publishes nothing and is asked for by its name on 8080', () => {
    expect(createArgs({ image: IMAGE, name: NAME, confinement: FLAGS, target: { kind: 'network', network: 'ci' } })).toEqual(['create', '--pull', 'never', '--name', NAME, ...FLAGS, '--network', 'ci', IMAGE]);
    expect(candidateUrl(NAME, { kind: 'network', network: 'ci' })).toBe(`http://${NAME}:8080`);
  });
});

describe('startCandidate', () => {
  it('creates, starts, waits until Docker calls the container healthy, and hands over its address and id', async () => {
    const docker = fake({ inspect: [ok('running starting\n'), ok('running starting\n'), ok('running healthy\n')] });
    expect((await start(docker.deps)).candidate).toEqual({ url: 'http://127.0.0.1:8088', containerId: ID });
    expect(docker.calls[0]).toEqual(['create', '--pull', 'never', '--name', NAME, ...FLAGS, '--publish', '127.0.0.1:8088:8080', IMAGE]);
    expect(docker.verbs()).toEqual(['create', 'start', 'inspect', 'inspect', 'inspect']);
  });
  it('removes what it started by id, once, however often it is asked', async () => {
    const docker = fake();
    const { stop } = await start(docker.deps);
    await stop();
    await stop();
    expect(docker.calls.filter(([verb]) => verb === 'rm')).toEqual([REMOVED]);
  });
  it('says how to make the image when there is none, and has nothing to remove', async () => {
    const docker = fake({ create: [failed(`Error response from daemon: No such image: ${IMAGE}`)] });
    await expect(start(docker.deps)).rejects.toThrow(`There is no image ${IMAGE}. Run \`npm run image:candidate\` first`);
    expect(docker.verbs()).toEqual(['create']);
  });
  it.each([
    ['its port is taken', { start: [failed('Bind for 127.0.0.1:8088 failed: port is already allocated')] }, {}, 'Port 8088 is taken'],
    ['it stops at once, as it does with no /tmp to write to', { inspect: [ok('exited unhealthy\n')], logs: [ok('mkdir() "/tmp/proxy_temp" failed')] }, {}, 'The candidate stopped before it was healthy (exited unhealthy). Its log ends:\nmkdir() "/tmp/proxy_temp" failed'],
    ['it never calls itself healthy', { inspect: [ok('running starting\n')], logs: [ok('still starting')] }, {}, 'The candidate was not healthy within 0.04 s (running starting). Its log ends:\nstill starting'],
    ['nothing answers at its address', {}, { answers: false }, 'The candidate is healthy, and nothing answers on http://127.0.0.1:8088'],
    ['what answers is not the build in dist/', {}, { serves: false }, 'What answers on http://127.0.0.1:8088 is not the site in dist/'],
  ])('removes the candidate and says why when %s', async (_why, answers, site, message) => {
    const docker = fake(answers, site);
    await expect(start(docker.deps)).rejects.toThrow(message);
    expect(docker.calls.at(-1)).toEqual(REMOVED);
  });
  it('stops waiting and removes the candidate when the run is interrupted', async () => {
    const docker = fake({ inspect: [ok('running starting\n')] });
    await expect(start({ ...docker.deps, healthTimeoutMs: 60_000 }, AbortSignal.abort())).rejects.toThrow('The run was interrupted before the candidate was healthy');
    expect(docker.calls.at(-1)).toEqual(REMOVED);
  });
  it('starts nothing for a site that somebody else runs, and refuses one that does not answer or is another build', async () => {
    const input = { target: { kind: 'url', url: 'https://hotdog.studio' } as const, image: IMAGE, confinement: FLAGS, interrupted: new AbortController().signal };
    const docker = fake();
    const { candidate, stop } = await startCandidate(input, docker.deps);
    await stop();
    expect([candidate, docker.calls]).toEqual([{ url: 'https://hotdog.studio', containerId: undefined }, []]);
    await expect(startCandidate(input, fake({}, { answers: false }).deps)).rejects.toThrow('Nothing answers on https://hotdog.studio');
    await expect(startCandidate(input, fake({}, { serves: false }).deps)).rejects.toThrow('What answers on https://hotdog.studio is not the site in dist/. The checks compare that site with this build');
  });
});
```
- [ ] **Step 10: Run it to see it fail.** Run: `npx vitest run tests/unit/prod-candidate.test.ts`. Expected: FAIL, because `createArgs`, `candidateUrl` and `startCandidate` are not there yet.
- [ ] **Step 11: Write `createArgs`, `candidateUrl` and `startCandidate`.** The first two are what their tests give: `--pull never` because a missing image is a build that was not made, not something to fetch. `startCandidate`, in this order:
  1. A `url` target starts nothing. If `answers(url)` is false it throws `Nothing answers on <url>`. If `serves('<url>/', BUILT_HOME_PAGE)` is false it throws `What answers on <url> is not the site in dist/. The checks compare that site with this build, so build the commit that it serves first. If dist/ is that build, something in front of the site changes its pages`. Otherwise it resolves with no container id and a `stop` that does nothing.
  2. For the other two, the name is `CONTAINER_PREFIX` and `deps.suffix()`. It runs `docker create` with `createArgs`. On a failure whose text matches `/no such image/i` it throws ``There is no image <image>. Run `npm run image:candidate` first``, and on any other `Could not create the candidate: <what Docker said>`. Nothing has to be removed yet. The id is what `create` printed, trimmed.
  3. `stop` runs `docker rm --force --volumes <id>` the first time it is called and nothing after that. If the removal fails it throws `Could not remove the candidate <id>: <what Docker said>`.
  4. `docker start <id>`. On a failure whose text matches `/port is already allocated|ports are not available|address already in use/i` it throws ``Port 8088 is taken, so the candidate could not start. A run that was cut short leaves a container whose name starts with hotdog-studio-candidate-: `docker ps -a` lists it. Docker said: <what Docker said>``, and on any other `Could not start the candidate: <what Docker said>`.
  5. It asks `docker inspect --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' <id>` every `pollMs`. `running healthy` ends the wait. A state that does not begin with `running` throws `The candidate stopped before it was healthy (<state>). Its log ends:` and, on the next line, what `docker logs --tail 20 <id>` printed. Then, if `interrupted` has aborted, it throws `The run was interrupted before the candidate was healthy`. Then, once `healthTimeoutMs` has passed, `The candidate was not healthy within <seconds> s (<state>). Its log ends:` and the log.
  6. If `answers(url)` is false it throws `The candidate is healthy, and nothing answers on <url>`, and for a network target it adds `. With CANDIDATE_NETWORK, the checks must run in a container that is on the network "<network>" too`.
  7. If `serves('<url>/', BUILT_HOME_PAGE)` is false it throws ``What answers on <url> is not the site in dist/. Build the image again with `npm run image:candidate`: it was made from another build``.
  8. Whatever fails from point 4 on, it calls `stop` and throws the failure again.
- [ ] **Step 12: Run it to see it pass.** Run the command of Step 10. Expected: PASS.
- [ ] **Step 13: Write the failing test of the suite.** `tests/unit/prod-suite.test.ts`:
```ts
const CANDIDATE: Candidate = { url: 'http://127.0.0.1:8088', containerId: 'c0ffee' };
/** A run of stages that each end as `results` says, which writes down everything that happens to it. */
function recorded(results: Record<string, string | undefined | Error>, interrupted = new AbortController()) {
  const log: string[] = [];
  const stages: Stage[] = Object.entries(results).map(([name, result]) => ({
    name,
    reports: [`reports/${name}`],
    run: async (candidate) => {
      log.push(`${name} against ${candidate.url}`);
      if (result instanceof Error) throw result;
      return result;
    },
  }));
  const deps: SuiteDeps = {
    start: async () => {
      log.push('start');
      return { candidate: CANDIDATE, stop: async () => void log.push('stop') };
    },
    clearReports: (paths) => void log.push(`clear ${paths.join(' ')}`),
  };
  return { log, interrupted, run: () => runStages(stages, deps, interrupted.signal) };
}

it('clears the old reports, starts one candidate, runs every stage against it in order, and removes it', async () => {
  const { log, run } = recorded({ container: undefined, later: undefined });
  const outcomes = await run();
  expect(log).toEqual(['clear reports/container reports/later', 'start', 'container against http://127.0.0.1:8088', 'later against http://127.0.0.1:8088', 'stop']);
  expect([outcomes.map(({ stage, problem }) => [stage, problem]), exitCode(outcomes)]).toEqual([[['container', undefined], ['later', undefined]], 0]);
});
it('a stage that fails, or cannot run at all, costs the later ones nothing, and the candidate is still removed', async () => {
  const { log, run } = recorded({ first: 'exited with code 1', second: new Error('no browser'), third: undefined });
  const outcomes = await run();
  expect(outcomes.map(({ problem }) => problem)).toEqual(['exited with code 1', 'did not run: no browser', undefined]);
  expect([log.at(-1), exitCode(outcomes)]).toEqual(['stop', 1]);
});
it('a run that is interrupted starts no further stage, says so of each, and still removes the candidate', async () => {
  const { log, interrupted, run } = recorded({ first: undefined, second: undefined });
  interrupted.abort();
  const outcomes = await run();
  expect(outcomes.map(({ problem }) => problem)).toEqual(['did not run: the run was interrupted', 'did not run: the run was interrupted']);
  expect([log, exitCode(outcomes)]).toEqual([['clear reports/first reports/second', 'start', 'stop'], 1]);
});
it('a run with no stage in it is not a pass', () => {
  expect(exitCode([])).toBe(1);
});
it('a summary line names the stage, how it went and how long it took', () => {
  expect(summaryLine({ stage: 'container', seconds: 1.84, problem: undefined })).toBe('container     passed (1.8 s)');
  expect(summaryLine({ stage: 'container', seconds: 2, problem: 'exited with code 1' })).toBe('container     FAILED (2.0 s): exited with code 1');
});
it("a stage's process is told where the site is, and which container it is or that there is none", () => {
  expect(candidateEnv(CANDIDATE)).toEqual({ CANDIDATE_URL: 'http://127.0.0.1:8088', CANDIDATE_CONTAINER: 'c0ffee' });
  // Empty, not left out: a value from the caller's own environment must not survive.
  expect(candidateEnv({ url: 'https://hotdog.studio', containerId: undefined })).toEqual({ CANDIDATE_URL: 'https://hotdog.studio', CANDIDATE_CONTAINER: '' });
});
```
- [ ] **Step 14: Run it to see it fail.** Run: `npx vitest run tests/unit/prod-suite.test.ts`. Expected: FAIL, because `scripts/prod/suite` and `scripts/prod/stages` do not exist.
- [ ] **Step 15: Write `scripts/prod/suite.ts` and `scripts/prod/stages.ts`.** `runStages` clears every stage's reports, starts the candidate once, runs the stages in order, and stops the candidate in a `finally`. A stage that throws is recorded as `did not run: <message>` and costs the later ones nothing. Once `interrupted` has aborted, each stage still to come is recorded as `did not run: the run was interrupted` and is not run. `seconds` is the stage's own time. `summaryLine` is the name padded to twelve characters, two spaces, `passed` or `FAILED`, and the time to one decimal place in brackets, with `: <problem>` after a failure. `exitCode` is 0 only when there is an outcome and none has a problem. In `stages.ts`, `runNode` starts `process.execPath` with the script and its arguments, with no shell and nothing in between, as the browser-test runner starts its server. It passes `{ ...process.env, ...candidateEnv(candidate) }`, `stdio: 'inherit'` and `signal: interrupted`. It resolves to `undefined` for exit code 0 and to `exited with code <n>` for any other, and rejects when the process cannot start or is aborted. The one stage is named `container`, lists `reports/junit/container.xml`, and runs `runNode('node_modules/vitest/vitest.mjs', ['run', '--config', 'vitest.container.config.ts'], candidate, interrupted)`.
- [ ] **Step 16: Run it to see it pass.** Run the command of Step 14. Expected: PASS.
- [ ] **Step 17: Write the entry.** Add `"test:prod": "tsx scripts/prod/run.ts"` to `package.json`. `scripts/prod/run.ts`, in this order: it refuses any argument with `test:prod takes no arguments. TARGET_URL or CANDIDATE_NETWORK, in the environment, says what it tests`; it refuses a missing `dist/index.html` with ``dist/ has no site in it. Run `npm run build` first, then `npm run image:candidate` ``; it reads `readTarget(process.env)`, `candidateImage(process.env)` and `confinement(parse(…))` of `deploy/docker-compose.yml`; it makes an `AbortController` that the first `SIGINT` or `SIGTERM` aborts (`process.once`); it calls `runStages(STAGES, { start, clearReports }, signal)`, where `start` calls `startCandidate` and `clearReports` removes each path with `rmSync(path, { recursive: true, force: true })`; then it prints an empty line and the `summaryLine` of each outcome, and sets `process.exitCode` to `exitCode(outcomes)`. Anything thrown is printed as its message alone, with exit code 1. Its `deps`: `docker` wraps `execFile('docker', [...args], { encoding: 'utf8' }, …)` so that it resolves to a `DockerResult` and never rejects; `serves` and `answers` come from `scripts/e2e/server.ts`; `suffix` is `randomBytes(4).toString('hex')`; `healthTimeoutMs` is `60_000` and `pollMs` is `250`. The entry has no unit test of its own: it joins what is tested to Docker, and Steps 21 to 23 run it.
- [ ] **Step 18: Write the config and the checks' helper.** `vitest.container.config.ts` is plain Vitest, without the Astro config that the unit tests load, and without a `/// <reference>` line, which ESLint refuses beside an import of the same module:
```ts
import { defineConfig } from 'vitest/config';

// The checks of the served site (spec §8.8). They need a running candidate, which
// `npm run test:prod` starts, so they are no part of `npm run test:unit`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/container/**/*.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: { junit: 'reports/junit/container.xml' },
  },
});
```
`tests/container/site.ts` is the last part of the Interfaces block. `SITE` is read when the module loads, and an empty `CANDIDATE_URL` throws ``These checks need a running candidate. Run them with `npm run test:prod` ``. `CONTAINER` is `process.env.CANDIDATE_CONTAINER || undefined`. `get` is `fetch` with `redirect: 'manual'`. `ask` opens a connection to the host and port of `SITE` with `connect` of `node:net`, writes its lines joined by CRLF and ended by an empty line, reads the answer as `latin1`, closes the connection as soon as an empty line has come, and resolves to what came before it: `fetch` cannot ask these, because it resolves the dots of an address before it sends it and speaks only HTTP/1.1. `builtFiles` walks `dist/` with `readdirSync('dist', { recursive: true, withFileTypes: true })`. `docker` is `execFileSync('docker', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })`: the room is for a line about every file of a site with thousands of photos.
- [ ] **Step 19: Write the runtime checks.** `tests/container/runtime.test.ts`:
```ts
const WEB_ROOT = '/usr/share/nginx/html';
const id = CONTAINER ?? '';
const inspect = (format: string): unknown => JSON.parse(docker('inspect', '--format', `{{json ${format}}}`, id));
/** One field of /proc/1/status, which describes the server's own process. */
const ofServer = (field: string): string[] =>
  docker('exec', id, 'cat', '/proc/1/status').split('\n').filter((line) => line.startsWith(`${field}:`)).flatMap((line) => line.split(/\s+/).slice(1));
const sha256 = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
/** The SHA-256 of every file under a folder of the container, by its path from that folder. */
const heldIn = (folder: string): Record<string, string> =>
  // Each line is 64 hex characters, two spaces, `./` and the path.
  Object.fromEntries(docker('exec', id, 'sh', '-c', `cd ${folder} && find . -type f -exec sha256sum {} +`).split('\n').map((line) => [line.slice(68), line.slice(0, 64)]));

// With TARGET_URL there is no container to look inside, and these are reported as skipped.
// The timeout is for a site with thousands of photos, each of which is hashed on both sides.
describe.skipIf(CONTAINER === undefined)('the running container', { timeout: 60_000 }, () => {
  it('serves as a user that is not root, with no capability and no way to gain one', () => {
    const uids = ofServer('Uid');
    expect([uids.length, uids.includes('0')]).toEqual([4, false]);
    expect([ofServer('CapEff'), ofServer('CapPrm'), ofServer('NoNewPrivs')]).toEqual([['0000000000000000'], ['0000000000000000'], ['1']]);
  });
  it('calls itself healthy', () => {
    expect(inspect('.State.Health.Status')).toBe('healthy');
  });
  it('was started as the site is deployed: a read-only root, /tmp in memory, every capability dropped, no new privileges', () => {
    expect([inspect('.HostConfig.ReadonlyRootfs'), Object.keys(inspect('.HostConfig.Tmpfs') as object), inspect('.HostConfig.CapDrop'), inspect('.HostConfig.SecurityOpt')]).toEqual([true, ['/tmp'], ['ALL'], ['no-new-privileges:true']]);
  });
  it('cannot write to its own site, and can write to /tmp', () => {
    const tried = docker('exec', id, 'sh', '-c', `touch ${WEB_ROOT}/probe 2>&1; echo "site $?"; touch /tmp/probe; echo "tmp $?"; rm -f /tmp/probe`);
    expect(tried).toContain('Read-only file system');
    expect(tried.split('\n').slice(-2)).toEqual(['site 1', 'tmp 0']);
  });
  // An image from before the last build, or the last change to an nginx file, fails one of these two.
  it('holds the site in dist/, byte for byte, and no other file', () => {
    expect(heldIn(WEB_ROOT)).toEqual(Object.fromEntries(builtFiles().map((file) => [file, sha256(built(file))])));
  });
  it('runs the nginx files of this checkout, and no other', () => {
    const ours = readdirSync('docker/nginx', { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/'));
    expect(heldIn('/etc/nginx/conf.d')).toEqual(Object.fromEntries(ours.map((file) => [file.replace('docker/nginx/', ''), sha256(readFileSync(file))])));
  });
  it('names the build it is', () => {
    const labels = inspect('.Config.Labels') as Record<string, string>;
    const { version, revision } = buildIdentity(process.env);
    expect([labels['org.opencontainers.image.version'], labels['org.opencontainers.image.revision']]).toEqual([version, revision]);
  });
});
```
- [ ] **Step 20: Run them on their own to see them refuse.** Run: `npx vitest run --config vitest.container.config.ts`. Expected: FAIL, with ``These checks need a running candidate. Run them with `npm run test:prod` ``.
- [ ] **Step 21: Run them through the harness to see them pass.** Build, image, test. Expected: the `npm run test:prod` row of "What passing looks like".
- [ ] **Step 22: Prove that an image of another build cannot pass (Review Focus 1).** Run: `printf ' ' >> dist/robots.txt`, then `npm run test:prod`. Expected: exit code 1. `holds the site in dist/, byte for byte, and no other file` fails, and its difference is `robots.txt`. The last line is `container     FAILED (… s): exited with code 1`, and no candidate is left. Run: `cp public/robots.txt dist/robots.txt`, then `npm run test:prod`. Expected: PASS.
- [ ] **Step 23: Prove that a candidate which cannot start is reported and removed (Review Focus 5).** Take the line `tmpfs: [/tmp]` out of `deploy/docker-compose.yml`, and run `npm run test:prod`. Expected: exit code 1 within a few seconds, with `The candidate stopped before it was healthy (exited unhealthy). Its log ends:` and, among the lines under it, nginx's `mkdir() "/tmp/proxy_temp" failed (30: Read-only file system)`. `docker ps -a --filter name=hotdog-studio-candidate-` lists no container. Put the line back, and run `npx vitest run tests/unit/deploy-compose.test.ts`. Expected: PASS, which says that the file is the spec's again.
- [ ] **Step 24: Run every gate.** `npm run lint`, `npm run test:unit`, `npm run test:prod`. Expected: the table under "What passing looks like".
- [ ] **Step 25: Commit:** `feat: add npm run test:prod, the compose file and the container's runtime checks`

### Task 4: Routing: slashes, the 404 page and the summary's 204

The routing of spec §10.2 and the "Routing" point of spec §8.8, as §5 changes them: the pages asked for are `/about` and the first product page, a redirect names no host, an unknown address gets the 404 page with status 404, and the summary that a candidate does not have answers 204.

**Docker:** only the harness starts a container here. It names it with the prefix `hotdog-studio-candidate-` and removes it by id. The task prunes nothing, and touches no other container, image, network or volume on the machine.

**Files:**
- Create: `tests/container/routing.test.ts`
- Modify: `docker/nginx/default.conf`

**Interfaces:**
- Consumes: `tests/container/site.ts` and the harness of Task 3; the configuration of Task 2.
- Produces: the answers that Task 5's checks ask for again: `/about/` is a 301, `/no-such-page` is the 404 page, and `/quality/summary.json` is a 204.

- [ ] **Step 1: Write the failing checks.** `tests/container/routing.test.ts`:
```ts
// The first product page of the build, such as /products/aim.
const product = firstAddress('product page', (address) => /^\/products\/[^/]+$/.test(address));
const photo = firstAddress('photo', isPhoto);
const album = photo.replace(/\/[^/]+$/, '');
const bytes = async (response: Response): Promise<Buffer> => Buffer.from(await response.arrayBuffer());
const answer = async (path: string, init = {}): Promise<[number, string | null]> => {
  const response = await get(path, init);
  return [response.status, response.headers.get('location')];
};

describe('routing', () => {
  it.each([['/', 'index.html'], ['/about', 'about/index.html'], [product, `${product.slice(1)}/index.html`]])('%s answers 200 with its own page and no redirect', async (path, file) => {
    const response = await get(path);
    expect([response.status, response.headers.get('location'), response.headers.get('content-type')]).toEqual([200, null, 'text/html']);
    expect((await bytes(response)).equals(built(file))).toBe(true);
  });
  it.each([
    ['/about/', '/about'],
    [`${product}/`, product],
    [`${album}/`, album],
    ['/about/?from=a%20link&x=1', '/about?from=a%20link&x=1'],
    ['/about//', '/about'],
  ])('%s moves for good to %s, which names no host', async (path, location) => {
    expect(await answer(path)).toEqual([301, location]);
    expect(await answer(path, { method: 'HEAD' })).toEqual([301, location]);
  });
  it.each([
    ['an unknown address', '/no-such-page'],
    ['an old Work address, three folders deep', '/work/fixture/deep'],
    ['an unknown address with a slash on the end', '/no-such-page/'],
    ['a file with a slash on the end', '/favicon.svg/'],
    ['a photo with a slash on the end', `${photo}/`],
    ['the folder of hashed files', '/_astro/'],
    ['a page in other letters', '/About'],
    ['a page that only the base image had', '/50x.html'],
  ])('%s answers 404 with the page that says so, and no redirect', async (_kind, path) => {
    const response = await get(path);
    expect([response.status, response.headers.get('location'), response.headers.get('content-type')]).toEqual([404, null, 'text/html']);
    expect((await bytes(response)).equals(built('404.html'))).toBe(true);
  });
  // Each would lead off the site if the rule moved anything that ends in a slash: a browser reads
  // `/\host` and `/<tab>/host` as `//host`, which is another site, and `%0D` starts a new header.
  it.each(['/%5Cexample.com/', '//example.com/', '/%2Fexample.com/', '/%09/example.com/', '/a%0Dset-cookie:x/', '/a%3Fb/'])('%s is not a page, so it answers 404 and sends nobody anywhere', async (path) => {
    expect(await answer(path)).toEqual([404, null]);
  });
  // Through somebody else's proxy this says nothing about the container, so it goes with it.
  it.skipIf(CONTAINER === undefined).each(['/../etc/passwd', '/..%2f..%2fetc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/about/../../etc/passwd'])('%s, which climbs out of the site, is refused', async (path) => {
    expect(await ask(`GET ${path} HTTP/1.1`, 'Host: site', 'Connection: close')).toMatch(/^HTTP\/1\.1 400 /);
  });
  // A release has the file, so a site that somebody else runs is not asked for this.
  it.skipIf(CONTAINER === undefined)('the summary that a candidate does not have answers 204 with nothing in it, whatever is asked of it', async () => {
    // The release image adds the file (spec §10.1), so a build that has one is not a candidate's.
    expect(existsSync('dist/quality/summary.json')).toBe(false);
    for (const path of ['/quality/summary.json', '/quality/summary.json?now=1']) {
      const response = await get(path);
      expect([response.status, (await bytes(response)).length]).toEqual([204, 0]);
    }
    expect((await get('/quality/summary.json', { method: 'HEAD' })).status).toBe(204);
  });
  // With `nosniff`, a browser refuses a stylesheet or a script that is served as something else.
  it.each([
    ['a stylesheet', firstAddress('stylesheet', (address) => isHashed(address) && address.endsWith('.css')), 'text/css'],
    ['a script', firstAddress('script', (address) => isHashed(address) && address.endsWith('.js')), 'application/javascript'],
    ['an AVIF photo', firstAddress('AVIF photo', (address) => isPhoto(address) && address.endsWith('.avif')), 'image/avif'],
    ['a WebP photo', firstAddress('WebP photo', (address) => isPhoto(address) && address.endsWith('.webp')), 'image/webp'],
    ['the SVG icon', '/favicon.svg', 'image/svg+xml'],
    ['the sitemap', '/sitemap-index.xml', 'text/xml'],
    ['robots.txt', '/robots.txt', 'text/plain'],
  ])('%s is served as what it is', async (_kind, path, type) => {
    const response = await get(path);
    expect([response.status, response.headers.get('content-type')]).toEqual([200, type]);
  });
  it('a HEAD request gets what a GET gets, without the body', async () => {
    const [asked, headed] = [await get('/about'), await get('/about', { method: 'HEAD' })];
    const told = (response: Response) => [response.status, ...['content-type', 'cache-control', 'etag'].map((name) => response.headers.get(name))];
    expect([told(headed), (await bytes(headed)).length]).toEqual([told(asked), 0]);
  });
  it('part of a photo is that part', async () => {
    const response = await get(photo, { headers: { Range: 'bytes=0-99' } });
    const whole = built(photo.slice(1));
    expect([response.status, response.headers.get('content-range')]).toEqual([206, `bytes 0-99/${whole.length}`]);
    expect((await bytes(response)).equals(whole.subarray(0, 100))).toBe(true);
  });
});
```
- [ ] **Step 2: Run them to see them fail.** Run: `npm run test:prod`. The image is Task 3's; if `dist/` has been built again since, run `npm run image:candidate` first. Expected: FAIL. Every row of `moves for good to` fails, because nginx serves the page at the slashed address too. Every row of `answers 404 with the page that says so, and no redirect` fails, because the page is nginx's own. The summary answers 404. Every other test of the file passes already: nginx serves each file as what it is, answers for a part of a photo, and refuses an address that climbs out of the site.
- [ ] **Step 3: Write the routing.** `docker/nginx/default.conf` becomes:
```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;

    # The container sits behind two proxies and does not know its public address.
    absolute_redirect off;

    error_page 404 /404.html;

    location / {
        try_files $uri $uri/index.html $uri.html =404;
    }

    # A page asked for with a slash on the end moves to its address without one. Only a page does:
    # a rule that answered anything ending in a slash would send `/%5Cexample.com/` to another site.
    location ~ ^(?<page>.+)/$ {
        if (-f $document_root$page/index.html) {
            rewrite ^(.+)/$ $1 permanent;
        }
        return 404;
    }

    # The candidate has no summary, and the page that asks for it reads a 204 as "no results".
    location = /quality/summary.json {
        try_files $uri =204;
    }
}
```
- [ ] **Step 4: Run them to see them pass.** Image, test. Expected: PASS.
- [ ] **Step 5: Prove that the checks catch the simple rule (Review Focus 3).** Replace the four lines inside the slash `location` with the one line that the spec's sentence suggests, `return 301 $page$is_args$args;`. Image, test. Expected: FAIL in the rows of `answers 404 with the page that says so, and no redirect` whose address ends in a slash, each of which now gets a 301, and in every row of `is not a page, so it answers 404 and sends nobody anywhere`. `/%5Cexample.com/` is sent to `/\example.com`, `//example.com/` and `/%2Fexample.com/` to `/example.com`, `/%09/example.com/` to an address with a tab in it and `/a%3Fb/` to `/a?b`, and `/a%0Dset-cookie:x/` fails with `fetch failed`, because a raw carriage return went into the answer. Put the four lines back. Image, test. Expected: PASS.
- [ ] **Step 6: Run every gate.** `npm run lint`, `npm run test:unit`, `npm run test:prod`. Expected: the table under "What passing looks like".
- [ ] **Step 7: Commit:** `feat: give the container its routing, with slashes, the 404 page and the summary's 204`

### Task 5: Security headers, caching and compression

The rest of spec §10.2 and the "Headers", "Caching" and "Compression" points of spec §8.8, as §5 changes them: photo files are matched by their extension, and everything with no hash in its name is `no-cache`.

**Docker:** only the harness starts a container here. It names it with the prefix `hotdog-studio-candidate-` and removes it by id. The task prunes nothing, and touches no other container, image, network or volume on the machine.

**Files:**
- Create: `docker/nginx/snippets/security-headers.conf`, `tests/unit/nginx-config.test.ts`, `tests/container/headers.test.ts`, `tests/container/caching.test.ts`, `tests/container/compression.test.ts`
- Modify: `docker/nginx/default.conf`

**Interfaces:**
- Consumes: `tests/container/site.ts` and the harness of Task 3; the routing of Task 4.
- Produces: nothing that a later task of this plan uses. Part C's gates meet these headers on every answer.

- [ ] **Step 1: Write the failing test that reads the configuration.** `tests/unit/nginx-config.test.ts`:
```ts
const config = readFileSync('docker/nginx/default.conf', 'utf8').replaceAll('\r\n', '\n');
const snippet = readFileSync('docker/nginx/snippets/security-headers.conf', 'utf8');
const INCLUDE = 'include /etc/nginx/conf.d/snippets/security-headers.conf;';
const YEAR = 'add_header Cache-Control "public, max-age=31536000, immutable";';
const NO_CACHE = 'add_header Cache-Control "no-cache" always;';
const count = (text: string, part: string): number => text.split(part).length - 1;
/** The body of each `location` block, by what it matches. No location in the file holds another. */
const locations = new Map([...config.matchAll(/^ {4}location (.+) \{\n([\s\S]*?)^ {4}\}/gm)].map(([, match = '', body = '']) => [match, body]));
const outside = [...locations.values()].reduce((rest, body) => rest.replace(body, ''), config);

// nginx drops every add_header a block inherits as soon as the block has one of its own, so a
// location that left the snippet out would send its Cache-Control and no security header at all.
it('every location includes the security headers once, and says once how long its answers are kept', () => {
  expect(locations.size).toBeGreaterThan(0);
  for (const [match, body] of locations) {
    expect([match, count(body, INCLUDE), count(body, 'add_header '), count(body, YEAR) + count(body, NO_CACHE)]).toEqual([match, 1, 1, 1]);
  }
});
it('the server has both too, for an answer made before a location is chosen', () => {
  expect([count(outside, INCLUDE), count(outside, 'add_header '), count(outside, NO_CACHE)]).toEqual([1, 1, 1]);
});
it('the snippet sets the four headers and nothing else, each on every status', () => {
  const headers = snippet.split(/\r?\n/).filter((line) => line.startsWith('add_header '));
  expect(headers.map((line) => line.split(' ')[1])).toEqual(['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']);
  expect(headers.every((line) => line.endsWith(' always;'))).toBe(true);
});
it('a year is for a file, never for an error about one: the long header has no `always`', () => {
  expect([count(config, YEAR), count(config, 'immutable" always')]).toEqual([2, 0]);
});
```
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run tests/unit/nginx-config.test.ts`. Expected: FAIL, because `docker/nginx/snippets/security-headers.conf` does not exist.
- [ ] **Step 3: Write the failing checks.** `tests/container/headers.test.ts`:
```ts
// Spec §10.2, word for word.
const SECURITY = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://img.shields.io https://github.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
// A header sent twice reads as its value twice over, so equality also says "once".
const security = (response: Response) => Object.fromEntries(Object.keys(SECURITY).map((name) => [name, response.headers.get(name)]));
const asset = firstAddress('hashed stylesheet', (address) => isHashed(address) && address.endsWith('.css'));
const photo = firstAddress('photo', isPhoto);
/** Asks, and expects that status with each of the four headers once and no version of the server. */
async function carries(status: number, path: string, init = {}): Promise<void> {
  const response = await get(path, init);
  expect([response.status, security(response)]).toEqual([status, SECURITY]);
  expect(response.headers.get('server') ?? '').not.toMatch(/\d/);
}

describe('security headers', () => {
  it.each([
    ['the home page', 200, '/', {}],
    ['a page', 200, '/about', {}],
    ['a hashed file', 200, asset, {}],
    ['a photo', 200, photo, {}],
    ['an unknown address', 404, '/no-such-page', {}],
    ['a redirect', 301, '/about/', {}],
    ['a HEAD request for a page', 200, '/about', { method: 'HEAD' }],
    ['a HEAD request for an unknown address', 404, '/no-such-page', { method: 'HEAD' }],
    ['part of a photo', 206, photo, { headers: { Range: 'bytes=0-99' } }],
    ['a method the site does not take', 405, '/about', { method: 'POST' }],
  ] as const)('%s carries each of the four once, and no version of its server', (_kind, status, path, init) => carries(status, path, init));
  // A release has the summary, and a proxy answers an address it cannot read by itself, so a
  // site that somebody else runs is not asked for these two.
  it.skipIf(CONTAINER === undefined).each([
    ['the summary that is not there', 204, '/quality/summary.json'],
    ['an address that cannot be read, refused before any location is chosen', 400, '/%zz'],
  ] as const)('%s carries them too', (_kind, status, path) => carries(status, path));
  it.each([['a page', '/about'], ['a photo', photo]])('%s that has not changed carries them too', async (_kind, path) => {
    const etag = (await get(path)).headers.get('etag') ?? '';
    await carries(304, path, { headers: { 'If-None-Match': etag } });
  });
});
```
`tests/container/caching.test.ts`:
```ts
const caching = async (path: string, init = {}): Promise<[number, string | null]> => {
  const response = await get(path, init);
  return [response.status, response.headers.get('cache-control')];
};
const photo = firstAddress('photo', isPhoto);
const asset = firstAddress('hashed file', isHashed);

describe('caching', () => {
  // One request a file: the timeout is for a site with thousands of photos.
  it('every file of the build is kept for a year if its name has a hash or it is a photo, and checked every time if not', { timeout: 120_000 }, async () => {
    const addresses = builtFiles().map(addressOf);
    const kept = addresses.filter((address) => isHashed(address) || isPhoto(address));
    // A build with no hashed file, no photo or nothing else would pass on nothing.
    expect([addresses.some(isHashed), addresses.some(isPhoto), addresses.length > kept.length]).toEqual([true, true, true]);
    const wrong: string[] = [];
    for (const address of addresses) {
      const [status, cacheControl] = await caching(address);
      if (status !== 200 || cacheControl !== (kept.includes(address) ? YEAR : NO_CACHE)) wrong.push(`${address}: ${status} ${cacheControl}`);
    }
    expect(wrong).toEqual([]);
  });
  it.each([
    ['an album page, which lives beside its photos', 200, photo.replace(/\/[^/]+$/, '')],
    ['an unknown address', 404, '/no-such-page'],
    ['a redirect', 301, '/about/'],
    ['a hashed file that is not there', 404, '/_astro/gone.0a1b2c3d.css'],
    ['a photo that is not there', 404, photo.replace(/[^/]+$/, '0000000000-480.avif')],
  ])('%s is checked every time', async (_kind, status, path) => {
    expect(await caching(path)).toEqual([status, NO_CACHE]);
  });
  // A release has the file, so a site that somebody else runs is not asked for this.
  it.skipIf(CONTAINER === undefined)('the summary that is not there is checked every time', async () => {
    expect(await caching('/quality/summary.json')).toEqual([204, NO_CACHE]);
  });
  it('a photo keeps its year when it is asked for in part, or again, and a hashed file when only its headers are asked for', async () => {
    const etag = (await get(photo)).headers.get('etag') ?? '';
    expect(await caching(photo, { headers: { Range: 'bytes=0-99' } })).toEqual([206, YEAR]);
    expect(await caching(photo, { headers: { 'If-None-Match': etag } })).toEqual([304, YEAR]);
    expect(await caching(asset, { method: 'HEAD' })).toEqual([200, YEAR]);
  });
  it('an error about a hashed file is never kept for a year', async () => {
    const [status, cacheControl] = await caching(asset, { method: 'POST' });
    expect([status, cacheControl === YEAR]).toEqual([405, false]);
  });
});
```
`tests/container/compression.test.ts`:
```ts
const hashed = (extension: string): string => firstAddress(`hashed ${extension} file`, (address) => isHashed(address) && address.endsWith(extension));
const encoding = async (path: string, headers: Record<string, string>): Promise<[number, string | null]> => {
  const response = await get(path, { headers });
  return [response.status, response.headers.get('content-encoding')];
};

describe('compression', () => {
  it.each([
    ['a page', '/about'],
    ['a stylesheet', hashed('.css')],
    ['a script', hashed('.js')],
    ['the icon, an SVG', '/favicon.svg'],
    ['the sitemap', '/sitemap-0.xml'],
    ['robots.txt', '/robots.txt'],
    ['the page for an unknown address', '/no-such-page'],
  ])('%s is gzipped for a client that takes gzip, and says that the answer depends on it', async (_kind, path) => {
    const response = await get(path, { headers: { 'Accept-Encoding': 'gzip' } });
    expect([response.headers.get('content-encoding'), response.headers.get('vary')]).toEqual(['gzip', 'Accept-Encoding']);
  });
  it('nothing is compressed for a client that does not ask', async () => {
    expect(await encoding('/about', { 'Accept-Encoding': 'identity' })).toEqual([200, null]);
    expect(await encoding(hashed('.css'), { 'Accept-Encoding': 'identity' })).toEqual([200, null]);
  });
  it.each([
    ['an AVIF photo', firstAddress('AVIF photo', (address) => isPhoto(address) && address.endsWith('.avif'))],
    ['a WebP photo', firstAddress('WebP photo', (address) => isPhoto(address) && address.endsWith('.webp'))],
    ['a PNG', '/og-default.png'],
  ])('%s is never compressed again, even for a client that takes gzip', async (_kind, path) => {
    expect(await encoding(path, { 'Accept-Encoding': 'gzip' })).toEqual([200, null]);
  });
  // How a proxy may ask. nginx's defaults compress for neither.
  it('a proxy that names itself in Via gets gzip too', async () => {
    expect(await encoding('/about', { 'Accept-Encoding': 'gzip', Via: '1.1 a-proxy' })).toEqual([200, 'gzip']);
  });
  it.skipIf(CONTAINER === undefined)('a proxy that asks in HTTP/1.0 gets gzip too', async () => {
    const head = await ask('GET /about HTTP/1.0', 'Host: site', 'Accept-Encoding: gzip');
    expect([/^HTTP\/1\.1 200 /.test(head), /^Content-Encoding: gzip$/m.test(head)]).toEqual([true, true]);
  });
});
```
- [ ] **Step 4: Run them to see them fail.** Run: `npm run test:prod`, on the image of Task 4. Expected: FAIL. Every test of the three new files fails, except these, which nginx's defaults satisfy already: `nothing is compressed for a client that does not ask`, the rows of `is never compressed again, even for a client that takes gzip`, and `an error about a hashed file is never kept for a year`.
- [ ] **Step 5: Write the snippet and the configuration.** `docker/nginx/snippets/security-headers.conf` is in a folder of its own, so that nginx's own `include /etc/nginx/conf.d/*.conf` does not load it once more at the `http` level:
```nginx
# The four security headers (spec §10.2). Included in every location: an add_header inside a
# location drops every add_header inherited from the server, so one that is only set there is lost.
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://img.shields.io https://github.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
```
`docker/nginx/default.conf` becomes:
```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;

    server_tokens off;
    # The container sits behind two proxies and does not know its public address.
    absolute_redirect off;

    gzip on;
    gzip_vary on;
    # A proxy asks in HTTP/1.0 unless it is told otherwise, and names itself in `Via`. nginx's
    # defaults compress for neither, which would leave every answer uncompressed behind one.
    gzip_http_version 1.0;
    gzip_proxied any;
    # text/html is always compressed. Photos and pictures are compressed already.
    gzip_types text/css application/javascript application/json image/svg+xml text/plain text/xml;

    error_page 404 /404.html;

    # For an answer nginx makes before it has chosen a location, such as a 400.
    include /etc/nginx/conf.d/snippets/security-headers.conf;
    add_header Cache-Control "no-cache" always;

    location / {
        include /etc/nginx/conf.d/snippets/security-headers.conf;
        add_header Cache-Control "no-cache" always;
        try_files $uri $uri/index.html $uri.html =404;
    }

    # A page asked for with a slash on the end moves to its address without one. Only a page does:
    # a rule that answered anything ending in a slash would send `/%5Cexample.com/` to another site.
    location ~ ^(?<page>.+)/$ {
        include /etc/nginx/conf.d/snippets/security-headers.conf;
        add_header Cache-Control "no-cache" always;
        if (-f $document_root$page/index.html) {
            rewrite ^(.+)/$ $1 permanent;
        }
        return 404;
    }

    # Names with a hash in them. No `always`: a year is for the file, never for an error about it.
    location /_astro/ {
        include /etc/nginx/conf.d/snippets/security-headers.conf;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # Photo files, by extension: an album's page lives in the same folder and is not kept.
    location ~* ^/photos/.+\.(avif|webp)$ {
        include /etc/nginx/conf.d/snippets/security-headers.conf;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # The candidate has no summary, and the page that asks for it reads a 204 as "no results".
    location = /quality/summary.json {
        include /etc/nginx/conf.d/snippets/security-headers.conf;
        add_header Cache-Control "no-cache" always;
        try_files $uri =204;
    }
}
```
- [ ] **Step 6: Run them to see them pass.** Run the command of Step 2. Expected: PASS. Then image, test. Expected: PASS.
- [ ] **Step 7: Prove that a `location` without the snippet is caught twice (Review Focus 2).** Take the `include` line out of `location = /quality/summary.json`. Run the command of Step 2. Expected: FAIL, with `expected [ '= /quality/summary.json', +0, 1, 1 ] to deeply equal [ '= /quality/summary.json', 1, 1, 1 ]`. Image, test. Expected: FAIL in one check and no other, `the summary that is not there carries them too`: its 204 has a `Cache-Control` and none of the four. Put the line back. Run the command of Step 2, then image, test. Expected: PASS for both.
- [ ] **Step 8: Run every gate.** `npm run lint`, `npm run test:unit`, `npm run test:prod`. Expected: the table under "What passing looks like".
- [ ] **Step 9: Commit:** `feat: send the security headers on every answer, and set the container's caching and gzip`

### Task 6: The deploy notes and the documents

Spec §10.4, and the documents that say what Tasks 1 to 5 built. No code and no test changes.

**Docker:** only the harness starts a container here, when the gates run. It names it with the prefix `hotdog-studio-candidate-` and removes it by id. The task prunes nothing, deploys nothing, and touches no other container, image, network or volume on the machine.

**Files:**
- Create: `deploy/README.md`
- Modify: `README.md`, `docs/superpowers/notes/2026-12-24-roadmap.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`

**Interfaces:** none. It describes what Tasks 1 to 5 built, and nothing uses what it writes.

Read `README.md` and both notes as they are before changing them: they were edited after this plan was written, and may be again. Each change below names its place by a heading or by a quoted phrase, never by a line. If a phrase is no longer there, find the sentence that now says the same thing, and say in your report what you changed in its place. Where a step writes `<date>`, write the day you do the work, in the form the notes use (2026-12-25).

- [ ] **Step 1: Write `deploy/README.md`.** Its wording is yours (§10). These are the things it says, in this order. Link the roadmap and the follow-ups note by their paths from `deploy/` (`../docs/superpowers/notes/…`).
  - **What the folder is.** `docker-compose.yml` is spec §10.3, and `tests/unit/deploy-compose.test.ts` holds it to that text key for key. It publishes no port: the proxy reaches the container by its name, `hotdog-studio`, on port 8080 of the Docker network they share. `npm run test:prod` starts the candidate with the confinement it reads from this file, so a change here changes what is tested, and a key the harness does not know stops it until it is taught.
  - **Before the first deploy.** Read the roadmap's section "Step 4: what the first deploy needs from Thomas" as it stands, and carry its list over item for item, with a link to it. Then the warning of the follow-ups bullet that begins "`/quality` describes all ten gates": until the gates of roadmap step 6 are built, a deployed `/quality` describes checks that do not run yet.
  - **Which image.** `IMAGE_TAG` names a tag of `hotdog-studio` that the Docker engine which runs the compose file already has: nothing in this repository pushes or pulls one. The file's default, `latest`, exists only once roadmap step 6 has built the release image. Until then the image is a candidate, `IMAGE_TAG=<n>-candidate`, made by `npm run build` and `npm run image:candidate` and passed by `npm run test:prod`, all three on one checkout with one `BUILD_NUMBER` and `GIT_COMMIT`. An image built from `PHOTOS_DIR=fixtures/photos` holds made-up photos and is never one to deploy.
  - **Deploying.** `IMAGE_TAG=<tag> docker compose -f deploy/docker-compose.yml up -d`. `PROXY_NETWORK` is the Docker network that the proxy's own container is on: `docker network ls` lists the networks, and the default is `npm_default`. Both variables can live in `deploy/.env`, which Compose reads because it lies beside the compose file, and which git ignores. Compose names the project after the folder, `deploy`: where another project on the machine lives in a folder of that name, add `-p hotdog-studio` to every command, so that the two are not taken for one.
  - **Nginx Proxy Manager** (spec §10.4). A proxy host for `hotdog.studio` that forwards to `http://hotdog-studio:8080`. `www.hotdog.studio` redirects to the apex. A Let's Encrypt certificate through the Cloudflare DNS challenge, or a Cloudflare Origin certificate. Leave its asset cache off, and add no header there: the container says how long each file is kept and sends the four security headers itself, on every answer.
  - **Cloudflare** (spec §10.4). SSL mode Full (strict), and HSTS on: it is set there and not in the container, because TLS ends before the container. No purge on a deploy: a file with a hash in its name never changes under that name, and everything else is `no-cache`, which Cloudflare does not keep. A re-encoded photo keeps its address (§5), so the edge and a visitor may hold the older encoding for up to a year; purge `/photos/` where that matters. Two settings to change from their defaults, taken from Cloudflare's documentation and not tried: Email Address Obfuscation off, because it rewrites the e-mail addresses in a page and adds a script of Cloudflare's own to it, on a site whose pages are tested to ship none; and Browser Cache TTL set to "Respect Existing Headers", because its default of four hours replaces a shorter time that the origin gives.
  - **After a deploy.** `docker ps --filter name=hotdog-studio` shows the container as `(healthy)`. `curl -sI https://hotdog.studio/` shows a 200 with the four headers, and `curl -sI https://hotdog.studio/about/` a 301 whose `location` is `/about`. `TARGET_URL=https://hotdog.studio npm run test:prod`, from a checkout whose `dist/` is the build that was deployed, runs the routing, header, caching and compression checks through both proxies. It skips what needs the container itself, and stops at once if the home page it is served is not the one in `dist/`. It has never been run through a proxy: a check that fails there may be the proxy's doing, and names where to look.
  - **Rolling back.** `IMAGE_TAG=<previous> docker compose -f deploy/docker-compose.yml up -d`. Keep the last five release images. Remove an older one by its tag, `docker image rm hotdog-studio:<n>`, and never with a prune, which takes other projects' images too.
  - **Logs.** `docker logs hotdog-studio`. The health check asks for the home page every thirty seconds, and each time adds a line. The compose file sets no limit, so the engine's own log settings decide how much is kept.
  - **How the container is confined.** A read-only root; `/tmp` in memory, where nginx keeps its PID file and its temporary files, and without which it exits at once; every capability dropped; no new privileges; user 101; port 8080.
- [ ] **Step 2: Bring the README into line.** Do not count tests anywhere in it.
  - **Prerequisites**, a new bullet: `npm run image:candidate` and `npm run test:prod` need Docker with BuildKit, which is Docker Desktop on Windows and Docker Engine 25 or newer on Linux (the image's health check uses an option that came with it). They have only been run on Windows so far.
  - **Scripts**, two rows after `npm run e2e:open`. `npm run image:candidate`: builds the candidate image from `dist/` and `docker/nginx/`, as `hotdog-studio:<BUILD_NUMBER>-candidate`, or `hotdog-studio:local-candidate` without a build number; run `npm run build` first; it needs Docker. `npm run test:prod`: starts the candidate as `deploy/docker-compose.yml` confines the site, on `127.0.0.1:8088`, runs the container checks against it and removes it; it writes `reports/junit/container.xml`; link the new section.
  - **CI order**: the sentence that begins "They are steps 1 to 6 of the CI contract" and the one after it, which begins "The contract's later steps", become: these are steps 1 to 8 of the CI contract in section 9 of the design spec; of step 8 only the container checks are built, and the accessibility, smoke, links, privacy and Lighthouse gates join it with the contract's later steps (the quality summary, the release image and its test), which are not built yet. The list gains 7, `npm run image:candidate` builds the candidate image from `dist/`, and 8, `npm run test:prod` starts that image and checks it. After the sentence "Step 5 serves what step 4 built, so keep that order.", add that step 8 tests the image which step 7 made from step 6's `dist/`, so those three keep their order and share one `BUILD_NUMBER` and `GIT_COMMIT`.
  - **Search engines and link previews**: the sentence "A case study's `cover` must be a PNG or a JPEG, because the picture for link previews is made from it and an SVG stops the build." becomes "A case study's `cover` must not be an SVG: the picture for link previews is made from it, and an SVG stops the build." The code refuses no other format, so the README must not say that it does.
  - **Photos**: the bullet **Drafts** gains that a run which includes drafts leaves `src/generated/photos.json.dev` beside the manifest, and that a build refuses a manifest which has it, so `astro build` on its own after `npm run dev` stops and says to run `npm run build`. A new bullet **Names**, after **Formats**: a `cover` and a key of `photos` match a file whatever the letter case and however an accented letter is stored (a Mac may store `é` as two characters), and two files that differ only in those ways are reported as a problem. The bullet **Cache** gains that, with every derivative cached, a build opens each original once, to recognise it.
  - A new section, **The container**, at the end of the file, after "End-to-end tests" and its sub-sections:
    - what the image is: the pinned unprivileged nginx image with `dist/` and `docker/nginx/` in it and nothing else, because `.dockerignore` lets only those two folders into a build;
    - how to run the checks: `npm run build` with `PHOTOS_DIR` set, `npm run image:candidate`, `npm run test:prod`, all with one `BUILD_NUMBER` and `GIT_COMMIT` or with neither; and again from `npm run image:candidate` after any change to `dist/` or `docker/`, because the checks compare the container's files with the checkout and fail on an image of another build;
    - what is checked, a line each: the container itself (not root, no capability, healthy, a read-only root, the files of this build and no other); routing (a page with and without a slash on the end, the 404 page, the summary's 204, addresses that would lead off the site); the four security headers on every kind of answer; caching (a year for hashed names and photo files, `no-cache` for everything else, never a year for an error); and gzip for text and never for a photo. They are Vitest files in `tests/container/` with a config of their own, `vitest.container.config.ts`, and are no part of `npm run test:unit`;
    - `TARGET_URL=<address>` tests a site that somebody else runs and starts nothing: the checks that need the container are reported as skipped, and the site must be serving the build in `dist/`. `CANDIDATE_NETWORK=<network>` is for a CI agent that is itself a container: the candidate joins that Docker network, publishes nothing, and is asked for by its name on port 8080. The network must be one made with `docker network create`, and the two variables cannot be set together;
    - the candidate's name begins `hotdog-studio-candidate-`, and the harness removes it by id whatever happens to the checks. A run that is killed outright can leave it: `docker ps -a --filter name=hotdog-studio-candidate-` finds it, and `docker rm --force <id>` removes it;
    - a new gate is a stage added to `scripts/prod/stages.ts`. It is handed the site's address and the container's id, and runs against the same candidate;
    - known limits: all of this has run on Windows with Docker Desktop only; `CANDIDATE_NETWORK` has never been run from inside a container; a real Ctrl-C has not been tried;
    - deploying is in `deploy/README.md`: link it.
- [ ] **Step 3: Bring the roadmap into line.** In `docs/superpowers/notes/2026-12-24-roadmap.md`, in the table under "The order now", the "State" cell of row 4, which says "Needs Thomas's inputs (below)", becomes: `Built <date>, as Part B of the [finishing design](../specs/2026-12-25-finishing-design.md): the image, the nginx configuration, the compose file, the deploy notes and the container checks. Nothing is deployed, so the 503 stands. The deploy is Thomas's to make, and still needs the inputs listed below. [The deploy notes](../../../deploy/README.md) say how.` Change nothing else in the table.
- [ ] **Step 4: Bring the follow-ups note into line.** In `docs/superpowers/notes/2026-10-17-m1-followups.md`, each bullet named here gains its note at its end, where the file's other closed items have theirs:
  - under "Noticed while preparing the check-in", the bullet that begins "`astro preview` returns 404 for slashed URLs": `**Closed <date>.**` nginx moves a page's slashed address to the slashless one, and `tests/container/routing.test.ts` covers it;
  - under "M2 carry-forward notes for M3–M5", the bullet "**Re-encoded photos keep their URLs (M5).**": `**Closed <date>.**` The finishing design (§5) keeps the address, and the deploy notes say what to purge. The bullet "**URL layout versus the caching rule (M5, final review).**": `**Closed <date>.**` Photo files are matched by their extension, and `tests/container/caching.test.ts` holds an album's page to `no-cache`. The bullets about `PHOTOS_DIR` and Lighthouse stay open;
  - under "M4 / M5 (gates, container)", the bullet "**Playwright config:**" gains a second sub-bullet in the form of its first: `**Restated <date>** ([finishing design](../specs/2026-12-25-finishing-design.md), §5).` The container checks did not go into the pass table. They are Vitest files with a config of their own, started by `npm run test:prod`, and the gates of roadmap step 6 join its list of stages (`scripts/prod/stages.ts`);
  - under "Deferred from the M2 reviews", the bullet "**Warm builds (before M6).**": `**Closed <date>** for the second read:` `writeDerivatives` asks for an original's bytes only when the cache lacks a derivative (`tests/unit/photo-pipeline-warm.test.ts`). Each original is still read and decoded once, and keeping `describeImage` and the EXIF by id is still open. The bullet "**Unicode filenames (before M6).**": `**Closed <date>**` (`nameKey` in `scripts/photos/scan.ts`). The bullet "**Drafts, defence in depth (M5).**": `**Closed <date>.**` The marker is `src/generated/photos.json.dev`;
  - under "About page and side projects (2026-12-25)", the bullet "**Two sections of the original spec still name `/work`**": its half about §8.8 is `**closed <date>**`, because the routing checks use `/about` and the first product page. Its half about §8.7 stays open;
  - under "Remaining pages (2026-12-25)": after the sentence "The container has to answer an unknown address with `404.html` and status 404, as `astro preview` does.", `**Closed <date>.**` The bullet that begins "The browser tests stub the 204": `**Closed <date>.**` The candidate gives a real one, and `tests/container/routing.test.ts` asks for it. In the bullet that begins "**A case study whose `cover` is an SVG stops the build,**", the words "the README says what a cover must be" become "the README says that a cover must not be an SVG", so that the note and the README still agree. The bullet about `/quality` and its ten gates stays open, and the deploy notes repeat it.

  At the end of the file, add a section headed `## The container (<date>)` with these bullets, keeping each path and name in backticks as the rest of the note does:
  - Only a page's slashed address moves to the slashless one, where spec §10.2 says every address. A rule that moved every address ending in a slash sent `/%5Cexample.com/` to another site, and let a `%0D` into the `Location` header.
  - `/404`, `/404.html` and a page's own `index.html` answer 200, as they do under `astro preview`, because `try_files` is the spec's.
  - A 416, the answer to a range that starts past the end of a file, carries each of the four security headers twice, and one about a photo or a hashed file keeps its year (nginx 1.30.6). Nothing asks for one.
  - nginx compresses for a request in HTTP/1.0 and for one that carries `Via` (`gzip_http_version 1.0`, `gzip_proxied any`), because a proxy may ask that way. How Nginx Proxy Manager asks was not looked at.
  - The image and the harness have run on Windows with Docker Desktop only. `CANDIDATE_NETWORK` is covered by unit tests and was never run from inside a container. A real Ctrl-C was not tried: the harness listens for `SIGINT` and `SIGTERM`, and a run that is killed outright leaves a container whose name begins `hotdog-studio-candidate-`.
  - `TARGET_URL` was run against the candidate on another local port, and never through a proxy. It skips the runtime checks, the requests written out by hand, the 400 and the checks of the summary's 204, and it refuses a site whose home page is not the one in `dist/`.
  - For the gates of roadmap step 6: a gate is a `Stage` in `scripts/prod/stages.ts`. It is handed `CANDIDATE_URL` and `CANDIDATE_CONTAINER`, names the reports it writes so that a run clears them first, and stops what it started when the signal it is given aborts. The checks of the 204 hold while `dist/` has no `quality/summary.json`, which the release image adds outside `dist/` (spec §10.1).
  - The base image's tag is built again upstream from time to time. The Dockerfile's comment has the digest that was tested, and `tests/unit/image-files.test.ts` refuses a tag that is not a full version. Three of the base image's labels stay on the image: `maintainer`, `org.opencontainers.image.created` and `org.opencontainers.image.licenses`.
  - The two Cloudflare settings in the deploy notes, and the advice to leave Nginx Proxy Manager's asset cache off, come from documentation and were not tried.
  - An image made with `PHOTOS_DIR=fixtures/photos`, as every image of this work was, holds made-up photos and whatever untracked pages the working tree had. It is not one to deploy or to push.
- [ ] **Step 5: Run every gate.** `npx prettier --write README.md deploy/README.md` first: `docs/` is outside Prettier's reach. Then `npm run lint`, `npm run test:unit`, `npm run test:prod`. If `dist/` or the image is no longer the one of Task 5's last run, do "build, image" first. Expected: the table under "What passing looks like".
- [ ] **Step 6: Commit:** `docs: add the deploy notes, and describe the container and its checks`

## After the last task

These are for the person running the plan, not for a task's implementer.

1. The whole-branch review, its one fix pass and a scoped re-review.
2. Every gate once more on the final tree: `npm run lint`, `npm run test:unit`, `npm run build:fixtures` and `npm run test:e2e`, then build, image, test, then `npm run build:fixtures` again so that the fixture build is the last one.
3. What the work leaves on the machine: no container (`docker ps -a --filter name=hotdog-studio-candidate-` lists none), the image `hotdog-studio:local-candidate`, and the pinned base image, which the next build uses. The candidate holds made-up photos and is not one to deploy; `docker image rm hotdog-studio:local-candidate` removes it.
4. Part C of the finishing design is amended, before its plan is written, with what the last section of the follow-ups note records.
5. Nothing is pushed and nothing is deployed. Both are the owner's.
