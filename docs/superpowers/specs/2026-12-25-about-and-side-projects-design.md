# About page and side projects: design

2026-12-25. This replaces the "Work" section of the [original spec](2026-10-14-hotdog-studio-portfolio-design.md) and builds the About page that spec planned. It sits on top of the [product pages](2026-12-24-product-pages-design.md).

Thomas gave the direction in two messages on 2026-12-25 and did not take part in a design conversation after them. §1 sets out what they said. Every decision below that is not in §1's list is Claude's, and §10 lists each one with what it costs if it is wrong. Nothing here is pushed or deployed without them.

## 1. Intent

What Thomas said, point by point and in their order. This is a summary of two chat messages, not a transcript:

1. The "Work" section is reworded to something else and holds only side projects, with one exception: a write-up of Reel Raffle's Cypress framework and of the hacks and improvements made to it.
2. AutoStreamDeck can go.
3. import-photos is reworded to make clear that it is the prototype for AIM.
4. The TDD repository is clearly a university project. It is classic TDD, and it has a badge that they do not think much of.
5. The C# CLI BDD framework and the other work from their time at Cubic are removed, because they have no code for them. They belong in a work-history section that is the equivalent of their CV.
6. Since January 2025 they have worked at Volue, in the UK energy market, mainly on "the bm".
7. So "Work", they supposed, becomes a work history with points of interest, and side projects are relegated to a new section below "Products".
8. In a second message straight after, as a question: the work history probably belongs on the About page, along with skills and the like.

The "Work" section was designed for case studies of work done for employers. They have no code to show for that work, so it belongs in a work history, as on a CV. What they can show is what they have shipped (the products) and what else they build (the side projects). So the site's order of importance becomes: products, side projects, then who they are and where they have worked.

## 2. Goals, non-goals and anti-goals

Goals:

- A hiring manager finds the products first, the side projects second, and the work history and skills on the About page, beside the CV link.
- No page presents employer work as a case study.
- Reel Raffle's Cypress framework has a write-up on the site. It is the one side project with a page of its own.
- The work history can stand in for a CV: each employer, the dates, and a few points of interest.
- The header's "About" link, which leads nowhere today, leads to a page.

Non-goals:

- The rest of roadmap step 3: the 404 page, `/quality`, SEO and metadata.
- Redirects from `/work`. The site has never been deployed, so nothing links there.
- Thomas's bio, job titles and dates. Those are theirs to give (§6).
- Any change to a product page's design.
- Showing the headshot. The schema keeps the optional `headshot` key it has today, and the page does not draw it yet (§12).

Anti-goals:

- A sentence about their employment that they did not say or write themselves.
- Text taken from the private Reel Raffle repository reaching git before they have read it.
- A placeholder shown as if it were content, as `/work` shows "TODO(thomas): one-liner" today.

## 3. Approaches

### 3.1 Where the side projects live

- **A. A page and a header item of their own (chosen).** "Side projects" follows "Products" in the header, has an index at `/side-projects`, and appears on the home page as a section under the products.
- **B. A section at the foot of `/products`,** with no header item. It is the most literal reading of "a new section below Products". The write-up would then sit under an address whose index does not exist, and no header item would be current on it.
- **C. Keep `/work` as an umbrella page** with a Products strip and a Side projects strip. With the work history on the About page, that page would hold nothing `/products` and the home page do not.

A is chosen because the write-up needs a parent page and a header item to be current under, and because it keeps `/products` about products. On the home page, and in the header, side projects still come below the products, which is what they asked for.

### 3.2 What a side project is, in the content

- **1. One list from two sources (chosen).** A side project is either a line in a YAML list (name, description, repository) or a case study with a page. The site shows them as one list: published case studies first, then the YAML list in file order.
  - *2026-12-29:* the owner settled the order of the list. Case studies and side projects are now one list by `order` (lowest first, an entry with none after the numbered ones, a tie by name), and a case study no longer comes first for being one.
- **2. Cards for case studies and a strip for the rest,** as `/work` did. With one case study that is a single card above a strip.
- **3. One collection of Markdown files,** where a file with a body gets a page. It hides in a file's length whether a page exists.

1 is chosen because a case study that is still a draft simply does not appear, so the list never links to a page that was not built.

### 3.3 What the About page is made of

- **1. Front matter for the work history and the skills, Markdown for the bio (chosen).** The page lays each employer out the same way, the build rejects a misspelt key, and the fixture build can test the layout.
- **2. One Markdown body.** Nothing to validate and nothing to test but prose.

## 4. What a visitor sees

### 4.1 The header and the addresses

The header reads: Products, Side projects, Photos, About. "Work" is gone.

| Address | What it is |
|---|---|
| `/side-projects` | The list of side projects |
| `/side-projects/<slug>` | A case study, where a side project has one |
| `/about` | Bio, work history, skills, CV and contact |
| `/work`, `/work/<slug>` | Gone. Nothing is served there. |

"Side projects" is the current header item on `/side-projects` and on every case study. "About" is current on `/about`.

### 4.2 The home page

In order: the open-to-work banner and the hero; "Built and shipped" (the product cards, unchanged); "Side projects"; "Latest photos". The "Featured work" section is gone.

- "Side projects" is a strip of the whole list (§4.3): each item is its name, as a link, and its description. It is hidden when the list is empty.
- The hero's main button reads "See what I've built" and leads to `/products`. It read "See my work" and led to `/work`.

### 4.3 `/side-projects`

- Title "Side projects"; one `h1`, "Side projects".
- One sentence under the heading: "Smaller things I have built for myself. Each links to its code, or to a write-up on this site."
- The list. Published case studies come first, by `order` (lowest first, those with none last, ties by title), each linking to its page, with its title as the name and its summary as the description. Then the entries of `side-projects.yaml`, in file order, each linking to its repository.
  - *2026-12-29:* no longer so. The case studies and the side projects are one list by `order`, lowest first, those with none last, ties by name.
- The list uses the columns the site's cards use, so on the home page it lines up with the product cards above it.

### 4.4 `/side-projects/<slug>`

The case-study page as it is today at `/work/<slug>`: the header with its facts and links, the source block, and the body. Only the address and the current header item change. The body is free-form (§5.1).

### 4.5 `/about`

- Title "About"; one `h1`, "About".
- The bio: the Markdown body of `about.md`, in the reading column.
- **"Work history"**: the roles in file order, newest first. Each role is a list item with the employer as a level-3 heading, the job title and the period on one line under it, then the summary if there is one, then the points of interest as a list if there are any. Hidden when there are no roles.
- **"Skills"**: each group is a term, with its items after it as one comma-separated line. Hidden when there are no groups.
- **"CV and contact"**: a "Download CV" button to the configured CV, shown here whatever `openToWork` says (original spec §4.8), then links named "Email", "GitHub" and "LinkedIn" from the site config.

### 4.6 Rules these pages inherit

No client-side JavaScript. No `style` attribute and no `<style>` element in the served page. `lang="en-GB"`. A 16px gutter and no sideways scroll at 320px. Link targets of at least 24px, read as WCAG 2.5.8 reads it, and at least 44px for a button. One `h1` a page.

## 5. Content model

### 5.1 Case studies: `<content>/case-studies/*.md`

The folder was `<content>/work/`. The collection is named `caseStudies`. The file name is the slug.

The front matter is today's, less `featured` and `featuredOrder`: `title`, `summary` (160 characters at most), `source`, `repo`, `privateNote`, `liveUrl`, `stack`, `role`, `period`, `order`, `badges`, `cover`, `draft`, with the same rules between them. It stays strict, so `featured` in a file now fails the build as an unknown key.

The body is free-form. The rule that a published study has exactly six named sections goes: it guided seven scaffolds that no longer exist. A published study still may not contain a scaffold prompt (`<!-- prompt:`) or a `TODO(thomas)`.

### 5.2 The list: `<content>/side-projects.yaml`

The file was `other-projects.yaml`. The collection is named `sideProjects`. Each entry is `{ name, description, repo }`, as before.

### 5.3 The About page: `<content>/about.md`

Front matter, strict:

| Key | Type | Rules |
|---|---|---|
| `headshot` | image path | optional; kept from today, not drawn yet |
| `history` | list of roles | optional; an absent key is an empty list |
| `skills` | list of groups | optional; an absent key is an empty list |

A role, strict: `employer`, `title` and `period` are required, non-empty strings (`period` is free text, such as "January 2025 to now"). `summary` is an optional non-empty string. `points` is an optional list of non-empty strings.

A group, strict: `group` is a required, non-empty string. `items` is a required list of at least one non-empty string.

The body is the bio.

### 5.4 The content check

`check-case-studies` reads `<content>/case-studies`. Its rules for a published study are the two scaffold rules of §5.1. The rules about `featured` go with the key. It still fails on a folder with no Markdown file in it, so the real folder always holds at least the Cypress write-up's file (§6.5).

Nothing checks `about.md` or `side-projects.yaml` for placeholders. That was carried forward before this design and still is (§12).

### 5.5 Fixtures

- `fixtures/content/case-studies/`: the five fixture studies, less their `featured` keys. The three that were featured take `order` 1, 2 and 3, so the order tests read is unchanged. `reel-raffle.md` becomes `fixture-live.md`, "Fixture live study", with `order` 4: there is no Reel Raffle case study any more for it to stand in for.
- `fixtures/content/side-projects.yaml`: the two fixture projects, with "two" listed before "one", so that the list's order is not its names' order (§13).
- `fixtures/content/about.md`: a bio, two roles (one with a summary and two points, one with neither) and two skill groups.

## 6. The words

Claude writes the real content from what Thomas said on 2026-12-25, from their public repositories and from what they told the original spec. They read all of it before it is published.

### 6.1 The side-project list

`src/content/side-projects.yaml`, in this order:

| Name | Description | From |
|---|---|---|
| import-photos | The Python prototype for AIM. A command-line tool that copies photos off a card or camera, reads each one's EXIF date and sorts them into folders by month. It has a pytest suite. | Their words ("the prototype for AIM"); the repository's README and tests |
| TTD-JUnit | University coursework in classic test-driven development: a small training-record manager in Java, written test first with JUnit. It is also the repository that got me GitHub's Arctic Code Vault badge, for being in the 2020 archive. | What they said of it (§1, point 4); the repository; their GitHub profile, which names this repository under that badge |
| Keybrook | The hitbox for keyboard warriors. | Unchanged: their own line |
| Elden-Ring-Fullscreen-Map | A browser extension that opens the Elden Ring wiki's interactive map and restyles the page so the map fills the screen. | The repository's README and manifest. It replaces the `TODO(thomas)` placeholder. |

AutoStreamDeck is removed: it is Open Macro Builder under its old name.

### 6.2 The work history

What is known, and from where:

- **Volue, January 2025 to now**, in the UK energy market, mainly on "the bm", which is read here as the Balancing Mechanism. Their job title there and any points of interest are not known.
- **Cubic Transportation**, as their TTD-JUnit README names it. The dates and their job title are not known. The points of interest are the four pieces of work whose case-study scaffolds they asked to have removed (§1, point 5), worded from what they told the original spec (§1 there) and from that README: a custom BDD framework in C#, run from the command line; C++ tested with GoogleTest, with protobuf and memory manipulation; BDD across several Spring frameworks; and coaching developers in test-driven development with their university coursework as the examples. Selenium in Java, which the original spec also lists, goes in the skills and not here: nothing they have said ties it to an employer.

A required value that is not known is written as `TODO(thomas): …`, as `src/site.config.ts` does, so the page shows where it is missing. An optional one is left out.

### 6.3 The skills

Drawn only from what their repositories and the product pages show them using, and from what they told the original spec. Three groups: test automation, languages, and build and delivery. It is a draft of how they present themselves, so it is theirs to cut.

### 6.4 The bio

A draft of two short paragraphs from facts they have given: what they do, where they work now and since when, and that they ship their own software as hotdog.studio. A YAML comment at the top of the file says it is Claude's draft.

### 6.5 The Cypress write-up

`cypress-framework.md`, titled "Reel Raffle's Cypress framework". It says what the suites cover, how they are put together, the hacks they carry and why each is one, what improved over time, and what is still wrong.

- **Sources.** The private repository's Cypress code, its docs and its git history, read on 2026-12-25 as they stood on 10 November 2026. Every number is counted by a command or quoted from a dated comment or commit, and is given with its date.
- **Left out.** Secrets, host names and addresses, and anything else that says how the live site is protected or how the tests are let into it. Code is shown only in short pieces that say nothing about the live site.
- **AI assistance.** The page says how the suite was written, from the commit history, as the product pages do. The sentence is theirs to keep, reword or cut.
- **Not committed by Claude.** The committed file is a draft that holds the title, a summary and one prompt line. The written text is kept outside git, in the git-ignored folder `.superpowers/research/side-projects/cypress-framework/`. It is not laid over the committed file: a changed tracked file is picked up by `git commit -a`, and git will not switch branches over it. They copy it over the committed file to read it under `npm run dev`, and commit it when they have, or say to. A `draft` flag would not be enough, for the reason the product-pages design gives in its §12.9: the file would be public in the repository's history the moment the branch is pushed.

## 7. Tests

Unit (Vitest):

- The schemas: a case study with `featured` is rejected as an unknown key; the About front matter with roles and groups, each required key missing in turn, an empty string, an unknown key, and no `history` or `skills` at all.
- The list: published case studies first in `order`, then the YAML entries in file order; an empty list from no studies and no entries.
  - *2026-12-29:* the test is now of one list by `order`, with a case study between two side projects.
- The case-study rules: a published study with a prompt or a `TODO(thomas)` fails; any set of headings passes; a draft is ignored; an empty folder fails.
- The header's items and which is current, including on a case study.
- Each new component: its headings, what it hides when it has nothing to show, and its links.

Browser (Cypress, fixture build):

- The header reads Products, Side projects, Photos, About, in that order.
- Home: no "Featured work"; "Side projects" comes after "Built and shipped" and before "Latest photos"; it lists the four published fixture studies in order and then the two fixture projects; an item opens its page; the hero's main button leads to `/products`; the first side project lines up with the first product card.
- `/side-projects`: the same list in the same order; no draft; a repository link's address; title, one `h1`, the current header item.
- A case study: everything `case-study.cy.ts` checks today, at the new addresses.
- `/about`: the bio; the roles in file order, each with its title, period, summary and points, and the role with neither summary nor points; the skill groups and their items; the CV button's address; the three contact links; title, one `h1`, the current header item.
- `/work` and `/work/fixture-public` are not served.
- `/side-projects`, a case study and `/about` join the pages checked for sideways scroll at 320px and for `en-GB`, no script, no inline style.

## 8. What changes in the repository

- Content: `src/content/work/` becomes `src/content/case-studies/` and loses six of its seven files (`cpp-googletest-protobuf`, `csharp-bdd-cli`, `import-photos`, `reel-raffle`, `spring-bdd`, `tdd-coaching`). `other-projects.yaml` becomes `side-projects.yaml`. `about.md` gains its front matter and bio. The fixtures follow (§5.5).
- Pages: `src/pages/work/` goes. `src/pages/side-projects/index.astro`, `src/pages/side-projects/[slug].astro` and `src/pages/about.astro` arrive. `src/pages/index.astro` changes as §4.2 says.
- Code: `src/lib/work.ts` is named for a section that no longer exists, so its helpers move to a module named for case studies, and the helpers for `featured` go. `CaseStudyCard.astro` goes with its last user. The strip's list becomes a component the index page can use without the strip's heading.
- The content check, `package.json`'s `lint` and `check:content` scripts, and the README's "Writing content" section follow the new folder names and rules.
- Browser tests: `work` becomes `side-projects` in pages, actions and specs; `about` arrives.

## 9. What this changes in earlier documents

- Original spec §4 (the page table and the header), §4.2 (featured work and the hero's button), §4.3 and §4.4 (`/work`), §5.2 (the `featured` keys, the six sections, the seven scaffolds), §5.3 and §14.13 (the featured trio) are replaced by this document. §4.8 is built, less the headshot.
- Original spec §1 (the success criterion's "three featured case studies"), §8.2 (the case-study checker's rules on featured studies and on the sections) and §11 (the same rules in the error table) state rules that went with `featured` and the fixed sections (§5.1 and §5.4 here).
- Original spec §4.9 (the 404 page's links), §8.7 (the pages Lighthouse reads) and §8.8 (the container's routing checks) still name `/work`. They are not rewritten here: each is to be read with `/side-projects` in its place when it is built, and the follow-ups note says what else each needs.
- Product-pages design §4.1 (the header), §4.5 and §12.6 (the Products strip on `/work`) and §12.11 (the two unwritten case studies stay) are replaced.
- The roadmap's steps 3 and 7 change: the About page is built here, and "the remaining case studies" becomes the one write-up.

## 10. Calls made without Thomas's explicit sign-off

Each says what it costs if it is wrong.

1. **Their question about the About page was read as the decision.** They asked whether the work history belongs there; Claude agreed and built on it. Cost: if they wanted a page of its own for it, the section moves whole.
2. **Side projects get a page and a header item** (§3.1), where they said "a new section below Products". Cost: folding the list into `/products` is a small change; the write-up's address would change with it.
3. **The address is `/side-projects`.** Cost: none before the first deploy.
4. **"Work" leaves the header and `/work` is deleted.** Cost: none before the first deploy.
5. **Only the Cypress framework keeps a page.** import-photos and TTD-JUnit become list entries that link to their repositories; their empty case-study scaffolds go. Cost: a write-up of either is a new file.
6. **The Reel Raffle case-study scaffold goes too.** Its product page covers it. Cost: none; it was empty.
7. **Keybrook stays as it is, and Elden-Ring-Fullscreen-Map gets a one-liner written from its README.** They named neither. Cost: one line each.
8. **The side-project list is quiet**: a name and a line each, not cards. They said "relegated". Cost: cards are a component swap.
9. **`featured` and the six fixed sections go** (§5.1). Cost: a second write-up has no outline to follow.
10. **The hero's main button now reads "See what I've built" and leads to `/products`.** Cost: one line.
11. **The About page's parts and their order** (§4.5), and the shape of its front matter (§5.3). Cost: this is their CV on the web, so it is the layout most worth their eye.
12. **The words of §6**: the four descriptions, the work history's points, the skills and the bio are Claude's drafts. Cost: each is a line or two to change. The work history says only what they have said or written themselves.
13. **"the bm" was read as the Balancing Mechanism, the employer is named "Cubic Transportation"** as their README has it, **and all four employer scaffolds they had removed were read as Cubic's.** Cost: a word each, or a point moved to another employer.
14. **Naming their current employer beside an open-to-work banner** is what they asked for when they gave the dates. It is worth a second look before the push, which makes the repository public before any deploy.
15. **The Cypress write-up is not committed by Claude, and is not laid over the committed file** (§6.5). Cost: until they commit it, the real site lists four side projects and has no write-up, and they copy it in to read it as a page.
16. **What the write-up says about AI assistance** (§6.5). Cost: as with the product pages, it is the wording most worth their attention.
17. **The work is on a local branch, `about-and-side-projects`, on top of `product-pages`,** built by subagents task by task with a review after each. Nothing is pushed.

## 11. Left to the builder

- Component names, class names and the CSS, within §4.6 and the site's tokens.
- The markup of a role and of a skill group, within §4.5.
- The names of the modules that replace `src/lib/work.ts`, and how the list of §4.3 is put together.
- The wording of the fixtures.

## 12. Carried forward

- Drawing the headshot on the About page.
- A content check for placeholders in `about.md` and `side-projects.yaml`.
- The 404 page, `/quality`, SEO and metadata: the rest of roadmap step 3.
- Thomas's inputs: their job titles, Cubic's dates, points of interest from Volue, whether education belongs, their own bio, and the CV as a PDF.

## 13. Amended after the whole-branch review

2026-12-25. The review of the finished branch changed these parts of this document:

- §6.1: the TTD-JUnit line says the repository "got me" the badge, where it said "earned me".
- §6.5 and §10.15: the write-up is kept outside git and is not laid over the committed file. As first written, it was to be laid over as an uncommitted change.
- §5.5: the two fixture projects are listed out of name order, so that a sort by name would fail the browser tests.
- §9: six more places in the original spec are named: three that state the rules that went with `featured`, and three that still name `/work`.
- §10.14: the second look is due before the push, not the deploy.
