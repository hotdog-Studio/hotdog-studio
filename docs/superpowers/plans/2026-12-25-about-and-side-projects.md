# About Page and Side Projects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Work section of hotdog.studio with a Side projects section that follows Products, and build the About page that holds the bio, the work history, the skills, the CV link and the contact links.

**Architecture:** The `work` collection becomes `caseStudies` and loses its `featured` keys and its six fixed sections; `otherProjects` becomes `sideProjects`. One pure function turns the published case studies and the YAML list into a single list of links, which the home page shows as a strip and `/side-projects` shows as its page. The `about` collection's front matter gains a strict work history and skill groups, which three small components draw on a new `/about` page. The Cypress suite keeps its three layers: its `work` modules become `side-projects`, and `about` arrives.

**Tech Stack:** Astro 7.4 (content collections), TypeScript 6, Zod 4 through `astro/zod`, Vitest 5 with the Astro Container API and linkedom, Cypress 16, ESLint 10, Prettier 3. No new dependency.

**Spec:** [docs/superpowers/specs/2026-12-25-about-and-side-projects-design.md](../specs/2026-12-25-about-and-side-projects-design.md). The [product-pages design](../specs/2026-12-24-product-pages-design.md) and the [original site spec](../specs/2026-10-14-hotdog-studio-portfolio-design.md) govern everything the design does not mention.

## Global Constraints

These bind every task. A section sign (§) refers to the design.

**What the site allows (§4.6)**

- No client-side JavaScript on any page this plan adds or changes.
- No `style` attribute and no `<style>` element in served HTML.
- `lang="en-GB"`. British English in every page, comment, commit message and document.
- One `h1` on a page.
- A 16px gutter and no sideways scroll at 320px.
- Link targets at least 24px tall, read as WCAG 2.5.8 reads it, and at least 44px for a button.
- Mustard (`--color-accent`) only for links, focus rings and badges. System fonts. Values come from `src/styles/tokens.css`.

**Addresses, navigation and fixed words (§4)**

- The header reads **Products, Side projects, Photos, About**, in that order.
- `/side-projects` is the list. A case study's page is `/side-projects/<slug>`, where `<slug>` is its Markdown file's name without `.md`. `/about` is the About page. Nothing is served at `/work` or under it, and there are no redirects.
- "Side projects" is the current header item on `/side-projects` and on every case study. "About" is current on `/about`.
- Home page, in order: the banner and the hero; "Built and shipped"; "Side projects"; "Latest photos". The hero's main button reads `See what I've built`, with a straight apostrophe, and leads to `/products`.
- `/side-projects`: title and `h1` `Side projects`; under the heading the sentence `Smaller things I have built for myself. Each links to its code, or to a write-up on this site.`
- `/about`: title and `h1` `About`; section headings `Work history`, `Skills` and `CV and contact`, in that order; the button `Download CV`; the links `Email`, `GitHub`, `LinkedIn`, in that order.

**The content model (§5)**

- Case studies live in `<content>/case-studies/*.md`, collection `caseStudies`. Front matter keys: `title`, `summary` (at most 160 characters), `source`, `repo`, `privateNote`, `liveUrl`, `stack`, `role`, `period`, `order`, `badges`, `cover`, `draft`. Strict: `featured` and `featuredOrder` are unknown keys now. The body has no required sections.
- The list lives in `<content>/side-projects.yaml`, collection `sideProjects`. Each entry is `{ name, description, repo }`.
- `<content>/about.md` front matter, strict: `headshot` (optional), `history` (a list of roles; absent means empty), `skills` (a list of groups; absent means empty). A role, strict: `employer`, `title`, `period` (required, non-empty strings), `summary` (optional, non-empty), `points` (optional list of non-empty strings). A group, strict: `group` (required, non-empty), `items` (required, at least one non-empty string).
- A published case study may not contain `<!-- prompt:` or `TODO(thomas)`. A folder with no Markdown file fails the content check.
- The side-project list is the published case studies by `order` (lowest first, those with none last, ties by title), then the YAML entries in file order.

**What is never committed (§6.5, and the product-pages design §12.9)**

- No task creates, stages or commits `src/content/products/reel-raffle.md` or anything under `src/content/products/reel-raffle/`. They are in the working tree, untracked. Leave them alone.
- No task opens, copies or stages anything under `.superpowers/research/`.
- `src/content/case-studies/cypress-framework.md` is committed only as the stub Task 1 gives. No task writes its body. The write-up is laid over the stub after the last review, by the person running this plan, and stays uncommitted.

**How to work**

- Run every command from the repository root, in Git Bash. If a tool prints the root with a lower-case drive letter, `cd` to it spelt with an upper-case one first: Vitest fails on a lower-case drive letter.
- Test first. Write the failing test, run it, and see it fail for the reason the step gives before writing the code.
- Commit by naming the files: `git add <path> <path>`. Never `git add -A`, `git add .`, `git add src`, `git add src/content` or `git commit -a`. Never push. Before each commit, `git status --short` must still show the two Reel Raffle paths as `??`. Commit messages use the repository's Conventional Commit prefixes (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`).
- Format only the files you changed: `npx prettier --write <path> <path>`. Do not run `npm run format`.
- Install nothing. If `node_modules` is missing something, stop and report it.
- Do not edit anything under `docs/superpowers/specs/`.
- Never leave a server running. `npm run test:e2e` starts and stops its own preview server on port 4321 and refuses to start if anything answers there.
- `.astro/` is generated and ignored by git, and `astro build` and `astro check` keep their content store in `node_modules/.astro-real/` and `node_modules/.astro-fixtures/`. If a build or a check complains about a collection that no longer exists, delete those three folders and run it again. They are caches, and nothing else under `node_modules` may be touched.
- The Cypress suite keeps three layers, and lint enforces them: pages (`cypress/pages/`) only query and read, actions (`cypress/actions/`) only act, specs (`cypress/e2e/`) only assert. A spec never uses `cy` or `Cypress`, never calls `.invoke()` and never picks by position. Import each module as a namespace whose name ends in `Page` or `Actions`. A page function that names one thing ends in a strict query (`oneByRole`, `oneByText`, `getOne`, `findOne`); one that yields many has a plural name. Do not name a page function after a Cypress command that acts, or an action after one that queries.

**What passing looks like**

| Command | Passing |
| --- | --- |
| `npm run lint` | Exit code 0. From Task 1 on, its last two lines read `check-case-studies: 6 files, 4 published, OK` and `check-products: 7 files, 5 published, OK`. |
| `npm run test:unit` | Every test passes. |
| `npm run build:fixtures` | Exit code 0. 12 pages after Tasks 1 and 2, 13 from Task 3. |
| `npm run test:e2e` | Four passes, 0 failed. Pending tests: 0 in `chrome`, 1 in `firefox`, 0 in `chrome-phone`, 5 in `webkit`. Build the fixtures first: the suite serves `dist-fixtures/`. |

The number of browser tests in each pass is 98 before this plan, 95 after Task 1, 101 after Task 2 and 112 after Task 3. The pending counts never change.

## Review Focus

What the design implies and a person is most likely to trip over, most likely first. Each has a test in the task named.

1. **A role with only its three required keys, and an `about.md` with no `history` or `skills` at all.** That is the real file's state until Task 4, and anyone's first edit. No empty paragraph, list, heading or section may appear. Task 3 asserts each absence in a unit test beside a control that finds the element when the key is present, and builds the real page with the bare file.
2. **A two-word header item and a long unbroken word on a phone.** "Side projects" must move to the next line whole and never push the page sideways, and a long skill must wrap. Task 2 adds a test that every header item is one line tall at 320px and puts the new addresses in the 320px list. Task 3 gives the fixture a 79-character unbroken skill and adds `/about` to that list.
3. **Every case study a draft.** That is the real site's state until Thomas publishes the write-up. The list must show only the projects, link to no page that was not built, and the build must succeed with no case-study page. Task 2 tests the list with no studies, the fixture draft covers the browser side, and Task 4's real build is exactly this state.
4. **`featured:` left in a study from before.** The build must fail and name the key, even in a draft. Task 1 adds the schema test, and the fixture draft loses the key because of it.
5. **A real page that carries a `style` attribute or a script,** for example from a Markdown table with aligned columns in the bio. The browser tests see only the fixture build. Task 4 checks the built real pages by hand, and its note in the follow-ups file says the gap is still open.

## File map

| File | Responsibility |
| --- | --- |
| `src/lib/drafts.ts` | `isVisible`: whether a draft shows in this build. Used by products and case studies. |
| `src/lib/case-studies.ts` | Pure helpers for case studies: order, source label, address. Was `src/lib/work.ts`. |
| `src/lib/case-study-entries.ts` | Reads the `caseStudies` collection. Was `src/lib/case-studies.ts`. |
| `src/lib/side-projects.ts` | Pure: builds the one list from the studies and the YAML entries. |
| `src/lib/side-project-entries.ts` | Reads both collections and returns the list. |
| `src/components/LinkList.astro` | The list of name, link and description. Was the inside of `LinkStrip.astro`. |
| `src/components/LinkStrip.astro` | A headed section round a `LinkList`. |
| `src/components/WorkHistory.astro`, `SkillGroups.astro`, `ContactSection.astro` | The three sections of the About page. |
| `src/pages/side-projects/index.astro`, `src/pages/side-projects/[slug].astro`, `src/pages/about.astro` | The new pages. |
| `scripts/content/case-study-rules.ts` | The two scaffold rules for a published case study. |
| `cypress/pages/side-projects.ts`, `cypress/actions/side-projects.ts`, `cypress/e2e/side-projects.cy.ts` | Were the `work` modules. |
| `cypress/pages/about.ts`, `cypress/actions/about.ts`, `cypress/e2e/about.cy.ts` | The About page's browser tests. |

---

### Task 1: Case studies lose `featured` and their fixed sections, and the content takes its new names

After this task the content model is the design's §5.1, §5.2 and §5.4. `/work` still serves, re-pointed at the renamed collections, so that the site builds and the browser tests pass. Task 2 replaces it. The few lines this task changes in `src/pages/work/` and in `work.cy.ts` are thrown away then, on purpose.

**Files:**

- Move: `src/lib/case-studies.ts` → `src/lib/case-study-entries.ts`, then `src/lib/work.ts` → `src/lib/case-studies.ts`, then `tests/unit/work.test.ts` → `tests/unit/case-studies.test.ts`
- Move: `fixtures/content/work/` → `fixtures/content/case-studies/`, and inside it `reel-raffle.md` → `fixture-live.md`; `fixtures/content/other-projects.yaml` → `fixtures/content/side-projects.yaml`
- Move: `src/content/work/cypress-framework.md` → `src/content/case-studies/cypress-framework.md`; `src/content/other-projects.yaml` → `src/content/side-projects.yaml`
- Delete: `src/content/work/cpp-googletest-protobuf.md`, `csharp-bdd-cli.md`, `import-photos.md`, `reel-raffle.md`, `spring-bdd.md`, `tdd-coaching.md`
- Create: `src/lib/drafts.ts`, `tests/unit/drafts.test.ts`
- Modify: `src/lib/product-entries.ts`, `src/lib/content-schemas.ts`, `src/lib/yaml-list.ts`, `src/content.config.ts`, `scripts/content/markdown-file.ts`, `scripts/content/case-study-rules.ts`, `scripts/content/check-case-studies.ts`, `package.json`, `src/pages/index.astro`, `src/pages/work/index.astro`, `src/pages/work/[slug].astro`, `src/components/CaseStudyCard.astro`, `src/components/CaseStudyHeader.astro`
- Test: `tests/unit/case-studies.test.ts`, `tests/unit/drafts.test.ts`, `tests/unit/content-schemas.test.ts`, `tests/unit/yaml-list.test.ts`, `tests/unit/case-study-rules.test.ts`, `tests/unit/product-rules.test.ts`, `cypress/pages/home.ts`, `cypress/actions/home.ts`, `cypress/e2e/home.cy.ts`, `cypress/e2e/work.cy.ts`, `cypress/e2e/case-study.cy.ts`

**Interfaces:**

- Consumes: nothing from this plan.
- Produces:

```ts
// src/lib/drafts.ts
export function isVisible(draft: boolean, isDev: boolean): boolean;

// src/lib/case-studies.ts — pure, no astro:content import
export type StudyLike = { id: string; data: { title: string; order?: number | undefined } };
/** By `order`, lowest first; the studies with none after them; ties and the unnumbered by title (en-GB). */
export function sortCaseStudies<T extends StudyLike>(studies: readonly T[]): T[];
export function sourceLabel(source: Source): 'Public' | 'Public edition' | 'Private';
export function caseStudyHref(id: string): string; // `/work/${id}` until Task 2

// src/lib/case-study-entries.ts
export function getVisibleCaseStudies(): Promise<CollectionEntry<'caseStudies'>[]>; // unsorted

// src/lib/content-schemas.ts
export function caseStudySchema<C extends z.ZodType>(cover: C); // no featured, no featuredOrder
export const sideProjectSchema; // was otherProjectSchema, same shape
export type SideProject; // was OtherProject

// src/content.config.ts
export const collections = { caseStudies, products, sideProjects, about };

// scripts/content/markdown-file.ts
/** The messages a published file earns for scaffolding it still holds: prompt markers, then TODO(thomas). */
export function placeholderErrors(entry: {
  file: string;
  hasPromptMarker: boolean;
  hasTodoMarker: boolean;
}): string[];

// scripts/content/case-study-rules.ts — REQUIRED_H2S is gone
export type ParsedStudy = {
  file: string;
  draft: boolean;
  hasPromptMarker: boolean;
  hasTodoMarker: boolean;
};
export function parseStudy(file: string, source: string): ParsedStudy;
export function checkStudies(studies: readonly ParsedStudy[]): string[];
export function checkDirectories(
  dirs: readonly string[],
): Promise<{ scanned: number; published: number; errors: string[] }>;
```

- [ ] **Step 1: Move the three modules, so that history follows them**

```bash
git mv src/lib/case-studies.ts src/lib/case-study-entries.ts
git mv src/lib/work.ts src/lib/case-studies.ts
git mv tests/unit/work.test.ts tests/unit/case-studies.test.ts
```

- [ ] **Step 2: Write the failing tests for the helpers**

Create `tests/unit/drafts.test.ts` with the `isVisible` describe block that `tests/unit/case-studies.test.ts` still holds from before the move, unchanged apart from importing from `'../../src/lib/drafts'`.

Replace the contents of `tests/unit/case-studies.test.ts` with:

```ts
import { describe, expect, it } from 'vitest';
import {
  caseStudyHref,
  sortCaseStudies,
  sourceLabel,
  type StudyLike,
} from '../../src/lib/case-studies';

const s = (id: string, data: Partial<StudyLike['data']> = {}): StudyLike => ({
  id,
  data: { title: id, ...data },
});
const ids = (studies: readonly StudyLike[]) => studies.map((study) => study.id);

describe('sortCaseStudies', () => {
  it('sorts by order, lowest first, then the studies with no order by title', () => {
    const studies = [s('zeta'), s('beta', { order: 2 }), s('alpha'), s('gamma', { order: 1 })];
    expect(ids(sortCaseStudies(studies))).toEqual(['gamma', 'beta', 'alpha', 'zeta']);
  });
  it('breaks ties on order by title, ignoring case', () => {
    const studies = [
      s('banana', { order: 1 }),
      s('cherry', { title: 'Cherry', order: 1 }),
      s('apple', { order: 1 }),
    ];
    expect(ids(sortCaseStudies(studies))).toEqual(['apple', 'banana', 'cherry']);
  });
  it('counts an order of 0 as numbered', () => {
    expect(ids(sortCaseStudies([s('a'), s('z', { order: 0 })]))).toEqual(['z', 'a']);
  });
  it('does not reorder the array it is given', () => {
    const studies = Object.freeze([s('b', { order: 2 }), s('a', { order: 1 })]);
    expect(ids(sortCaseStudies(studies))).toEqual(['a', 'b']);
    expect(ids(studies)).toEqual(['b', 'a']);
  });
  it('returns the study objects it was given, so a page keeps every other field', () => {
    const entry = { ...s('a', { order: 1 }), body: 'Hello' };
    const [first] = sortCaseStudies([entry]);
    expect(first).toBe(entry);
    // Reading `body` type-checks only while the element type survives the call.
    expect(first?.body).toBe('Hello');
  });
});

describe('sourceLabel', () => {
  it.each([
    ['public', 'Public'],
    ['sanitized', 'Public edition'],
    ['private', 'Private'],
  ] as const)('labels %s as %s', (source, label) => {
    expect(sourceLabel(source)).toBe(label);
  });
});

describe('caseStudyHref', () => {
  it('links to the study under /work', () => {
    expect(caseStudyHref('fixture-public')).toBe('/work/fixture-public');
  });
});
```

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run tests/unit/drafts.test.ts tests/unit/case-studies.test.ts`
Expected: FAIL. `drafts.test.ts` cannot find `src/lib/drafts`, and `sortCaseStudies` is not a function.

- [ ] **Step 4: Write the helpers**

- `src/lib/drafts.ts`: `isVisible`, moved with its comment.
- `src/lib/case-studies.ts`: the Interfaces block above. `MAX_FEATURED`, `selectFeatured`, `sortForIndex` and the `featured` fields of `StudyLike` go. `sortCaseStudies` is the old `byOrder` comparison.
- `src/lib/case-study-entries.ts`: `getCollection('caseStudies', …)`, with `isVisible` from `./drafts`.
- `src/lib/product-entries.ts`: `isVisible` from `./drafts`.

- [ ] **Step 5: Run them to see them pass**

Run: `npx vitest run tests/unit/drafts.test.ts tests/unit/case-studies.test.ts`
Expected: PASS.

- [ ] **Step 6: Change the schema tests**

In `tests/unit/content-schemas.test.ts`:

- Import `sideProjectSchema` in place of `otherProjectSchema`, and use it throughout the `describe` that tests it, which is renamed `sideProjectSchema`.
- Delete `requires featuredOrder when featured`.
- `defaults featured and draft to false` becomes `defaults draft to false`, expecting `toMatchObject({ draft: false })`.
- `it.each(['featuredOrder', 'order'])('rejects a non-integer %s', …)` becomes one test for `order`.
- In `keeps every optional field it accepts`, take `featured` and `featuredOrder` out of `full`.
- Add to `caseStudySchema: unknown keys`:

```ts
it.each([
  ['featured', true],
  ['featuredOrder', 1],
])('rejects %s, which a case study no longer has, and names the key', (key, value) => {
  const result = schema.safeParse({ ...base, source: 'private', [key]: value });
  expect(result.success).toBe(false);
  expect(result.error?.issues).toEqual([unknownKeyIssue(key)]);
});
```

In `tests/unit/yaml-list.test.ts`, the expected error becomes `new Error('side-projects.yaml must be a YAML list')`.

- [ ] **Step 7: Run them to see them fail**

Run: `npx vitest run tests/unit/content-schemas.test.ts tests/unit/yaml-list.test.ts`
Expected: FAIL. `sideProjectSchema` is undefined, and the YAML error still names `other-projects.yaml`.

- [ ] **Step 8: Change the schema, the YAML message and the collections**

- `src/lib/content-schemas.ts`: take `featured`, `featuredOrder` and their cross-field rule out of `caseStudySchema`; rename `otherProjectSchema` and `OtherProject`. Bring the comments into line.
- `src/lib/yaml-list.ts`: the message and the comment name `side-projects.yaml`.
- `src/content.config.ts`: the Interfaces block above. `caseStudies` globs `${base}/case-studies`; `sideProjects` reads `${base}/side-projects.yaml`.

- [ ] **Step 9: Run them to see them pass**

Run: `npx vitest run tests/unit/content-schemas.test.ts tests/unit/yaml-list.test.ts`
Expected: PASS.

- [ ] **Step 10: Rewrite the content-check tests**

In `tests/unit/case-study-rules.test.ts`, the helpers become:

```ts
const md = (front: string, body = 'Text.\n') => `---\n${front}\n---\n\n${body}`;
const parsed = (file: string, front: string, body?: string) => parseStudy(file, md(front, body));
const PROMPT = '<!-- prompt: x -->\n';
```

`REQUIRED_H2S`, `SECTIONS`, `featured` and `H2_RULE` go. `PROMPT_MARKER_RULE`, `TODO_RULE` and `thrownBy` stay.

The `parseStudy` block keeps its last four tests as they are (`names the file when the frontmatter is missing`, the `it.each` of four invalid front matters, `keeps the YAML error, with its line and column in the file`, `passes the YAML error on as the cause`). Its other tests are replaced by:

```ts
it('reads the draft flag and finds no scaffolding in a finished file', () => {
  expect(parsed('a.md', 'title: A')).toEqual({
    file: 'a.md',
    draft: false,
    hasPromptMarker: false,
    hasTodoMarker: false,
  });
});
it('counts draft only when the value is exactly true', () => {
  expect(parsed('a.md', 'title: A\ndraft: 1').draft).toBe(false);
  expect(parsed('a.md', 'title: A\ndraft: "true"').draft).toBe(false);
  expect(parsed('a.md', 'title: A\ndraft: true').draft).toBe(true);
});
it('finds a prompt marker in the body, and a TODO(thomas) anywhere in the file', () => {
  expect(parsed('a.md', 'title: A', PROMPT)).toMatchObject({
    hasPromptMarker: true,
    hasTodoMarker: false,
  });
  expect(parsed('a.md', "title: A\nsummary: 'TODO(thomas): x'")).toMatchObject({
    hasPromptMarker: false,
    hasTodoMarker: true,
  });
  expect(parsed('a.md', 'title: A', 'TODO(thomas): add the numbers.\n').hasTodoMarker).toBe(true);
});
it('reads a file with a UTF-8 BOM and CRLF endings the same as plain LF', () => {
  const lf = `---\ntitle: A\nsummary: 'TODO(thomas): x'\ndraft: true\n---\n${PROMPT}`;
  const bomCrlf = `\uFEFF${lf.replaceAll('\n', '\r\n')}`;
  expect(parseStudy('a.md', bomCrlf)).toEqual(parseStudy('a.md', lf));
  // The comparison only means something if every field has a non-default value.
  expect(parseStudy('a.md', lf)).toEqual({
    file: 'a.md',
    draft: true,
    hasPromptMarker: true,
    hasTodoMarker: true,
  });
});
```

The `checkStudies` block becomes:

```ts
describe('checkStudies', () => {
  it('passes a published study whatever its headings are', () => {
    expect(
      checkStudies([
        parsed('a.md', 'title: A', '## Context\n\nText.\n\n## Anything else\n\nText.\n'),
        parsed('b.md', 'title: B', 'Just text.\n'),
      ]),
    ).toEqual([]);
  });
  it('rejects leftover prompt markers', () => {
    expect(checkStudies([parsed('a.md', 'title: A', PROMPT)])).toEqual([
      `a.md: ${PROMPT_MARKER_RULE}`,
    ]);
  });
  it('rejects a TODO(thomas) placeholder in the frontmatter', () => {
    const study = parsed('a.md', "title: A\nsummary: 'TODO(thomas): one sentence.'");
    expect(checkStudies([study])).toEqual([`a.md: ${TODO_RULE}`]);
  });
  it('rejects a TODO(thomas) placeholder in the body', () => {
    const study = parsed('a.md', 'title: A', 'TODO(thomas): add the numbers.\n');
    expect(checkStudies([study])).toEqual([`a.md: ${TODO_RULE}`]);
  });
  it('ignores a draft for both rules', () => {
    const draft = parsed('z.md', "title: Z\nsummary: 'TODO(thomas): x'\ndraft: true", PROMPT);
    // The draft breaks both rules, so passing means it was skipped.
    expect([draft.hasPromptMarker, draft.hasTodoMarker]).toEqual([true, true]);
    expect(checkStudies([draft])).toEqual([]);
  });
  it('reports each file in the order given: its prompt markers, then its TODOs', () => {
    expect(
      checkStudies([
        // The placeholder comes first in the file, so only the rule order can put it last.
        parsed('a.md', 'title: A', `TODO(thomas): x\n\n${PROMPT}`),
        parsed('b.md', 'title: B', PROMPT),
        parsed('c.md', 'title: C'),
      ]),
    ).toEqual([`a.md: ${PROMPT_MARKER_RULE}`, `a.md: ${TODO_RULE}`, `b.md: ${PROMPT_MARKER_RULE}`]);
  });
});
```

The `checkDirectories` block keeps its nine tests, with these changes. Wherever a file has to earn a rule message, its body is `PROMPT` in place of `'## Context\n'` (the draft of `counts scanned and published files`, the `a.md` of `reports a file it cannot parse before the rule messages`, and `unfinished` in the last test). `checks each directory as its own collection` becomes:

```ts
it('adds up the files of every directory it is given', async () => {
  const files = { 'a.md': md('title: A'), 'd.md': md('title: D\ndraft: true', PROMPT) };
  const [a, b] = [await makeDir('a', files), await makeDir('b', files)];
  expect(await checkDirectories([a, b])).toEqual({ scanned: 4, published: 2, errors: [] });
});
```

Two things `parseStudy` used to show about headings are still true of the shared reader, and no other test says so. Add to the `parseProduct` block of `tests/unit/product-rules.test.ts`:

```ts
it('does not take the front matter, or an H1 title, for a section', () => {
  expect(parsed('a.md', 'name: A\norder: 1', 'Just text.\n').h2s).toEqual([]);
  expect(parsed('a.md', 'name: A\norder: 1', `# Title\n\n${SECTIONS}`).h2s).toEqual([
    ...PRODUCT_H2S,
  ]);
});
```

That one passes at once. It is moved cover, not a new rule.

- [ ] **Step 11: Run them to see them fail**

Run: `npx vitest run tests/unit/case-study-rules.test.ts tests/unit/product-rules.test.ts`
Expected: `product-rules.test.ts` passes. `case-study-rules.test.ts` fails: `parseStudy` still yields `featured`, `featuredOrder` and `h2s`, and `passes a published study whatever its headings are` gets the H2 message.

- [ ] **Step 12: Change the content check**

- `scripts/content/markdown-file.ts`: export `placeholderErrors`. `scaffoldErrors` calls it for its last two messages, so its output does not change.
- `scripts/content/case-study-rules.ts`: the Interfaces block above. `checkStudies` returns `placeholderErrors` for each published study, in the order given. Nothing is imported from `src/lib`. The comments stop mentioning `featured` and name the new folders.
- `scripts/content/check-case-studies.ts`: the default folder is `${contentDir}/case-studies`.
- `package.json`: in `lint`, `src/content/work fixtures/content/work` becomes `src/content/case-studies fixtures/content/case-studies`.

- [ ] **Step 13: Run them to see them pass**

Run: `npx vitest run tests/unit/case-study-rules.test.ts tests/unit/product-rules.test.ts`
Expected: PASS.

- [ ] **Step 14: Move the content**

```bash
git mv fixtures/content/work fixtures/content/case-studies
git mv fixtures/content/case-studies/reel-raffle.md fixtures/content/case-studies/fixture-live.md
git mv fixtures/content/other-projects.yaml fixtures/content/side-projects.yaml
mkdir -p src/content/case-studies
git mv src/content/work/cypress-framework.md src/content/case-studies/cypress-framework.md
git rm -q src/content/work/cpp-googletest-protobuf.md src/content/work/csharp-bdd-cli.md src/content/work/import-photos.md src/content/work/reel-raffle.md src/content/work/spring-bdd.md src/content/work/tdd-coaching.md
git mv src/content/other-projects.yaml src/content/side-projects.yaml
```

Then edit the moved files:

- `fixture-public.md`, `fixture-sanitized.md`, `fixture-private.md`: the two `featured` lines of each become `order: 1`, `order: 2` and `order: 3`.
- `fixture-live.md`, front matter:

```yaml
title: Fixture live study
summary: A private fixture study of a product with a live site and no repository.
source: private
liveUrl: https://example.com/fixture-live
stack: [Docker]
order: 4
```

  Its body keeps the six sections. Three sentences change: under `Problem`, `The page tests need a study that links to a live site and has no repository.`; under `Test strategy`, `The fixture checks that the live link appears and that the study sorts last.`; under `Stack`, `The fixture lists Docker.`
- `fixture-draft.md`, whole file:

```markdown
---
title: Fixture draft study
summary: 'TODO(thomas): a draft that keeps its scaffolding, to prove that drafts are ignored.'
source: public
repo: https://github.com/example/fixture-draft
stack: [TypeScript]
order: 0
draft: true
---

## Context

<!-- prompt: This draft is unfinished on purpose. -->

## Problem

This draft keeps a prompt marker and a placeholder, and an order that would put it first in the list.
```

- `src/content/case-studies/cypress-framework.md`, whole file. This is the stub of §6.5, and it holds nothing from the private repository:

```markdown
---
title: Reel Raffle's Cypress framework
summary: 'The Cypress suites behind Reel Raffle: how they are put together, the hacks they carry and what improved as they grew.'
source: private
stack: [Cypress, TypeScript]
draft: true
---

<!-- prompt: The write-up of Reel Raffle's Cypress suites: what they test, how they are put together, the hacks, what improved and what is still wrong. -->
```

The two YAML lists keep their words in this task. Task 4 rewrites the real one.

- [ ] **Step 15: Re-point the pages and components**

- `src/pages/index.astro`: the "Featured work" section goes, with the `CaseStudyCard`, `getVisibleCaseStudies`, `caseStudyHref` and `selectFeatured` imports and the two constants that fed it.
- `src/pages/work/index.astro`: `getVisibleCaseStudies` from `lib/case-study-entries`; `caseStudyHref` and `sortCaseStudies` from `lib/case-studies`, with `sortCaseStudies` where `sortForIndex` was; `getCollection('sideProjects')`.
- `src/pages/work/[slug].astro`: the new import path, and `CollectionEntry<'caseStudies'>`.
- `src/components/CaseStudyCard.astro`, `src/components/CaseStudyHeader.astro`: `sourceLabel` from `../lib/case-studies`.

- [ ] **Step 16: Bring the browser tests into line**

- `cypress/pages/home.ts`: delete `featured`, `featuredTitles`, `featuredBadges` and `featuredLink`, and take the featured work out of the comment at the top.
- `cypress/actions/home.ts`: delete `openFeaturedStudy`.
- `cypress/e2e/home.cy.ts`: delete `features exactly the three featured case studies, in featuredOrder`, `each featured card shows its source badge` and `a featured card opens its case study`.
- `cypress/e2e/work.cy.ts`: in both lists `'Reel Raffle (fixture)'` becomes `'Fixture live study'`, and the first test is named `lists every published case study, in order`.
- `cypress/e2e/case-study.cy.ts`: the two tests that visit `'reel-raffle'` visit `'fixture-live'`; the expected address is `'https://example.com/fixture-live'`; `shows the live site link for Reel Raffle` is named `shows the live site link`.

- [ ] **Step 17: Run every gate**

```bash
npx prettier --write <each file you changed>
npm run lint
npm run check:content
npm run test:unit
npm run build:fixtures
npm run test:e2e
```

Expected: the table under "What passing looks like", with 95 browser tests in each pass. `npm run check:content` prints `check-case-studies: 1 files, 0 published, OK` before its products line.

- [ ] **Step 18: Commit**

`git status --short` must list no path under `src/content/products/reel-raffle` other than the two `??` lines. Add every file this task changed or created by name (the moves and deletions of Steps 1 and 14 are staged already), then:

```bash
git commit -m "refactor: turn the work collection into case studies, without featured or fixed sections"
```

---

### Task 2: `/side-projects` replaces `/work`

**Files:**

- Create: `src/lib/side-projects.ts`, `src/lib/side-project-entries.ts`, `src/components/LinkList.astro`, `src/pages/side-projects/index.astro`, `tests/unit/side-projects.test.ts`, `tests/unit/components/link-list.test.ts`
- Move: `src/pages/work/[slug].astro` → `src/pages/side-projects/[slug].astro`; `cypress/pages/work.ts` → `cypress/pages/side-projects.ts`; `cypress/actions/work.ts` → `cypress/actions/side-projects.ts`; `cypress/e2e/work.cy.ts` → `cypress/e2e/side-projects.cy.ts`
- Delete: `src/pages/work/index.astro`, `src/components/CaseStudyCard.astro`, `tests/unit/components/case-study-card.test.ts`
- Modify: `src/lib/nav.ts`, `src/lib/case-studies.ts`, `src/components/LinkStrip.astro`, `src/components/Hero.astro`, `src/pages/index.astro`, `src/pages/products/index.astro`, `src/styles/global.css`
- Test: `tests/unit/nav.test.ts`, `tests/unit/case-studies.test.ts`, `tests/unit/components/hero.test.ts`, `tests/unit/components/site-header.test.ts`, `cypress/pages/site.ts`, `cypress/pages/home.ts`, `cypress/actions/site.ts`, `cypress/actions/home.ts`, `cypress/actions/case-study.ts`, `cypress/e2e/home.cy.ts`, `cypress/e2e/case-study.cy.ts`, `cypress/e2e/layout.cy.ts`

**Interfaces:**

- Consumes: `StudyLike`, `sortCaseStudies`, `caseStudyHref` from `src/lib/case-studies.ts`; `getVisibleCaseStudies` from `src/lib/case-study-entries.ts`; the `sideProjects` collection.
- Produces:

```ts
// src/lib/nav.ts
export const NAV_ITEMS = [
  { label: 'Products', href: '/products' },
  { label: 'Side projects', href: '/side-projects' },
  { label: 'Photos', href: '/photos' },
  { label: 'About', href: '/about' },
] as const;

// src/lib/case-studies.ts
export function caseStudyHref(id: string): string; // `/side-projects/${id}`

// src/lib/side-projects.ts — pure
export type SideProjectItem = { name: string; description: string; href: string };
/** The case studies, sorted, each linking to its page; then the projects as given, each linking to its repo. */
export function sideProjectItems(
  studies: readonly (StudyLike & { data: { summary: string } })[],
  projects: readonly { name: string; description: string; repo: string }[],
): SideProjectItem[];

// src/lib/side-project-entries.ts
export function getSideProjectItems(): Promise<SideProjectItem[]>;
```

```astro
<!-- src/components/LinkList.astro: the list alone. Renders nothing when `items` is empty. -->
interface Props { items: readonly { name: string; description: string; href: string }[] }
<!-- src/components/LinkStrip.astro: props unchanged ({ id, heading, items }). A headed section round a LinkList. -->
```

```ts
// cypress/pages/site.ts
export function navLink(label: 'Products' | 'Side projects' | 'Photos' | 'About'): Cypress.Chainable<JQuery<HTMLElement>>;
export function navLabels(): Cypress.Chainable<string[]>; // the header's link texts, in order
export function navLinkHeights(): Cypress.Chainable<number[]>; // each header link's drawn height
export function sectionHeadings(): Cypress.Chainable<string[]>; // every `section > h2` in main, in page order; Task 3 asks it of /about
// cypress/actions/site.ts
export function followNavLink(label: 'Products' | 'Side projects' | 'Photos' | 'About'): void;

// cypress/pages/side-projects.ts
export function names(): Cypress.Chainable<string[]>; // each item's link text, in page order
export function descriptions(): Cypress.Chainable<string[]>; // each item's sentence, in page order
export function itemLink(name: string): Cypress.Chainable<JQuery<HTMLElement>>;
export function introText(): Cypress.Chainable<string>; // the paragraph between the h1 and the list
// cypress/actions/side-projects.ts
export function visit(): void; // '/side-projects'
export function openItem(name: string): void;

// cypress/pages/home.ts
export function sideProjectNames(): Cypress.Chainable<string[]>;
export function sideProjectLink(name: string): Cypress.Chainable<JQuery<HTMLElement>>;
export function firstColumns(): Cypress.Chainable<{
  product: { x: number; width: number };
  sideProject: { x: number; width: number };
}>;
// cypress/actions/home.ts
export function openSideProject(name: string): void;
// cypress/actions/case-study.ts
export function visit(slug: string): void; // `/side-projects/${slug}`
```

- [ ] **Step 1: Write the failing test for the list component**

Create `tests/unit/components/link-list.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import LinkList from '../../../src/components/LinkList.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const items = [
  {
    name: 'Tide Tracker',
    description: 'A command-line tide table for the east coast.',
    href: 'https://github.com/example/tide-tracker',
  },
  { name: 'Plant Pal', description: 'Reminds you to water the ferns.', href: '/side-projects/plant-pal' },
];

describe('LinkList', () => {
  it('links each name to its address and gives its description, in the order given', async () => {
    const doc = await renderHtml(LinkList, { items });
    const rows = [...doc.querySelectorAll('ul > li')];
    expect(
      rows.map((row) => [
        row.querySelector('a')?.textContent,
        row.querySelector('a')?.getAttribute('href'),
        row.querySelector('p')?.textContent,
      ]),
    ).toEqual([
      ['Tide Tracker', 'https://github.com/example/tide-tracker', 'A command-line tide table for the east coast.'],
      ['Plant Pal', '/side-projects/plant-pal', 'Reminds you to water the ferns.'],
    ]);
  });

  it('is a list alone: no section and no heading of its own', async () => {
    const doc = await renderHtml(LinkList, { items });
    expect(doc.querySelector('section, h1, h2, h3')).toBeNull();
    expect(doc.querySelectorAll('ul')).toHaveLength(1);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await renderHtml(LinkList, { items });
    expect(doc.querySelector('ul')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no items', async () => {
    const doc = await renderHtml(LinkList, { items: [] });
    expect(doc.body.textContent.trim()).toBe('');
    expect(doc.querySelector('ul')).toBeNull();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/unit/components/link-list.test.ts`
Expected: FAIL. `LinkList.astro` does not exist.

- [ ] **Step 3: Split the list out of `LinkStrip.astro`**

`LinkList.astro` takes the `<ul class="strip card-grid bare-list" role="list">`, its items and the whole `<style>` block, with the comment about `role="list"`. `LinkStrip.astro` keeps the section, the heading and the empty-list guard, and renders `<LinkList items={items} />`. Leave `tests/unit/components/link-strip.test.ts` as it is: its five tests are what shows the strip still works.

- [ ] **Step 4: Run both to see them pass**

Run: `npx vitest run tests/unit/components/link-list.test.ts tests/unit/components/link-strip.test.ts`
Expected: PASS, nine tests.

- [ ] **Step 5: Commit**

```bash
npx prettier --write src/components/LinkList.astro src/components/LinkStrip.astro tests/unit/components/link-list.test.ts
git add src/components/LinkList.astro src/components/LinkStrip.astro tests/unit/components/link-list.test.ts
git commit -m "refactor: split the link list out of the strip"
```

- [ ] **Step 6: Write the failing unit tests for the list, the header and the hero**

Create `tests/unit/side-projects.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { sideProjectItems } from '../../src/lib/side-projects';

const study = (id: string, title: string, summary: string, order?: number) => ({
  id,
  data: { title, summary, order },
});
const tide = {
  name: 'Tide Tracker',
  description: 'A tide table.',
  repo: 'https://github.com/example/tide-tracker',
};
const plant = {
  name: 'Plant Pal',
  description: 'Waters the ferns.',
  repo: 'https://github.com/example/plant-pal',
};

describe('sideProjectItems', () => {
  it('lists the case studies first, by order, each with its title, summary and page', () => {
    const studies = [
      study('second', 'Second study', 'About the second.', 2),
      study('first', 'First study', 'About the first.', 1),
    ];
    expect(sideProjectItems(studies, [tide])).toEqual([
      { name: 'First study', description: 'About the first.', href: '/side-projects/first' },
      { name: 'Second study', description: 'About the second.', href: '/side-projects/second' },
      { name: 'Tide Tracker', description: 'A tide table.', href: 'https://github.com/example/tide-tracker' },
    ]);
  });
  it('puts a case study with no order after the numbered ones', () => {
    const studies = [study('loose', 'Loose study', 'No order.'), study('first', 'First study', 'Ordered.', 1)];
    expect(sideProjectItems(studies, []).map((item) => item.name)).toEqual(['First study', 'Loose study']);
  });
  it('keeps the projects in the order given, not by name', () => {
    expect(sideProjectItems([], [tide, plant]).map((item) => item.name)).toEqual(['Tide Tracker', 'Plant Pal']);
  });
  it('lists only the projects when there is no case study, as when every study is a draft', () => {
    expect(sideProjectItems([], [plant])).toEqual([
      { name: 'Plant Pal', description: 'Waters the ferns.', href: 'https://github.com/example/plant-pal' },
    ]);
  });
  it('is empty when there is nothing to list', () => {
    expect(sideProjectItems([], [])).toEqual([]);
  });
});
```

In `tests/unit/case-studies.test.ts`, the last test becomes:

```ts
it('links to the study under /side-projects', () => {
  expect(caseStudyHref('fixture-public')).toBe('/side-projects/fixture-public');
});
```

In `tests/unit/nav.test.ts`, the table becomes:

```ts
['/', '/', true],
['/side-projects', '/', false],
['/side-projects', '/side-projects', true],
['/side-projects/fixture-public', '/side-projects', true],
['/side-projects/', '/side-projects', true],
['/side-projects-old', '/side-projects', false],
['/photos', '/side-projects', false],
['/about', '/about', true],
```

In `tests/unit/components/site-header.test.ts`:

- The first test is named `marks only the Side projects link as the current page inside a case study`, renders `'/side-projects/fixture-public'` and expects `[['a', 'Side projects']]`.
- The navigation test is named `lists Products, Side projects, Photos and About in the Main navigation` and expects `[['Products', '/products'], ['Side projects', '/side-projects'], ['Photos', '/photos'], ['About', '/about']]`.
- Add:

```ts
it('marks only About as current on the About page', async () => {
  const doc = await renderHeader('/about');
  const current = [...doc.querySelectorAll('[aria-current="page"]')];
  expect(current.map((element) => element.textContent)).toEqual(['About']);
});
```

In `tests/unit/components/hero.test.ts`, the link test is named `links to the products and the email address while %s` and asserts `linkWithText(doc, "See what I've built")?.getAttribute('href')` is `'/products'`. The two plain-text strings become `"See what I've built Download CV Email me"` and `"See what I've built Email me"`.

Delete `tests/unit/components/case-study-card.test.ts`.

- [ ] **Step 7: Run them to see them fail**

Run: `npx vitest run tests/unit/side-projects.test.ts tests/unit/case-studies.test.ts tests/unit/nav.test.ts tests/unit/components/site-header.test.ts tests/unit/components/hero.test.ts`
Expected: FAIL. `src/lib/side-projects` is missing; the address is still under `/work`; the header still lists Work first; the hero has no link with the new words. `nav.test.ts` passes already: `isCurrent` does not change, only what it is asked.

- [ ] **Step 8: Write the list, the header and the hero**

- `src/lib/side-projects.ts` and `src/lib/side-project-entries.ts`: the Interfaces block above. `getSideProjectItems` sorts the `sideProjects` entries by their positional id, as `src/pages/work/index.astro` does today, and keeps that file's comment about why.
- `src/lib/case-studies.ts`: `caseStudyHref`.
- `src/lib/nav.ts`: `NAV_ITEMS`, and the comment's example (Side projects stays current on a case study).
- `src/components/Hero.astro`: the main button reads `See what I've built` and leads to `/products`.

- [ ] **Step 9: Run them to see them pass**

Run: the command of Step 7.
Expected: PASS.

- [ ] **Step 10: Move the browser tests and write the new ones**

```bash
git mv cypress/pages/work.ts cypress/pages/side-projects.ts
git mv cypress/actions/work.ts cypress/actions/side-projects.ts
git mv cypress/e2e/work.cy.ts cypress/e2e/side-projects.cy.ts
```

Rewrite the page and the actions to the Interfaces block above. `cypress/e2e/side-projects.cy.ts` becomes:

```ts
import * as homeActions from '../actions/home';
import * as sideProjectsActions from '../actions/side-projects';
import * as siteActions from '../actions/site';
import * as servedPage from '../pages/served';
import * as sideProjectsPage from '../pages/side-projects';
import * as sitePage from '../pages/site';

const NAMES = [
  'Fixture public study',
  'Fixture sanitized study',
  'Fixture private study',
  'Fixture live study',
  'Fixture project one',
  'Fixture project two',
];

describe('Side projects', () => {
  it('lists the published case studies in order, then the projects in file order', () => {
    sideProjectsActions.visit();
    sideProjectsPage.names().should('deep.equal', NAMES);
  });

  it('gives each one its summary or its description', () => {
    sideProjectsActions.visit();
    sideProjectsPage
      .descriptions()
      .should('deep.equal', [
        'A public fixture study with a repository link, status badges and a highlighted code sample.',
        'A fixture study that links a repository and carries a note about what was changed.',
        'A private fixture study whose source stays closed, so it carries no code links.',
        'A private fixture study of a product with a live site and no repository.',
        'First fixture project.',
        'Second fixture project.',
      ]);
  });

  it('does not list drafts', () => {
    sideProjectsActions.visit();
    // The draft's order would put it first, so the list as it stands means it was left out.
    sideProjectsPage.names().should('deep.equal', NAMES);
    // The same question finds a study that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture public study').should('eq', true);
    sitePage.mentions('Fixture draft study').should('eq', false);
  });

  it('a case study opens its page', () => {
    sideProjectsActions.visit();
    sideProjectsActions.openItem('Fixture sanitized study');
    sitePage.address().should('eq', '/side-projects/fixture-sanitized');
    sitePage.h1Texts().should('deep.equal', ['Fixture sanitized study']);
  });

  it('a project links to its repository', () => {
    sideProjectsActions.visit();
    sideProjectsPage
      .itemLink('Fixture project one')
      .should('have.attr', 'href', 'https://github.com/example/fixture-one');
  });

  it('says under the heading what the list is', () => {
    sideProjectsActions.visit();
    sideProjectsPage
      .introText()
      .should(
        'eq',
        'Smaller things I have built for myself. Each links to its code, or to a write-up on this site.',
      );
  });

  it('Side projects is the current page in the header on the index', () => {
    sideProjectsActions.visit();
    sitePage.navLink('Side projects').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('the header reaches the index, and the site name returns home', () => {
    homeActions.visit();
    siteActions.followNavLink('Side projects');
    sitePage.address().should('eq', '/side-projects');
    siteActions.followHomeLink();
    sitePage.address().should('eq', '/');
  });

  it('is titled with the page name and the site name', () => {
    sideProjectsActions.visit();
    sitePage.title().should('eq', 'Side projects · Thomas Southcott');
  });

  it('has one h1, "Side projects"', () => {
    sideProjectsActions.visit();
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Side projects']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/side-projects').should('eq', 'en-GB');
    servedPage.scripts('/side-projects').should('have.length', 0);
    servedPage.styleAttributes('/side-projects').should('have.length', 0);
    servedPage.styleElements('/side-projects').should('have.length', 0);
  });

  it('serves nothing at the old work addresses', () => {
    // The new addresses are served, so a 404 at the old ones means those pages are gone.
    servedPage.status('/side-projects').should('eq', 200);
    servedPage.status('/side-projects/fixture-public').should('eq', 200);
    servedPage.status('/work').should('eq', 404);
    servedPage.status('/work/fixture-public').should('eq', 404);
  });
});
```

In `cypress/e2e/home.cy.ts`, import `siteActions`, change the hero tests to the new words and address (`the hero links to the products, the CV and email`; `heroLink("See what I've built")` has `href` `/products`, and is the link the colour test reads), and add:

```ts
it('lists the side projects under their heading: the case studies in order, then the projects', () => {
  homeActions.visit();
  homePage
    .sideProjectNames()
    .should('deep.equal', [
      'Fixture public study',
      'Fixture sanitized study',
      'Fixture private study',
      'Fixture live study',
      'Fixture project one',
      'Fixture project two',
    ]);
});

it('shows Built and shipped, then Side projects, then Latest photos, and no Featured work', () => {
  homeActions.visit();
  sitePage
    .sectionHeadings()
    .should('deep.equal', ['Built and shipped', 'Side projects', 'Latest photos']);
});

it('a side project with a write-up opens it', () => {
  homeActions.visit();
  homeActions.openSideProject('Fixture public study');
  sitePage.address().should('eq', '/side-projects/fixture-public');
  sitePage.h1Texts().should('deep.equal', ['Fixture public study']);
});

it('the first side project lines up with the first product card', () => {
  siteActions.resizeTo(1280, 800);
  homeActions.visit();
  homePage.firstColumns().should(({ product, sideProject }) => {
    expect(sideProject.x).to.be.closeTo(product.x, 0.5);
    expect(sideProject.width).to.be.closeTo(product.width, 0.5);
  });
});
```

In `cypress/e2e/layout.cy.ts`, add:

```ts
it('the header reads Products, Side projects, Photos, About', () => {
  homeActions.visit();
  sitePage.navLabels().should('deep.equal', ['Products', 'Side projects', 'Photos', 'About']);
});

it('every header item stays on one line at 320px', () => {
  siteActions.resizeTo(320, 800);
  homeActions.visit();
  // "Photos" cannot wrap, so four equal heights mean the two-word item did not either.
  sitePage.navLinkHeights().should((heights) => {
    expect(heights).to.have.length(4);
    expect(Math.max(...heights) - Math.min(...heights)).to.be.at.most(0.5);
  });
});
```

In `cypress/e2e/case-study.cy.ts`: every `/work/…` address becomes `/side-projects/…`; `Work stays the current page in the header on a case study` is named for `Side projects` and asks `navLink('Side projects')`; `renders the six sections in order` is named `renders the sections of the body in order`; in the 320px list `/work` and `/work/fixture-public` become `/side-projects` and `/side-projects/fixture-public`.

- [ ] **Step 11: Write the pages**

```bash
mkdir -p src/pages/side-projects
git mv "src/pages/work/[slug].astro" "src/pages/side-projects/[slug].astro"
git rm -q src/pages/work/index.astro src/components/CaseStudyCard.astro
```

- `src/pages/side-projects/index.astro`: `<BaseLayout title="Side projects" description="Smaller things I have built for myself, each with its code or a write-up.">`; inside a `div.stack`, the `h1`, the sentence of the Global Constraints as `<p class="intro">`, and `<LinkList items={await getSideProjectItems()} />`.
- `src/pages/index.astro`: `<LinkStrip id="side-projects" heading="Side projects" items={…} />` between "Built and shipped" and the latest photos, fed by `getSideProjectItems()`.
- `src/styles/global.css`: beside `p.meta`, a rule for `p.intro` with the two declarations `src/pages/products/index.astro` has in its `<style>` today, and a comment that says it is scoped to `p` because the home page's first block uses the class name too. `src/pages/products/index.astro` then loses its `<style>` block. The page looks as it did.

- [ ] **Step 12: Look for what still names the old section**

Run: `git grep -n -I -e "[/]work[^a-z]" -e "Featured work" -e "Other things I build" -e "CaseStudyCard" -e "sortForIndex" -- src cypress tests scripts fixtures package.json`
Expected: only the two lines of `cypress/e2e/side-projects.cy.ts` that ask for the old addresses. The slash is in brackets because Git Bash rewrites an argument that begins with one into a Windows path.

- [ ] **Step 13: Run every gate**

```bash
npx prettier --write <each file you changed>
npm run lint
npm run test:unit
npm run build:fixtures
npm run test:e2e
```

Expected: the table under "What passing looks like", with 101 browser tests in each pass.

- [ ] **Step 14: Commit**

Add every file this task changed or created since Step 5 by name, then:

```bash
git commit -m "feat: replace /work with a side-projects section after Products"
```

---

### Task 3: The About page

**Files:**

- Create: `src/components/WorkHistory.astro`, `src/components/SkillGroups.astro`, `src/components/ContactSection.astro`, `src/pages/about.astro`, `tests/unit/components/work-history.test.ts`, `tests/unit/components/skill-groups.test.ts`, `tests/unit/components/contact-section.test.ts`, `cypress/pages/about.ts`, `cypress/actions/about.ts`, `cypress/e2e/about.cy.ts`
- Modify: `src/lib/content-schemas.ts`, `fixtures/content/about.md`
- Test: `tests/unit/content-schemas.test.ts`, `cypress/e2e/case-study.cy.ts`

**Interfaces:**

- Consumes: the header of Task 2, whose `About` item already leads to `/about`; `sitePage.navLink('About')`, `siteActions.followNavLink('About')` and `sitePage.sectionHeadings()` (every `section > h2` in main, in page order).
- Produces:

```ts
// src/lib/content-schemas.ts
export type Role = {
  employer: string;
  title: string;
  period: string;
  summary?: string | undefined;
  points?: string[] | undefined;
};
export type SkillGroup = { group: string; items: string[] };
/** Strict. `history` and `skills` are `[]` when the key is absent. */
export function aboutSchema<C extends z.ZodType>(headshot: C);
```

```astro
<!-- src/components/WorkHistory.astro. Nothing when `roles` is empty. -->
interface Props { roles: readonly Role[] }
<!-- src/components/SkillGroups.astro. Nothing when `groups` is empty. -->
interface Props { groups: readonly SkillGroup[] }
<!-- src/components/ContactSection.astro. Always shown. -->
interface Props { cv: string; email: string; links: SiteConfig['links'] }
```

The markup the tests below pin:

- `WorkHistory`: `section[aria-labelledby="work-history-heading"]` > `h2#work-history-heading` "Work history" + `ol.bare-list[role="list"]`. Each `li` holds, in order: `h3` (the employer); `p.meta` reading `{title}, {period}`; a `p` with the summary, only if there is one; a `ul` of the points, only if there is at least one.
- `SkillGroups`: `section[aria-labelledby="skills-heading"]` > `h2#skills-heading` "Skills" + `dl`, with one `div` a group holding a `dt` (the group) and a `dd` (its items joined by `, `).
- `ContactSection`: `section[aria-labelledby="cv-and-contact-heading"]` > `h2#cv-and-contact-heading` "CV and contact", then `a.button.primary[download]` "Download CV" to `cv`, then `ul.bare-list[role="list"]` of three links: "Email" to `mailto:{email}`, "GitHub" to `links.github`, "LinkedIn" to `links.linkedin`.

```ts
// cypress/pages/about.ts
export function bioParagraphs(): Cypress.Chainable<string[]>;
export function employers(): Cypress.Chainable<string[]>;
export function roleLines(): Cypress.Chainable<string[]>; // each role's "title, period" line
export function roleParagraphs(employer: string): Cypress.Chainable<string[]>; // the role's own paragraphs
export function rolePointItems(employer: string): Cypress.Chainable<JQuery<HTMLElement>>; // may be none
export function rolePoints(employer: string): Cypress.Chainable<string[]>;
export function skillGroups(): Cypress.Chainable<string[]>;
export function skillItems(): Cypress.Chainable<string[]>;
export function contactLinkNames(): Cypress.Chainable<string[]>; // every link of the section, in page order
export function contactLink(name: string): Cypress.Chainable<JQuery<HTMLElement>>;
export function contactTargetHeights(): Cypress.Chainable<{ button: number; links: number[] }>;
// cypress/actions/about.ts
export function visit(): void; // '/about'
```

- [ ] **Step 1: Write the failing schema tests**

In `tests/unit/content-schemas.test.ts`, the `aboutSchema` block becomes:

```ts
describe('aboutSchema', () => {
  const about = aboutSchema(z.string());
  // Not the fixtures' values, so a schema that hard-codes them can't pass.
  const role = { employer: 'Harbour Authority', title: 'Tester', period: '2019 to 2021' };
  const group = { group: 'Tools', items: ['Hammer'] };
  const aboutPaths = (input: object) =>
    about.safeParse(input).error?.issues.map((i) => i.path.join('.')) ?? [];
  const without = (record: object, key: string) =>
    Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

  it('accepts empty frontmatter, as an empty history and no skills', () => {
    expect(about.parse({})).toEqual({ history: [], skills: [] });
  });
  it('accepts a headshot that satisfies the schema it is given', () => {
    expect(about.parse({ headshot: 'me.jpg' })).toEqual({
      headshot: 'me.jpg',
      history: [],
      skills: [],
    });
  });
  it('rejects a headshot that does not', () => {
    expect(aboutPaths({ headshot: 42 })).toEqual(['headshot']);
  });
  it('rejects a misspelt headShot key instead of dropping it, and names the key', () => {
    const result = about.safeParse({ headShot: 'me.jpg' });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('headShot')]);
  });

  it('keeps the roles in order: one with every key, one with only the required three', () => {
    const full = { ...role, summary: 'Testing the tide tables.', points: ['One.', 'Two.'] };
    expect(about.parse({ history: [full, role] }).history).toEqual([full, role]);
  });
  it.each(['employer', 'title', 'period'])('requires a role to have its %s', (key) => {
    expect(aboutPaths({ history: [role, without(role, key)] })).toEqual([`history.1.${key}`]);
  });
  it.each(['employer', 'title', 'period', 'summary'])('rejects an empty %s in a role', (key) => {
    expect(aboutPaths({ history: [{ ...role, [key]: '' }] })).toEqual([`history.0.${key}`]);
  });
  it('accepts an empty list of points, and rejects an empty point by its place', () => {
    expect(aboutPaths({ history: [{ ...role, points: [] }] })).toEqual([]);
    expect(aboutPaths({ history: [{ ...role, points: ['Fine.', ''] }] })).toEqual([
      'history.0.points.1',
    ]);
  });
  it('rejects a misspelt key in a role, such as Title, and names it', () => {
    const result = about.safeParse({ history: [{ ...role, Title: 'Tester' }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('Title')]);
  });

  it('keeps the skill groups and their items in order', () => {
    const groups = [{ group: 'Woods', items: ['Oak', 'Ash'] }, group];
    expect(about.parse({ skills: groups }).skills).toEqual(groups);
  });
  it('requires a group to have a name and at least one item', () => {
    expect(aboutPaths({ skills: [without(group, 'group')] })).toEqual(['skills.0.group']);
    expect(aboutPaths({ skills: [without(group, 'items')] })).toEqual(['skills.0.items']);
    expect(aboutPaths({ skills: [{ ...group, items: [] }] })).toEqual(['skills.0.items']);
  });
  it('rejects an empty group name and an empty item', () => {
    expect(aboutPaths({ skills: [{ ...group, group: '' }] })).toEqual(['skills.0.group']);
    expect(aboutPaths({ skills: [{ ...group, items: ['Hammer', ''] }] })).toEqual([
      'skills.0.items.1',
    ]);
  });
  it('rejects a key it does not know in a group, and names it', () => {
    const result = about.safeParse({ skills: [{ ...group, level: 'expert' }] });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([unknownKeyIssue('level')]);
  });
  it('rejects a history or skills that is not a list', () => {
    expect(aboutPaths({ history: 'Harbour Authority' })).toEqual(['history']);
    expect(aboutPaths({ skills: { group: 'Tools' } })).toEqual(['skills']);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/content-schemas.test.ts`
Expected: FAIL. `history` and `skills` are unknown keys, and empty front matter parses to `{}`.

- [ ] **Step 3: Extend `aboutSchema`**

In `src/lib/content-schemas.ts`: a strict role schema and a strict group schema, as the Global Constraints give them, with `nonEmpty()` for every string; `history` and `skills` default to `[]`; `Role` and `SkillGroup` are the two schemas' output types. The comment above `aboutSchema` points at the design's §5.3.

- [ ] **Step 4: Run them to see them pass, and commit**

Run: `npx vitest run tests/unit/content-schemas.test.ts`
Expected: PASS.

```bash
npx prettier --write src/lib/content-schemas.ts tests/unit/content-schemas.test.ts
git add src/lib/content-schemas.ts tests/unit/content-schemas.test.ts
git commit -m "feat: give the About front matter a work history and skill groups"
```

- [ ] **Step 5: Write the failing component tests**

Create `tests/unit/components/work-history.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import WorkHistory from '../../../src/components/WorkHistory.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const full = {
  employer: 'Harbour Authority',
  title: 'Principal tester',
  period: 'May 2021 to now',
  summary: 'Testing the tide tables.',
  points: ['Built the buoy simulator.', 'Cut the nightly run to ten minutes.'],
};
const bare = { employer: 'Lighthouse Board', title: 'Tester', period: '2015 to 2021' };
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim();
const ownParagraphs = (role: Element) =>
  [...role.children].filter((child) => child.localName === 'p').map(text);

describe('WorkHistory', () => {
  it('is a section labelled by its heading, "Work history"', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Work history');
    expect(heading?.id).toBe('work-history-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('work-history-heading');
  });

  it('lists the roles in the order given, each headed by its employer at level 3', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full, bare] });
    expect([...doc.querySelectorAll('ol > li > h3')].map(text)).toEqual([
      'Harbour Authority',
      'Lighthouse Board',
    ]);
  });

  it('puts the job title and the period on one line under the employer', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full, bare] });
    expect([...doc.querySelectorAll('ol > li')].map((role) => text(role.querySelector('p')))).toEqual(
      ['Principal tester, May 2021 to now', 'Tester, 2015 to 2021'],
    );
  });

  it('shows the summary and the points of interest of a role that has them', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    const role = doc.querySelector('ol > li');
    expect(role && ownParagraphs(role)).toEqual([
      'Principal tester, May 2021 to now',
      'Testing the tide tables.',
    ]);
    expect([...(role?.querySelectorAll('ul > li') ?? [])].map(text)).toEqual([
      'Built the buoy simulator.',
      'Cut the nightly run to ten minutes.',
    ]);
  });

  it('leaves out the summary and the points list of a role that has neither', async () => {
    const noPoints = { ...bare, employer: 'Pier Trust', points: [] };
    const doc = await renderHtml(WorkHistory, { roles: [bare, noPoints] });
    const roles = [...doc.querySelectorAll('ol > li')];
    expect(roles).toHaveLength(2);
    // The test above finds both in a role that has them, so finding neither here is an answer.
    for (const role of roles) {
      expect(ownParagraphs(role)).toHaveLength(1);
      expect(role.querySelector('ul')).toBeNull();
    }
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list of roles a list', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    expect(doc.querySelector('ol')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no roles', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
```

Create `tests/unit/components/skill-groups.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import SkillGroups from '../../../src/components/SkillGroups.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const groups = [
  { group: 'Tools', items: ['Hammer', 'Chisel', 'Plane'] },
  { group: 'Woods', items: ['Oak'] },
];

describe('SkillGroups', () => {
  it('is a section labelled by its heading, "Skills"', async () => {
    const doc = await renderHtml(SkillGroups, { groups });
    const section = doc.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('Skills');
    expect(section?.querySelector('h2')?.id).toBe('skills-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('skills-heading');
  });

  it('names each group as a term, with its items on one comma-separated line', async () => {
    const doc = await renderHtml(SkillGroups, { groups });
    const rows = [...doc.querySelectorAll('dl > div')];
    expect(
      rows.map((row) => [
        row.querySelector('dt')?.textContent?.trim(),
        row.querySelector('dd')?.textContent?.trim(),
      ]),
    ).toEqual([
      ['Tools', 'Hammer, Chisel, Plane'],
      ['Woods', 'Oak'],
    ]);
  });

  it('renders nothing when there are no groups', async () => {
    const doc = await renderHtml(SkillGroups, { groups: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
```

Create `tests/unit/components/contact-section.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import ContactSection from '../../../src/components/ContactSection.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const contact = {
  cv: '/cv/alex-example.pdf',
  email: 'alex@example.com',
  links: {
    github: 'https://github.com/alex-example',
    linkedin: 'https://www.linkedin.com/in/alex-example',
    reelRaffle: 'https://example.com/raffle',
  },
};

describe('ContactSection', () => {
  it('is a section labelled by its heading, "CV and contact"', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const section = doc.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('CV and contact');
    expect(section?.querySelector('h2')?.id).toBe('cv-and-contact-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('cv-and-contact-heading');
  });

  it('offers the CV as a download, in the one filled button', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const buttons = [...doc.querySelectorAll('a.button')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Download CV']);
    const [cv] = buttons;
    expect(cv?.getAttribute('href')).toBe('/cv/alex-example.pdf');
    expect(cv?.hasAttribute('download')).toBe(true);
    expect(cv?.classList.contains('primary')).toBe(true);
  });

  it('links Email, GitHub and LinkedIn after it, in that order, and nothing else', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const links = [...doc.querySelectorAll('ul a')];
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['Email', 'mailto:alex@example.com'],
      ['GitHub', 'https://github.com/alex-example'],
      ['LinkedIn', 'https://www.linkedin.com/in/alex-example'],
    ]);
    expect(doc.querySelectorAll('a')).toHaveLength(4);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list of links a list', async () => {
    const doc = await renderHtml(ContactSection, contact);
    expect(doc.querySelector('ul')?.getAttribute('role')).toBe('list');
  });
});
```

- [ ] **Step 6: Run them to see them fail**

Run: `npx vitest run tests/unit/components/work-history.test.ts tests/unit/components/skill-groups.test.ts tests/unit/components/contact-section.test.ts`
Expected: FAIL. None of the three components exists.

- [ ] **Step 7: Write the three components**

To the markup in the Interfaces block. Each styles itself in a scoped `<style>`, from the tokens, in the reading column (`--measure`). The role line uses the global `p.meta`. Each contact link is an inline block at least 24px tall, as the header's links are. The button needs no CSS of its own: `.button` is 44px tall already.

- [ ] **Step 8: Run them to see them pass, and commit**

Run: the command of Step 6.
Expected: PASS.

```bash
npx prettier --write <the three components and the three tests>
git add src/components/WorkHistory.astro src/components/SkillGroups.astro src/components/ContactSection.astro tests/unit/components/work-history.test.ts tests/unit/components/skill-groups.test.ts tests/unit/components/contact-section.test.ts
git commit -m "feat: add the work history, skills and contact sections"
```

- [ ] **Step 9: Write the fixture and the failing browser tests**

`fixtures/content/about.md`, whole file:

```markdown
---
history:
  - employer: Fixture Employer Two
    title: Fixture senior engineer
    period: March 2023 to now
    summary: A fixture summary of the newer role.
    points:
      - First fixture point of interest.
      - Second fixture point of interest.
  - employer: Fixture Employer One
    title: Fixture engineer
    period: 2019 to 2023
skills:
  - group: Fixture tools
    items: [Alpha, Beta, Gamma]
  - group: Fixture languages
    items:
      - Delta
      - Averyveryverylongunbrokenfixtureskillnamethatmustwrapinsteadofscrollingsideways
---

A fixture bio for the tests.

It has a second paragraph, so the page shows more than one.
```

Write `cypress/pages/about.ts` and `cypress/actions/about.ts` to the Interfaces block. Create `cypress/e2e/about.cy.ts`:

```ts
import * as aboutActions from '../actions/about';
import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as aboutPage from '../pages/about';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('About', () => {
  it('shows the bio', () => {
    aboutActions.visit();
    aboutPage
      .bioParagraphs()
      .should('deep.equal', [
        'A fixture bio for the tests.',
        'It has a second paragraph, so the page shows more than one.',
      ]);
  });

  it('shows its sections in order: work history, skills, CV and contact', () => {
    aboutActions.visit();
    sitePage.sectionHeadings().should('deep.equal', ['Work history', 'Skills', 'CV and contact']);
  });

  it('lists the roles in file order, each with its job title and period on one line', () => {
    aboutActions.visit();
    aboutPage.employers().should('deep.equal', ['Fixture Employer Two', 'Fixture Employer One']);
    aboutPage
      .roleLines()
      .should('deep.equal', [
        'Fixture senior engineer, March 2023 to now',
        'Fixture engineer, 2019 to 2023',
      ]);
  });

  it('a role shows its summary and its points of interest', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer Two')
      .should('deep.equal', [
        'Fixture senior engineer, March 2023 to now',
        'A fixture summary of the newer role.',
      ]);
    aboutPage
      .rolePoints('Fixture Employer Two')
      .should('deep.equal', ['First fixture point of interest.', 'Second fixture point of interest.']);
  });

  it('a role with neither shows only its employer and its line', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer One')
      .should('deep.equal', ['Fixture engineer, 2019 to 2023']);
    // The same question finds two points in the other role, so finding none here is an answer.
    aboutPage.rolePointItems('Fixture Employer Two').should('have.length', 2);
    aboutPage.rolePointItems('Fixture Employer One').should('have.length', 0);
  });

  it('names each skill group, with its items on one line', () => {
    aboutActions.visit();
    aboutPage.skillGroups().should('deep.equal', ['Fixture tools', 'Fixture languages']);
    aboutPage
      .skillItems()
      .should('deep.equal', [
        'Alpha, Beta, Gamma',
        'Delta, Averyveryverylongunbrokenfixtureskillnamethatmustwrapinsteadofscrollingsideways',
      ]);
  });

  it('offers the CV as a download and links email, GitHub and LinkedIn', () => {
    aboutActions.visit();
    aboutPage.contactLinkNames().should('deep.equal', ['Download CV', 'Email', 'GitHub', 'LinkedIn']);
    aboutPage.contactLink('Download CV').should('have.attr', 'href', '/cv/thomas-southcott-cv.pdf');
    aboutPage.contactLink('Download CV').should('have.attr', 'download');
    aboutPage.contactLink('Email').should('have.attr', 'href', 'mailto:hello@example.com');
    aboutPage.contactLink('GitHub').should('have.attr', 'href', 'https://github.com/thomassouthcott');
    aboutPage
      .contactLink('LinkedIn')
      .should('have.attr', 'href', 'https://www.linkedin.com/in/fixture');
  });

  it('the CV button is at least 44px tall and each contact link at least 24px, at 320px', () => {
    siteActions.resizeTo(320, 640);
    aboutActions.visit();
    aboutPage.contactTargetHeights().should(({ button, links }) => {
      expect(button).to.be.at.least(44);
      expect(links).to.have.length(3);
      expect(Math.min(...links)).to.be.at.least(24);
    });
  });

  it('About is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('About');
    sitePage.address().should('eq', '/about');
    sitePage.navLink('About').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the page name and the site name, and has one h1, "About"', () => {
    aboutActions.visit();
    sitePage.title().should('eq', 'About · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['About']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/about').should('eq', 'en-GB');
    servedPage.scripts('/about').should('have.length', 0);
    servedPage.styleAttributes('/about').should('have.length', 0);
    servedPage.styleElements('/about').should('have.length', 0);
  });
});
```

In `cypress/e2e/case-study.cy.ts`, add `'/about'` to the end of the 320px list.

- [ ] **Step 10: Run them to see them fail**

Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --spec cypress/e2e/about.cy.ts`
Expected: FAIL, every test: `/about` answers 404.

- [ ] **Step 11: Write the page**

`src/pages/about.astro`:

- Reads the entry with `getEntry('about', 'about')`. If there is none it throws `new Error('about.md was not found in the content directory')`, so a build without the file says why.
- `<BaseLayout title="About" description={`${site.name}'s work history, skills, CV and contact details.`}>`.
- Inside `div.sections`: a `div.stack` with the `h1` and the rendered body in `<div class="bio prose">`; then `<WorkHistory roles={…} />`, `<SkillGroups groups={…} />` and `<ContactSection cv={site.cv} email={site.email} links={site.links} />`, in that order.

- [ ] **Step 12: Build the real page from the bare file**

The real `src/content/about.md` has no front matter until Task 4, which makes it the empty case of Review Focus 1.

Run: `PHOTOS_DIR=fixtures/photos npm run build`, then `grep -o -e ">Work history<" -e ">Skills<" dist/about/index.html | wc -l` and `grep -o ">CV and contact<" dist/about/index.html | wc -l`
Expected: the build exits 0. The first count is 0 and the second is 1. Each asks for a heading's own text, between its tags, because the page's description says "CV and contact" as well.

- [ ] **Step 13: Run every gate**

```bash
npx prettier --write <each file you changed>
npm run lint
npm run test:unit
npm run build:fixtures
npm run test:e2e
```

Expected: the table under "What passing looks like", with 13 pages and 112 browser tests in each pass.

- [ ] **Step 14: Commit**

```bash
git add src/pages/about.astro fixtures/content/about.md cypress/pages/about.ts cypress/actions/about.ts cypress/e2e/about.cy.ts cypress/e2e/case-study.cy.ts
git commit -m "feat: add the About page"
```

---

### Task 4: The real words, and the documents

No test changes. The gates are the content check, Prettier, the real build and a look at what it built.

**Files:**

- Modify: `src/content/side-projects.yaml`, `src/content/about.md`, `README.md`, `docs/superpowers/notes/2026-12-24-roadmap.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`

**Interfaces:**

- Consumes: the `sideProjects` entry shape of Task 1 and the `about` front matter of Task 3.
- Produces: nothing another task uses.

- [ ] **Step 1: Write the side-project list**

`src/content/side-projects.yaml`, whole file (§6.1):

```yaml
- name: import-photos
  description: The Python prototype for AIM. A command-line tool that copies photos off a card or camera, reads each one's EXIF date and sorts them into folders by month. It has a pytest suite.
  repo: https://github.com/thomassouthcott/import-photos
- name: TTD-JUnit
  description: "University coursework in classic test-driven development: a small training-record manager in Java, written test first with JUnit. It is also the repository that earned me GitHub's Arctic Code Vault badge, for being in the 2020 archive."
  repo: https://github.com/thomassouthcott/TTD-JUnit
- name: Keybrook
  description: The hitbox for keyboard warriors.
  repo: https://github.com/thomassouthcott/Keybrook
- name: Elden-Ring-Fullscreen-Map
  description: A browser extension that opens the Elden Ring wiki's interactive map and restyles the page so the map fills the screen.
  repo: https://github.com/thomassouthcott/Elden-Ring-Fullscreen-Map
```

Prettier decides the quotes round the second description. The words do not change.

- [ ] **Step 2: Write the About page's content**

`src/content/about.md`, whole file (§6.2 to §6.4). The work history says only what Thomas has said or written themselves, so do not add to it:

```markdown
---
# Claude drafted this file on 2026-12-25 from what Thomas said that day, from their public
# repositories and from the original design. Every line is theirs to change. A value that starts
# with TODO(thomas) is one only they can give, and the page shows it until they do.
history:
  - employer: Volue
    title: 'TODO(thomas): your job title at Volue'
    period: January 2025 to now
    summary: The UK energy market, mainly the Balancing Mechanism.
  - employer: Cubic Transportation
    title: 'TODO(thomas): your job title at Cubic'
    period: 'TODO(thomas): the years you were at Cubic'
    points:
      - A custom BDD framework in C#, run from the command line.
      - C++ tested with GoogleTest, with protobuf and memory manipulation.
      - BDD tests across several Spring frameworks.
      - Coaching developers in test-driven development, with my university coursework as the examples.
skills:
  - group: Test automation
    items: [Cypress, Playwright, Selenium, Vitest, pytest, JUnit, GoogleTest, Pester, BDD, TDD]
  - group: Languages
    items: [TypeScript, Python, Java, 'C#', C++, PowerShell]
  - group: Build and delivery
    items: [Docker, Jenkins, SonarQube]
---

I'm a QA engineer, and most of what I build is test automation. Since January 2025 I have worked at Volue, in the UK energy market, mainly on the Balancing Mechanism.

Outside work I build and ship my own software as hotdog.studio. The finished things are under [Products](/products), and the smaller ones are under [Side projects](/side-projects).
```

- [ ] **Step 3: Check the content and build the real site**

```bash
npx prettier --write src/content/side-projects.yaml src/content/about.md
npm run lint
PHOTOS_DIR=fixtures/photos npm run build
```

Expected: both exit 0. Then look at what was built:

| Command | Expected |
| --- | --- |
| `test ! -e dist/work && echo gone` | `gone` |
| `ls dist/side-projects` | `index.html` only: the one case study is a draft, so it has no page. |
| `grep -o -e ">import-photos<" -e ">TTD-JUnit<" -e ">Keybrook<" -e ">Elden-Ring-Fullscreen-Map<" dist/side-projects/index.html` | The four names, in that order. |
| `grep -c -e "AutoStreamDeck" -e "one-liner" -e "Cypress framework" dist/side-projects/index.html dist/index.html` | 0 for both files. |
| `grep -c "TODO(thomas)" dist/side-projects/index.html` | 0. The home page is not asked: its hero still shows the placeholders of `src/site.config.ts`. |
| `grep -o "TODO(thomas)" dist/about/index.html \| wc -l` | 3: two job titles and one period. |
| `grep -o -e ">Volue<" -e ">Cubic Transportation<" dist/about/index.html` | Both, Volue first. |
| `grep -c -e 'style="' -e "<script" -e "<style" dist/about/index.html dist/side-projects/index.html` | 0 for both files. |

Then run `npm run build:fixtures`, so that the generated photo files are the fixture build's again.

- [ ] **Step 4: Commit the content**

```bash
git add src/content/side-projects.yaml src/content/about.md
git commit -m "docs: write the side-project list and draft the About page's words"
```

- [ ] **Step 5: Bring the README into line**

In `README.md`:

- First paragraph: `of case studies, product pages, photography albums and a public quality report` becomes `of product pages, side projects, an About page, photography albums and a public quality report`.
- "Viewing the site", first bullet: `It uses made-up case studies that cover every source label, and made-up products,` becomes `It uses made-up products, side projects, case studies that cover every source label and a made-up work history,`.
- "Writing content", the first bullet becomes:

```markdown
- `src/content/` holds the product pages (`src/content/products/`, one Markdown file each, named by its address under `/products`, with the product's screenshots in a folder of the same name beside it), the side projects (`src/content/side-projects.yaml`, a list of names, descriptions and repositories, and `src/content/case-studies/`, one Markdown file for each side project that has a write-up, named by its address under `/side-projects`) and the About page (`src/content/about.md`: the work history and the skills in its front matter, the bio in its body).
```

- Under "When you write a case study:", add two bullets after the four that are there:

```markdown
- The body has no required sections. `order` places the study in the side-project list, lowest first, ahead of the projects from `side-projects.yaml`.
- Keep at least one file in `src/content/case-studies/`, even a draft. The content check fails on a folder with none.
```

- After the product-page bullets and before "After editing, run `npm run format`", add:

```markdown
When you edit the About page:

- `history` is a list of roles, shown in file order, so put the newest first. A role needs `employer`, `title` and `period`. `summary` and `points`, a list, are optional.
- `skills` is a list of groups. A group needs a `group` name and at least one of `items`.
- The keys are strict, as a case study's are.
- Nothing checks `about.md` or `side-projects.yaml` for `TODO(thomas)`, and the pages show one where they find it. Read both pages before a deploy.
```

- [ ] **Step 6: Bring the roadmap into line**

In `docs/superpowers/notes/2026-12-24-roadmap.md`:

- Row 3 of the table, "State" cell: `About is built, with the Side projects section that replaced Work, on branch about-and-side-projects (2026-12-25). See the [design](../specs/2026-12-25-about-and-side-projects-design.md): Thomas gave the direction, and the calls Claude made without them are in its §10. Merging and pushing are theirs. The 404 page, /quality, SEO and metadata remain.` Put the branch name and `/quality` in backticks.
- Row 7, "What it delivers" cell: `Thomas's own words: the job titles, dates and bio on the About page, and the Cypress write-up read and committed.`
- After the "Step 2: product pages" section, add a section headed `## Step 3: the About page and side projects` that says, in this order: Thomas gave the direction on 2026-12-25 (the Work section holds only side projects, with a write-up of Reel Raffle's Cypress framework as the one exception; work for employers goes in a work history; the work history belongs on the About page with the skills); side projects have a page at `/side-projects` and follow Products in the header and on the home page, and `/work` is gone; the About page holds the bio, the work history, the skills, the CV link and the contact links; the list is import-photos (the prototype for AIM), TTD-JUnit, Keybrook and Elden-Ring-Fullscreen-Map, and AutoStreamDeck is removed; what Claude decided without them is in the design's §10.
- "Step 4", the bullet about the bio becomes: `the About page in src/content/about.md: their job titles and Cubic's dates, which are TODO(thomas) values the page shows, and the bio, work history and skills that Claude drafted, read and corrected;` with the path and the placeholder in backticks.
- "Step 4", the bullet about the side-project list becomes: `the side-project list in src/content/side-projects.yaml, read: Claude wrote three of its four descriptions;`
- "Step 4", add after the Reel Raffle bullet: `the Cypress write-up, read and committed. It is written but left out of git, for the reason Reel Raffle's page is (the About design, §6.5). Until it is committed the site lists four side projects and no write-up;`
- "Step 5", `the "Other things I build" list` becomes `the side-project list`.

- [ ] **Step 7: Bring the follow-ups note into line**

In `docs/superpowers/notes/2026-10-17-m1-followups.md`:

- The bullet that begins `**Real-mode /work** shows no empty-state copy` gains at its end: `**Closed 2026-12-25:** /work is gone, and /side-projects always lists the projects of side-projects.yaml.`
- The bullet `Extend the scaffold checks to the prompt in src/content/about.md and the TODO(thomas) in src/content/other-projects.yaml.` becomes: `Extend the scaffold checks to src/content/about.md and src/content/side-projects.yaml. The About page shows a TODO(thomas) from its front matter, and nothing fails the build on one (the About design, §5.4).`
- The bullet that begins `**The side-project list repeats a product under its old name.**` gains at its end: `**Closed 2026-12-25:** AutoStreamDeck was removed from the list.`
- At the end of the file, add a section headed `## About page and side projects (2026-12-25)` with these bullets: the headshot is in the schema and is not drawn yet (design §12); the 404 page, `/quality`, SEO and metadata are the rest of roadmap step 3; the browser tests never see real content, so a `style` attribute or a script in the real About page or a real case study, such as one from a Markdown table with aligned columns in the bio, is caught only by the hand check Task 4 of the plan made, until the built-site gates of roadmap step 6; the CV button on `/about` and in the hero points at `public/cv/thomas-southcott-cv.pdf`, which is not in the repository yet.

Keep each path and placeholder in backticks, as the rest of the note does.

- [ ] **Step 8: Check and commit the documents**

```bash
npx prettier --write README.md
npm run lint
git add README.md docs/superpowers/notes/2026-12-24-roadmap.md docs/superpowers/notes/2026-10-17-m1-followups.md
git commit -m "docs: describe the side-projects section and the About page"
```

Expected: lint exits 0. `docs/` is outside Prettier's reach, so only the README is formatted.

---

## After the last task

These are for the person running the plan, not for a task's implementer.

1. The whole-branch review, its one fix pass and a scoped re-review.
2. The write-up of §6.5 is laid over `src/content/case-studies/cypress-framework.md` from its copy outside git, formatted with Prettier at that path, and left uncommitted. `npm run lint` must still exit 0 with it in place: it is a draft, so the content check skips it.
3. The gates once more on the final tree, and the real build.

## What changed after this plan was written

Added 2026-12-25, when the branch was finished. The plan above stands as it was written, apart from the three corrections the pre-flight scan made before Task 1 (`sectionHeadings()` has one home, in `cypress/pages/site.ts`; Task 3's Step 12 counts each heading's own text; the stale-collection constraint names the three cache folders).

- **Task 2, Step 12.** The leftover search returns three lines, not two. The third is the name of the home page's test, "... and no Featured work", which stays.
- **Task 3, Step 12.** The real build first failed on `/about`: Astro's content store still held the About entry as the old schema had parsed it. Building once with `--force` cleared it. The README's "Viewing the site" section says why.
- **Task 4.** The README no longer counts the browser tests by hand. "Of 98" had gone stale within this branch, and it now reads "out of more than a hundred in each pass".
- **The whole-branch review** found no defect in the code that ships. Its one fix pass:
  - pinned what three tests' names and the design promise: a draft with `featured` or `featuredOrder` is rejected too, the contact links come after the CV button, and a role's parts are in the order of design §4.5. The unit suite has 707 tests;
  - listed the fixture projects out of name order, so that a sort by name would fail the browser tests;
  - gave a role's points solid bullets, gave `region()` one home in `cypress/pages/site.ts`, renamed `LinkList.astro`'s class, and corrected comments, the roadmap, the follow-ups note and the README;
  - changed "earned me" to "got me" in the TTD-JUnit line, in the content and in design §6.1.
- **"After the last task", item 2, was not done as written,** and nor was the Global Constraints line it rests on. The write-up is not laid over the stub: a changed tracked file is picked up by `git commit -a`, and git will not switch branches over it. The text stays outside git, the follow-ups note says where it is and how to lay it in, and design §6.5 and §13 say the same.
