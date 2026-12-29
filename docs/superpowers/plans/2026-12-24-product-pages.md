# Product Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Products section to hotdog.studio: an index at `/products`, a page for each product with real screenshots and a section on how it is tested, product cards on the home page and a strip on `/work`, with the content of three of the four products committed.

**Architecture:** A `products` content collection with a strict schema, pure helpers in `src/lib/products.ts`, three new components and two new pages. The content check gains product rules by sharing its Markdown parsing with the case-study rules. Screenshots are PNG files beside each product's Markdown, turned into AVIF and WebP at build time by Astro's image service through `<Picture>`, with no script and no inline style. The Cypress suite gains pages, actions and specs for the two new pages and keeps its three layers.

**Tech Stack:** Astro 7.4 (content collections, `astro:assets`), TypeScript 6, Zod 4 through `astro/zod`, Vitest 5 with the Astro Container API and linkedom, Cypress 16, ESLint 10, Prettier 3, sharp. No new dependency.

**Spec:** [docs/superpowers/specs/2026-12-24-product-pages-design.md](../specs/2026-12-24-product-pages-design.md). The [original site spec](../specs/2026-10-14-hotdog-studio-portfolio-design.md) governs everything the design does not mention.

## Global Constraints

These bind every task. A section sign (§) refers to the design.

**What the site allows (§4.6)**

- No client-side JavaScript on any page this plan adds or changes.
- No `style` attribute and no `<style>` element in served HTML. The Content Security Policy is `style-src 'self'`.
- Images come from the site itself, or from `img.shields.io` and `github.com` for badges.
- `lang="en-GB"`. British English in every page, comment, commit message and document. The noun is spelt `licence`.
- One `h1` on a page.
- A 16px gutter and no sideways scroll at 320px.
- Mustard (`--color-accent`) only for links, focus rings and badges.
- System fonts. Link and button targets at least 24px tall, and 44px for the main button.

**Addresses and navigation (§4.1)**

- `/products` is the index. A product's page is `/products/<slug>`, where `<slug>` is its Markdown file's name without `.md`.
- The header reads **Work, Products, Photos, About**, in that order.

**The content model (§5)**

- Front matter keys: `name`; `tagline` (at most 80 characters); `summary` (at most 160); `kind` (at most 40); `repo` (optional web link); `licence` (required with `repo`, not allowed without); `action` (`{ label, href }`); `links` (optional list of `{ label, href }`); `stack` (at least one); `badges` (optional, only with `repo`); `screenshots` (at least one `{ src, alt, caption? }`, the first is the lead); `order` (whole number, required); `draft` (false when absent).
- The schema is strict. A rule that spans two keys is reported on the key that needs fixing.
- The body has exactly three `h2` sections, in this order: `What it does`, `How it's built`, `How it's tested`. A straight or a curly apostrophe both count.

**Reel Raffle is never committed (§12.9)**

- No task creates, stages or commits `src/content/products/reel-raffle.md` or anything under `src/content/products/reel-raffle/`. If either is in the working tree, leave it alone and do not stage it.

**How to work**

- Run every command from the repository root, in Git Bash. If a tool prints the root with a lower-case drive letter, `cd` to it spelt with an upper-case one first: Vitest fails on a lower-case drive letter.
- Test first. Write the failing test, run it, and see it fail for the reason the step gives before writing the code.
- Commit by naming the files: `git add <path> <path>`. Never `git add -A`, `git add .` or `git commit -a`. Never push. Commit messages use the repository's Conventional Commit prefixes (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`).
- Install nothing. If `node_modules` is missing something, stop and report it.
- Do not edit anything under `docs/superpowers/specs/`.
- Never leave a server running. `npm run test:e2e` starts and stops its own preview server on port 4321 and refuses to start if anything answers there.
- The Cypress suite keeps three layers, and lint enforces them: pages (`cypress/pages/`) only query and read, actions (`cypress/actions/`) only act, specs (`cypress/e2e/`) only assert. A spec never uses `cy` or `Cypress`, never calls `.invoke()` and never picks by position. Import each module as a namespace whose name ends in `Page` or `Actions`. A page function that names one thing ends in a strict query (`oneByRole`, `oneByText`, `getOne`, `findOne`).

**What passing looks like**

| Command | Passing |
| --- | --- |
| `npm run lint` | Exit code 0. |
| `npm run test:unit` | Every test passes. |
| `npm run build:fixtures` | Exit code 0. |
| `npm run test:e2e` | Four passes, 0 failed. Pending tests: 0 in `chrome`, 1 in `firefox`, 0 in `chrome-phone`, 5 in `webkit`. Build the fixtures first: the suite serves `dist-fixtures/`. |

The number of browser tests in each pass is 66 before this plan, 66 after Task 4, 90 after Task 6, 93 after Task 7, 96 after Task 12 and 98 after Task 13. The pending counts never change.

From Task 3 until Task 8, `npm run check:content` and `npm run build` fail in real mode with `src/content/products: directory not found`. That is the rule of §5.3 doing its job: the first real product arrives in Task 8. Fixture mode passes throughout.

## Review Focus

What the design implies and a person is most likely to trip over, most likely first. Each has a test in the task named.

1. **A screenshot retaken with a tool that writes metadata** (a text chunk naming the software or the user, EXIF, a colour profile naming the monitor). The site strips metadata from photos, so a reader expects none here either. Task 3 adds a unit test over every PNG under both products folders, with a control that shows the check can fail. The test allows only the chunk types that make up the picture, so metadata of a kind nobody listed fails as well.
2. **A tall screenshot as a product's lead, or as its only screenshot** (a phone capture). The lead must stay inside the window and must not push the page sideways, and a page with one screenshot must have no empty gallery. Task 5 covers the markup; Task 6 covers the layout with the fixture `fixture-private`, whose only screenshot is 780 by 1688.
3. **The longest button label and a four-item header at 320px.** They must wrap, not scroll. The fixture's button label is longer than any real one, and Task 6 adds the three product addresses to the 320px test.
4. **A product with only the required keys.** No empty link row, caption, gallery list or badge container. Tasks 4 and 5 assert each absence in a unit test, beside a control that finds the element when the key is present.
5. **A real page that carries a `style` attribute or a script**, for example from a Markdown table with aligned columns (§7). The browser tests see only the fixture build, so nothing committed can catch this in real content. Tasks 8 to 10 each check the built real page by hand, and Task 11 records the gap in the follow-ups note for the built-site gates of roadmap step 6.

## File map

**New**

| File | What it is for |
| --- | --- |
| `src/lib/products.ts` | Pure helpers: addresses, sorting, source labels, the lead screenshot, the image quality. |
| `src/lib/product-entries.ts` | `getVisibleProducts()`: the products this build shows, sorted. |
| `scripts/content/markdown-file.ts` | What both content checks share: reading a Markdown file, the per-file messages, scanning directories. |
| `scripts/content/product-rules.ts` | The product rules of §5.3. |
| `scripts/content/check-products.ts` | The command-line entry for the product rules. |
| `scripts/fixtures/make-product-shots.ts` | Regenerates the fixture screenshots. |
| `fixtures/content/products/` | Three fixture products and four generated screenshots. |
| `tests/support/png-chunks.ts` | Reads a PNG's chunk types, for the metadata test. |
| `src/components/LinkStrip.astro` | A headed strip of links with a line of text each. Replaces `OtherProjects.astro`. |
| `src/components/ProductCard.astro` | A product on the index and the home page. |
| `src/components/ProductHeader.astro` | The top of a product page. |
| `src/components/ProductShots.astro` | The lead screenshot and the gallery. |
| `src/pages/products/index.astro`, `src/pages/products/[slug].astro` | The two new pages. |
| `cypress/pages/products.ts`, `cypress/pages/product.ts` | What the two pages show. |
| `cypress/actions/products.ts`, `cypress/actions/product.ts` | What a visitor does on them. |
| `cypress/e2e/products.cy.ts`, `cypress/e2e/product.cy.ts` | What should happen. |
| `src/content/products/` | `cli-scroll-menu.md`, `aim.md`, `open-macro-builder.md`, each with a folder of screenshots and that folder's `README.md`. |

**Changed:** `src/lib/content-schemas.ts`, `src/content.config.ts`, `scripts/content/case-study-rules.ts`, `package.json`, `src/styles/global.css`, `src/components/Hero.astro`, `SourceBadge.astro`, `SourceBlock.astro`, `CaseStudyCard.astro`, `AlbumCard.astro`, `CaseStudyHeader.astro`, `src/lib/nav.ts`, `src/lib/work.ts`, `src/pages/index.astro`, `src/pages/work/index.astro`, `src/pages/work/[slug].astro`, the Cypress `site`, `home` and `work` modules and the `home`, `work`, `layout` and `case-study` specs, `README.md`, and the two notes under `docs/superpowers/notes/`.

**Removed:** `src/components/OtherProjects.astro`, `src/components/ReelRaffleCard.astro`, their two unit tests, and `REEL_RAFFLE_SLUG` and `reelRaffleCaseStudyHref` in `src/lib/work.ts`.

**Left alone:** the case-study collection and its rules' behaviour, `src/content/work/`, and the fixture case study `fixtures/content/work/reel-raffle.md`.

Tasks 12 and 13 were added during the run, after this map was written. Their files are listed in those tasks, and the section at the end of this plan lists what the last fix pass changed.

## Outside the tasks

Work for whoever runs the plan, not for a task's implementer. None of it makes a commit of its own, except a fix.

**Before Tasks 8 to 10.** Each of those tasks installs a real product's page, and installs it as written: the words are not the implementer's to choose. So, before each is dispatched, write that product's page from its fact sheet, by the copy rules of §7, with its front matter, alt text and captions. Leave it, with the note for its screenshot folder, in the git-ignored research folder as `page.md` and `shots-readme.md`:

| Product            | Folder under `.superpowers/research/product-pages/` |
| ------------------ | --------------------------------------------------- |
| CliScrollMenu      | `cliScrollMenu/`                                    |
| AIM                | `aim/`                                              |
| Open Macro Builder | `Open-Macro-Builder/`                               |

Each folder already holds `facts.md`, which is what was read about the product and where each fact came from, and `shots/`, the pictures with a note of how each was taken.

**After the last task.**

1. **Look at the pages.** No test can say whether a page looks right. Serve the fixture build and look at `/products`, both product pages, the home page and `/work`, at a desktop width and at 320px. Then run the real content under `npm run dev` and look at each real product page. On each, compare a screenshot's small text with the same text in the source PNG at the same size: §13 requires it to be as readable, and the quality is to be raised until it is. Anything wrong goes back through an implementer and a review, as a task does.
2. **Review the whole branch**, as the method running this plan describes.
3. **Write Reel Raffle's page, and do not commit it.** `src/content/products/reel-raffle.md`, with `home.png`, `how-it-works.png`, `features.png` and a `README.md` in `src/content/products/reel-raffle/`, go into the working tree untracked, with a second copy under `.superpowers/`. Its front matter follows §8: `order: 1`, kind `Web app`, no `repo`, the button `Open reelraffle.org` to `https://reelraffle.org`, and the links `How it works` and `Features`. It is written as a draft (`draft: true`), with a `TODO(thomas)` placeholder beside each part that comes from the private repository: the stack, the build and test sections, and the sentence about AI assistance. So no build shows it while it is a draft, and the content check fails the build if the flag comes off before Thomas has dealt with each placeholder. That keeps it off the site even if the file is committed by accident. It does not keep it out of the repository's history, which is why it stays untracked. It is formatted with Prettier, so that `npm run lint` passes with it in the tree, and it is fact-checked against its fact sheet by a reviewer who changes nothing.
4. **Hand over.** The branch is local. Merging it, pushing it and deploying it are Thomas's decisions.

---

### Task 1: The product schema and its helpers

**Files:**

- Modify: `src/lib/content-schemas.ts`
- Create: `src/lib/products.ts`
- Test: `tests/unit/content-schemas.test.ts` (add to it), `tests/unit/products.test.ts` (new)

**Interfaces:**

- Consumes: `nonEmpty()`, `WEB_URL_ERROR` and `badgeSchema`, already in `src/lib/content-schemas.ts`; the `Source` type from the same file.
- Produces, in `src/lib/content-schemas.ts`:
  - `linkSchema`: `z.strictObject({ label: nonEmpty(), href: z.httpUrl({ error: WEB_URL_ERROR }) })`, and `type ProductLink = z.output<typeof linkSchema>`.
  - `productSchema<I extends z.ZodType>(image: I)`: a strict object with a `superRefine`, built the way `caseStudySchema` is. `image` is the schema of one screenshot's `src`: Astro's `image()` in the collection, `z.string()` in tests.
- Produces, in `src/lib/products.ts`:
  - `type ProductLike = { id: string; data: { name: string; order: number } }`
  - `productHref(id: string): string`
  - `sortProducts<T extends ProductLike>(products: readonly T[]): T[]`
  - `otherProducts<T extends ProductLike>(products: readonly T[], id: string): T[]`
  - `productSourceLabel(repo: string | undefined): 'Open source' | 'Private source'`
  - `productSource(repo: string | undefined): Source` (`'public'` with a repo, `'private'` without: what `SourceBlock` takes)
  - `leadScreenshot<T>(screenshots: readonly T[]): T`

- [ ] **Step 1: Write the failing schema tests**

Add `productSchema` to the import from `../../src/lib/content-schemas` in `tests/unit/content-schemas.test.ts`, and add this at the end of the file. It reuses the file's own `REPO` and `unknownKeyIssue`.

```ts
const product = productSchema(z.string());
// Not the fixtures' values, so a schema that hard-codes them can't pass.
const validProduct = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  action: { label: 'Get it', href: 'https://example.com/tide-tracker' },
  stack: ['Go'],
  screenshots: [{ src: './tide-tracker/main.png', alt: 'The tide table for Whitby.' }],
  order: 1,
};
const productIssues = (input: object) =>
  product.safeParse({ ...validProduct, ...input }).error?.issues ?? [];
const productPaths = (input: object) => productIssues(input).map((i) => i.path.join('.'));
const withoutKey = (key: string) =>
  Object.fromEntries(Object.entries(validProduct).filter(([name]) => name !== key));
const OPEN = { repo: REPO, licence: 'MIT' };
const releaseBadge = {
  label: 'release',
  src: 'https://img.shields.io/badge/release-v1-blue',
  href: REPO,
};

describe('productSchema: required keys', () => {
  it('accepts a product with only the required keys, and defaults draft to false', () => {
    const parsed = product.parse(validProduct);
    expect(parsed.draft).toBe(false);
    expect([parsed.repo, parsed.licence, parsed.links, parsed.badges]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
  it.each(['name', 'tagline', 'summary', 'kind', 'action', 'stack', 'screenshots', 'order'])(
    'requires %s',
    (key) => {
      const issues = product.safeParse(withoutKey(key)).error?.issues ?? [];
      expect(issues.map((i) => i.path.join('.'))).toEqual([key]);
    },
  );
  it.each([
    ['tagline', 80],
    ['summary', 160],
    ['kind', 40],
  ] as const)('%s takes %i characters and not one more', (key, max) => {
    expect(productPaths({ [key]: 'x'.repeat(max) })).toEqual([]);
    expect(productPaths({ [key]: 'x'.repeat(max + 1) })).toEqual([key]);
  });
  it.each(['name', 'tagline', 'summary', 'kind'])('rejects an empty %s', (key) => {
    expect(productPaths({ [key]: '' })).toEqual([key]);
  });
  it('requires at least one stack entry and one screenshot, and no empty stack entry', () => {
    expect(productPaths({ stack: [] })).toEqual(['stack']);
    expect(productPaths({ stack: [''] })).toEqual(['stack.0']);
    expect(productPaths({ screenshots: [] })).toEqual(['screenshots']);
  });
  it('requires order to be a whole number', () => {
    expect(productPaths({ order: 1.5 })).toEqual(['order']);
    expect(productPaths({ order: '2' })).toEqual(['order']);
  });
});

describe('productSchema: repo, licence and badges', () => {
  it.each([
    [undefined, undefined, true],
    [REPO, 'MIT', true],
    [REPO, undefined, false],
    [undefined, 'MIT', false],
  ])('repo=%s with licence=%s is valid: %s', (repo, licence, valid) => {
    expect(product.safeParse({ ...validProduct, repo, licence }).success).toBe(valid);
  });
  it('reports a missing licence, and one with no repo, on the licence key, and says why', () => {
    expect(productIssues({ repo: REPO }).map((i) => [i.path.join('.'), i.message])).toEqual([
      ['licence', 'licence is required when the product has a repo'],
    ]);
    expect(productIssues({ licence: 'MIT' }).map((i) => [i.path.join('.'), i.message])).toEqual([
      ['licence', 'licence is only allowed when the product has a repo'],
    ]);
  });
  it('rejects the American spelling instead of dropping it, and names the key', () => {
    expect(productIssues({ repo: REPO, license: 'MIT' })).toContainEqual(
      unknownKeyIssue('license'),
    );
  });
  it.each(['javascript:alert(1)', 'mailto:me@example.com', 'github.com/example/tide-tracker'])(
    'rejects the non-web repo %s',
    (repo) => expect(productPaths({ repo, licence: 'MIT' })).toEqual(['repo']),
  );
  it('allows badges only with a repo, and reports them on the badges key', () => {
    expect(productPaths({ ...OPEN, badges: [releaseBadge] })).toEqual([]);
    expect(productPaths({ badges: [releaseBadge] })).toEqual(['badges']);
    expect(productPaths({ badges: [] })).toEqual(['badges']);
    expect(productIssues({ badges: [] }).map((i) => i.message)).toEqual([
      'badges are only allowed when the product has a repo',
    ]);
  });
  it('holds a badge to the badge hosts, and names the badge that is wrong', () => {
    const elsewhere = { ...releaseBadge, src: 'https://example.com/badge.svg' };
    expect(productPaths({ ...OPEN, badges: [releaseBadge, elsewhere] })).toEqual(['badges.1.src']);
  });
});

describe('productSchema: action and links', () => {
  it('requires a label and a web link for the action', () => {
    expect(productPaths({ action: { label: 'Get it' } })).toEqual(['action.href']);
    expect(productPaths({ action: { label: '', href: 'https://example.com' } })).toEqual([
      'action.label',
    ]);
    expect(productPaths({ action: { label: 'Get it', href: 'javascript:alert(1)' } })).toEqual([
      'action.href',
    ]);
  });
  it('rejects a key it does not know inside a link', () => {
    const action = { label: 'Get it', href: 'https://example.com', title: 'x' };
    expect(productIssues({ action })).toEqual([
      expect.objectContaining({ code: 'unrecognized_keys', keys: ['title'], path: ['action'] }),
    ]);
  });
  it('accepts extra links, an empty list included, and names the link that is wrong', () => {
    const wiki = { label: 'Wiki', href: 'https://example.com/wiki' };
    expect(productPaths({ links: [wiki] })).toEqual([]);
    expect(productPaths({ links: [] })).toEqual([]);
    expect(productPaths({ links: [wiki, { label: 'Docs', href: 'docs.example.com' }] })).toEqual([
      'links.1.href',
    ]);
  });
});

describe('productSchema: screenshots', () => {
  it('requires alt text, and lets a caption be left out but not left empty', () => {
    expect(productPaths({ screenshots: [{ src: './a.png' }] })).toEqual(['screenshots.0.alt']);
    expect(productPaths({ screenshots: [{ src: './a.png', alt: '' }] })).toEqual([
      'screenshots.0.alt',
    ]);
    expect(productPaths({ screenshots: [{ src: './a.png', alt: 'A.', caption: 'One.' }] })).toEqual(
      [],
    );
    expect(productPaths({ screenshots: [{ src: './a.png', alt: 'A.', caption: '' }] })).toEqual([
      'screenshots.0.caption',
    ]);
  });
  it('validates each src with the schema it is given', () => {
    const issues = productSchema(z.number()).safeParse(validProduct).error?.issues ?? [];
    expect(issues.map((i) => i.path.join('.'))).toEqual(['screenshots.0.src']);
  });
  it('rejects a misspelt key in a screenshot, such as Alt, and names it', () => {
    expect(productIssues({ screenshots: [{ src: './a.png', Alt: 'A.' }] })).toContainEqual(
      expect.objectContaining({
        code: 'unrecognized_keys',
        keys: ['Alt'],
        path: ['screenshots', 0],
      }),
    );
  });
});

describe('productSchema: unknown keys', () => {
  it('rejects Draft: true, which would otherwise publish the product', () => {
    expect(productIssues({ Draft: true })).toEqual([unknownKeyIssue('Draft')]);
  });
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/unit/content-schemas.test.ts`
Expected: FAIL. `productSchema` is not exported yet, so the file stops with a `TypeError` saying it is not a function, and no test in it runs.

- [ ] **Step 3: Add `linkSchema` and `productSchema` to `src/lib/content-schemas.ts`**

Follow `caseStudySchema`: `z.strictObject`, then `.superRefine` with the same `report(field, message)` helper. The keys and their limits are in Global Constraints. `repo`, `licence`, `links` and `badges` are `.optional()`; `badges` is `z.array(badgeSchema)`; a screenshot is `z.strictObject({ src: image, alt: nonEmpty(), caption: nonEmpty().optional() })`; `order` is `z.int()`; `draft` is `z.boolean().default(false)`. The three cross-key messages, word for word:

```ts
'licence is required when the product has a repo'      // reported on 'licence'
'licence is only allowed when the product has a repo'  // reported on 'licence'
'badges are only allowed when the product has a repo'  // reported on 'badges'
```

Give `productSchema` a doc comment that says what `image` is and why the schema is strict, as `caseStudySchema`'s does.

- [ ] **Step 4: Run the schema tests and see them pass**

Run: `npx vitest run tests/unit/content-schemas.test.ts`
Expected: PASS, every test in the file, the existing ones included.

- [ ] **Step 5: Write the failing helper tests**

Create `tests/unit/products.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  leadScreenshot,
  otherProducts,
  productHref,
  productSource,
  productSourceLabel,
  sortProducts,
  type ProductLike,
} from '../../src/lib/products';

const p = (id: string, order: number, name = id): ProductLike => ({ id, data: { name, order } });
const ids = (products: readonly ProductLike[]) => products.map((product) => product.id);

describe('productHref', () => {
  it('links to the product under /products', () => {
    expect(productHref('cli-scroll-menu')).toBe('/products/cli-scroll-menu');
  });
});

describe('sortProducts', () => {
  it('sorts by order, lowest first, whatever the ids and names', () => {
    expect(ids(sortProducts([p('alpha', 3), p('beta', 1), p('gamma', 2)]))).toEqual([
      'beta',
      'gamma',
      'alpha',
    ]);
  });
  it('sorts orders as numbers, negative and zero included', () => {
    expect(ids(sortProducts([p('a', 10), p('b', -1), p('c', 0), p('d', 2)]))).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
  });
  it('breaks a tie on order by name, as a British reader would sort it', () => {
    const sorted = sortProducts([p('b', 1, 'Zebra'), p('a', 1, 'apple'), p('c', 1, 'Éclair')]);
    expect(sorted.map((product) => product.data.name)).toEqual(['apple', 'Éclair', 'Zebra']);
  });
  it('returns a new list and leaves the one it was given alone', () => {
    const given = [p('a', 2), p('b', 1)];
    const sorted = sortProducts(given);
    expect(ids(given)).toEqual(['a', 'b']);
    expect(sorted).not.toBe(given);
  });
  it('hands back the entries it was given, with every other field', () => {
    const entry = { ...p('a', 1), body: 'kept' };
    expect(sortProducts([entry])[0]).toBe(entry);
  });
});

describe('otherProducts', () => {
  it('leaves out the product with the given id and keeps the order of the rest', () => {
    expect(ids(otherProducts([p('a', 1), p('b', 2), p('c', 3)], 'b'))).toEqual(['a', 'c']);
  });
  it('matches the id exactly, not part of it', () => {
    expect(ids(otherProducts([p('aim', 1), p('aim-two', 2)], 'aim'))).toEqual(['aim-two']);
  });
  it('gives every product when none has the id, and none when it is the only one', () => {
    expect(ids(otherProducts([p('a', 1)], 'z'))).toEqual(['a']);
    expect(otherProducts([p('a', 1)], 'a')).toEqual([]);
  });
});

describe('productSourceLabel and productSource', () => {
  it('call a product with a repo open source', () => {
    expect(productSourceLabel('https://github.com/example/x')).toBe('Open source');
    expect(productSource('https://github.com/example/x')).toBe('public');
  });
  it('call a product without one private', () => {
    expect(productSourceLabel(undefined)).toBe('Private source');
    expect(productSource(undefined)).toBe('private');
  });
});

describe('leadScreenshot', () => {
  it('is the first screenshot', () => {
    expect(leadScreenshot(['one', 'two'])).toBe('one');
  });
  it('throws on an empty list, which the schema never lets through', () => {
    expect(() => leadScreenshot([])).toThrow('A product has at least one screenshot');
  });
});
```

- [ ] **Step 6: Run them and see them fail**

Run: `npx vitest run tests/unit/products.test.ts`
Expected: FAIL, because `src/lib/products.ts` does not exist.

- [ ] **Step 7: Write `src/lib/products.ts`**

The seven exports in Interfaces. `sortProducts` uses `toSorted`, comparing `data.order` and then `data.name` with `localeCompare(…, 'en-GB')`, as `src/lib/work.ts` does for titles. `leadScreenshot` exists because the project's TypeScript settings make `screenshots[0]` possibly `undefined`; it throws `new Error('A product has at least one screenshot')`. Give each export a one-line doc comment.

- [ ] **Step 8: Run everything**

Run: `npm run test:unit`
Expected: every test passes.

Run: `npm run lint`
Expected: exit code 0.

- [ ] **Step 9: Commit**

```bash
git add src/lib/content-schemas.ts src/lib/products.ts tests/unit/content-schemas.test.ts tests/unit/products.test.ts
git commit -m "feat: add the product schema and its helpers"
```

---

### Task 2: The product rules in the content check

**Files:**

- Create: `scripts/content/markdown-file.ts`, `scripts/content/product-rules.ts`, `scripts/content/check-products.ts`
- Modify: `scripts/content/case-study-rules.ts`
- Test: `tests/unit/product-rules.test.ts` (new). `tests/unit/case-study-rules.test.ts` is not edited: it is the proof that the case-study rules behave as before.

**Interfaces:**

- Consumes: nothing from Task 1.
- Produces, in `scripts/content/markdown-file.ts` (moved out of `case-study-rules.ts`, unchanged in behaviour):
  - `PROMPT_MARKER = '<!-- prompt:'` and `TODO_MARKER = 'TODO(thomas)'`
  - `type MarkdownFile = { data: Record<string, unknown>; h2s: string[]; hasPromptMarker: boolean; hasTodoMarker: boolean }`
  - `readMarkdownFile(file: string, source: string): MarkdownFile`. It strips a leading BOM, splits off the front matter (throwing `<file>: frontmatter is missing or not valid YAML`, with the YAML parser's reason and `cause` when there is one), reads the body's H2 headings in order, trimmed, with `’` written as `'`, finds `PROMPT_MARKER` in the body and `TODO_MARKER` anywhere in the file.
  - `scaffoldErrors(entry: { file: string; h2s: readonly string[]; hasPromptMarker: boolean; hasTodoMarker: boolean }, requiredH2s: readonly string[]): string[]`. The messages one published file can earn, in this order: its H2s, its prompt markers, its `TODO(thomas)` placeholders. The wording is the case-study rules' wording today, with the required headings joined by `, `.
  - `scanDirectories<T extends { draft: boolean }>(dirs: readonly string[], noun: string, parse: (file: string, source: string) => T, check: (entries: readonly T[]) => string[]): Promise<{ scanned: number; published: number; errors: string[] }>`. Today's `checkDirectories`, with the parser, the rules and the noun passed in. An empty directory reports `No <noun> files found in: <dir>`.
- Produces, in `scripts/content/product-rules.ts`:
  - `PRODUCT_H2S = ['What it does', "How it's built", "How it's tested"] as const`
  - `type ParsedProduct = { file: string; draft: boolean; order: number | undefined; h2s: string[]; hasPromptMarker: boolean; hasTodoMarker: boolean }`
  - `parseProduct(file: string, source: string): ParsedProduct`
  - `checkProducts(products: readonly ParsedProduct[]): string[]`
  - `checkProductDirectories(dirs: readonly string[]): Promise<{ scanned: number; published: number; errors: string[] }>`
- `scripts/content/case-study-rules.ts` keeps every export it has (`REQUIRED_H2S`, `ParsedStudy`, `parseStudy`, `checkStudies`, `checkDirectories`) and every message, byte for byte.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/product-rules.test.ts`:

```ts
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  PRODUCT_H2S,
  checkProductDirectories,
  checkProducts,
  parseProduct,
} from '../../scripts/content/product-rules';

const sections = (titles: readonly string[]) => titles.map((h) => `## ${h}\n\nText.\n`).join('\n');
const SECTIONS = sections(PRODUCT_H2S);
const md = (front: string, body = SECTIONS) => `---\n${front}\n---\n\n${body}`;
const parsed = (file: string, front: string, body?: string) => parseProduct(file, md(front, body));
const ordered = (file: string, order: number) => parsed(file, `name: ${file}\norder: ${order}`);

const H2_RULE = `H2 sections must be exactly What it does, How it's built, How it's tested (in that order)`;
const PROMPT_MARKER_RULE =
  'remove the scaffold prompt markers (<!-- prompt: … -->) before publishing';
const TODO_RULE = 'replace the TODO(thomas) placeholders before publishing';

describe('PRODUCT_H2S', () => {
  it('names the three sections, in order', () => {
    expect(PRODUCT_H2S).toEqual(['What it does', "How it's built", "How it's tested"]);
  });
});

describe('parseProduct', () => {
  it('reads the draft flag, the order and the H2s in order', () => {
    expect(ordered('a.md', 2)).toEqual({
      file: 'a.md',
      draft: false,
      order: 2,
      h2s: [...PRODUCT_H2S],
      hasPromptMarker: false,
      hasTodoMarker: false,
    });
  });
  it('counts draft only when it is exactly true, and order only when it is a number', () => {
    expect(parsed('a.md', 'name: A\ndraft: "true"\norder: "2"')).toMatchObject({
      draft: false,
      order: undefined,
    });
    expect(parsed('a.md', 'name: A\ndraft: true\norder: 2')).toMatchObject({
      draft: true,
      order: 2,
    });
  });
  it('accepts a curly apostrophe in the two headings that have one', () => {
    const curly = parsed('a.md', 'name: A\norder: 1', SECTIONS.replaceAll("'", '’'));
    expect(curly.h2s).toEqual([...PRODUCT_H2S]);
  });
  it('counts only H2s: not a sub-heading, and not a ## line inside a code sample', () => {
    const body = `${SECTIONS}\n### A sub-heading\n\n\`\`\`powershell\n## not a heading\n\`\`\`\n`;
    expect(parsed('a.md', 'name: A\norder: 1', body).h2s).toEqual([...PRODUCT_H2S]);
  });
  it('finds a prompt marker in the body, and a TODO(thomas) anywhere in the file', () => {
    const prompted = parsed('a.md', 'name: A\norder: 1', `${SECTIONS}\n<!-- prompt: more -->\n`);
    expect([prompted.hasPromptMarker, prompted.hasTodoMarker]).toEqual([true, false]);
    const todo = parsed('a.md', "name: A\nsummary: 'TODO(thomas): one line'\norder: 1");
    expect([todo.hasPromptMarker, todo.hasTodoMarker]).toEqual([false, true]);
  });
  it('reads a file with a UTF-8 BOM and CRLF endings the same as plain LF', () => {
    const plain = md('name: A\norder: 3');
    expect(parseProduct('a.md', `\uFEFF${plain.replaceAll('\n', '\r\n')}`)).toEqual(
      parseProduct('a.md', plain),
    );
  });
  it('names the file when the front matter is missing', () => {
    expect(() => parseProduct('a.md', SECTIONS)).toThrow(
      'a.md: frontmatter is missing or not valid YAML',
    );
  });
});

describe('checkProducts', () => {
  it('passes products with the three sections and different orders', () => {
    expect(checkProducts([ordered('a.md', 1), ordered('b.md', 2), ordered('c.md', 3)])).toEqual([]);
  });
  it('rejects an order two published products share, naming both files', () => {
    expect(checkProducts([ordered('a.md', 1), ordered('b.md', 2), ordered('c.md', 1)])).toEqual([
      'order 1 is used by more than one published product: a.md, c.md',
    ]);
  });
  it('reports shared orders lowest first', () => {
    const products = [ordered('a.md', 5), ordered('b.md', 5), ordered('c.md', 2), ordered('d.md', 2)];
    expect(checkProducts(products)).toEqual([
      'order 2 is used by more than one published product: c.md, d.md',
      'order 5 is used by more than one published product: a.md, b.md',
    ]);
  });
  it('leaves a product with no order to the schema, which requires one', () => {
    expect(checkProducts([parsed('a.md', 'name: A'), parsed('b.md', 'name: B')])).toEqual([]);
  });
  it('lists the H2s it found, or "none"', () => {
    const one = parsed('a.md', 'name: A\norder: 1', '## What it does\n\nText.\n');
    const none = parsed('b.md', 'name: B\norder: 2', 'Text only.\n');
    expect(checkProducts([one, none])).toEqual([
      `a.md: ${H2_RULE}; found: What it does`,
      `b.md: ${H2_RULE}; found: none`,
    ]);
  });
  it('rejects the three sections in the wrong order', () => {
    const body = sections(["How it's built", 'What it does', "How it's tested"]);
    expect(checkProducts([parsed('a.md', 'name: A\norder: 1', body)])).toEqual([
      `a.md: ${H2_RULE}; found: How it's built, What it does, How it's tested`,
    ]);
  });
  it('rejects a fourth section', () => {
    const body = sections([...PRODUCT_H2S, 'Roadmap']);
    expect(checkProducts([parsed('a.md', 'name: A\norder: 1', body)])).toEqual([
      `a.md: ${H2_RULE}; found: What it does, How it's built, How it's tested, Roadmap`,
    ]);
  });
  it('rejects leftover prompt markers and TODO(thomas) placeholders, in that order', () => {
    const marked = parsed(
      'a.md',
      "name: A\nsummary: 'TODO(thomas): one line'\norder: 1",
      `${SECTIONS}\n<!-- prompt: say more -->\n`,
    );
    expect(checkProducts([marked])).toEqual([
      `a.md: ${PROMPT_MARKER_RULE}`,
      `a.md: ${TODO_RULE}`,
    ]);
  });
  it('ignores a draft for every rule', () => {
    const draft = parsed(
      'draft.md',
      "name: D\nsummary: 'TODO(thomas)'\ndraft: true\norder: 1",
      '## Notes\n\n<!-- prompt: unfinished -->\n',
    );
    // The published product shares the draft's order, so the draft would trip all four rules.
    expect(checkProducts([ordered('a.md', 1), draft])).toEqual([]);
  });
  it('reports shared orders first, then each file in turn', () => {
    const bare = parsed('b.md', 'name: B\norder: 1', 'Text only.\n');
    const marked = parsed('c.md', 'name: C\norder: 2', `${SECTIONS}\n<!-- prompt: x -->\n`);
    expect(checkProducts([ordered('a.md', 1), bare, marked])).toEqual([
      'order 1 is used by more than one published product: a.md, b.md',
      `b.md: ${H2_RULE}; found: none`,
      `c.md: ${PROMPT_MARKER_RULE}`,
    ]);
  });
});

describe('checkProductDirectories', () => {
  let root: string;
  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'product-rules-'));
  });
  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });
  const dirWith = async (name: string, files: Record<string, string>) => {
    const dir = path.join(root, name);
    await fs.mkdir(dir, { recursive: true });
    for (const [file, text] of Object.entries(files)) await fs.writeFile(path.join(dir, file), text);
    return dir;
  };

  it('counts scanned and published files', async () => {
    const dir = await dirWith('products', {
      'a.md': md('name: A\norder: 1'),
      'b.md': md('name: B\ndraft: true\norder: 1'),
    });
    expect(await checkProductDirectories([dir])).toEqual({ scanned: 2, published: 1, errors: [] });
  });
  it('reports a missing directory as not found', async () => {
    const missing = path.join(root, 'nowhere');
    expect(await checkProductDirectories([missing])).toEqual({
      scanned: 0,
      published: 0,
      errors: [`${missing}: directory not found`],
    });
  });
  it('fails on a directory that holds no product', async () => {
    const empty = await dirWith('empty', {});
    expect(await checkProductDirectories([empty])).toEqual({
      scanned: 0,
      published: 0,
      errors: [`No product files found in: ${empty}`],
    });
  });
  it('does not take a screenshot folder, or the README inside it, for a product', async () => {
    const dir = await dirWith('products', { 'a.md': md('name: A\norder: 1') });
    await dirWith(path.join('products', 'a'), { 'README.md': '# How these were taken\n' });
    expect(await checkProductDirectories([dir])).toEqual({ scanned: 1, published: 1, errors: [] });
  });
  it('checks each directory as its own collection', async () => {
    const a = await dirWith('a', { 'one.md': md('name: One\norder: 1') });
    const b = await dirWith('b', { 'two.md': md('name: Two\norder: 1') });
    expect(await checkProductDirectories([a, b])).toEqual({ scanned: 2, published: 2, errors: [] });
  });
  it('turns a file it cannot parse into an error, ahead of the rule messages', async () => {
    const dir = await dirWith('products', {
      'a.md': 'no front matter\n',
      'b.md': md('name: B\norder: 1', 'Text only.\n'),
    });
    expect(await checkProductDirectories([dir])).toEqual({
      scanned: 2,
      published: 1,
      errors: [
        `${path.join(dir, 'a.md')}: frontmatter is missing or not valid YAML`,
        `${path.join(dir, 'b.md')}: ${H2_RULE}; found: none`,
      ],
    });
  });
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/unit/product-rules.test.ts`
Expected: FAIL, because `scripts/content/product-rules.ts` does not exist.

- [ ] **Step 3: Move the shared code into `scripts/content/markdown-file.ts`**

Move `PROMPT_MARKER`, `TODO_MARKER`, the front-matter splitting, the H2 reading and the directory scan out of `case-study-rules.ts` into the three functions in Interfaces, and make `case-study-rules.ts` call them: `parseStudy` builds a `ParsedStudy` from `readMarkdownFile`, `checkStudies` takes its per-file messages from `scaffoldErrors(study, REQUIRED_H2S)`, and `checkDirectories(dirs)` is `scanDirectories(dirs, 'case-study', parseStudy, checkStudies)`. Keep the comments that explain why (the BOM, the line count, the setext heading, the sorted names), moving each with its code.

- [ ] **Step 4: Prove the case-study rules are unchanged**

Run: `npx vitest run tests/unit/case-study-rules.test.ts`
Expected: PASS, every test, with the test file untouched (`git status --short tests/unit/case-study-rules.test.ts` prints nothing).

- [ ] **Step 5: Write `scripts/content/product-rules.ts`**

`parseProduct` builds a `ParsedProduct` from `readMarkdownFile`: `draft` is true only for exactly `true`, `order` is a number or `undefined`. `checkProducts` ignores drafts, reports each `order` that more than one published product has (lowest first, files in the order given) as `order <n> is used by more than one published product: <files joined by ", ">`, then adds `scaffoldErrors(product, PRODUCT_H2S)` for each published product in turn. `checkProductDirectories(dirs)` is `scanDirectories(dirs, 'product', parseProduct, checkProducts)`.

- [ ] **Step 6: Run the product-rule tests and see them pass**

Run: `npx vitest run tests/unit/product-rules.test.ts`
Expected: PASS.

- [ ] **Step 7: Write `scripts/content/check-products.ts`**

The twin of `check-case-studies.ts`: the directories are the command's arguments, or `<contentDir>/products` for the current `SITE_MODE` when there are none. It prints each error to stderr and sets exit code 1, or prints `check-products: <scanned> files, <published> published, OK`.

- [ ] **Step 8: See the command fail on a directory that is not there yet**

Run: `npx tsx scripts/content/check-products.ts fixtures/content/products; echo "exit $?"`
Expected: `fixtures/content/products: directory not found` and `exit 1`. Task 3 creates the directory.

- [ ] **Step 9: Run everything**

Run: `npm run test:unit`
Expected: every test passes.

Run: `npm run lint`
Expected: exit code 0.

- [ ] **Step 10: Commit**

```bash
git add scripts/content/markdown-file.ts scripts/content/product-rules.ts scripts/content/check-products.ts scripts/content/case-study-rules.ts tests/unit/product-rules.test.ts
git commit -m "feat: check products against the content rules"
```

---

### Task 3: The collection, its fixtures and the wiring

**Files:**

- Modify: `src/content.config.ts`, `package.json`
- Create: `src/lib/product-entries.ts`, `scripts/fixtures/make-product-shots.ts`, `tests/support/png-chunks.ts`
- Create: `fixtures/content/products/fixture-app.md`, `fixture-private.md`, `fixture-draft.md`, and the generated `fixtures/content/products/fixture-app/wide.png`, `second.png`, `tall.png` and `fixtures/content/products/fixture-private/tall-only.png`
- Test: `tests/unit/png-chunks.test.ts`, `tests/unit/product-screenshots.test.ts` (both new)

**Interfaces:**

- Consumes: `productSchema` and `sortProducts` (Task 1); `check-products.ts` (Task 2); `isVisible` in `src/lib/work.ts`; `makeFixtureImage` in `scripts/fixtures/fixture-image.ts`.
- Produces:
  - The `products` collection: `glob({ pattern: '*.md', base: `${base}/products` })` with `schema: ({ image }) => productSchema(image())`. An entry's `id` is its file name without `.md`.
  - `getVisibleProducts(): Promise<CollectionEntry<'products'>[]>` in `src/lib/product-entries.ts`: the products this build shows (drafts only under `astro dev`), sorted with `sortProducts`.
  - In `tests/support/png-chunks.ts`: `PICTURE_CHUNKS = ['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'sRGB', 'gAMA', 'cHRM', 'pHYs']` (the chunk types a screenshot may hold), `chunkTypes(png: Buffer): string[]` and `metadataChunks(png: Buffer): string[]` (every chunk type that is not in `PICTURE_CHUNKS`, in file order).
  - npm scripts: `fixtures:products`, and product checks in `check:content` and `lint`.
  - The fixture products the browser tests of Tasks 6 and 7 assert, word for word as below.

- [ ] **Step 1: Write the failing test for the PNG reader**

Create `tests/unit/png-chunks.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { PICTURE_CHUNKS, chunkTypes, metadataChunks } from '../support/png-chunks';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// One chunk: a four-byte length, a four-letter type, the data, and a four-byte checksum that the
// reader does not check.
const chunk = (type: string, data = Buffer.alloc(0)) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  return Buffer.concat([length, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]);
};
const png = (...chunks: Buffer[]) => Buffer.concat([SIGNATURE, ...chunks]);

describe('chunkTypes', () => {
  it('reads the chunk types of a PNG in order, whatever their length', () => {
    const file = png(
      chunk('IHDR', Buffer.alloc(13)),
      chunk('tEXt', Buffer.from('Author\0Someone')),
      chunk('IDAT', Buffer.alloc(5)),
      chunk('IEND'),
    );
    expect(chunkTypes(file)).toEqual(['IHDR', 'tEXt', 'IDAT', 'IEND']);
  });
  it('refuses a file that is not a PNG', () => {
    expect(() => chunkTypes(Buffer.from('not a png at all'))).toThrow('not a PNG');
  });
});

describe('metadataChunks', () => {
  it('allows only the chunks that are the picture or say how to draw it', () => {
    expect(PICTURE_CHUNKS).toEqual([
      'IHDR',
      'PLTE',
      'IDAT',
      'IEND',
      'tRNS',
      'sRGB',
      'gAMA',
      'cHRM',
      'pHYs',
    ]);
  });
  // Text, EXIF, a timestamp and a colour profile.
  it.each(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'iCCP'])('reports a %s chunk', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([type]);
  });
  // Content credentials, and a chunk private to one tool.
  it.each(['caBX', 'vpAg'])('reports a %s chunk, which the list does not name', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([type]);
  });
  it.each(PICTURE_CHUNKS)('does not report a %s chunk', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([]);
  });
  it('reports several chunks in file order', () => {
    const file = png(
      chunk('IHDR', Buffer.alloc(13)),
      chunk('tEXt'),
      chunk('IDAT', Buffer.alloc(5)),
      chunk('tIME'),
      chunk('IEND'),
    );
    expect(metadataChunks(file)).toEqual(['tEXt', 'tIME']);
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run tests/unit/png-chunks.test.ts`
Expected: FAIL, because `tests/support/png-chunks.ts` does not exist.

- [ ] **Step 3: Write `tests/support/png-chunks.ts`**

`chunkTypes` checks the eight-byte signature (throwing `new Error('not a PNG')` otherwise), then walks the chunks: a big-endian `uint32` length, a four-character type, then `length + 4` bytes to skip. `metadataChunks` filters `chunkTypes` to those that are not in `PICTURE_CHUNKS`. The list names what is allowed, not what is banned, so that a chunk type nobody thought of (content credentials, a tool's private chunk) fails too.

- [ ] **Step 4: Run it and see it pass**

Run: `npx vitest run tests/unit/png-chunks.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing test for the screenshots**

Create `tests/unit/product-screenshots.test.ts`:

```ts
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { metadataChunks } from '../support/png-chunks';

// The fixture products, and the real ones once there are any.
const ROOTS = ['fixtures/content/products', 'src/content/products'];
const FIXTURES = path.join('fixtures', 'content', 'products');
// Windows Explorer and macOS Finder make these, and `.gitignore` already ignores them.
const OS_FILES = new Set(['Thumbs.db', 'desktop.ini', '.DS_Store']);

// Collected at module level so that it.each can use the lists.
const files = ROOTS.filter((root) => existsSync(root)).flatMap((root) =>
  readdirSync(root, { recursive: true })
    .map((name) => path.join(root, String(name)))
    .filter((file) => statSync(file).isFile() && !OS_FILES.has(path.basename(file))),
);
const screenshots = files.filter((file) => file.toLowerCase().endsWith('.png'));

describe('product screenshots', () => {
  it('finds the four fixture screenshots', () => {
    expect(screenshots.filter((file) => file.startsWith(FIXTURES)).sort()).toEqual([
      path.join(FIXTURES, 'fixture-app', 'second.png'),
      path.join(FIXTURES, 'fixture-app', 'tall.png'),
      path.join(FIXTURES, 'fixture-app', 'wide.png'),
      path.join(FIXTURES, 'fixture-private', 'tall-only.png'),
    ]);
  });

  // A JPEG or a WebP would slip past the check below, which reads PNG chunks.
  it('holds only Markdown and PNG files', () => {
    const others = files.filter((file) => !/\.(md|png)$/.test(file));
    expect(others).toEqual([]);
  });

  // The site strips metadata from photos. A screenshot tool can write some too: the software, the
  // user, the time, or the monitor's colour profile. Any chunk that is not the picture fails.
  it.each(screenshots)('%s carries no metadata', (file) => {
    expect(metadataChunks(readFileSync(file))).toEqual([]);
  });

  // The browser tests need one wide picture and one tall one to tell a crop from a stretch.
  it('the fixture screenshots are the shapes the browser tests rely on', async () => {
    const size = async (name: string) => {
      const { width, height } = await sharp(path.join(FIXTURES, name)).metadata();
      return [width, height];
    };
    expect(await size('fixture-app/wide.png')).toEqual([1600, 1000]);
    expect(await size('fixture-app/second.png')).toEqual([1600, 1000]);
    expect(await size('fixture-app/tall.png')).toEqual([780, 1688]);
    expect(await size('fixture-private/tall-only.png')).toEqual([780, 1688]);
  });
});
```

- [ ] **Step 6: Run it and see it fail**

Run: `npx vitest run tests/unit/product-screenshots.test.ts`
Expected: FAIL. "finds the four fixture screenshots" finds none, and the shapes test cannot open its files.

- [ ] **Step 7: Write the generator and generate the screenshots**

Create `scripts/fixtures/make-product-shots.ts`, the twin of `make-photos.ts`: for each entry it calls `makeFixtureImage({ width, height, label, format: 'png' })`, where `label` is the file's name without `.png`, makes the folder and writes the file, printing `wrote <path>`.

| File under `fixtures/content/products/` | Width | Height |
| --- | --- | --- |
| `fixture-app/wide.png` | 1600 | 1000 |
| `fixture-app/second.png` | 1600 | 1000 |
| `fixture-app/tall.png` | 780 | 1688 |
| `fixture-private/tall-only.png` | 780 | 1688 |

Add to `package.json`, after `fixtures:photos`:

```json
"fixtures:products": "tsx scripts/fixtures/make-product-shots.ts",
```

Run: `npm run fixtures:products`
Expected: four `wrote …` lines.

- [ ] **Step 8: Write the three fixture products**

`fixtures/content/products/fixture-app.md`:

````md
---
name: Fixture app
tagline: Fixture tagline for an open-source product.
summary: A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.
kind: Fixture desktop app
repo: https://github.com/example/fixture-app
licence: MIT
action:
  label: Open the fixture configurator page
  href: https://example.com/fixture-app
links:
  - label: Releases
    href: https://github.com/example/fixture-app/releases
  - label: Wiki
    href: https://github.com/example/fixture-app/wiki
stack: [TypeScript, Vitest]
badges:
  - label: release
    src: https://img.shields.io/badge/release-v1.2.3-blue
    href: https://github.com/example/fixture-app/releases/latest
screenshots:
  - src: ./fixture-app/wide.png
    alt: 'Fixture: the wide lead screenshot'
    caption: The lead screenshot, as wide as a desktop window.
  - src: ./fixture-app/second.png
    alt: 'Fixture: a second wide screenshot'
    caption: A second screenshot, the same shape as the lead.
  - src: ./fixture-app/tall.png
    alt: 'Fixture: a tall phone screenshot'
order: 2
---

## What it does

This fixture stands in for a product whose source is public.

## How it's built

It keeps one code sample, to prove that highlighting happens at build time.

```powershell
Install-Module -Name FixtureApp
## not a heading
```

### A sub-heading

A sub-heading must not count as a section.

## How it's tested

The fixture renders all three sections in order.
````

`fixtures/content/products/fixture-private.md`:

```md
---
name: Fixture private product
tagline: Fixture tagline for a product whose source is private.
summary: A made-up product with no repository, only the required keys and one tall screenshot.
kind: Fixture web app
action:
  label: Visit the fixture site
  href: https://example.com/fixture-private
stack: [PostgreSQL]
screenshots:
  - src: ./fixture-private/tall-only.png
    alt: 'Fixture: a tall screenshot that is the only one'
order: 1
---

## What it does

This fixture stands in for a product whose source is private.

## How it's built

It has only the keys a product must have.

## How it's tested

The fixture renders all three sections in order.
```

`fixtures/content/products/fixture-draft.md`:

```md
---
name: Fixture draft product
tagline: Fixture tagline for a draft.
summary: 'TODO(thomas): a draft that breaks every collection rule, to prove that drafts are ignored.'
kind: Fixture draft
action:
  label: Visit the fixture draft
  href: https://example.com/fixture-draft
stack: [TypeScript]
screenshots:
  - src: ./fixture-app/wide.png
    alt: 'Fixture: the draft borrows a screenshot'
order: 1
draft: true
---

## What it does

<!-- prompt: This draft is unfinished on purpose. -->

This draft shares its order with a published product, has one of the three sections, a prompt marker and a placeholder.
```

The names are chosen so that sorting by name or by file name puts "Fixture app" first, and `order` puts it second.

- [ ] **Step 9: Run the screenshot tests and see them pass**

Run: `npx vitest run tests/unit/product-screenshots.test.ts`
Expected: PASS, with one "carries no metadata" test for each of the four pictures.

- [ ] **Step 10: Add the collection and `getVisibleProducts`**

In `src/content.config.ts`, add the `products` collection from Interfaces, with a doc comment like the other collections', and add it to `collections`. Create `src/lib/product-entries.ts` beside `src/lib/case-studies.ts`, in the same style.

- [ ] **Step 11: Wire the checks into `package.json`**

```json
"check:content": "tsx scripts/content/check-case-studies.ts && tsx scripts/content/check-products.ts",
```

and end the `lint` script with the fixture products (the real ones join in Task 8):

```json
"lint": "astro check && tsc -p cypress/tsconfig.json && eslint . --max-warnings 0 && prettier --check . && tsx scripts/content/check-case-studies.ts src/content/work fixtures/content/work && tsx scripts/content/check-products.ts fixtures/content/products",
```

- [ ] **Step 12: Check the wiring**

Run: `npx prettier --write fixtures/content/products package.json`

Run: `npx tsx scripts/content/check-products.ts fixtures/content/products`
Expected: `check-products: 3 files, 2 published, OK`.

Run: `npm run build:fixtures`
Expected: exit code 0, with `check-products: 3 files, 2 published, OK` in the output. The draft breaks the content rules and still loads, because the schema is all a draft has to satisfy.

- [ ] **Step 13: Prove the schema is wired to the collection, then put the file back**

In `fixtures/content/products/fixture-app.md`, change the key `licence:` to `license:`.

Run: `npm run build:fixtures; echo "exit $?"`
Expected: a non-zero exit code, and an error that names `fixture-app` and `license`.

Change the key back to `licence:`. The file is not in git yet, so check it by its text.

Run: `grep -c "^licence: MIT$" fixtures/content/products/fixture-app.md; grep -c "^license" fixtures/content/products/fixture-app.md; npm run build:fixtures; echo "exit $?"`
Expected: `1`, then `0`, then a build that ends `exit 0`. Report the error text you saw from the broken build.

- [ ] **Step 14: Run everything**

Run: `npm run test:unit`
Expected: every test passes.

Run: `npm run lint`
Expected: exit code 0. `astro check` prints a warning that `src/content/products` does not exist, which is expected until Task 8.

- [ ] **Step 15: Commit**

```bash
git add src/content.config.ts src/lib/product-entries.ts package.json scripts/fixtures/make-product-shots.ts tests/support/png-chunks.ts tests/unit/png-chunks.test.ts tests/unit/product-screenshots.test.ts fixtures/content/products
git commit -m "feat: add the products collection and its fixtures"
```

`fixtures/content/products` is safe to add as a folder: it holds only the seven files this task made.

---

### Task 4: The pieces the product pages share with the rest of the site

Four small changes to what is already there, so that Tasks 5 to 7 reuse it instead of copying it (§10, §12.18). The browser tests are the proof that nothing a visitor sees has changed.

**Files:**

- Create: `src/components/LinkStrip.astro`
- Modify: `src/pages/work/index.astro`, `src/components/SourceBadge.astro`, `src/components/CaseStudyCard.astro`, `src/components/CaseStudyHeader.astro`, `src/components/SourceBlock.astro`, `src/styles/global.css`, `src/components/Hero.astro`
- Delete: `src/components/OtherProjects.astro`, `tests/unit/components/other-projects.test.ts`
- Test: `tests/unit/components/link-strip.test.ts` (new), `tests/unit/components/source-badge.test.ts` (new), `tests/unit/components/source-block.test.ts` (add to it)

**Interfaces:**

- Consumes: `sourceLabel` in `src/lib/work.ts`.
- Produces:
  - `LinkStrip.astro`, props `{ id: string; heading: string; items: readonly { name: string; description: string; href: string }[] }`. With no items it renders nothing. Otherwise: `<section aria-labelledby="<id>-heading">`, an `<h2 id="<id>-heading">`, and a `<ul class="… card-grid bare-list" role="list">` with one `<li>` per item holding `<a href>` with the name and a `<p>` with the description.
  - `SourceBadge.astro`, props `{ label: string }`. It shows the label and nothing else decides its text.
  - `SourceBlock.astro` gains the prop `licence?: string | undefined`. When the source is not private and a licence is given, the panel starts with `<p class="licence">Open source under the <licence> licence.</p>`.
  - The classes `.button` and `.button.primary` in `src/styles/global.css`: the hero's button and its filled variant, for any page.

- [ ] **Step 1: Write the failing test for the strip**

Create `tests/unit/components/link-strip.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import LinkStrip from '../../../src/components/LinkStrip.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const strip = {
  id: 'things',
  heading: 'Things I made',
  items: [
    {
      name: 'Tide Tracker',
      description: 'A command-line tide table for the east coast.',
      href: 'https://github.com/example/tide-tracker',
    },
    { name: 'Plant Pal', description: 'Reminds you to water the ferns.', href: '/products/plant-pal' },
  ],
};

describe('LinkStrip', () => {
  it('is a section labelled by the heading it is given', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Things I made');
    expect(heading?.id).toBe('things-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('things-heading');
  });

  it('links each name to its address, in the order given', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const links = [...doc.querySelectorAll('section a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Tide Tracker', 'https://github.com/example/tide-tracker'],
      ['Plant Pal', '/products/plant-pal'],
    ]);
  });

  it('lists each description with its own item', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    const rows = [...doc.querySelectorAll('section li')];
    expect(
      rows.map((row) => [row.querySelector('a')?.textContent, row.querySelector('p')?.textContent]),
    ).toEqual([
      ['Tide Tracker', 'A command-line tide table for the east coast.'],
      ['Plant Pal', 'Reminds you to water the ferns.'],
    ]);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list a list', async () => {
    const doc = await renderHtml(LinkStrip, strip);
    expect(doc.querySelector('section ul')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no items', async () => {
    const doc = await renderHtml(LinkStrip, { ...strip, items: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run tests/unit/components/link-strip.test.ts`
Expected: FAIL, because `LinkStrip.astro` does not exist.

- [ ] **Step 3: Write `LinkStrip.astro` from `OtherProjects.astro`, and use it on `/work`**

Copy `OtherProjects.astro`'s markup and its scoped styles, and take the id, the heading and the items from the props. Keep the style comments, reworded so that each is true wherever the strip is used: under the card grid on `/work`, and on a product page, where no cards sit above it and its items are products, not repositories. In `src/pages/work/index.astro`, replace `<OtherProjects projects={projects} />` with:

```astro
<LinkStrip
  id="other-projects"
  heading="Other things I build"
  items={projects.map(({ name, description, repo }) => ({ name, description, href: repo }))}
/>
```

Delete `src/components/OtherProjects.astro` and `tests/unit/components/other-projects.test.ts` with `git rm`. The new test covers everything the old one did.

- [ ] **Step 4: Run it and see it pass**

Run: `npx vitest run tests/unit/components/link-strip.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing tests for the badge and the licence line**

Create `tests/unit/components/source-badge.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import SourceBadge from '../../../src/components/SourceBadge.astro';
import { renderHtml } from '../../support/render';

describe('SourceBadge', () => {
  it.each(['Open source', 'Private source', 'Public edition'])(
    'shows the label it is given: %s',
    async (label) => {
      const doc = await renderHtml(SourceBadge, { label });
      expect(doc.querySelector('.source-badge')?.textContent).toBe(label);
      expect(doc.body.textContent.trim()).toBe(label);
    },
  );
});
```

Add to the end of the `describe` in `tests/unit/components/source-block.test.ts`:

```ts
  it('names the licence of an open-source product, ahead of its repository link', async () => {
    const source = await renderSource({
      source: 'public',
      repo,
      licence: 'GPL-3.0',
      badges: [testsBadge],
    });
    expect(source?.querySelector('.licence')?.textContent).toBe(
      'Open source under the GPL-3.0 licence.',
    );
    expect(source?.textContent.replace(/\s+/g, ' ').trim()).toMatch(
      /^Open source under the GPL-3\.0 licence\. View the repository/,
    );
    expect(badgesIn(source)).toEqual([['tests', testsBadge.src, '20', testsBadge.href]]);
  });

  it('says nothing about a licence when it is given none', async () => {
    const source = await renderSource({ source: 'public', repo });
    expect(source?.querySelector('.licence')).toBeNull();
    expect(source?.textContent).not.toContain('licence');
  });

  it('keeps a private source to its one sentence, even when given a licence', async () => {
    const source = await renderSource({ source: 'private', licence: 'MIT' });
    expect(source?.textContent.trim()).toBe(
      'Source is private. Happy to walk through it in interview.',
    );
  });
```

- [ ] **Step 6: Run them and see them fail**

Run: `npx vitest run tests/unit/components/source-badge.test.ts tests/unit/components/source-block.test.ts`
Expected: FAIL on the three badge tests (the badge shows nothing for a `label`) and on "names the licence of an open-source product" (the panel has no `.licence` line). The other two new panel tests pass already: they pin what must stay true once the line exists.

- [ ] **Step 7: Change the badge, its two callers and the panel**

`SourceBadge.astro` takes `label` and renders it; it no longer imports `sourceLabel`. `CaseStudyCard.astro` and `CaseStudyHeader.astro` import `sourceLabel` from `../lib/work` and pass `label={sourceLabel(source)}`. `SourceBlock.astro` takes `licence` and renders the line from Interfaces as the panel's first child when the source is not private; the existing `.links:not(:first-child)` rule then spaces the links below it.

- [ ] **Step 8: Run the component tests**

Run: `npx vitest run tests/unit/components`
Expected: PASS, including `case-study-card.test.ts` and `case-study-header.test.ts`, which still find the same badge text.

- [ ] **Step 9: Move the button style from the hero to the shared stylesheet**

Move the three rules `.button`, `.button:hover` and `.primary, .primary:hover` out of `Hero.astro`'s `<style>`, with their comments, into `src/styles/global.css`, inside `@layer base`, after `.panel`. Write the third selector as `.button.primary, .button.primary:hover`. `.actions` stays in `Hero.astro`. Nothing else changes: the hero's links already carry the classes.

- [ ] **Step 10: Run everything**

Run: `npm run lint`
Expected: exit code 0.

Run: `npm run test:unit`
Expected: every test passes.

Run: `npm run build:fixtures`
Expected: exit code 0.

Run: `npm run test:e2e`
Expected: four passes, 0 failed, 66 tests in each, pending 0, 1, 0 and 5. This is the proof for Steps 3, 7 and 9: the work strip, the badges and the hero's filled button are all asserted there.

- [ ] **Step 11: Commit**

```bash
git add src/components/LinkStrip.astro src/pages/work/index.astro src/components/SourceBadge.astro src/components/CaseStudyCard.astro src/components/CaseStudyHeader.astro src/components/SourceBlock.astro src/styles/global.css src/components/Hero.astro tests/unit/components/link-strip.test.ts tests/unit/components/source-badge.test.ts tests/unit/components/source-block.test.ts
git commit -m "refactor: share the link strip, the source badge and the button style"
```

The two `git rm` deletions from Step 3 are already staged.

---

### Task 5: The product card, header and screenshots

**Files:**

- Create: `src/components/ProductCard.astro`, `src/components/ProductHeader.astro`, `src/components/ProductShots.astro`, `tests/support/product-shots.ts`
- Modify: `src/lib/products.ts`, `src/styles/global.css`, `src/components/CaseStudyCard.astro`, `src/components/AlbumCard.astro`
- Test: `tests/unit/components/product-card.test.ts`, `product-header.test.ts`, `product-shots.test.ts` (all new); `case-study-card.test.ts` and `album-card.test.ts` (one test more each)

**Interfaces:**

- Consumes: `productSourceLabel` and `leadScreenshot` (Task 1); `SourceBadge` with its `label` prop and the `.button` classes (Task 4); `StackTags.astro`; `Picture` and `getImage` from `astro:assets`.
- Produces:
  - `SHOT_QUALITY = 80` in `src/lib/products.ts`: the quality every screenshot is encoded at. At Astro's default the AVIF is quality 50, which softens small text; at 80 a screenshot's text is as sharp as the source's (compared by eye on 2026-12-24).
  - `ProductCard.astro`, props `{ href: string; name: string; summary: string; kind: string; sourceLabel: string; shot: ImageMetadata; loading: 'eager' | 'lazy'; headingLevel?: 2 | 3 }` (heading level 3 by default, as `CaseStudyCard`).
  - `ProductHeader.astro`, props `{ name: string; tagline: string; summary: string; kind: string; action: ProductLink; repo?: string | undefined; links?: readonly ProductLink[] | undefined; stack: readonly string[] }`.
  - `ProductShots.astro`, props `{ screenshots: readonly { src: ImageMetadata; alt: string; caption?: string | undefined }[] }`.
  - The class names the browser tests of Task 6 find: `.kind`, `.tagline`, `.summary` and `.actions` in the header; `.lead` and `.gallery` in the screenshots.
  - The class `.link-card` in `src/styles/global.css`: a card that is one link. It carries the stretched link, the hover and the focus ring, which `CaseStudyCard.astro` and `AlbumCard.astro` each held a copy of before this task. A card that is one link is an `<article class="card link-card panel">` with its link inside a heading of class `title`.

How every screenshot is rendered, in all three places:

```astro
<Picture
  src={shot}
  alt={alt}
  formats={['avif', 'webp']}
  fallbackFormat="webp"
  widths={widths}
  sizes={sizes}
  quality={SHOT_QUALITY}
  loading={loading}
  class="…"
/>
```

| Where | `widths` | `sizes` | `loading` |
| --- | --- | --- | --- |
| The lead on a product page | `[640, 1280, 1920]` | `(min-width: 64rem) 60rem, 100vw` | `eager` |
| A gallery tile, and a card's picture | `[480, 960]` | `(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw` | `lazy` for a tile; the card's prop for a card |

Astro replaces any width wider than the source with the source's own width, and writes the source's `width` and `height` on the `img`. A class passed to `<Picture>` lands on its `img` together with the component's scope attribute, so a scoped rule for that class reaches the image. Neither `<Picture>` nor `getImage` writes a `style` attribute.

- [ ] **Step 1: Write the test helpers**

Create `tests/support/product-shots.ts`:

```ts
/** Stands in for an imported image: `<Picture>` renders from the size alone in a unit test. */
export const fakeShot = (name: string, width: number, height: number) => ({
  src: `/fake/${name}.png`,
  width,
  height,
  format: 'png' as const,
});

/** The widths a srcset offers, such as ['480w', '960w']. */
export const widthsIn = (srcset: string | null | undefined): (string | undefined)[] =>
  (srcset ?? '').split(', ').map((entry) => entry.split(' ').at(-1));

/** An element's text as a reader sees it: runs of white space are one space, and the ends are trimmed. */
export const textOf = (element: Element | null | undefined): string | undefined =>
  element?.textContent.replace(/\s+/g, ' ').trim();

/** What an image address asks of the image service, such as its format (`f`) or quality (`q`). */
export const queryOf = (address: string | null | undefined): URLSearchParams =>
  new URL(address ?? '', 'http://unit.test').searchParams;

/** The quality each address in a srcset asks for. */
export const qualitiesIn = (srcset: string | null | undefined): (string | null)[] =>
  (srcset ?? '').split(', ').map((entry) => queryOf(entry.split(' ')[0]).get('q'));
```

- [ ] **Step 2: Write the failing tests for the card**

Create `tests/unit/components/product-card.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import ProductCard from '../../../src/components/ProductCard.astro';
import { fakeShot, qualitiesIn, textOf, widthsIn } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const card = {
  href: '/products/tide-tracker',
  name: 'Tide Tracker',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  sourceLabel: 'Open source',
  shot: fakeShot('lead', 2560, 1600),
  loading: 'lazy',
};

describe('ProductCard', () => {
  it('links its heading, an h3 by default, to the product page', async () => {
    const doc = await renderHtml(ProductCard, card);
    const link = doc.querySelector('article h3 a');
    expect(textOf(link)).toBe('Tide Tracker');
    expect(link?.getAttribute('href')).toBe('/products/tide-tracker');
  });

  it('renders the heading as an h2 when headingLevel is 2', async () => {
    const doc = await renderHtml(ProductCard, { ...card, headingLevel: 2 });
    expect(doc.querySelector('article h2 a')?.getAttribute('href')).toBe('/products/tide-tracker');
    expect(doc.querySelector('h3')).toBeNull();
  });

  it('shows the summary, the kind and the source badge it is given', async () => {
    const doc = await renderHtml(ProductCard, { ...card, sourceLabel: 'Private source' });
    expect(textOf(doc.querySelector('article'))).toContain(
      'A command-line tide table for the east coast.',
    );
    expect(textOf(doc.querySelector('article .kind'))).toBe('Command-line tool');
    expect(textOf(doc.querySelector('article .source-badge'))).toBe('Private source');
  });

  // The whole card is one link, named by the product. The screenshot is decoration beside it.
  it('has one link, and keeps the picture out of its name', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelectorAll('article a')).toHaveLength(1);
    expect(doc.querySelector('article a img')).toBeNull();
    expect(doc.querySelector('article img')?.getAttribute('alt')).toBe('');
  });

  it('offers the picture as AVIF then WebP at 480 and 960 wide, sized by its source', async () => {
    const doc = await renderHtml(ProductCard, card);
    const sources = [...doc.querySelectorAll('article picture source')];
    expect(sources.map((source) => source.getAttribute('type'))).toEqual([
      'image/avif',
      'image/webp',
    ]);
    for (const source of sources) {
      expect(widthsIn(source.getAttribute('srcset'))).toEqual(['480w', '960w']);
    }
    const img = doc.querySelector('article img');
    expect([img?.getAttribute('width'), img?.getAttribute('height')]).toEqual(['2560', '1600']);
  });

  it('tells the browser how wide the picture is drawn', async () => {
    const doc = await renderHtml(ProductCard, card);
    const sizes = [...doc.querySelectorAll('article picture source')].map((source) =>
      source.getAttribute('sizes'),
    );
    const drawn = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
    expect(sizes).toEqual([drawn, drawn]);
  });

  it('encodes every width of the picture at quality 80', async () => {
    const doc = await renderHtml(ProductCard, card);
    const qualities = [...doc.querySelectorAll('article picture source')].flatMap((source) =>
      qualitiesIn(source.getAttribute('srcset')),
    );
    // Two widths in each of two formats.
    expect(qualities).toEqual(['80', '80', '80', '80']);
  });

  it('never offers the picture wider than its source', async () => {
    const doc = await renderHtml(ProductCard, { ...card, shot: fakeShot('small', 600, 400) });
    const source = doc.querySelector('article picture source');
    expect(widthsIn(source?.getAttribute('srcset'))).toEqual(['480w', '600w']);
  });

  it.each(['eager', 'lazy'])('loads the picture as it is told to: %s', async (loading) => {
    const doc = await renderHtml(ProductCard, { ...card, loading });
    expect(doc.querySelector('article img')?.getAttribute('loading')).toBe(loading);
  });

  it('writes no style attribute', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelector('[style]')).toBeNull();
  });

  // The shared stylesheet's whole-card link rules hang on these two class names.
  it('is a link card, with its link in the title', async () => {
    const doc = await renderHtml(ProductCard, card);
    expect(doc.querySelectorAll('article.link-card .title a')).toHaveLength(1);
  });
});
```

Add one test to the end of the `describe` in each of `tests/unit/components/case-study-card.test.ts` and `tests/unit/components/album-card.test.ts`. The case-study card's:

```ts
  // The shared stylesheet's whole-card link rules hang on these two class names.
  it('is a link card, with its link in the title', async () => {
    const doc = await renderHtml(CaseStudyCard, study);
    expect(doc.querySelectorAll('article.link-card .title a')).toHaveLength(1);
  });
```

The album card's is the same, rendered with `renderHtml(AlbumCard, { album: makeAlbum(), loading: 'lazy' })`.

- [ ] **Step 3: Run them and see them fail**

Run: `npx vitest run tests/unit/components/product-card.test.ts tests/unit/components/case-study-card.test.ts tests/unit/components/album-card.test.ts`
Expected: FAIL: `ProductCard.astro` does not exist, and neither existing card is a `link-card` yet.

- [ ] **Step 4: Write `ProductCard.astro`, share the whole-card link rules, and add `SHOT_QUALITY` to `src/lib/products.ts`**

An `<article class="card link-card panel">` holding the `<Picture>` (the tile-and-card row of the table above, with `alt=""`), then the heading with the link (class `title`), the summary, and a row with `<span class="kind">` and `<SourceBadge label={sourceLabel} />`. The whole card is the target, and that comes from `link-card`, not from rules of the card's own. `CaseStudyCard.astro` and `AlbumCard.astro` each hold a copy of the stretched link, the hover and the focus ring: move those rules, with their comments, into `src/styles/global.css`, inside `@layer base`, after `.panel` and before `.button`, written once under `.link-card` (`.link-card`, `.link-card:hover`, `.link-card .title`, `.link-card .title a`, its `::after`, and its hover and `:focus-visible` rules). Give both cards the class and leave each component its own layout only, so that no scoped rule sets a property the shared rules set: a scoped rule is unlayered and would beat them. `ReelRaffleCard.astro` is a card that is not one link: leave it alone. The picture is cropped to one shape whatever its source: `aspect-ratio: 16 / 10`, `object-fit: cover`, `object-position: top left`, the full width of the card.

- [ ] **Step 5: Run them and see them pass**

Run: `npx vitest run tests/unit/components/product-card.test.ts tests/unit/components/case-study-card.test.ts tests/unit/components/album-card.test.ts`
Expected: PASS.

- [ ] **Step 6: Write the failing tests for the header**

Create `tests/unit/components/product-header.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import ProductHeader from '../../../src/components/ProductHeader.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const header = {
  name: 'Tide Tracker',
  tagline: 'Tide tables in your terminal.',
  summary: 'A command-line tide table for the east coast.',
  kind: 'Command-line tool',
  action: { label: 'Get the latest release', href: 'https://example.com/tide-tracker/latest' },
  repo: 'https://github.com/example/tide-tracker',
  links: [
    { label: 'Wiki', href: 'https://example.com/tide-tracker/wiki' },
    { label: 'Container image', href: 'https://example.com/tide-tracker/image' },
  ],
  stack: ['Go', 'Bats'],
};
const linksIn = (doc: Document) =>
  [...doc.querySelectorAll('header .actions a')].map((link) => [
    textOf(link),
    link.getAttribute('href'),
  ]);

describe('ProductHeader', () => {
  it('gives the kind, then the name as the one h1, then the tagline and the summary', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const parts = [...doc.querySelectorAll('header > :is(.kind, h1, .tagline, .summary)')];
    expect(parts.map((part) => [part.localName, textOf(part)])).toEqual([
      ['p', 'Command-line tool'],
      ['h1', 'Tide Tracker'],
      ['p', 'Tide tables in your terminal.'],
      ['p', 'A command-line tide table for the east coast.'],
    ]);
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
  });

  it('puts the main button first, then Repository, then the extra links in the order given', async () => {
    const doc = await renderHtml(ProductHeader, header);
    expect(linksIn(doc)).toEqual([
      ['Get the latest release', 'https://example.com/tide-tracker/latest'],
      ['Repository', 'https://github.com/example/tide-tracker'],
      ['Wiki', 'https://example.com/tide-tracker/wiki'],
      ['Container image', 'https://example.com/tide-tracker/image'],
    ]);
  });

  it('makes the action, and nothing else, a filled button', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const buttons = [...doc.querySelectorAll('header a.button')];
    expect(buttons.map((button) => [textOf(button), button.classList.contains('primary')])).toEqual(
      [['Get the latest release', true]],
    );
  });

  it('leaves the Repository link out when the product has no repo', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, repo: undefined });
    expect(linksIn(doc).map(([label]) => label)).toEqual([
      'Get the latest release',
      'Wiki',
      'Container image',
    ]);
  });

  it('shows only the button when there is no repo and no extra link', async () => {
    const doc = await renderHtml(ProductHeader, { ...header, repo: undefined, links: undefined });
    expect([...doc.querySelectorAll('header a')].map((link) => textOf(link))).toEqual([
      'Get the latest release',
    ]);
  });

  it('lists the stack', async () => {
    const doc = await renderHtml(ProductHeader, header);
    const stack = [...doc.querySelectorAll('header ul[aria-label="Stack"] li')];
    expect(stack.map((item) => item.textContent)).toEqual(['Go', 'Bats']);
  });

  it.each([
    ['https://github.com/example/tide-tracker', 'Open source'],
    [undefined, 'Private source'],
  ])('badges a product with repo=%s as %s', async (repo, label) => {
    const doc = await renderHtml(ProductHeader, { ...header, repo });
    expect(textOf(doc.querySelector('header .source-badge'))).toBe(label);
  });

  // The flex gap spaces the links on screen. The spaces keep them apart when CSS is off.
  it('keeps its links apart in plain text', async () => {
    const doc = await renderHtml(ProductHeader, header);
    expect(textOf(doc.querySelector('header .actions'))).toBe(
      'Get the latest release Repository Wiki Container image',
    );
  });
});
```

- [ ] **Step 7: Run them and see them fail**

Run: `npx vitest run tests/unit/components/product-header.test.ts`
Expected: FAIL, because `ProductHeader.astro` does not exist.

- [ ] **Step 8: Write `ProductHeader.astro`**

A `<header>` whose direct children are, in order: `<p class="kind">`, the `<h1>`, `<p class="tagline">`, `<p class="summary">`, `<div class="actions">` and a facts row with `<StackTags>` and `<SourceBadge label={productSourceLabel(repo)} />`. In `.actions`: `<a class="button primary">` for the action, then `<a>Repository</a>` when there is a repo, then one `<a>` for each extra link, with a `{' '}` between neighbours as `CaseStudyHeader.astro` has. Lay it out on the reading column like `CaseStudyHeader.astro` (`max-inline-size: var(--measure)`); the kind is small and muted, the summary muted. Each text link is at least 24px tall (`display: inline-block; padding-block: 0.125rem`). The button takes its whole look from `.button.primary` in the shared stylesheet, which sits in `@layer base`, and any scoped rule beats that layer whatever its specificity. So write the text links' rule so that it does not match the button (`.actions a:not(.button)`), and set no colour on any link here.

- [ ] **Step 9: Run them and see them pass**

Run: `npx vitest run tests/unit/components/product-header.test.ts`
Expected: PASS.

- [ ] **Step 10: Write the failing tests for the screenshots**

Create `tests/unit/components/product-shots.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import ProductShots from '../../../src/components/ProductShots.astro';
import { fakeShot, qualitiesIn, queryOf, textOf, widthsIn } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// A wide lead, then one picture narrower than every width on offer and one taller than it is wide.
const screenshots = [
  {
    src: fakeShot('wide', 2560, 1600),
    alt: 'The dashboard during an import.',
    caption: 'The dashboard, part-way through a card.',
  },
  { src: fakeShot('small', 935, 628), alt: 'The main menu.' },
  {
    src: fakeShot('tall', 780, 1688),
    alt: 'The dashboard on a phone.',
    caption: 'The same page at phone width.',
  },
];
const render = (shots = screenshots) => renderHtml(ProductShots, { screenshots: shots });
const images = (doc: Document) => [...doc.querySelectorAll('section img')];

describe('ProductShots', () => {
  it('is a region named Screenshots', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('section[aria-label="Screenshots"]')).toHaveLength(1);
  });

  it('shows every screenshot once, in the order given, with its alt text', async () => {
    const doc = await render();
    expect(images(doc).map((img) => img.getAttribute('alt'))).toEqual([
      'The dashboard during an import.',
      'The main menu.',
      'The dashboard on a phone.',
    ]);
  });

  it('puts the first in the lead, outside the gallery list, and the rest inside it', async () => {
    const doc = await render();
    expect(doc.querySelector('.lead img')?.getAttribute('alt')).toBe(
      'The dashboard during an import.',
    );
    expect(doc.querySelector('ul .lead')).toBeNull();
    const tiles = [...doc.querySelectorAll('ul.gallery > li img')];
    expect(tiles.map((img) => img.getAttribute('alt'))).toEqual([
      'The main menu.',
      'The dashboard on a phone.',
    ]);
    expect(doc.querySelector('ul.gallery')?.getAttribute('role')).toBe('list');
  });

  it('loads the lead eagerly and the rest lazily', async () => {
    const doc = await render();
    expect(images(doc).map((img) => img.getAttribute('loading'))).toEqual([
      'eager',
      'lazy',
      'lazy',
    ]);
  });

  it('gives every image the size of its source, so the page does not jump as they load', async () => {
    const doc = await render();
    expect(
      images(doc).map((img) => [img.getAttribute('width'), img.getAttribute('height')]),
    ).toEqual([
      ['2560', '1600'],
      ['935', '628'],
      ['780', '1688'],
    ]);
  });

  it('offers each as AVIF then WebP: the lead up to 1920 wide, a tile up to 960, and none wider than its source', async () => {
    const doc = await render();
    const offered = [...doc.querySelectorAll('section picture')].map((picture) =>
      [...picture.querySelectorAll('source')].map((source) => [
        source.getAttribute('type'),
        widthsIn(source.getAttribute('srcset')),
      ]),
    );
    expect(offered).toEqual([
      [
        ['image/avif', ['640w', '1280w', '1920w']],
        ['image/webp', ['640w', '1280w', '1920w']],
      ],
      [
        ['image/avif', ['480w', '935w']],
        ['image/webp', ['480w', '935w']],
      ],
      [
        ['image/avif', ['480w', '780w']],
        ['image/webp', ['480w', '780w']],
      ],
    ]);
  });

  it('tells the browser how wide each is drawn: the lead up to 60rem, a tile a share of the window', async () => {
    const doc = await render();
    const sizes = [...doc.querySelectorAll('section picture')].map((picture) =>
      [...picture.querySelectorAll('source')].map((source) => source.getAttribute('sizes')),
    );
    const lead = '(min-width: 64rem) 60rem, 100vw';
    const tile = '(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 100vw';
    expect(sizes).toEqual([
      [lead, lead],
      [tile, tile],
      [tile, tile],
    ]);
  });

  it('encodes every width of every screenshot at quality 80', async () => {
    const doc = await render();
    const qualities = [...doc.querySelectorAll('section source')].flatMap((source) =>
      qualitiesIn(source.getAttribute('srcset')),
    );
    // In each of two formats: three widths of the lead, and two of each of the two tiles.
    expect(qualities).toEqual(Array(14).fill('80'));
  });

  it('links every screenshot to its own full-size picture, and names the link by the picture alone', async () => {
    const doc = await render();
    const links = [...doc.querySelectorAll('section a')];
    expect(links).toHaveLength(3);
    const sources = [
      ['wide.png', '2560'],
      ['small.png', '935'],
      ['tall.png', '780'],
    ] as const;
    for (const [index, [name, width]] of sources.entries()) {
      const href = links[index]?.getAttribute('href');
      expect(href).toContain(name);
      // A PNG, and not a smaller copy: the address names no width, or the source's own.
      expect(queryOf(href).get('f')).toBe('png');
      expect([null, width]).toContain(queryOf(href).get('w'));
      expect(links[index]?.querySelectorAll('img')).toHaveLength(1);
      expect(textOf(links[index])).toBe('');
    }
  });

  it('puts a caption under a screenshot that has one, and nothing under one that has none', async () => {
    const doc = await render();
    const captions = [...doc.querySelectorAll('section figure')].map((figure) =>
      textOf(figure.querySelector('figcaption')),
    );
    expect(captions).toEqual([
      'The dashboard, part-way through a card.',
      undefined,
      'The same page at phone width.',
    ]);
  });

  it('renders no gallery for a single screenshot', async () => {
    const doc = await render(screenshots.slice(0, 1));
    expect(images(doc)).toHaveLength(1);
    expect(doc.querySelector('ul')).toBeNull();
  });

  // The styles cap the height of a tall lead only, so that a wide one is never boxed in.
  it('marks a lead that is taller than it is wide, and no other', async () => {
    const wide = await render();
    expect(wide.querySelector('.lead')?.classList.contains('tall')).toBe(false);
    const tall = await render(screenshots.slice(2));
    expect(tall.querySelector('.lead img')?.getAttribute('alt')).toBe('The dashboard on a phone.');
    expect(tall.querySelector('.lead')?.classList.contains('tall')).toBe(true);
    const square = await render([{ src: fakeShot('square', 800, 800), alt: 'A square picture.' }]);
    expect(square.querySelector('.lead')?.classList.contains('tall')).toBe(false);
  });

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelector('[style]')).toBeNull();
  });
});
```

- [ ] **Step 11: Run them and see them fail**

Run: `npx vitest run tests/unit/components/product-shots.test.ts`
Expected: FAIL, because `ProductShots.astro` does not exist.

- [ ] **Step 12: Write `ProductShots.astro`**

```astro
<section class="shots" aria-label="Screenshots">
  <figure class:list={['lead', { tall: lead.src.height > lead.src.width }]}>
    <a href={…}><Picture … /></a>
    {lead.caption && <figcaption>{lead.caption}</figcaption>}
  </figure>
  {rest.length > 0 && (
    <ul class="gallery card-grid bare-list" role="list">
      {rest.map((shot) => (
        <li>
          <figure>
            <a href={…}><Picture … /></a>
            {shot.caption && <figcaption>{shot.caption}</figcaption>}
          </figure>
        </li>
      ))}
    </ul>
  )}
</section>
```

`lead` is `leadScreenshot(screenshots)` and `rest` is every other one. Each link's `href` is the `src` of `await getImage({ src: shot.src, format: 'png' })`: the picture at its full size, as a PNG. What the styles must do:

- The lead is no wider than `60rem`. Leave its image's width to its `width` attribute and to the shared stylesheet's `img` rule (`max-inline-size: 100%; block-size: auto`): it is then drawn at its source's size or the column's, whichever is less, never larger than its source, and its room is kept before it loads. Do not set `inline-size: auto` on it: the image would then take its width from `sizes`, which can be wider than the source.
- A lead that is taller than it is wide (`.lead.tall`) also gets `max-block-size: 80vh; object-fit: contain`, so a phone capture stays inside the window and keeps its shape inside the shorter box. Only a tall lead: a wide one capped the same way would be boxed in on a short window.
- Each link is an `inline-block` no wider than its column (`max-inline-size: 100%`), on the surface colour with the panel's border and radius, so the focus ring goes round the picture's box and a tall lead sits on a panel.
- Each gallery link is a tile of one shape, `aspect-ratio: 16 / 10`, and its image fits inside it whole: `object-fit: contain`, filling the tile. Position the image absolutely inside the tile (`inset: 0; inline-size: 100%; block-size: 100%`), so that its size does not depend on how an engine resolves a percentage against a height that comes from `aspect-ratio`.
- A caption is small and muted.

- [ ] **Step 13: Run everything**

Run: `npm run test:unit`
Expected: every test passes.

Run: `npm run lint`
Expected: exit code 0.

Run: `npm run build:fixtures`
Expected: exit code 0. No page uses the new components yet, and the case-study and album cards are drawn as before, now from the shared rules.

Run: `npm run test:e2e`
Expected: four passes with no failure, and the 66 tests in each that there were before this task. No browser test asserts a card's hover, its focus ring or its whole-card target, so also compare `/`, `/work` and `/photos` with the build from before this task: at rest, hovered and focused from the keyboard each card is drawn as it was, and a click away from its title still opens it.

- [ ] **Step 14: Commit**

```bash
git add src/components/ProductCard.astro src/components/ProductHeader.astro src/components/ProductShots.astro src/components/CaseStudyCard.astro src/components/AlbumCard.astro src/styles/global.css src/lib/products.ts tests/support/product-shots.ts tests/unit/components/product-card.test.ts tests/unit/components/product-header.test.ts tests/unit/components/product-shots.test.ts tests/unit/components/case-study-card.test.ts tests/unit/components/album-card.test.ts
git commit -m "feat: add the product card, header and screenshots"
```

---

### Task 6: The two pages, "Products" in the header, and their browser tests

**Files:**

- Create: `src/pages/products/index.astro`, `src/pages/products/[slug].astro`
- Modify: `src/lib/nav.ts`, `tests/unit/components/site-header.test.ts`, `src/pages/work/[slug].astro`, `src/styles/global.css`
- Create: `cypress/pages/products.ts`, `cypress/pages/product.ts`, `cypress/actions/products.ts`, `cypress/actions/product.ts`, `cypress/e2e/products.cy.ts`, `cypress/e2e/product.cy.ts`
- Modify: `cypress/pages/read.ts`, `cypress/pages/site.ts`, `cypress/pages/home.ts`, `cypress/pages/work.ts`, `cypress/actions/site.ts`, `cypress/e2e/home.cy.ts`, `cypress/e2e/work.cy.ts`, `cypress/e2e/layout.cy.ts`, `cypress/e2e/case-study.cy.ts`

**Interfaces:**

- Consumes: `getVisibleProducts()` (Task 3); `productHref`, `otherProducts`, `productSource`, `productSourceLabel`, `leadScreenshot` (Task 1); `LinkStrip`, `SourceBlock` with `licence` (Task 4); `ProductCard`, `ProductHeader`, `ProductShots` (Task 5); the fixture products (Task 3).
- Produces:
  - `/products` and `/products/<slug>`, and `{ label: 'Products', href: '/products' }` second in `NAV_ITEMS`.
  - In `cypress/pages/site.ts`: `navLink` takes `'Work' | 'Products' | 'Photos' | 'About'`; `mentions(text)` moves here from `pages/work.ts` and `bodyColour()` from `pages/home.ts`, both unchanged.
  - In `cypress/pages/read.ts`: `shape(element: HTMLElement): number`, an element's drawn width over its height, and `attributes(elements, name): Cypress.Chainable<string[]>`, one attribute's value from each element.
  - The class `.detail-column` in `src/styles/global.css`: the evenly spaced column of a page that shows one thing in detail. The case-study page and the product page both carry it.
  - `productsPage`, `productPage`, `productsActions` and `productActions`, as written out below. Task 7 uses none of them, but follows their pattern.

- [ ] **Step 1: Change the header's unit test and see it fail**

In `tests/unit/components/site-header.test.ts`, replace the test "lists Work, Photos and About in the Main navigation" with:

```ts
  it('lists Work, Products, Photos and About in the Main navigation', async () => {
    const doc = await renderHeader('/');
    const links = [...doc.querySelectorAll('nav[aria-label="Main"] a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Work', '/work'],
      ['Products', '/products'],
      ['Photos', '/photos'],
      ['About', '/about'],
    ]);
  });

  it('marks only Products as current on the index and on a product page', async () => {
    for (const pathname of ['/products', '/products/fixture-app']) {
      const doc = await renderHeader(pathname);
      const current = [...doc.querySelectorAll('[aria-current="page"]')];
      expect(current.map((element) => element.textContent)).toEqual(['Products']);
    }
  });
```

Run: `npx vitest run tests/unit/components/site-header.test.ts`
Expected: FAIL on both: the navigation has three items and none is Products.

- [ ] **Step 2: Add Products to `NAV_ITEMS` and see it pass**

Run: `npx vitest run tests/unit/components/site-header.test.ts`
Expected: PASS.

- [ ] **Step 3: Extend the shared Cypress modules**

`cypress/pages/read.ts`, add:

```ts
// An element's width over its height, as drawn: 1.6 for a 16:10 box.
export function shape(element: HTMLElement): number {
  const { width, height } = element.getBoundingClientRect();
  return width / height;
}

// One value per element, so that comparing the list also checks how many there are. An empty string
// for a missing attribute, because jQuery's map() drops a null and the list would come up short.
export function attributes(
  elements: Cypress.Chainable<JQuery<HTMLElement>>,
  name: string,
): Cypress.Chainable<string[]> {
  return elements
    .invoke('map', (_index: number, element: HTMLElement) => element.getAttribute(name) ?? '')
    .invoke('toArray') as Cypress.Chainable<string[]>;
}
```

`cypress/pages/home.ts`: `latestThumbnailHrefs` reads its links with `read.attributes(…, 'href')` in place of its own `map`, so the suite has one way to read an attribute from a list.

`cypress/pages/site.ts`: widen `navLink`'s label to `'Work' | 'Products' | 'Photos' | 'About'`, and move `mentions` in from `cypress/pages/work.ts` and `bodyColour` in from `cypress/pages/home.ts`, each with its comment and neither changed. `cypress/actions/site.ts`: widen `followNavLink`'s label the same way. Then point the three call sites at their new home: `sitePage.mentions(…)` twice in `cypress/e2e/work.cy.ts`, and `sitePage.bodyColour()` once in `cypress/e2e/home.cy.ts`.

- [ ] **Step 4: Write the pages and actions for the two new pages**

`cypress/pages/products.ts`:

```ts
// The products index: one card for each published product.
import * as read from './read';
import * as sitePage from './site';

function cards(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().getByRole('article');
}

// The article round the heading whose whole name is the product's. The strict query is on the
// heading, and closest() yields at most one element for one.
function card(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('heading', { name }).closest<HTMLElement>('article');
}

export function productNames(): Cypress.Chainable<string[]> {
  return read.texts(cards().getByRole('heading').filter<HTMLElement>('h2'));
}

export function productLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().oneByRole('link', { name });
}

export function cardText(name: string): Cypress.Chainable<string> {
  return read.text(card(name));
}

export function badges(): Cypress.Chainable<string[]> {
  return read.texts(cards().find<HTMLElement>('.source-badge'));
}

// How wide the picture is that the browser loaded for a card: 0 until it has one. A selector,
// because the picture is decoration and has no role.
export function cardImageWidth(name: string): Cypress.Chainable<number> {
  return card(name).findOne<HTMLImageElement>('img').its(0).its('naturalWidth');
}

// The shape each card's picture is drawn in, one entry per card.
export function cardImageShapes(): Cypress.Chainable<number[]> {
  return cards()
    .find<HTMLElement>('img')
    .then(($images) => $images.toArray().map(read.shape));
}
```

`cypress/pages/product.ts`:

```ts
// A product page: the header with its button and links, the screenshots, the body, the source
// panel and the More products strip.
import * as read from './read';
import * as sitePage from './site';

// The body, the stack list and the source panel are the ones a case study has.
export {
  repositoryLinks,
  sectionTitles,
  sourceImage,
  sourceLink,
  sourceText,
  stackNames,
} from './case-study';

// The page's own header, inside `main`. A selector: only the site's header has the banner role.
function header(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().findOne<HTMLElement>('header');
}

function screenshots(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Screenshots' });
}

function moreProducts(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'More products' });
}

export function kind(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.kind'));
}

export function tagline(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.tagline'));
}

export function summary(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.summary'));
}

export function headerLinkNames(): Cypress.Chainable<string[]> {
  return read.texts(header().getByRole('link'));
}

export function headerLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return header().oneByRole('link', { name });
}

export function sourceBadge(): Cypress.Chainable<string> {
  return read.text(header().findOne<HTMLElement>('.source-badge'));
}

// One entry per screenshot, the lead first.
export function screenshotAlts(): Cypress.Chainable<string[]> {
  return read.attributes(screenshots().getByRole('img'), 'alt');
}

// Where each screenshot's link leads, the lead's first.
export function screenshotTargets(): Cypress.Chainable<string[]> {
  return read.attributes(screenshots().getByRole('link'), 'href');
}

export function captions(): Cypress.Chainable<string[]> {
  return read.texts(screenshots().find<HTMLElement>('figcaption'));
}

// How wide the picture is that the browser loaded for the lead: 0 until it has one.
export function leadNaturalWidth(): Cypress.Chainable<number> {
  return screenshots().findOne<HTMLImageElement>('.lead img').its(0).its('naturalWidth');
}

export function leadBox(): Cypress.Chainable<read.Box> {
  return screenshots()
    .findOne<HTMLElement>('.lead img')
    .then(($image) => read.box($image));
}

// The gallery lists: one on a page with several screenshots, none on a page with one.
export function galleries(): Cypress.Chainable<JQuery<HTMLElement>> {
  return screenshots().find<HTMLElement>('ul');
}

// The shape of each gallery tile, which is the link round the picture.
export function galleryTileShapes(): Cypress.Chainable<number[]> {
  return screenshots()
    .find<HTMLElement>('.gallery a')
    .then(($tiles) => $tiles.toArray().map(read.shape));
}

export function moreProductNames(): Cypress.Chainable<string[]> {
  return read.texts(moreProducts().getByRole('link'));
}

export function moreProductLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return moreProducts().oneByRole('link', { name });
}
```

`cypress/actions/products.ts`:

```ts
// What a visitor does on the products index.
import * as productsPage from '../pages/products';
import * as siteActions from './site';

export function visit(): void {
  siteActions.visit('/products');
}

export function openProduct(name: string): void {
  productsPage.productLink(name).click();
}
```

`cypress/actions/product.ts`:

```ts
// What a visitor does on a product page.
import * as siteActions from './site';

export function visit(slug: string): void {
  siteActions.visit(`/products/${slug}`);
}
```

- [ ] **Step 5: Write the two specs**

`cypress/e2e/products.cy.ts` (7 tests):

```ts
import * as homeActions from '../actions/home';
import * as productsActions from '../actions/products';
import * as siteActions from '../actions/site';
import * as productsPage from '../pages/products';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Products', () => {
  it('lists the published products in their order, leaving out the draft', () => {
    productsActions.visit();
    // By `order`. Sorted by name or by file name, the app would come first.
    productsPage.productNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    // The same question finds a product that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture app').should('eq', true);
    sitePage.mentions('Fixture draft product').should('eq', false);
  });

  it('each card gives the summary, the kind and the source badge', () => {
    productsActions.visit();
    productsPage
      .cardText('Fixture app')
      .should(
        'contain',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
      );
    productsPage.cardText('Fixture app').should('contain', 'Fixture desktop app');
    productsPage.cardText('Fixture private product').should('contain', 'Fixture web app');
    productsPage.badges().should('deep.equal', ['Private source', 'Open source']);
  });

  it('each card shows its lead screenshot, drawn and cropped to one shape', () => {
    productsActions.visit();
    productsPage.cardImageWidth('Fixture app').should('be.greaterThan', 0);
    productsPage.cardImageWidth('Fixture private product').should('be.greaterThan', 0);
    // One source is wide and the other tall, so equal shapes mean both were cropped.
    productsPage.cardImageShapes().should((shapes) => {
      expect(shapes).to.have.length(2);
      for (const shape of shapes) expect(shape).to.be.closeTo(1.6, 0.02);
    });
  });

  it('a card opens its product page', () => {
    productsActions.visit();
    productsActions.openProduct('Fixture app');
    sitePage.address().should('eq', '/products/fixture-app');
    sitePage.h1Texts().should('deep.equal', ['Fixture app']);
  });

  it('Products is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('Products');
    sitePage.address().should('eq', '/products');
    sitePage.navLink('Products').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the page name and the site name, and has one h1, "Products"', () => {
    productsActions.visit();
    sitePage.title().should('eq', 'Products · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Products']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/products').should('eq', 'en-GB');
    servedPage.scripts('/products').should('have.length', 0);
    servedPage.styleAttributes('/products').should('have.length', 0);
    servedPage.styleElements('/products').should('have.length', 0);
  });
});
```

`cypress/e2e/product.cy.ts` (17 tests):

```ts
import * as productActions from '../actions/product';
import * as productPage from '../pages/product';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Product', () => {
  it('the header gives the kind, the name, the tagline and the summary', () => {
    productActions.visit('fixture-app');
    productPage.kind().should('eq', 'Fixture desktop app');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture app']);
    productPage.tagline().should('eq', 'Fixture tagline for an open-source product.');
    productPage
      .summary()
      .should(
        'eq',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
      );
  });

  it('the header leads with the main button, then the repository and the extra links', () => {
    productActions.visit('fixture-app');
    productPage
      .headerLinkNames()
      .should('deep.equal', [
        'Open the fixture configurator page',
        'Repository',
        'Releases',
        'Wiki',
      ]);
    productPage
      .headerLink('Open the fixture configurator page')
      .should('have.attr', 'href', 'https://example.com/fixture-app');
    productPage
      .headerLink('Repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app');
    productPage
      .headerLink('Releases')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app/releases');
    productPage
      .headerLink('Wiki')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app/wiki');
  });

  it('the main button is filled in the text colour, leaving mustard to links', () => {
    productActions.visit('fixture-app');
    sitePage.bodyColour().then((text) => {
      productPage
        .headerLink('Open the fixture configurator page')
        .should('have.css', 'background-color', text);
    });
  });

  it('the header lists the stack and badges an open-source product', () => {
    productActions.visit('fixture-app');
    productPage.stackNames().should('deep.equal', ['TypeScript', 'Vitest']);
    productPage.sourceBadge().should('eq', 'Open source');
  });

  it('with a repository: the source panel names the licence, links the repository and shows the badge', () => {
    productActions.visit('fixture-app');
    productPage.sourceText().should('contain', 'Open source under the MIT licence.');
    productPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app');
    productPage.sourceImage('release').should('be.visible');
  });

  it('without a repository: says the source is private and links no repository anywhere', () => {
    // The same question finds both links on the open-source page, so finding none is an answer.
    productActions.visit('fixture-app');
    productPage.repositoryLinks().should('have.length', 2);
    productActions.visit('fixture-private');
    productPage.sourceBadge().should('eq', 'Private source');
    productPage
      .sourceText()
      .should('eq', 'Source is private. Happy to walk through it in interview.');
    productPage.repositoryLinks().should('have.length', 0);
  });

  it('renders the three sections in order', () => {
    productActions.visit('fixture-app');
    // Smart punctuation renders the source's straight apostrophe as U+2019.
    productPage
      .sectionTitles()
      .should('deep.equal', ['What it does', 'How it’s built', 'How it’s tested']);
  });

  it('shows the lead screenshot and the gallery, with their captions', () => {
    productActions.visit('fixture-app');
    productPage
      .screenshotAlts()
      .should('deep.equal', [
        'Fixture: the wide lead screenshot',
        'Fixture: a second wide screenshot',
        'Fixture: a tall phone screenshot',
      ]);
    // The third screenshot has no caption, so there are two.
    productPage
      .captions()
      .should('deep.equal', [
        'The lead screenshot, as wide as a desktop window.',
        'A second screenshot, the same shape as the lead.',
      ]);
  });

  it('every screenshot links to its own full-size picture, which is served as a PNG', () => {
    productActions.visit('fixture-app');
    productPage.screenshotTargets().then((targets) => {
      expect(targets).to.have.length(3);
      expect(new Set(targets).size, 'different pictures').to.equal(3);
      for (const target of targets) {
        servedPage.contentType(target).should('eq', 'image/png');
      }
    });
  });

  it('draws the lead screenshot, no wider than 60rem', () => {
    productActions.visit('fixture-app');
    productPage.leadNaturalWidth().should('be.greaterThan', 0);
    productPage.leadBox().should(({ width }) => {
      expect(width).to.be.at.most(960.5);
    });
  });

  it('gives the gallery tiles one shape, whatever the shape of the screenshot', () => {
    productActions.visit('fixture-app');
    // One screenshot is wide and one is tall, so equal shapes mean the tile sets the shape.
    productPage.galleryTileShapes().should((shapes) => {
      expect(shapes).to.have.length(2);
      for (const shape of shapes) expect(shape).to.be.closeTo(1.6, 0.02);
    });
  });

  it('a product with one screenshot has no gallery, and its tall lead stays inside the window', () => {
    // The gallery is found on the other page, so finding none here is an answer.
    productActions.visit('fixture-app');
    productPage.galleries().should('have.length', 1);
    productActions.visit('fixture-private');
    productPage
      .screenshotAlts()
      .should('deep.equal', ['Fixture: a tall screenshot that is the only one']);
    productPage.galleries().should('have.length', 0);
    sitePage.viewportSize().then((viewport) => {
      productPage.leadBox().should(({ height }) => {
        expect(height).to.be.at.most(viewport.height);
      });
    });
  });

  it('More products lists the other products and not the page’s own', () => {
    productActions.visit('fixture-app');
    productPage.moreProductNames().should('deep.equal', ['Fixture private product']);
    productPage
      .moreProductLink('Fixture private product')
      .should('have.attr', 'href', '/products/fixture-private');
    productActions.visit('fixture-private');
    productPage.moreProductNames().should('deep.equal', ['Fixture app']);
  });

  it('Products stays the current page in the header on a product page', () => {
    productActions.visit('fixture-app');
    sitePage.navLink('Products').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the product name and the site name', () => {
    productActions.visit('fixture-app');
    sitePage.title().should('eq', 'Fixture app · Thomas Southcott');
  });

  it('does not build a draft product', () => {
    // A published product is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/products/fixture-app').should('eq', 200);
    servedPage.status('/products/fixture-draft').should('eq', 404);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    for (const path of ['/products/fixture-app', '/products/fixture-private']) {
      servedPage.lang(path).should('eq', 'en-GB');
      servedPage.scripts(path).should('have.length', 0);
      // The pictures, the highlighted code sample and the badge all get by without inline styles.
      servedPage.styleAttributes(path).should('have.length', 0);
      servedPage.styleElements(path).should('have.length', 0);
    }
  });
});
```

- [ ] **Step 6: Change the two existing specs the new pages touch**

In `cypress/e2e/layout.cy.ts`, "no navigation item is current on the home page" expects four links: `sitePage.navLinks().should('have.length', 4);`.

In `cypress/e2e/case-study.cy.ts`, "no page scrolls sideways at 320px" also visits the new pages. Its list of paths becomes:

```ts
    for (const path of [
      '/',
      '/work',
      '/work/fixture-public',
      '/products',
      '/products/fixture-app',
      '/products/fixture-private',
    ]) {
```

- [ ] **Step 7: See the new specs fail against a site that has no such pages**

Run: `npm run test:e2e -- --pass chrome --spec "cypress/e2e/product*.cy.ts"`
Expected: FAIL in both specs. `dist-fixtures/` is the build Task 5 left, so `/products` answers 404 and every visit fails. `--spec` takes one glob, and a second `--spec` would replace the first, so the pattern names both files. If `dist-fixtures/` is not there, run `npm run build:fixtures` first: the pages still do not exist.

- [ ] **Step 8: Write the two pages**

`src/pages/products/index.astro`:

```astro
<BaseLayout
  title="Products"
  description="Things I built and shipped, each with screenshots and an account of how it is built and tested."
>
  <div class="stack">
    <h1>Products</h1>
    <p class="intro">
      Things I built and shipped: each page shows the product running and says how it is built and
      tested.
    </p>
    {products.length > 0 && (
      <div class="card-grid">
        {products.map(({ id, data }) => (
          <ProductCard
            href={productHref(id)}
            name={data.name}
            summary={data.summary}
            kind={data.kind}
            sourceLabel={productSourceLabel(data.repo)}
            shot={leadScreenshot(data.screenshots).src}
            loading="eager"
            headingLevel={2}
          />
        ))}
      </div>
    )}
  </div>
</BaseLayout>
```

`products` is `await getVisibleProducts()`. The intro is on the reading column (`max-inline-size: var(--measure)`) and muted.

`src/pages/products/[slug].astro` follows `src/pages/work/[slug].astro`: `getStaticPaths` makes one page for each product `getVisibleProducts()` returns, with `props: { entry, others: otherProducts(products, entry.id) }`, so a draft gets no page outside `astro dev`. It imports `../../styles/prism.css`, because a product's body can hold a code sample. The page sits in the same evenly spaced column as a case study, and that is one rule, not two. Move the scoped `.study` rule out of `src/pages/work/[slug].astro` into `src/styles/global.css`, inside `@layer base`, after `.stack`, as `.detail-column`, with its comment reworded so that it is true of both pages; give the case-study page's wrapper that class in place of `study`, and leave no scoped rule that sets what the shared rule sets. The page:

```astro
<BaseLayout title={data.name} description={data.summary}>
  <div class="detail-column">
    <ProductHeader
      name={data.name}
      tagline={data.tagline}
      summary={data.summary}
      kind={data.kind}
      action={data.action}
      repo={data.repo}
      links={data.links}
      stack={data.stack}
    />
    <ProductShots screenshots={data.screenshots} />
    <article class="prose">
      <Content />
    </article>
    <SourceBlock
      source={productSource(data.repo)}
      repo={data.repo}
      licence={data.licence}
      badges={data.badges}
    />
    <LinkStrip
      id="more-products"
      heading="More products"
      items={others.map(({ id, data: other }) => ({
        name: other.name,
        description: other.summary,
        href: productHref(id),
      }))}
    />
  </div>
</BaseLayout>
```

- [ ] **Step 9: Build and run the whole suite**

Run: `npm run build:fixtures`
Expected: exit code 0, and the page list in the output includes `/products/index.html`, `/products/fixture-app/index.html` and `/products/fixture-private/index.html`, and no `fixture-draft`.

Run: `npm run test:e2e`
Expected: four passes, 0 failed, 90 tests in each (66, and 7 and 17 new), pending 0, 1, 0 and 5.

The case-study pages are drawn as before: compare them with the build from before this task, where nothing inside `main` has moved.

If the lead screenshot is not drawn in one pass only, stop and report it with the pass and the picture's address. Do not weaken the test: all three engines drew a `<picture>` with AVIF and WebP sources when this was tried on 2026-12-24.

- [ ] **Step 10: Run the static checks and the unit tests**

Run: `npm run lint`
Expected: exit code 0. Lint is what holds the new Cypress files to their layers.

Run: `npm run test:unit`
Expected: every test passes.

- [ ] **Step 11: Commit**

```bash
git add src/pages/products "src/pages/work/[slug].astro" src/styles/global.css src/lib/nav.ts tests/unit/components/site-header.test.ts cypress/pages/products.ts cypress/pages/product.ts cypress/actions/products.ts cypress/actions/product.ts cypress/e2e/products.cy.ts cypress/e2e/product.cy.ts cypress/pages/read.ts cypress/pages/site.ts cypress/pages/home.ts cypress/pages/work.ts cypress/actions/site.ts cypress/e2e/home.cy.ts cypress/e2e/work.cy.ts cypress/e2e/layout.cy.ts cypress/e2e/case-study.cy.ts
git commit -m "feat: add the products index and the product page"
```

---

### Task 7: Products on the home page and on `/work`

**Files:**

- Modify: `src/pages/index.astro`, `src/pages/work/index.astro`, `src/lib/work.ts`, `tests/unit/work.test.ts`, `src/components/SourceBlock.astro` (one comment)
- Delete: `src/components/ReelRaffleCard.astro`, `tests/unit/components/reel-raffle-card.test.ts`
- Modify: `cypress/pages/home.ts`, `cypress/actions/home.ts`, `cypress/e2e/home.cy.ts`, `cypress/pages/work.ts`, `cypress/e2e/work.cy.ts`

**Interfaces:**

- Consumes: `getVisibleProducts()`, `productHref`, `productSourceLabel`, `leadScreenshot`, `ProductCard`, `LinkStrip`.
- Produces: nothing a later task uses.

- [ ] **Step 1: Change the home page's Cypress modules and spec**

`cypress/pages/home.ts`: replace `reelRaffleLink` with the two functions below, and name the product cards in the file's opening comment in place of the Reel Raffle card.

```ts
function shipped(): Cypress.Chainable<JQuery<HTMLElement>> {
  return region('Built and shipped');
}

export function shippedProductNames(): Cypress.Chainable<string[]> {
  return read.texts(shipped().getByRole('heading').filter<HTMLElement>('h3'));
}

export function shippedProductLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return shipped().oneByRole('link', { name });
}
```

`cypress/actions/home.ts`, add:

```ts
export function openShippedProduct(name: string): void {
  homePage.shippedProductLink(name).click();
}
```

`cypress/e2e/home.cy.ts`: replace the test "the Reel Raffle card links to the product and to its published case study" with these two.

```ts
  it('shows a card for every published product under Built and shipped, in their order', () => {
    homeActions.visit();
    homePage.shippedProductNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    homePage.shippedProductLink('Fixture app').should('have.attr', 'href', '/products/fixture-app');
  });

  it('a product card opens its product page', () => {
    homeActions.visit();
    homeActions.openShippedProduct('Fixture private product');
    sitePage.address().should('eq', '/products/fixture-private');
    sitePage.h1Texts().should('deep.equal', ['Fixture private product']);
  });
```

- [ ] **Step 2: Change the work index's Cypress module and spec**

`cypress/pages/work.ts`: rename the private `strip()` to `otherThings()`, and add:

```ts
function products(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'Products' });
}

// The headings of the page's strips, in order. A selector: a card's heading is an h2 too, and only
// a strip's sits straight inside a section.
export function stripHeadings(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().find<HTMLElement>('section > h2'));
}

export function productNames(): Cypress.Chainable<string[]> {
  return read.texts(products().getByRole('link'));
}

export function productLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return products().oneByRole('link', { name });
}

export function productSummaries(): Cypress.Chainable<string[]> {
  return read.texts(products().getByRole('listitem').find<HTMLElement>('p'));
}

// Where the first product and the first project of the strip below it sit, taken together so that
// a spec can compare them.
export function firstStripColumns(): Cypress.Chainable<{ product: Columns; project: Columns }> {
  return products()
    .getByRole('listitem')
    .first()
    .then((product) =>
      otherThings()
        .getByRole('listitem')
        .first()
        .then((project) => ({ product: columns(product), project: columns(project) })),
    );
}
```

`cypress/e2e/work.cy.ts`, add at the end of the `describe`:

```ts
  it('shows the Products strip above Other things I build, linking each product to its page', () => {
    workActions.visit();
    workPage.stripHeadings().should('deep.equal', ['Products', 'Other things I build']);
    workPage.productNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    workPage.productLink('Fixture app').should('have.attr', 'href', '/products/fixture-app');
    workPage
      .productSummaries()
      .should('deep.equal', [
        'A made-up product with no repository, only the required keys and one tall screenshot.',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
      ]);
  });

  it('the Products strip lines up with the Other things I build strip', () => {
    siteActions.resizeTo(1280, 800);
    workActions.visit();
    workPage.firstStripColumns().should(({ product, project }) => {
      expect(product.x).to.be.closeTo(project.x, 0.5);
      expect(product.width).to.be.closeTo(project.width, 0.5);
    });
  });
```

- [ ] **Step 3: See the new tests fail**

Run: `npm run test:e2e -- --pass chrome --spec cypress/e2e/home.cy.ts`
Expected: FAIL on the two new tests: "Built and shipped" still holds the Reel Raffle card, so no product heading is found.

Run: `npm run test:e2e -- --pass chrome --spec cypress/e2e/work.cy.ts`
Expected: FAIL on the two new tests: there is no region named Products.

- [ ] **Step 4: Show the products on the home page**

In `src/pages/index.astro`, put this where `<ReelRaffleCard … />` is, and remove that component's import and `reelRaffleCaseStudyHref`'s. `products` is `await getVisibleProducts()`.

```astro
{products.length > 0 && (
  <section aria-labelledby="built-and-shipped-heading">
    <h2 id="built-and-shipped-heading">Built and shipped</h2>
    <div class="card-grid">
      {products.map(({ id, data }) => (
        <ProductCard
          href={productHref(id)}
          name={data.name}
          summary={data.summary}
          kind={data.kind}
          sourceLabel={productSourceLabel(data.repo)}
          shot={leadScreenshot(data.screenshots).src}
          loading="lazy"
        />
      ))}
    </div>
  </section>
)}
```

The footer's Reel Raffle link stays as it is.

- [ ] **Step 5: Show the Products strip on `/work`**

In `src/pages/work/index.astro`, between the `<div class="stack">` that holds the cards and the "Other things I build" strip, where `products` is `await getVisibleProducts()`:

```astro
<LinkStrip
  id="products"
  heading="Products"
  items={products.map(({ id, data }) => ({
    name: data.name,
    description: data.summary,
    href: productHref(id),
  }))}
/>
```

- [ ] **Step 6: Remove what the Reel Raffle card leaves behind**

`git rm src/components/ReelRaffleCard.astro tests/unit/components/reel-raffle-card.test.ts`. In `src/lib/work.ts`, delete `REEL_RAFFLE_SLUG` and `reelRaffleCaseStudyHref`; in `tests/unit/work.test.ts`, delete the `describe('reelRaffleCaseStudyHref', …)` block and the import. In `src/components/SourceBlock.astro`, the comment "A panel like the Reel Raffle card, so …" becomes "A panel, so …".

Run: `grep -rn "ReelRaffleCard\|reelRaffleCaseStudyHref\|REEL_RAFFLE_SLUG\|reelRaffleLink" src tests cypress scripts; echo "exit $?"`
Expected: no lines, and `exit 1`.

- [ ] **Step 7: Build and run everything**

Run: `npm run build:fixtures`
Expected: exit code 0.

Run: `npm run test:e2e`
Expected: four passes, 0 failed, 93 tests in each, pending 0, 1, 0 and 5.

Run: `npm run lint`
Expected: exit code 0.

Run: `npm run test:unit`
Expected: every test passes.

- [ ] **Step 8: Commit**

```bash
git add src/pages/index.astro src/pages/work/index.astro src/lib/work.ts tests/unit/work.test.ts src/components/SourceBlock.astro cypress/pages/home.ts cypress/actions/home.ts cypress/e2e/home.cy.ts cypress/pages/work.ts cypress/e2e/work.cy.ts
git commit -m "feat: show the products on the home page and the work index"
```

The two `git rm` deletions from Step 6 are already staged.

---

### Task 8: CliScrollMenu's page

**Files:**

- Create: `src/content/products/cli-scroll-menu.md`
- Create: `src/content/products/cli-scroll-menu/main-menu.png`, `sub-menu.png`, `multi-select.png`, `command.png`, `README.md`
- Modify: `package.json` (the `lint` script)

**Interfaces:**

- Consumes: the `products` collection and its schema; the content check; the metadata test of Task 3, which picks up the new pictures by itself.
- Produces: the first real product, so `npm run check:content` and `npm run build` pass in real mode from here on.

What the front matter must say (§8). Check `page.md` against it before anything else:

| Key | Value |
| --- | --- |
| `name` | `CliScrollMenu` |
| `kind` | `PowerShell module` |
| `repo` | `https://github.com/hotdog-Studio/cliScrollMenu` |
| `licence` | `MIT` |
| `action` | `View on the PowerShell Gallery`, to `https://www.powershellgallery.com/packages/CliScrollMenu` |
| `links` | `Wiki`, to `https://github.com/hotdog-Studio/cliScrollMenu/wiki` |
| `badges` | one, labelled `PowerShell Gallery version`: image `https://img.shields.io/powershellgallery/v/CliScrollMenu`, linking to the Gallery page |
| `screenshots` | `./cli-scroll-menu/main-menu.png` (the lead), then `sub-menu.png`, `multi-select.png`, `command.png` |
| `order` | `4` |

The body shows `Install-Module -Name CliScrollMenu` in a `powershell` code block, credits the project it was forked from, and says nothing about AI assistance (§7).

**Where everything comes from.** `.superpowers/research/product-pages/cliScrollMenu/` is git-ignored and holds `page.md`, the page with its front matter; `shots-readme.md`, the note for the screenshot folder; `shots/`, the pictures; and `facts.md`, what was read about the product and where each fact came from.

**Rules for this task:**

- **Install the words, do not write them.** Copy `page.md` as it is. If a sentence looks wrong against `facts.md`, or breaks a copy rule below, report it with its line. Do not reword it.
- **The copy rules (§7)**, which the review of this task checks: first person and plain, no sales words; "How it's tested" is the longest section and ends with what the tests do not cover; no version number in prose; a count of tests carries the date it was counted; every statement can be traced to `facts.md`; no Markdown table with aligned columns.
- **The pictures are checked against their words.** Open each PNG and read its alt text and caption beside it. An alt text says what the picture shows; a caption adds what a reader would not see for themselves. If one does not match its picture, correct that alt text or caption only, and say so in your report.
- **The real build is checked by hand**, because the browser tests see only the fixtures. The real build needs a folder of photos, and for this check the fixture photos stand in: `PHOTOS_DIR=fixtures/photos npm run build`. Delete `dist/` afterwards, so that a build holding made-up photos is not left looking like the real site.
- **Never stage `src/content/products` as a whole.** Name the product's own file and folder.

- [ ] **Step 1: Copy the pictures, the page and the note**

```bash
mkdir -p src/content/products/cli-scroll-menu
cp .superpowers/research/product-pages/cliScrollMenu/shots/main-menu.png .superpowers/research/product-pages/cliScrollMenu/shots/sub-menu.png .superpowers/research/product-pages/cliScrollMenu/shots/multi-select.png .superpowers/research/product-pages/cliScrollMenu/shots/command.png src/content/products/cli-scroll-menu/
cp .superpowers/research/product-pages/cliScrollMenu/page.md src/content/products/cli-scroll-menu.md
cp .superpowers/research/product-pages/cliScrollMenu/shots-readme.md src/content/products/cli-scroll-menu/README.md
npx prettier --write src/content/products/cli-scroll-menu.md src/content/products/cli-scroll-menu/README.md
```

- [ ] **Step 2: Check the front matter against the table above, and each picture against its alt text and caption**

- [ ] **Step 3: Add the real products to `lint`**

In `package.json`, the last command of the `lint` script becomes:

```
tsx scripts/content/check-products.ts src/content/products fixtures/content/products
```

- [ ] **Step 4: Run the checks**

Run: `npm run lint`
Expected: exit code 0, ending `check-products: 4 files, 3 published, OK`. The warning about a missing `src/content/products` is gone.

Run: `npm run test:unit`
Expected: every test passes, with four more "carries no metadata" tests than before, one for each new picture.

Run: `node -e "const body=require('fs').readFileSync(process.argv[1],'utf8').split(/^---$/m)[2];console.log(body.split(/\s+/).filter(Boolean).length)" src/content/products/cli-scroll-menu.md`
Expected: a number between 300 and 480. It counts the headings and the code sample with the prose, which §7 puts at about 300 to 450 words.

- [ ] **Step 5: Build the real site and look at the page it made**

Run: `PHOTOS_DIR=fixtures/photos npm run build`
Expected: exit code 0, with `check-products: 1 files, 1 published, OK` in the output.

Run: `P=dist/products/cli-scroll-menu/index.html; grep -c "<script" $P; grep -c ' style="' $P; grep -c "<style" $P; grep -c "More products" $P; grep -c "CliScrollMenu" dist/index.html`
Expected: `0`, `0`, `0`, `0`, then a number above 0. No script and no inline style; no "More products" strip, because there is no other product yet; and the home page names the product.

Run: `grep -o "<h2[^>]*>[^<]*" dist/products/cli-scroll-menu/index.html`
Expected: three headings, `What it does`, `How it’s built` and `How it’s tested`, in that order.

Run: `rm -rf dist`

- [ ] **Step 6: Commit**

```bash
git add package.json src/content/products/cli-scroll-menu.md src/content/products/cli-scroll-menu
git commit -m "feat: add CliScrollMenu's product page"
```

---

### Task 9: AIM's page

**Files:**

- Create: `src/content/products/aim.md`
- Create: `src/content/products/aim/dashboard.png`, `job.png`, `cards.png`, `settings.png`, `dashboard-phone.png`, `README.md`

**Interfaces:**

- Consumes: as Task 8.
- Produces: nothing a later task uses.

What the front matter must say (§8):

| Key | Value |
| --- | --- |
| `name` | `AIM` |
| `kind` | `Docker image and Windows app` |
| `repo` | `https://github.com/hotdog-Studio/aim` |
| `licence` | `MIT` |
| `action` | `Get the latest release`, to `https://github.com/hotdog-Studio/aim/releases/latest` |
| `links` | `Wiki`, to `https://github.com/hotdog-Studio/aim/wiki`; `Container image`, to `https://github.com/hotdog-Studio/aim/pkgs/container/aim` |
| `badges` | one, labelled `latest release`: image `https://img.shields.io/github/v/release/hotdog-Studio/aim?sort=semver`, linking to the latest release |
| `screenshots` | `./aim/dashboard.png` (the lead), then `job.png`, `cards.png`, `settings.png`, `dashboard-phone.png` |
| `order` | `2` |

The pictures are of AIM's own demo. Its media servers are stand-ins that the screen labels "(fake)", and its thumbnails are test patterns. A caption says it is the demo (§6.3). "How it's built" says, in the first person, what AIM's README says about AI assistance (§7).

**Where everything comes from.** `.superpowers/research/product-pages/aim/` is git-ignored and holds `page.md`, the page with its front matter; `shots-readme.md`, the note for the screenshot folder; `shots/`, the pictures; and `facts.md`, what was read about the product and where each fact came from.

**Rules for this task:**

- **Install the words, do not write them.** Copy `page.md` as it is. If a sentence looks wrong against `facts.md`, or breaks a copy rule below, report it with its line. Do not reword it.
- **The copy rules (§7)**, which the review of this task checks: first person and plain, no sales words; "How it's tested" is the longest section and ends with what the tests do not cover; no version number in prose; a count of tests carries the date it was counted; every statement can be traced to `facts.md`; no Markdown table with aligned columns.
- **The pictures are checked against their words.** Open each PNG and read its alt text and caption beside it. An alt text says what the picture shows; a caption adds what a reader would not see for themselves. If one does not match its picture, correct that alt text or caption only, and say so in your report.
- **The real build is checked by hand**, because the browser tests see only the fixtures. The real build needs a folder of photos, and for this check the fixture photos stand in: `PHOTOS_DIR=fixtures/photos npm run build`. Delete `dist/` afterwards, so that a build holding made-up photos is not left looking like the real site.
- **Never stage `src/content/products` as a whole.** Name the product's own file and folder.

- [ ] **Step 1: Copy the pictures, the page and the note**

```bash
mkdir -p src/content/products/aim
cp .superpowers/research/product-pages/aim/shots/dashboard.png .superpowers/research/product-pages/aim/shots/job.png .superpowers/research/product-pages/aim/shots/cards.png .superpowers/research/product-pages/aim/shots/settings.png .superpowers/research/product-pages/aim/shots/dashboard-phone.png src/content/products/aim/
cp .superpowers/research/product-pages/aim/page.md src/content/products/aim.md
cp .superpowers/research/product-pages/aim/shots-readme.md src/content/products/aim/README.md
npx prettier --write src/content/products/aim.md src/content/products/aim/README.md
```

- [ ] **Step 2: Check the front matter against the table above, and each picture against its alt text and caption**

- [ ] **Step 3: Run the checks**

Run: `npm run lint`
Expected: exit code 0, ending `check-products: 5 files, 4 published, OK`.

Run: `npm run test:unit`
Expected: every test passes, with five more "carries no metadata" tests.

Run: `node -e "const body=require('fs').readFileSync(process.argv[1],'utf8').split(/^---$/m)[2];console.log(body.split(/\s+/).filter(Boolean).length)" src/content/products/aim.md`
Expected: a number between 300 and 480.

- [ ] **Step 4: Build the real site and look at the page it made**

Run: `PHOTOS_DIR=fixtures/photos npm run build`
Expected: exit code 0, with `check-products: 2 files, 2 published, OK` in the output.

Run: `P=dist/products/aim/index.html; grep -c "<script" $P; grep -c ' style="' $P; grep -c "<style" $P; grep -c "More products" $P`
Expected: `0`, `0`, `0`, `1`. The strip is there now, and it names CliScrollMenu.

Run: `grep -o "<h2[^>]*>[^<]*" dist/products/aim/index.html`
Expected: `What it does`, `How it’s built`, `How it’s tested`, `More products`, in that order.

Run: `rm -rf dist`

- [ ] **Step 5: Commit**

```bash
git add src/content/products/aim.md src/content/products/aim
git commit -m "feat: add AIM's product page"
```

---

### Task 10: Open Macro Builder's page

**Files:**

- Create: `src/content/products/open-macro-builder.md`
- Create: `src/content/products/open-macro-builder/macros.png`, `layers.png`, `pad-shape.png`, `commands.png`, `overlay.png`, `README.md`

**Interfaces:**

- Consumes: as Task 8.
- Produces: nothing a later task uses.

What the front matter must say (§8):

| Key | Value |
| --- | --- |
| `name` | `Open Macro Builder` |
| `kind` | `Windows app` |
| `repo` | `https://github.com/hotdog-Studio/Open-Macro-Builder` |
| `licence` | `GPL-3.0` |
| `action` | `Open the configurator`, to `https://omb.hotdog.studio` |
| `links` | `Releases`, to `https://github.com/hotdog-Studio/Open-Macro-Builder/releases`; `Wiki`, to `https://github.com/hotdog-Studio/Open-Macro-Builder/wiki` |
| `badges` | one, labelled `latest release`: image `https://img.shields.io/github/v/release/hotdog-Studio/Open-Macro-Builder?sort=semver`, linking to `https://github.com/hotdog-Studio/Open-Macro-Builder/releases/latest` |
| `screenshots` | `./open-macro-builder/macros.png` (the lead), then `layers.png`, `pad-shape.png`, `commands.png`, `overlay.png` |
| `order` | `3` |

`overlay.png` is the picture the product's own repository ships, and its caption says so. "How it's built" says, in the first person, what the README says about AI assistance (§7).

**Where everything comes from.** `.superpowers/research/product-pages/Open-Macro-Builder/` is git-ignored and holds `page.md`, the page with its front matter; `shots-readme.md`, the note for the screenshot folder; `shots/`, the pictures; and `facts.md`, what was read about the product and where each fact came from.

**Rules for this task:**

- **Install the words, do not write them.** Copy `page.md` as it is. If a sentence looks wrong against `facts.md`, or breaks a copy rule below, report it with its line. Do not reword it.
- **The copy rules (§7)**, which the review of this task checks: first person and plain, no sales words; "How it's tested" is the longest section and ends with what the tests do not cover; no version number in prose; a count of tests carries the date it was counted; every statement can be traced to `facts.md`; no Markdown table with aligned columns.
- **The pictures are checked against their words.** Open each PNG and read its alt text and caption beside it. An alt text says what the picture shows; a caption adds what a reader would not see for themselves. If one does not match its picture, correct that alt text or caption only, and say so in your report.
- **The real build is checked by hand**, because the browser tests see only the fixtures. The real build needs a folder of photos, and for this check the fixture photos stand in: `PHOTOS_DIR=fixtures/photos npm run build`. Delete `dist/` afterwards, so that a build holding made-up photos is not left looking like the real site.
- **Never stage `src/content/products` as a whole.** Name the product's own file and folder.

- [ ] **Step 1: Copy the pictures, the page and the note**

```bash
mkdir -p src/content/products/open-macro-builder
cp .superpowers/research/product-pages/Open-Macro-Builder/shots/macros.png .superpowers/research/product-pages/Open-Macro-Builder/shots/layers.png .superpowers/research/product-pages/Open-Macro-Builder/shots/pad-shape.png .superpowers/research/product-pages/Open-Macro-Builder/shots/commands.png .superpowers/research/product-pages/Open-Macro-Builder/shots/overlay.png src/content/products/open-macro-builder/
cp .superpowers/research/product-pages/Open-Macro-Builder/page.md src/content/products/open-macro-builder.md
cp .superpowers/research/product-pages/Open-Macro-Builder/shots-readme.md src/content/products/open-macro-builder/README.md
npx prettier --write src/content/products/open-macro-builder.md src/content/products/open-macro-builder/README.md
```

- [ ] **Step 2: Check the front matter against the table above, and each picture against its alt text and caption**

- [ ] **Step 3: Run the checks**

Run: `npm run lint`
Expected: exit code 0, ending `check-products: 6 files, 5 published, OK`.

Run: `npm run test:unit`
Expected: every test passes, with five more "carries no metadata" tests.

Run: `node -e "const body=require('fs').readFileSync(process.argv[1],'utf8').split(/^---$/m)[2];console.log(body.split(/\s+/).filter(Boolean).length)" src/content/products/open-macro-builder.md`
Expected: a number between 300 and 480.

- [ ] **Step 4: Build the real site and look at the page and the index it made**

Run: `PHOTOS_DIR=fixtures/photos npm run build`
Expected: exit code 0, with `check-products: 3 files, 3 published, OK` in the output.

Run: `P=dist/products/open-macro-builder/index.html; grep -c "<script" $P; grep -c ' style="' $P; grep -c "<style" $P`
Expected: `0`, `0`, `0`.

Run: `grep -o 'href="/products/[a-z-]*"' dist/products/index.html | tr '\n' ' '`
Expected: `href="/products/aim" href="/products/open-macro-builder" href="/products/cli-scroll-menu"`, and nothing else. The index lists the three in their `order`: 2, 3 and 4.

Run: `rm -rf dist`

- [ ] **Step 5: Commit**

```bash
git add src/content/products/open-macro-builder.md src/content/products/open-macro-builder
git commit -m "feat: add Open Macro Builder's product page"
```

---

### Task 11: The README, the follow-ups note and the roadmap

**Files:**

- Modify: `README.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`, `docs/superpowers/notes/2026-12-24-roadmap.md`

**Interfaces:**

- Consumes: the finished site. Nothing is produced for a later task.

- [ ] **Step 1: Time a full run of the browser tests**

Run: `npm run build:fixtures`, then `npm run test:e2e`
Expected: four passes, 0 failed, 93 tests in each, pending 0, 1, 0 and 5. Time the second command by the clock, from its start to its end (`start=$(date +%s)` before it, `echo $(($(date +%s) - start))` after it): Step 2 uses those seconds. The four times the summary prints leave out the browser launches and the server's start, so their sum is not how long a run takes.

- [ ] **Step 2: Bring the README up to date**

1. The opening paragraph says the site holds "case studies, product pages, photography albums and a public quality report".
2. In the Scripts table: `npm run lint` "… then checks the case studies and the products."; `npm run check:content` "Checks the current mode's case studies and products against the content rules and fails on any error."; and a new row after `npm run fixtures:photos`: `npm run fixtures:products`, "Regenerates the committed fixture screenshots in `fixtures/content/products/`. You rarely need this."
3. Under "Viewing the site", the fixture build's second sentence becomes: "It uses made-up case studies that cover every source label, and made-up products, so the site looks complete without any real content."
4. Under "Writing content", the first list gains this item:

   ```md
   - `src/content/products/` holds the product pages: one Markdown file each, named by its address under `/products`, with the product's screenshots in a folder of the same name beside it.
   ```

   and, after the list about writing a case study, this:

   ```md
   When you write a product page:

   - The front matter keys are in §5.1 of the [design](docs/superpowers/specs/2026-12-24-product-pages-design.md). They are strict, as a case study's are. `licence` is spelt the British way and is required with `repo`. A product with no `repo` is shown as private source.
   - The body has exactly three sections, in this order: `## What it does`, `## How it's built`, `## How it's tested`.
   - Give every product its own `order`. The content check fails when two published products share one.
   - `draft: true`, the prompt comments and the `TODO(thomas)` placeholders work as they do for a case study.
   - Screenshots are PNG files in the product's folder, listed under `screenshots` with their alt text. The first is the lead. The build turns them into AVIF and WebP, and the PNG is the full-size picture a visitor can open. A unit test fails on a screenshot that carries anything but the picture (a text chunk, EXIF, a timestamp, a colour profile), so save them without. Each folder's `README.md` says how its pictures were taken.
   - Do not use a Markdown table with aligned columns (`:---` or `---:`). The alignment becomes a `style` attribute, which the site's Content Security Policy forbids, and no test looks for it in real content.
   ```

5. Under "End-to-end tests", "Passes": the timing sentence says how long a full run took from start to finish, in the seconds from Step 1, and gives the date. If two timed runs differ, it gives both and names the pass that made the difference.
6. Under "What is simulated": "of 66" becomes "of 93".
7. Under "Known limits", the sentence about `CYPRESS_SPEC_PATTERN` describes a run made when the suite was smaller. Reword it so that its numbers are plainly that run's: "When the suite had seven specs and 66 tests, a full run with `CYPRESS_SPEC_PATTERN` set to two of them passed on 22 tests, and only the counts in its summary showed it."

Run: `npx prettier --write README.md`, so that the table is realigned.

- [ ] **Step 3: Record what is carried forward**

Add this section to the end of `docs/superpowers/notes/2026-10-17-m1-followups.md`, before "Tooling on Thomas's machine":

```md
## Product pages: carried forward (2026-12-24)

From the [design](../specs/2026-12-24-product-pages-design.md), §11 and §14, and from building it.

- **Reel Raffle's page is written and not in git.** `src/content/products/reel-raffle.md` and its screenshot folder sit in the working tree, untracked, for Thomas to read, change and add (the design, §12.9). The page is marked `draft: true`, so no build shows it, and it holds `TODO(thomas)` placeholders, so the content check refuses it once that flag comes off until Thomas has dealt with each. Until then every build shows three products.
- **Reel Raffle has no screenshots of the app itself.** Its pictures are of the public pages. The hat, a draw and a review are behind a login, and wait for a demo account or for Thomas to take them.
- **The gates of roadmap step 6 should take in a product page**: visual regression, accessibility and Lighthouse, as they take in a case study.
- **A product page's social image is its lead screenshot**, when the SEO work of roadmap step 3 adds social images.
- **No test reads the real pages' HTML.** The browser tests see the fixture build. A real product page that gained a `style` attribute or a script, for example from a Markdown table with aligned columns, would pass every check here. Each real page was checked by hand when it was added. The checks against the built site in roadmap step 6 should cover it.
- **Nothing checks that a screenshot still matches its product.** Each screenshot folder's `README.md` says how to retake its pictures.
- **A product's `order` is unique among published products only.** A draft may share one, and under `npm run dev` the two then sort by name.
```

- [ ] **Step 4: Bring the roadmap up to date**

In `docs/superpowers/notes/2026-12-24-roadmap.md`, in the table under "The order now", the State cell of step 2 becomes:

```md
Built on branch `product-pages` (2026-12-24). AIM, Open Macro Builder and CliScrollMenu are committed. Reel Raffle's page is written and left untracked for Thomas to read (the design's §12.9). Merging and pushing are theirs.
```

- [ ] **Step 5: Run the static checks**

Run: `npm run lint`
Expected: exit code 0.

- [ ] **Step 6: Commit**

```bash
git add README.md docs/superpowers/notes/2026-10-17-m1-followups.md docs/superpowers/notes/2026-12-24-roadmap.md
git commit -m "docs: describe the product pages and what they leave to do"
```

### Task 12: The studio's icon: the favicon set and the header

Added on 2026-12-24, after Thomas wrote "you can find the proper icon in macropad project with all the versions needed". This task's requirements come from the first design, `docs/superpowers/specs/2026-10-14-hotdog-studio-portfolio-design.md`: §4.1 ("the name "Thomas Southcott" links home, alongside the hotdog.studio icon (§15)"), §5 ("Favicons generated from the hotdog.studio icon") and §15 ("Without it the header uses a text wordmark"). The Global Constraints above bind it as they bind every task.

The icon is a hotdog drawn as pixel art on an 18 by 18 grid. Its SVG has a view box of `-1 -1 20 20`, which is the grid with one unit of margin all round, and no width or height of its own. It comes from Thomas's public repository `hotdog-Studio/Open-Macro-Builder` at commit `217467d`. Two files are ready, outside git, in `.superpowers/sdd/2026-12-24-product-pages/task-12-assets/`:

- `favicon.svg` is that repository's `img/icon.svg`. Only its label (now `hotdog.studio`) and its comment differ: every `<rect>` is unchanged.
- `favicon.ico` is that repository's `img/icon.ico`, byte for byte. It holds nine sizes, from 16 to 256 pixels.

Decisions already made:

- The set is three files: `/favicon.ico`, `/favicon.svg` and `/apple-touch-icon.png`. There is no web app manifest.
- The home-screen picture is 180 pixels square. It is the SVG drawn at 9 pixels a unit, so every square of the drawing is a whole block of pixels, on the site's dark background `#111111`, because iOS paints a see-through corner black.
- In the header the icon sits inside the home link, before the name, 40 pixels square, with an empty `alt`: the name beside it is the link's text. It replaces the text wordmark `hotdog.studio`, which stood in for it. Measured in Chrome and WebKit on the fixture build: with the header's items centred on each other, the name and the navigation share one centre line, and the home page still fits a 320px window.

**Files:**

- Replace: `public/favicon.svg`
- Create: `public/favicon.ico`, `public/apple-touch-icon.png`, `scripts/brand/touch-icon.ts`, `scripts/brand/make-icons.ts`, `tests/unit/site-icons.test.ts`
- Modify: `package.json`, `src/layouts/BaseLayout.astro`, `src/components/SiteHeader.astro`, `tests/unit/components/site-header.test.ts`, `cypress/pages/site.ts`, `cypress/pages/served.ts`, `cypress/e2e/layout.cy.ts`, `README.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`

**Interfaces:**

- Consumes: `metadataChunks` in `tests/support/png-chunks.ts`; `startTags` and `contentType` in `cypress/pages/served.ts`; `homeLink` in `cypress/pages/site.ts`; `box` in `cypress/pages/read.ts`.
- Produces: `renderTouchIcon(svg: Buffer): Promise<Buffer>`, `TOUCH_ICON_SIZE` and `TOUCH_ICON_GROUND` in `scripts/brand/touch-icon.ts`, and the npm script `icons`. Nothing a later task uses.

- [ ] **Step 1: Put the two prepared files in place**

```bash
cp .superpowers/sdd/2026-12-24-product-pages/task-12-assets/favicon.svg public/favicon.svg
cp .superpowers/sdd/2026-12-24-product-pages/task-12-assets/favicon.ico public/favicon.ico
cmp .superpowers/sdd/2026-12-24-product-pages/task-12-assets/favicon.svg public/favicon.svg
cmp .superpowers/sdd/2026-12-24-product-pages/task-12-assets/favicon.ico public/favicon.ico
```

Expected: both `cmp` commands print nothing. Do not edit either file.

- [ ] **Step 2: Write the failing unit tests for the three files**

Create `tests/unit/site-icons.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  renderTouchIcon,
  TOUCH_ICON_GROUND,
  TOUCH_ICON_SIZE,
} from '../../scripts/brand/touch-icon';
import { metadataChunks } from '../support/png-chunks';

const svg = readFileSync('public/favicon.svg');
const ico = readFileSync('public/favicon.ico');
const touch = readFileSync('public/apple-touch-icon.png');

// The drawing is 20 units wide: an 18 by 18 grid with one unit of margin all round.
const UNITS = 20;
const pixels = (png: Buffer) => sharp(png).raw().toBuffer({ resolveWithObject: true });

describe('the site icons', () => {
  // The SVG is served under the site's Content Security Policy and drawn as a picture, so it has to
  // need nothing but itself.
  it('the SVG is a 20-unit drawing with no script, no style and no link out', () => {
    const text = svg.toString('utf8');
    expect(text.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 20 20" ')).toBe(
      true,
    );
    for (const banned of ['<script', '<style', 'style=', 'href', '<image', '<foreignObject']) {
      expect(text.includes(banned), banned).toBe(false);
    }
  });

  it('the SVG is labelled with the site, not with the product it was first drawn for', () => {
    expect(svg.toString('utf8')).toContain('role="img" aria-label="hotdog.studio"');
  });

  // An .ico file starts with a zero, a 1 for "icons" and the number of pictures. Each picture then
  // has a 16-byte entry whose first byte is its width, with 0 standing for 256.
  it('the .ico holds the nine sizes Windows asks an icon for', () => {
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
    const sizes = Array.from(
      { length: ico.readUInt16LE(4) },
      (_, index) => ico.readUInt8(6 + index * 16) || 256,
    );
    expect(sizes).toEqual([16, 24, 32, 48, 64, 72, 96, 128, 256]);
  });

  it('the touch icon is 180 pixels square, opaque and carries no metadata', async () => {
    expect(TOUCH_ICON_SIZE).toBe(180);
    const { width, height, hasAlpha } = await sharp(touch).metadata();
    expect([width, height, hasAlpha]).toEqual([180, 180, false]);
    expect(metadataChunks(touch)).toEqual([]);
  });

  // Whoever edits the SVG and forgets `npm run icons` fails here.
  it('the touch icon is the picture the script draws from the SVG today', async () => {
    const drawn = await pixels(await renderTouchIcon(svg));
    const committed = await pixels(touch);
    expect(committed.data.equals(drawn.data)).toBe(true);
  });

  // Nine pixels to a unit, so no square of the drawing is smeared into its neighbour.
  it("the touch icon keeps every square of the drawing whole, in the drawing's own colours", async () => {
    expect(TOUCH_ICON_GROUND).toBe('#111111');
    const { data, info } = await pixels(touch);
    const cell = TOUCH_ICON_SIZE / UNITS;
    const colours = new Set<string>();
    const mixed: string[] = [];
    for (let row = 0; row < UNITS; row += 1) {
      for (let column = 0; column < UNITS; column += 1) {
        const inCell = new Set<string>();
        for (let y = row * cell; y < (row + 1) * cell; y += 1) {
          for (let x = column * cell; x < (column + 1) * cell; x += 1) {
            const at = (y * info.width + x) * info.channels;
            inCell.add(`#${data.subarray(at, at + 3).toString('hex')}`);
          }
        }
        if (inCell.size !== 1) mixed.push(`${column},${row}`);
        for (const colour of inCell) colours.add(colour);
      }
    }
    expect(mixed).toEqual([]);
    const fills = svg.toString('utf8').match(/(?<=fill=")#[0-9a-f]{6}(?=")/g) ?? [];
    expect([...colours].sort()).toEqual([...new Set([TOUCH_ICON_GROUND, ...fills])].sort());
  });
});
```

- [ ] **Step 3: Run them and see them fail**

Run: `npx vitest run tests/unit/site-icons.test.ts`
Expected: FAIL. The file cannot be loaded, because `scripts/brand/touch-icon` does not exist yet.

- [ ] **Step 4: Write the script that draws the home-screen picture**

Create `scripts/brand/touch-icon.ts`. The density is what makes the picture 180 pixels square with whole squares: sharp draws an SVG at 72 dots an inch as one pixel a unit, and the drawing is 20 units wide.

```ts
import sharp from 'sharp';

/** The size iOS asks a home-screen icon for. */
export const TOUCH_ICON_SIZE = 180;
/**
 * The site's dark background (`--color-bg` in the dark scheme). iOS paints a see-through corner
 * black, so the ground is filled.
 */
export const TOUCH_ICON_GROUND = '#111111';
// The SVG's view box is 20 units wide. sharp draws an SVG at 72 dots an inch as one pixel a unit.
const UNITS = 20;

/**
 * The icon as a home-screen picture: every unit of the drawing a whole block of pixels, on a flat
 * ground.
 */
export async function renderTouchIcon(svg: Buffer): Promise<Buffer> {
  return sharp(svg, { density: (72 * TOUCH_ICON_SIZE) / UNITS })
    .flatten({ background: TOUCH_ICON_GROUND })
    .png()
    .toBuffer();
}
```

Create `scripts/brand/make-icons.ts`:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { renderTouchIcon } from './touch-icon';

// Draws the committed home-screen icon from the committed SVG. Run it after editing the SVG.
const SOURCE = 'public/favicon.svg';
const TARGET = 'public/apple-touch-icon.png';

await writeFile(TARGET, await renderTouchIcon(await readFile(SOURCE)));
console.log(`wrote ${TARGET}`);
```

In `package.json`, add this script after `fixtures:products`:

```json
"icons": "tsx scripts/brand/make-icons.ts",
```

Run: `npm run icons`
Expected: `wrote public/apple-touch-icon.png`

- [ ] **Step 5: Run the unit tests and see them pass**

Run: `npx vitest run tests/unit/site-icons.test.ts`
Expected: 6 passed.

- [ ] **Step 6: Change the header's unit test, and see it fail**

In `tests/unit/components/site-header.test.ts`, replace the last test ("links the name it was given home, keeping the hidden wordmark out of the link") with these two:

```ts
  it('links home with the icon and the name it was given, and the icon adds no words', async () => {
    const doc = await renderHtml(SiteHeader, { name: 'Alex Example', pathname: '/' });
    const home = doc.querySelector('a[href="/"]');
    expect(home?.textContent?.trim()).toBe('Alex Example');
    const icon = home?.querySelector('img');
    expect(icon?.getAttribute('src')).toBe('/favicon.svg');
    expect(icon?.getAttribute('alt')).toBe('');
    expect([icon?.getAttribute('width'), icon?.getAttribute('height')]).toEqual(['40', '40']);
  });

  // The wordmark stood in for the icon. With both, the header would name the studio twice.
  it('has no text wordmark beside the icon', async () => {
    const doc = await renderHeader('/');
    expect(doc.querySelector('header')?.textContent).not.toContain('hotdog');
  });
```

Run: `npx vitest run tests/unit/components/site-header.test.ts`
Expected: FAIL in both new tests: the home link has no `img`, and the header's text still contains `hotdog.studio`.

- [ ] **Step 7: Write the browser tests, and see two of them fail**

`cypress/pages/served.ts`, add after `styleElements`:

```ts
// The page's icon links as the server sends them, in document order.
export function iconLinks(path: string): Cypress.Chainable<string[]> {
  return startTags(path, 'link[rel="icon"], link[rel="apple-touch-icon"]');
}
```

`cypress/pages/site.ts`, add after `homeLink`:

```ts
// Whether the browser could draw the icon inside the home link. decode() is asked and not the
// natural width: the SVG has a view box and no size of its own, so its natural width is the
// browser's default (150 in Chrome and WebKit) and says nothing about the file.
export function homeIconDecodes(): Cypress.Chainable<boolean> {
  return homeLink()
    .findOne<HTMLImageElement>('img')
    .then(($icon) => {
      const icon = $icon[0];
      if (icon === undefined) throw new Error('the home link has no icon');
      return icon.decode().then(
        () => true,
        () => false,
      );
    });
}

export function homeIconBox(): Cypress.Chainable<read.Box> {
  return homeLink()
    .findOne<HTMLElement>('img')
    .then(($icon) => read.box($icon));
}
```

`cypress/e2e/layout.cy.ts`: import the served page with the other imports (`import * as servedPage from '../pages/served';`), and add these three tests at the end of the `describe`:

```ts
  it('declares the icon three ways, and the server has each file', () => {
    servedPage
      .iconLinks('/')
      .should('deep.equal', [
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      ]);
    servedPage.contentType('/favicon.ico').should('eq', 'image/x-icon');
    servedPage.contentType('/favicon.svg').should('eq', 'image/svg+xml');
    servedPage.contentType('/apple-touch-icon.png').should('eq', 'image/png');
  });

  it('draws the icon inside the home link, 40 pixels square', () => {
    homeActions.visit();
    sitePage.homeIconDecodes().should('eq', true);
    sitePage.homeIconBox().should(({ width, height }) => {
      expect([width, height]).to.deep.equal([40, 40]);
    });
  });

  it('the header and its icon fit a 320px window', () => {
    siteActions.resizeTo(320, 800);
    homeActions.visit();
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
  });
```

Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --spec cypress/e2e/layout.cy.ts`
Expected: FAIL in the first two new tests. The first finds one icon link where it expects three. The second finds no `img` inside the home link. The third passes already: it is there to guard the change, because the icon makes the home link wider.

- [ ] **Step 8: Declare the three icons in the page head**

In `src/layouts/BaseLayout.astro`, replace the one `<link rel="icon" …>` line with these four:

```astro
    {/* A browser that can draw an SVG icon takes it. `sizes` keeps Chrome from the .ico. */}
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

- [ ] **Step 9: Put the icon in the header**

In `src/components/SiteHeader.astro`, the `<div class="brand">` and everything in it become one link:

```astro
  <a class="home" href="/">
    <img class="mark" src="/favicon.svg" alt="" width="40" height="40" />
    {name}
  </a>
```

In the same file's styles:

- `.site-header`: `align-items` becomes `center`. The home link's first item is now a picture, and a picture's baseline is its bottom edge, so `baseline` would hang the navigation from the bottom of the icon.
- `.home` gains `display: inline-flex;`, `align-items: center;` and `gap: 0.5rem;`, and keeps what it has.
- Add `.mark { flex: none; }`, under a comment that gives the reason for the size: 40px is two pixels to each unit of the drawing, so its squares stay even on an ordinary screen.
- Delete the `.brand`, `.wordmark` and `.dot` rules and the comment above `.wordmark`.

Run: `npx vitest run tests/unit/components/site-header.test.ts`
Expected: 7 passed.

- [ ] **Step 10: Bring the README up to date**

In `README.md`:

1. In the Scripts table, add this row after the `npm run fixtures:products` row, then run `npx prettier --write README.md` so that the table's columns line up again:

   ```md
   | `npm run icons` | Draws `public/apple-touch-icon.png` from `public/favicon.svg`. Run it after changing the icon. |
   ```

2. Under "What is simulated": "of 93" becomes "of 96".

3. Stop counting the sideways-scroll tests, because this task adds a fourth and a count would go stale again. Every test that reads the page's scroll width asserts the layout width first, so "every" is true. Under "What is simulated", "The three sideways-scroll tests assert that first." becomes "Every sideways-scroll test asserts that first." Under "Known limits", "the three sideways-scroll tests fail on their check of the layout width" becomes "every sideways-scroll test fails on its check of the layout width".

In `docs/superpowers/notes/2026-10-17-m1-followups.md`, for the same reason: "the three sideways-scroll tests fail on their layout-width line" becomes "every sideways-scroll test fails on its layout-width line".

- [ ] **Step 11: Run everything**

Run: `npm run lint`
Expected: exit code 0.

Run: `npm run test:unit`
Expected: every test passes. With the untracked Reel Raffle page in the working tree that is 689 tests: 682 before this task, 6 in the new file and 1 more in the header's.

Run: `npm run build:fixtures`, then `npm run test:e2e`
Expected: four passes, 0 failed, 96 tests in each, pending 0, 1, 0 and 5.

- [ ] **Step 12: Commit**

```bash
git add public/favicon.svg public/favicon.ico public/apple-touch-icon.png scripts/brand/touch-icon.ts scripts/brand/make-icons.ts package.json src/layouts/BaseLayout.astro src/components/SiteHeader.astro tests/unit/site-icons.test.ts tests/unit/components/site-header.test.ts cypress/pages/site.ts cypress/pages/served.ts cypress/e2e/layout.cy.ts README.md docs/superpowers/notes/2026-10-17-m1-followups.md
git commit -m "feat: use the studio's hotdog as the site icon and in the header"
```

### Task 13: A tall lead screenshot takes its own shape, and holds its place

Added on 2026-12-24 from a finding that Task 6's review left open. A lead screenshot that is taller than it is wide is drawn inside a box far wider than the picture: the `<img>` keeps the width its `width` attribute gives it, `max-block-size: 80vh` shortens only its height, and `object-fit: contain` then letterboxes the picture inside a wide bordered panel. Measured in Chrome and WebKit on the fixture page `/products/fixture-private`, whose one screenshot is 780 pixels wide and 1688 tall: the box is 780 by 576 in a 1280 by 720 window and 356 by 675 in a 390 by 844 one, where the picture's own shape gives 266 by 576 and 312 by 675.

The fix sizes a tall lead from its height:

- It keeps the height its `height` attribute gives, capped at 80% of the window, and its width follows from that height. The shared stylesheet resets every image's height to `auto`, so a class, `sized-by-height`, exempts a picture from the reset and lets its width be `auto` instead.
- The class also carries `object-fit: contain`, for a window too narrow for the width that goes with the capped height: the picture is fitted inside the box there, with a band above and below.
- The tall lead's `sizes` also names the picture's own width, so the browser is told that the picture is never drawn wider than its pixels.

This task was first written with both sides of the tall lead left `auto`. That gives the same box once the picture has arrived, and no box before: its implementer found, and the controller confirmed in Chrome, Firefox and WebKit, that the lead is then 0 by 0 until its picture arrives and that the next section moves down by about 550 pixels at 1280 by 720 when it does. With the height taken from the attribute, the box is the same while the picture is held back as after it arrives, in every window tried: 266 by 576 at 1280 by 720, 780 by 1688 at 1280 by 2400, 312 by 675 at 390 by 844, 237 by 512 at 320 by 640. In a 320 by 900 window the box is 286 by 720, where the picture's own shape would give 286 by 619.

The task's review then asked for three changes, and the steps below include them: the class carries `object-fit: contain` itself, so that it is safe wherever it is used; the reset's selector weighs no more than the bare `img` it replaced; and a browser test fails if the picture could be stretched.

**Files:**

- Modify: `src/styles/global.css`, `src/components/ProductShots.astro`, `tests/unit/components/product-shots.test.ts`, `cypress/pages/product.ts`, `cypress/e2e/product.cy.ts`, `README.md`, `docs/superpowers/notes/2026-10-17-m1-followups.md`

**Interfaces:**

- Consumes: `leadBox` and `leadNaturalWidth` in `cypress/pages/product.ts`; `visit` in `cypress/actions/product.ts`; `resizeTo` in `cypress/actions/site.ts`.
- Produces: the class `sized-by-height` in `src/styles/global.css`, for any picture whose height is what a rule limits; `leadFit(): Cypress.Chainable<string>` in `cypress/pages/product.ts`, the computed `object-fit` of the lead's picture.

- [ ] **Step 1: Write the failing browser tests**

`cypress/pages/product.ts`: add this read after `leadBox()`:

```ts
// How the lead's picture is fitted into its box: `contain` keeps the picture's shape where the
// box has another.
export function leadFit(): Cypress.Chainable<string> {
  return screenshots().findOne<HTMLElement>('.lead img').invoke('css', 'object-fit');
}
```

`cypress/e2e/product.cy.ts`: import the site actions with the other imports (`import * as siteActions from '../actions/site';`), and add these two tests after "a product with one screenshot has no gallery, and its tall lead stays inside the window":

```ts
  it("draws a tall lead in the picture's own shape, and no larger than its pixels", () => {
    // The fixture's only screenshot is 780 pixels wide and 1688 tall.
    const shape = 780 / 1688;
    productActions.visit('fixture-private');
    productPage.leadNaturalWidth().should('be.greaterThan', 0);
    productPage.leadBox().should(({ width, height }) => {
      expect(width / height, "in the pass's own window").to.be.closeTo(shape, 0.02);
    });
    // A window tall enough to leave the picture uncapped: it must stop at its own width.
    siteActions.resizeTo(1280, 2400);
    productActions.visit('fixture-private');
    productPage.leadNaturalWidth().should('be.greaterThan', 0);
    productPage.leadBox().should(({ width, height }) => {
      expect(width / height, 'in a tall window').to.be.closeTo(shape, 0.02);
      expect(width, 'in a tall window').to.be.at.most(780.5);
    });
  });

  // What holds the page still while the picture loads: the box's height comes from the picture's
  // `height` attribute and the window, never from the picture once it has arrived. A window too
  // narrow for the width that goes with that height shows it: the box keeps the height, and the
  // picture is fitted inside the box, not stretched to it.
  it("settles a tall lead's height without waiting for the picture", () => {
    siteActions.resizeTo(320, 900);
    productActions.visit('fixture-private');
    productPage.leadNaturalWidth().should('be.greaterThan', 0);
    productPage.leadBox().should(({ width, height }) => {
      expect(height, '80% of a window 900 pixels tall').to.be.closeTo(720, 0.5);
      expect(width, 'held in by a window 320 pixels wide').to.be.below(300);
    });
    productPage.leadFit().should((fit) => {
      expect(fit, "how the lead's picture is fitted into a box of another shape").to.equal(
        'contain',
      );
    });
  });
```

The second test does not hold the picture back, because `cy.visit` waits for a page's pictures and a spec cannot see the page before they arrive. It pins the rule by the one thing the rule changes afterwards. Its last assertion reads how the picture is fitted, because in that window the box is not the picture's shape: without `object-fit: contain` the picture would be stretched to it. That assertion passes before this task and after it, and fails if the declaration is lost.

Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --pass chrome-phone --spec cypress/e2e/product.cy.ts`
Expected: FAIL in both new tests, in both passes. The first fails on its first shape check: the box's width over its height is about 1.35 in `chrome` and about 0.53 in `chrome-phone`, where the picture's is 0.46. The second fails on the height, which is about 618.9 where 720 is expected.

- [ ] **Step 2: Write the failing unit tests**

In `tests/unit/components/product-shots.test.ts`, add these two tests after "tells the browser how wide each is drawn: the lead up to 60rem, a tile a share of the window":

```ts
  // A tall lead is drawn narrower than the column, so its slot also names the picture's own width:
  // the browser then never draws it larger than its pixels.
  it('tells the browser that a tall lead is never wider than the picture itself', async () => {
    const doc = await render(screenshots.slice(2));
    const sizes = [...doc.querySelectorAll('.lead source, .lead img')].map((node) =>
      node.getAttribute('sizes'),
    );
    const own = 'min(100vw, 60rem, 780px)';
    expect(sizes).toEqual([own, own, own]);
  });

  // `sized-by-height` is global.css's class: a picture that carries it keeps the height its
  // attribute gives, so the page holds still while the picture loads.
  it('sizes a tall lead from its height, and no other picture', async () => {
    const tall = await render(screenshots.slice(2));
    const lead = tall.querySelector('.lead img');
    expect(lead?.classList.contains('sized-by-height')).toBe(true);
    expect([lead?.getAttribute('width'), lead?.getAttribute('height')]).toEqual(['780', '1688']);
    const mixed = await render();
    expect(mixed.querySelectorAll('.sized-by-height')).toHaveLength(0);
  });
```

Run: `npx vitest run tests/unit/components/product-shots.test.ts`
Expected: FAIL in both new tests. In the first, each of the three is `(min-width: 64rem) 60rem, 100vw`. In the second, `expected false to be true`.

- [ ] **Step 3: Let a picture be sized from its height**

In `src/styles/global.css`, inside `@layer base`, the image rule and its comment become:

```css
  /* A wide image shrinks to fit, keeping its shape, so nothing scrolls sideways at 320px. */
  img,
  video {
    max-inline-size: 100%;
  }

  /* `:where` keeps the rule as weak as a bare `img`, so any class in this layer still beats it. */
  img:not(:where(.sized-by-height)),
  video {
    block-size: auto;
  }

  /*
   * The other way round, for a picture whose height is what a rule limits: it keeps the height its
   * `height` attribute gives, and its width follows. Both are known before the picture arrives, so
   * the page does not jump when it does. Where its column is narrower than that width, the picture
   * is fitted inside its box, not stretched.
   */
  img.sized-by-height {
    inline-size: auto;
    object-fit: contain;
  }
```

- [ ] **Step 4: Size the tall lead from its height**

In the front matter of `src/components/ProductShots.astro`, work out once whether the lead is tall, and its `sizes` and its class from that:

```ts
const tall = lead.src.height > lead.src.width;
// A wide lead fills the column. A tall one is drawn narrower, and never wider than its own pixels.
const leadSizes = tall
  ? `min(100vw, 60rem, ${lead.src.width}px)`
  : '(min-width: 64rem) 60rem, 100vw';
// The class is global.css's: a tall lead takes its size from its height.
const leadClass = tall ? 'shot sized-by-height' : 'shot';
```

Use all three in the template: the lead's `<figure>` takes `class:list={['lead', { tall }]}`, and its `<Picture>` takes `sizes={leadSizes}` and `class={leadClass}`. The gallery tiles keep `class="shot"`.

In the styles, the `.lead.tall .shot` rule and its comment become:

```css
  /*
   * A phone capture stays inside the window: its height is capped, and its width follows because
   * the picture is `sized-by-height` (global.css), so the box has the picture's shape, and has it
   * before the picture arrives. Where the window is too narrow for that width, the same class fits
   * the picture inside the box. A wide picture capped the same way would be boxed in on a short
   * window.
   */
  .lead.tall .shot {
    max-block-size: 80vh;
  }
```

Run: `npx vitest run tests/unit/components/product-shots.test.ts`
Expected: every test in the file passes.

Run: `npm run build:fixtures`, then `npm run test:e2e -- --pass chrome --pass chrome-phone --spec cypress/e2e/product.cy.ts`
Expected: every test in the spec passes in both passes.

- [ ] **Step 5: Bring the README and the notes up to date**

In `README.md`, under "What is simulated": "of 96" becomes "of 98".

In `docs/superpowers/notes/2026-10-17-m1-followups.md`, add this bullet as the last one of the section "Product pages: carried forward (2026-12-24)":

```md
- **No browser test holds a picture back.** A tall lead screenshot takes its height from its `height` attribute, so its box is the same before its picture arrives as after, and the page below it does not jump. The browser test pins the rule that does it (in a window too narrow for the picture, the box keeps that height) and not the moment itself, because Cypress's `visit` waits for the pictures. Measured by hand on 2026-12-24, with the picture held back: on the fixture page in Chrome 159 and Playwright's WebKit, and on a copy of its rules in Firefox 159. The rule's cost is a band above and below the picture wherever the window is too narrow for the width that goes with the capped height. A phone capture meets that only in an unusually tall, narrow window. A tall lead nearer to square meets it on any phone: by calculation, a picture 1000 by 1100 in a window 390 by 844 is drawn about 356 by 392 inside a box 675 tall. Before this rule that picture had no bands on a phone, and a wide empty panel on a desktop. So far only the fixture product has a tall lead. One way out, not tried: a spacer that has the picture's size from its attributes at once (an empty `<canvas>`), with the picture laid over it.
```

- [ ] **Step 6: Run everything**

Run: `npm run lint`
Expected: exit code 0.

Run: `npm run test:unit`
Expected: every test passes. With the untracked Reel Raffle page in the working tree that is 691 tests: 689 before this task and 2 new.

Run: `npm run build:fixtures`, then `npm run test:e2e`
Expected: four passes, 0 failed, 98 tests in each, pending 0, 1, 0 and 5.

- [ ] **Step 7: Commit**

```bash
git add src/styles/global.css src/components/ProductShots.astro tests/unit/components/product-shots.test.ts cypress/pages/product.ts cypress/e2e/product.cy.ts README.md docs/superpowers/notes/2026-10-17-m1-followups.md
git commit -m "fix: draw a tall lead screenshot in its own shape, and hold its place while it loads"
```

---

## After the tasks: the whole-branch review and its fix pass (2026-12-24)

The review of the whole branch found nothing wrong with what the pages do, and one thing missing from the notes. Its one fix pass made the changes below, in commits `3d90bd5`, `a028529` and `d9c5433`. The tasks above do not show them: where a task quotes a text that is changed here, the tree has the text described here.

- **The three real pages and their screenshot notes** (Tasks 8 to 10) took the wording corrections that their task reviews had left open: six files, each replaced by a prepared one.
- **`TILE_WIDTHS` and `TILE_SIZES` in `src/lib/products.ts`** name the widths and the `sizes` of a tile picture, which `ProductCard.astro` and `ProductShots.astro` (Task 5) each wrote out. The fixture build is byte for byte what it was.
- **Four comments**: the head of `src/styles/prism.css` names product pages too; line 1 of `cypress/pages/work.ts` names the Products strip; the comment over `.mark` in `SiteHeader.astro` and the one over the icon links in `BaseLayout.astro` (Task 12) say only what was checked.
- **`README.md`** (Task 11): under "Writing content", the product pages are folded into the `src/content/` bullet, so "two places" is true again.
- **The follow-ups note** (Tasks 11 and 13): the test count in the `CYPRESS_*` item is 98 and dated; the tall-lead bullet says "much nearer to square" and "on a phone held upright"; and four bullets are new, on the side-project list that repeats a product, the hand check of the icon, the unit suite's one run on Linux, and what the reviews left.
- **The roadmap note** (Task 11): the first-deploy list names the side-project list.
