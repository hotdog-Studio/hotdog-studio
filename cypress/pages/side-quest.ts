// A side quest's page: the parts of a project page, and the More side quests cartridges.
import * as cartMorePage from './cart-more';
import * as read from './read';
import * as sitePage from './site';

// The header, the screenshots, the body and the source panel are the ones a project page has.
export {
  captions,
  headerLink,
  headerLinkNames,
  kind,
  leadNaturalWidth,
  repositoryLinks,
  screenshotAlts,
  screenshotLink,
  sectionTitles,
  sourceBadge,
  sourceLink,
  sourceText,
  stackNames,
  summary,
  tagline,
} from './project';

// The page's own header, inside `main`, as on a project page.
function header(): Cypress.Chainable<JQuery<HTMLElement>> {
  return sitePage.main().findOne<HTMLElement>('header');
}

function moreSideQuests(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.oneByRole('region', { name: 'More side quests' });
}

// The texts of the header's filled buttons: [] where it has none. Read from the header's element,
// because a query that finds nothing fails.
export function buttonNames(): Cypress.Chainable<string[]> {
  return header().then(($header) =>
    $header
      .find('a.button')
      .toArray()
      .map((button) => read.collapse(button.textContent ?? '')),
  );
}

// How many links the header has, and how many rows that hold them.
export function headerLinkCounts(): Cypress.Chainable<{ links: number; rows: number }> {
  return header().then(($header) => ({
    links: $header.find('a').length,
    rows: $header.find('.actions').length,
  }));
}

// Every section of the page's own, by its name, in page order: its label, or else its heading. A
// section with neither, or an empty one, would show.
export function sectionNames(): Cypress.Chainable<string[]> {
  return sitePage.main().then(($main) =>
    $main
      .find('section')
      .toArray()
      .map(
        (section) =>
          section.getAttribute('aria-label') ??
          read.collapse(section.querySelector('h2')?.textContent ?? ''),
      ),
  );
}

export function otherQuestNames(): Cypress.Chainable<string[]> {
  return read.texts(moreSideQuests().getByRole('link'));
}

export function otherQuestTargets(): Cypress.Chainable<string[]> {
  return read.attributes(moreSideQuests().getByRole('link'), 'href');
}

export const otherQuestCartridges = () => cartMorePage.cartridges(moreSideQuests());

export const otherQuestShells = () => cartMorePage.shells(moreSideQuests());
