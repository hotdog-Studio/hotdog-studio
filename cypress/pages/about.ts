// The About page: the bio, the work history, the skill groups, the education and certificates, and
// the CV and contact links.
import * as read from './read';
import * as sitePage from './site';

function workHistory(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Work history');
}

function skills(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Skills');
}

function qualifications(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('Education and certificates');
}

export function qualificationTitles(): Cypress.Chainable<string[]> {
  return read.texts(qualifications().find<HTMLElement>('h3'));
}

// Who gave each qualification, and when: a selector for each, as neither has a role or a name. The
// periods are the tags on the cards, not the one in the section's title line.
export function qualificationIssuers(): Cypress.Chainable<string[]> {
  return read.texts(qualifications().find<HTMLElement>('li p.meta'));
}

export function qualificationPeriods(): Cypress.Chainable<string[]> {
  return read.texts(qualifications().find<HTMLElement>('li .shelf-tag'));
}

function contact(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.region('CV and contact');
}

// The list item round the heading whose whole name is the employer's. The strict query is on the
// heading, and closest() yields at most one element for one.
function role(employer: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return workHistory().oneByRole('heading', { name: employer }).closest<HTMLElement>('li');
}

// A selector, because the bio is the page's own Markdown and has no role or name.
export function bioParagraphs(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().find<HTMLElement>('.bio p'));
}

// Whether the bio's one table is wider than the box round it. A selector, because the box has no
// role or name.
export function bioTableBoxOverflows(): Cypress.Chainable<boolean> {
  return read.overflows(sitePage.main().findOne<HTMLElement>('.bio .table-scroll'));
}

export function employers(): Cypress.Chainable<string[]> {
  return read.texts(workHistory().find<HTMLElement>('h3'));
}

export function jobTitles(): Cypress.Chainable<string[]> {
  return read.texts(workHistory().find<HTMLElement>('li p.meta'));
}

export function periods(): Cypress.Chainable<string[]> {
  return read.texts(workHistory().find<HTMLElement>('li .shelf-tag'));
}

// The role's own paragraphs, in the order of the page: its period, its job title and, where it has
// one, its summary.
export function roleParagraphs(employer: string): Cypress.Chainable<string[]> {
  return read.texts(role(employer).find<HTMLElement>('p'));
}

// The side of a role that says what it was: none where there is nothing to say.
export function roleText(employer: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return role(employer).find<HTMLElement>('.job-body');
}

// A selector and not the list-item role, so that a role with no points yields none.
export function rolePointItems(employer: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return role(employer).find<HTMLElement>('ul > li');
}

export function rolePoints(employer: string): Cypress.Chainable<string[]> {
  return read.texts(rolePointItems(employer));
}

export function skillGroups(): Cypress.Chainable<string[]> {
  return read.texts(skills().getByRole('term'));
}

// One group of skills: the block that holds its name and its skills.
function skillGroup(group: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return skills().oneByText(group).closest<HTMLElement>('div');
}

export function skillsIn(group: string): Cypress.Chainable<string[]> {
  return read.texts(skillGroup(group).find<HTMLElement>('li'));
}

// How many plates the skills stand on, and the names on those that reach past the right edge of
// their group's description. The count shows that there was something to look at.
export function skillPlates(): Cypress.Chainable<{ plates: number; outside: string[] }> {
  return skills()
    .find<HTMLElement>('dd li')
    .then(($plates) => {
      const plates = $plates.toArray();
      const outside = plates.filter((plate) => {
        const edge = plate.closest('dd')?.getBoundingClientRect().right ?? 0;
        return plate.getBoundingClientRect().right > edge + 0.5;
      });
      return { plates: plates.length, outside: outside.map((plate) => plate.textContent ?? '') };
    });
}

// Where the two halves of a row are drawn: what names it, and what belongs to the name.
export type Sides = { name: read.Box; text: read.Box };

export function jobSides(employer: string): Cypress.Chainable<Sides> {
  return role(employer)
    .findOne<HTMLElement>('.job-head')
    .then(($name) =>
      roleText(employer).then(($text) => ({ name: read.box($name), text: read.box($text) })),
    );
}

export function skillSides(group: string): Cypress.Chainable<Sides> {
  return skillGroup(group)
    .findOne<HTMLElement>('dt')
    .then(($name) =>
      skillGroup(group)
        .findOne<HTMLElement>('dd')
        .then(($text) => ({ name: read.box($name), text: read.box($text) })),
    );
}

// The numbers in the sections' title lines, as they are seen.
export function titleLineNumbers(): Cypress.Chainable<string[]> {
  return read.texts(sitePage.main().find<HTMLElement>('.shelf-line > .shelf-tag'));
}

export function titleLineTagsHidden(): Cypress.Chainable<string[]> {
  return read.attributes(
    sitePage.main().find<HTMLElement>('.shelf-line > .shelf-tag'),
    'aria-hidden',
  );
}

// The colour of each light in the work history, in page order.
export function jobLights(): Cypress.Chainable<string[]> {
  return workHistory()
    .find<HTMLElement>('li .shelf-led')
    .then(($lights) =>
      $lights
        .toArray()
        .map(
          (light) => light.ownerDocument.defaultView?.getComputedStyle(light).backgroundColor ?? '',
        ),
    );
}

export function certificateLights(): Cypress.Chainable<JQuery<HTMLElement>> {
  return qualifications().find<HTMLElement>('li .shelf-led');
}

// For each job and certificate, in page order: whether its period is drawn wholly above its heading.
export function periodsAboveHeadings(): Cypress.Chainable<boolean[]> {
  return sitePage
    .main()
    .find<HTMLElement>('li .shelf-tag')
    .then(($tags) =>
      $tags.toArray().map((tag) => {
        const heading = tag.parentElement?.querySelector('h3');
        const top = heading?.getBoundingClientRect().top ?? 0;
        return tag.getBoundingClientRect().bottom <= top;
      }),
    );
}

export type Type = { size: string; weight: string; lineHeight: string; spacing: string };

// How the page's title is set, as computed.
export function titleType(): Cypress.Chainable<Type> {
  return sitePage
    .main()
    .findOne<HTMLElement>('h1')
    .then(($title) => {
      const title = $title[0];
      const style = title?.ownerDocument.defaultView?.getComputedStyle(title);
      return {
        size: style?.fontSize ?? '',
        weight: style?.fontWeight ?? '',
        lineHeight: style?.lineHeight ?? '',
        spacing: style?.letterSpacing ?? '',
      };
    });
}

// How far under the header the page starts.
export function mainTopPadding(): Cypress.Chainable<string> {
  return sitePage.main().invoke('css', 'padding-top') as Cypress.Chainable<string>;
}

// What would move the page a part at a time: the rail of lights, shelves marked for the engine, the
// mark it sets once it is paging, and scroll snapping.
export function movingParts(): Cypress.Chainable<{
  rails: number;
  shelves: number;
  paged: boolean;
  snap: string;
}> {
  return cy.document().then((page) => ({
    rails: page.querySelectorAll('.shelf-rail').length,
    shelves: page.querySelectorAll('[data-shelf], [data-shelves]').length,
    paged: page.documentElement.hasAttribute('data-paged'),
    snap: page.defaultView?.getComputedStyle(page.documentElement).scrollSnapType ?? '',
  }));
}

// Every link of the CV and contact section, the button among them, in page order.
export function contactLinkNames(): Cypress.Chainable<string[]> {
  return read.texts(contact().getByRole('link'));
}

export function contactLink(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return contact().oneByRole('link', { name });
}

// The drawn height of the CV button, and of each link in the list under it, taken together.
export function contactTargetHeights(): Cypress.Chainable<{ button: number; links: number[] }> {
  return contactLink('Download CV').then(($button) =>
    contact()
      .oneByRole('list')
      .getByRole('link')
      .then(($links) => ({
        button: read.box($button).height,
        links: $links.toArray().map((link) => read.box(Cypress.$(link)).height),
      })),
  );
}
