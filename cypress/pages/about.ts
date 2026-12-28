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

// Each qualification's "issuer, period" line.
export function qualificationLines(): Cypress.Chainable<string[]> {
  return read.texts(qualifications().find<HTMLElement>('p.meta'));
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

// Each role's "title, period" line.
export function roleLines(): Cypress.Chainable<string[]> {
  return read.texts(workHistory().find<HTMLElement>('p.meta'));
}

// The role's own paragraphs: its line and, where it has one, its summary.
export function roleParagraphs(employer: string): Cypress.Chainable<string[]> {
  return read.texts(role(employer).children<HTMLElement>('p'));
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

export function skillItems(): Cypress.Chainable<string[]> {
  return read.texts(skills().getByRole('definition'));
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
