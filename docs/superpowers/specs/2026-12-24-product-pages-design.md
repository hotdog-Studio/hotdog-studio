# Product pages: design

Written 2026-12-24. This is step 2 of the [roadmap](../notes/2026-12-24-roadmap.md). It adds to the [design spec](2026-10-14-hotdog-studio-portfolio-design.md), which stays the authority for everything this document does not mention; §11 lists what it changes there.

Thomas asked for the pages and named the four products. They did not take part in a design conversation: asked three questions about direction, they answered "just merge and continue with the plan" (2026-12-24). So every decision below that they did not state themselves is Claude's, and §12 lists each one with what it costs if it is wrong. Nothing here is pushed or deployed without them.

## 1. Intent

Thomas is job hunting as a QA automation engineer. Since the site was designed they have shipped four products: Reel Raffle is live, and AIM, Open Macro Builder and CliScrollMenu are public with releases. They are Thomas's best evidence, and the site says almost nothing about them: one card on the home page names Reel Raffle.

They asked for "product pages for reelraffle, AIM and OpenMacroPad" (2026-12-23), then added CliScrollMenu "since it has a package". Each page should let a hiring manager see, without installing anything, what the product is, that it is real, and how it is tested. The last part matters most: for this reader the tests are the point.

Once the site is deployed, every repository, package and README that describes a product will link to its page (roadmap step 5). So the pages' addresses are permanent from the day they are chosen.

## 2. Goals, non-goals and anti-goals

**Goals**

1. A page each for Reel Raffle, AIM, Open Macro Builder and CliScrollMenu, reached in one click from the home page and from the header. Reel Raffle's is written and left out of git until Thomas has read it (§12.9).
2. Each page shows real screenshots, says what the product does, and has one obvious button to try it or get it.
3. Each page says how the product is built and how it is tested, including what the tests do not cover.
4. Adding a fifth product is one Markdown file and its screenshots, with no change to code.
5. The pages obey every rule the rest of the site obeys (§4.6), and the browser tests cover them in all four passes.

**Non-goals**

- The remaining pages (About, 404, `/quality`), SEO metadata and the deploy. They are roadmap steps 3 and 4.
- Links from the products' own repositories, packages and sites to these pages. That is step 5, after the deploy.
- A lightbox, a carousel or any other script on a product page.
- Screenshots of Reel Raffle behind its login (§6.3).
- Rewriting the case-study format. It stays as it is, for the case studies.
- Keeping screenshots current automatically. A recipe is written down instead (§6.4).

**Anti-goals**: things that would make this a failure even if it works.

- A page that claims something the product's repository or site does not support, or a number with no date.
- A mock-up or an edited picture passed off as a screenshot.
- Anything from the private Reel Raffle repository published without Thomas having read it.
- A page that reads as an advert. The reader is an engineer deciding whether to interview another engineer.
- An address that has to change after other sites link to it.

## 3. Approaches

**A. A Products section of its own (chosen).** A new `products` content collection, an index at `/products`, a page per product at `/products/<slug>`, and "Products" in the header. The page has its own layout. It costs one content type, a few components and two pages. The addresses say what the pages are and never need to move, and the case-study rules are untouched.

**B. Products inside Work.** The four appear as cards on `/work` and live at `/work/<slug>`. Nothing changes in the header. But a case study must have six fixed sections (Context, Problem, Test strategy, Stack, Results, What I'd change) and has no place for screenshots or a button, so either a product page pretends to be an essay or the rules are loosened for every case study.

**C. Stretch the case-study format.** Optional screenshot and button fields on the existing collection. It is the least new code. Every strict check that guards a case study then needs an "unless it is a product" branch, and the page still leads with prose.

A is chosen because the pages will be linked from outside, because a hiring manager should find them by name in the header, and because it leaves the case-study checks alone. Thomas handed the how to Claude, so this was Claude's pick (§12.3).

## 4. What a visitor sees

### 4.1 Addresses and the header

| Address | Page |
|---|---|
| `/products` | The index: every published product, in order |
| `/products/reel-raffle` | Reel Raffle |
| `/products/aim` | AIM |
| `/products/open-macro-builder` | Open Macro Builder |
| `/products/cli-scroll-menu` | CliScrollMenu |

The address is the Markdown file's name. These four are permanent.

The header reads **Work, Products, Photos, About**. "Products" is marked as the current page on the index and on every product page.

### 4.2 A product page

```
Work   Products   Photos   About

Windows app                                             (kind)
Open Macro Builder                                      (h1)
Build your perfect macropad, with any keyboard.         (tagline)
Turns a spare keypad into layers of macros, with a      (summary, muted)
visual configurator and an on-screen overlay.

[ Open the configurator ]   Repository   Releases   Wiki
(AutoHotkey) (PowerShell) (TypeScript) (Pester)         (Open source)

+----------------------------------------------------+
|                  lead screenshot                   |
+----------------------------------------------------+
The Macros tab, with a command on each key.             (caption)

+----------+  +----------+  +----------+  +----------+
|  shot 2  |  |  shot 3  |  |  shot 4  |  |  shot 5  |
+----------+  +----------+  +----------+  +----------+
caption       caption       caption       caption

## What it does
## How it's built
## How it's tested

+- Source -------------------------------------------+
| Open source under the GPL-3.0 licence.             |
| View the repository    [release v1.0.10]           |
+----------------------------------------------------+

## More products
Reel Raffle          AIM                  CliScrollMenu
A free web app ...   Imports photos ...   A PowerShell module ...
```

From the top:

1. **Header.** The kind as a small line above the name; the name as the page's one `h1`; the tagline; the summary. Then the main button, filled like the home page's "See my work", followed by text links: "Repository" when the product has one, then the product's own extra links. Then the stack as tags and a badge reading **Open source** or **Private source**.
2. **Screenshots.** The first is the lead: large, loaded eagerly, no wider than 60rem. The rest sit in a grid below it, each in a tile of one shape so that a tall phone screenshot and a wide desktop one line up. Every screenshot is a link to its full-size picture, and its caption, when it has one, is shown beneath it. No script is involved.
3. **Body.** The three sections of §5.2, in the reading column the case studies use.
4. **Source.** The panel a case study has. With a repository: "Open source under the `<licence>` licence.", "View the repository", and the product's badges. Without: "Source is private. Happy to walk through it in interview."
5. **More products.** The other published products, by name and summary, each linking to its page. Left out when there are none.

The page's title is the product's name with the site name, as on every page, and its description is the summary.

### 4.3 The products index

An `h1` "Products", one sentence saying what the pages show, and a grid of product cards. A card has the lead screenshot cropped to one shape, the name, the summary, the kind and the source badge, and the whole card is the link, as a case-study card is.

### 4.4 The home page

The "Built and shipped" section stays where it is and keeps its heading. In place of the one Reel Raffle card it shows a card for every published product, in order: the same card as the index. It is hidden when there are none. The Reel Raffle card's link to a Reel Raffle case study goes with the card.

The footer's Reel Raffle link stays.

### 4.5 The work index

`/work` gains a strip headed "Products" between the case-study cards and "Other things I build": each product's name, linking to its page, with its summary beneath. It looks like "Other things I build" and lines up with it. It is hidden when there are no products.

It is there because every real case study is still a draft. Without it, the first deploy's "See my work" button would lead to a page with a heading and three side projects.

### 4.6 Rules these pages inherit

No client-side JavaScript. No `style` attribute and no `<style>` element in the served HTML, because the site's Content Security Policy is `style-src 'self'`. Images come from the site itself, or from `img.shields.io` and `github.com` for badges. `lang="en-GB"` and British English. One `h1`. A 16px gutter and no sideways scroll at 320px. Mustard only for links, focus rings and badges. System fonts. Link and button targets at least 24px, and 44px for the main button.

## 5. Content model

### 5.1 Front matter

A product is `<content>/products/<slug>.md`, where `<content>` is `src/content` in the real build and `fixtures/content` in the fixture build. Its screenshots are in the folder `<content>/products/<slug>/`.

| Key | Type | Rule |
|---|---|---|
| `name` | text | Required. |
| `tagline` | text | Required, at most 80 characters. |
| `summary` | text | Required, at most 160 characters. Used on cards, in strips and as the page's description. |
| `kind` | text | Required, at most 40 characters. For example "Web app" or "PowerShell module". |
| `repo` | web link | Optional. Present means open source; absent means the source is private. |
| `licence` | text | Required with `repo`, not allowed without. For example "MIT". |
| `action` | `{ label, href }` | Required. The main button. `href` is a web link. |
| `links` | list of `{ label, href }` | Optional. Extra links beside the button. |
| `stack` | list of text | Required, at least one. |
| `badges` | list of `{ label, src, href }` | Optional, and only with `repo`. The case studies' badge rule: `src` is https on `img.shields.io` or `github.com`. |
| `screenshots` | list of `{ src, alt, caption? }` | Required, at least one. `src` is a path to an image beside the file. `alt` is required. The first is the lead. |
| `order` | whole number | Required. Lowest first. |
| `draft` | true or false | Optional, false when absent. |

The schema is strict, as the case studies' is: a misspelt key fails the build and names the key. A rule that spans two keys is reported on the key that needs fixing.

### 5.2 The body

Markdown with exactly three `h2` sections, in this order:

1. `What it does`
2. `How it's built`
3. `How it's tested`

A sub-heading is allowed inside a section. A straight or a curly apostrophe in "it's" both count.

### 5.3 The content check

The content check that guards the case studies also guards the products, in the same places: `npm run check:content` for the current mode, and `npm run lint` for both the real and the fixture content. For published products it fails when:

- the `h2` sections are not exactly the three above, in order;
- the file still holds a `<!-- prompt:` marker or a `TODO(thomas)` placeholder;
- two products share an `order`;
- a products directory is missing or holds no product.

A draft is ignored by all of these, as a draft case study is.

### 5.4 Drafts

`draft: true` works as it does for a case study: the product shows under `npm run dev` and in no build. It has no page, no card and no entry in any strip.

## 6. Screenshots

### 6.1 Where they live and how they are served

The source pictures are PNG files kept beside the product's Markdown, and committed with it. Astro's own image service turns each into AVIF and WebP at several widths when the site is built, and the page offers them through a `<picture>` element. The photo pipeline is not involved: it exists to strip metadata from camera originals that never enter the repository, and these are neither.

A throwaway spike on 2026-12-24 settled three things before this was written. A list of images in a product's front matter validates and resolves. The `<picture>` Astro writes has no `style` attribute and needs no script. A component that renders one can be unit-tested the way the site's other components are. Encoding one 2560 by 1600 screenshot at three widths in both formats took about two seconds, and later builds reuse the result.

### 6.2 What they show

Every screenshot is of the real product, unedited, taken on 2026-12-24. None shows a real person's data or a path on Thomas's machine. They were taken before this was written and are on Thomas's machine, outside the repository, each set with a note of how it was made and a fact sheet of what was read about the product. The plan copies the pictures in. Nothing is retaken.

| Product | Taken from | Pictures |
|---|---|---|
| Reel Raffle | The live site's public pages, signed out | Home (lead), How it works, Features |
| AIM | Its own demo (`scripts/demo.mjs`), running the published 1.19.30 image, signed in as the demo user | Dashboard during an import (lead), a finished job, Cards, Settings, the dashboard at phone width |
| Open Macro Builder | The configurator from a clean clone at 1.0.10, plus the overlay picture the repository ships | Macros tab (lead), Layers, Pad shape, Commands, the overlay |
| CliScrollMenu | The repository's own example script in Windows Terminal | Main menu (lead), a sub-menu, a multi-select list, a command running inside the frame |

### 6.3 What they do not show

Reel Raffle's pictures are of its public pages. The app itself (a club, the hat, a draw, a review) is behind a login. Claude had no account to use, and did not start the private repository's own development stack on Thomas's machine. Those pictures wait for a demo account or for Thomas to take them.

AIM's pictures show its demo, whose media servers are stand-ins that the screen labels "(fake)" and whose thumbnails are test patterns. The captions say it is the demo.

### 6.4 Keeping them current

Each screenshot folder has a `README.md` giving the date, the product's version, the tool, the window size and the steps, so that anyone can retake them. Nothing checks that a screenshot still matches its product.

## 7. The words

The pages are written by Claude from each product's README, wiki and site, and, for Reel Raffle's build and test sections, from its private repository. Thomas reads every page before it is published, and Reel Raffle's before it is even committed (§12.9).

- **Order and weight.** "What it does" and "How it's built" are short. "How it's tested" is the longest section, because it is what this reader came for. The whole body is about 300 to 450 words.
- **First person, plain.** "I", not "we" or "the developer". No sales words.
- **Nothing that goes stale silently.** No version number in prose; a live badge shows the version. A count of tests carries the date it was counted.
- **The limits are stated.** Each "How it's tested" ends with what the tests do not cover, where the product's own documents say.
- **Only what the sources support.** Each statement can be traced to the product's repository or site. Where two of a product's documents disagree, the page says neither.
- **AI assistance is stated where the product states it.** AIM's and Open Macro Builder's READMEs say that most of their code, tests and documents were written by AI models under Thomas's direction. Their pages say the same, in the first person. Reel Raffle's page carries a sentence drafted from its commit history, for Thomas to keep, reword or cut. CliScrollMenu's page says nothing about it, because nothing in that repository does. It does credit the project it was forked from.
- **No Markdown table with aligned columns.** The alignment is written as a `style` attribute, which the CSP forbids.

## 8. The four products

| | Reel Raffle | AIM | Open Macro Builder | CliScrollMenu |
|---|---|---|---|---|
| File | `reel-raffle.md` | `aim.md` | `open-macro-builder.md` | `cli-scroll-menu.md` |
| `order` | 1 | 2 | 3 | 4 |
| `kind` | Web app | Docker image and Windows app | Windows app | PowerShell module |
| Source | Private | Open source, MIT | Open source, GPL-3.0 | Open source, MIT |
| Main button | Open reelraffle.org | Get the latest release | Open the configurator | View on the PowerShell Gallery |
| Button goes to | `https://reelraffle.org` | the repository's `/releases/latest` | `https://omb.hotdog.studio` | `https://www.powershellgallery.com/packages/CliScrollMenu` |
| Extra links | How it works, Features | Wiki, Container image | Releases, Wiki | Wiki |
| Badges | none | latest release | latest release | PowerShell Gallery version |
| In git | no: written, left untracked (§12.9) | yes | yes | yes |

The repositories are `hotdog-Studio/aim`, `hotdog-Studio/Open-Macro-Builder` and `hotdog-Studio/cliScrollMenu` on GitHub. Every address in this table answered on 2026-12-24.

CliScrollMenu's page shows `Install-Module -Name CliScrollMenu` in its body.

## 9. Tests

**Unit and component tests (Vitest).** The schema: each rule in §5.1, including the strict keys and the cross-key rules. The helpers that sort products and build their addresses. The content rules of §5.3, each shown to fail, and drafts shown to be ignored. Each new component, rendered and queried as the existing ones are.

**Browser tests (Cypress), against the fixture build, in all four passes.** They follow the suite's three layers: new pages and actions for the products index and a product page, and specs that only assert.

- The index lists the published products in `order`, and not the draft.
- A card opens its product page.
- A product page with a repository: the header, the main button and links, the stack, the "Open source" badge, the licence line, the repository link and the badge.
- A product page without one: "Private source", the private callout, and no repository link anywhere, with the same query finding repository links on the other page.
- The three sections, in order.
- The screenshots: the lead and the gallery, each a link whose target the server sends as an image, and the lead actually drawn.
- "More products" lists the others and not the page's own product.
- "Products" is the current item in the header on both pages, and the header has four items.
- The home page shows the product cards under "Built and shipped".
- `/work` shows the Products strip, lined up with the strip below it.
- A draft product has no page, checked beside a published one that has.
- Both new pages declare `en-GB` and are served with no script, no `style` attribute and no `<style>` element.
- Neither scrolls sideways at 320px.

The number of pending tests in each pass does not change: none of the new tests needs a key press or a real click.

**Fixtures.** Three products in `fixtures/content/products/`: one with a repository, a licence, a badge, extra links and three screenshots; one with no repository and one screenshot; and a draft that breaks every collection rule, to prove drafts are ignored. Their names are chosen so that alphabetical order differs from `order`. Their screenshots are generated pictures, committed.

## 10. What changes in the repository

**New**

- The `products` collection, its schema and its helpers.
- The product rules in the content check.
- Components for the product card, the product page's header and its screenshots.
- `src/pages/products/index.astro` and `src/pages/products/[slug].astro`.
- `src/content/products/`: a Markdown file, a folder of screenshots and that folder's `README.md` for each product. Three are committed. Reel Raffle's are written to the same place and left untracked (§12.9).
- `fixtures/content/products/` and its generated screenshots.
- Cypress pages, actions and specs for the two new pages.

**Changed**

- The header's navigation gains "Products".
- The home page's "Built and shipped" section shows product cards.
- `/work` gains the Products strip. "Other things I build" and the new strips share one component.
- The button style moves from the hero to the shared stylesheet, so that the hero and a product page use one definition.
- The source panel can show a licence line, and the source badge takes its text from its caller.
- The content check, `npm run check:content` and `npm run lint` cover products.
- The README: the content section, the scripts table and every statement of how many browser tests there are.
- The roadmap: step 1 is merged, step 2 is this.

**Removed**

- The Reel Raffle card component, its unit test, and the helper that linked it to a case study.

**Left alone**

- The case-study collection and its rules.
- `src/content/work/reel-raffle.md` and `src/content/work/import-photos.md`, both unwritten drafts (§12.11).
- The fixture case study `reel-raffle.md`, which is the suite's example of a private study with a live site.

## 11. What this changes in the original spec

- **§4.1.** The navigation is Work, Products, Photos, About.
- **§4.2, item 4.** "Reel Raffle card" becomes a card for every published product. The link to `/work/reel-raffle` is gone.
- **§4.3.** `/work` also has the Products strip.
- **§4, new.** `/products` and `/products/[slug]`, as §4.2 and §4.3 here describe.
- **§5, new.** The products collection, as §5 here describes.
- **§8.3.** The functional suite also covers the two new pages.
- **§12.** The repository layout gains the paths in §10.

For the plans that come later, and written into the follow-ups note: a product page joins the pages checked for visual regression (§8.4), accessibility (§8.5) and Lighthouse (§8.7), and a product page's social image (§4.10) is its lead screenshot.

## 12. Calls made without Thomas's explicit sign-off

Each says what it costs if it is wrong.

1. **"Just merge and continue with the plan" was read as: go on to the product pages and settle the open questions without them.** The three questions they were asked are answered by calls 2, 8 and 11. Cost: everything below was built on Claude's judgment. All of it is on a local branch, so any of it can be changed before it is seen by anyone.
2. **The direction.** A product page for a hiring manager: screenshots, what it does and a button first, then how it is built and tested. Offered three times, never objected to, never confirmed. Cost: if they wanted case studies for these, the body's three sections are the part to rewrite.
3. **A Products section of its own, with "Products" second in the header.** Cost: moving the pages later breaks every link made in roadmap step 5, so this is the call to overrule before the deploy if they want to.
4. **The four addresses** in §4.1. Same cost.
5. **The home page shows every published product**, with no limit and no "all products" link, in place of the Reel Raffle card. Cost: a fifth and sixth product make the section long, and a limit is a small change.
6. **`/work` gains a Products strip.** Cost: it repeats the home page; removing it is one line.
7. **The content model and the three fixed sections** (§5). Cost: a product that does not fit three sections needs the rule changed.
8. **Reel Raffle's screenshots are of its public pages only** (§6.3). Cost: its page shows the least of the four, for their headline product.
9. **Reel Raffle's page is written but not committed.** Its build and test sections, its stack and its sentence about AI assistance come from a private repository, and whether to publish them is their choice. A `draft` flag would not be enough: it keeps a page off the site, but the file would still be in this branch's history, and a push publishes the history to a public repository even if a later commit rewords it. So `src/content/products/reel-raffle.md` and its screenshot folder sit in the working tree, untracked, with a second copy outside git. They read the page under `npm run dev`, change what they like, and `git add` it. Cost: until they do, every build from git shows three products and the home page names Reel Raffle only in its footer. A `git add -A` would commit it unread.
10. **Which screenshots, and from where** (§6.2). AIM's are from its demo, with test patterns for thumbnails. Open Macro Builder's lead is the configurator, not the overlay in use. Cost: retaking them by the recipes.
11. **Both unwritten case studies stay**: `reel-raffle.md` and `import-photos.md` in `src/content/work/`. Neither is touched. Cost: none; a draft is in no build.
12. **The main button of each product** (§8). AIM's goes to its latest release, which serves the Windows installer and names the Docker image, and no button says "Download". Cost: one line each.
13. **CliScrollMenu shows its version badge and not its download count.** The count was 27 on 2026-12-24. Cost: one line to add it.
14. **What each page says about AI assistance** (§7). Cost: this is how they present themselves to an employer, so it is the wording most worth their attention. Each is a sentence or two in "How it's built".
15. **No version numbers in prose, and dated test counts** (§7).
16. **The source PNGs are committed**, about 5 MB for seventeen pictures, and Astro optimises them at build time. Cost: repository size; a build with an empty cache takes about a minute longer.
17. **Screenshots are not kept current by any check** (§6.4).
18. **Shared pieces were generalised and not copied**: one strip component, one button style, one source badge (§10).
19. **The work is on a local branch, `product-pages`, built by subagents task by task with a review after each**, as the Cypress work was. Nothing is pushed.

## 13. Left to the builder

- Component names, class names and the CSS, within §4.6 and the site's tokens.
- The widths each screenshot is offered at and its `sizes`. The limits: nothing is offered wider than its source; every `img` has its `width` and `height`; the lead is eager and the rest lazy; and text in a screenshot is as readable on the page as in the source at the same size, or the quality is raised until it is.
- The wording of the index page's one sentence and of the fixtures.
- How the content check shares code between case studies and products.
- The alt text and captions, checked against each picture.

## 14. Carried forward

- Reel Raffle screenshots of the app itself (§6.3).
- Reading and committing Reel Raffle's page: added to what the first deploy needs from Thomas.
- Product pages in the visual, accessibility and Lighthouse gates, and their social image (§11).
- Things found in the products themselves while taking the screenshots. They are for Thomas, not for these pages, and are in the hand-over message.
