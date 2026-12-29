import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

// Case studies and side quests, by `order`: a write-up stands between two of the side quests.
const NAMES = [
  'Fixture public study',
  'Fixture sanitized study',
  'Fixture private study',
  'Fixture tool',
  'Fixture live study',
  'Fixture gadget',
  'Fixture script',
];
const TARGETS = [
  '/side-quests/fixture-public',
  '/side-quests/fixture-sanitized',
  '/side-quests/fixture-private',
  '/side-quests/fixture-tool',
  '/side-quests/fixture-live',
  '/side-quests/fixture-gadget',
  '/side-quests/fixture-script',
];

describe('Side quests', () => {
  it('lists the published case studies and side quests as one, by their order', () => {
    listActions.visit('/side-quests');
    listPage.names().should('deep.equal', NAMES);
  });

  it('gives each one its summary', () => {
    listActions.visit('/side-quests');
    listPage.contents().should((shelves) => {
      expect(shelves.map(({ summary }) => summary)).to.deep.equal([
        'A public fixture study with a repository link, status badges and a highlighted code sample.',
        'A fixture study that links a repository and carries a note about what was changed.',
        'A private fixture study whose source stays closed, so it carries no code links.',
        'A made-up side quest with a repository, a licence, its own button, a link and a screenshot.',
        'A private fixture study of a project with a live site and no repository.',
        'A made-up side quest with no repository, no button, no link and no screenshot.',
        'A made-up side quest with a repository, no licence, no screenshot and no button of its own.',
      ]);
    });
  });

  it('does not list drafts', () => {
    listActions.visit('/side-quests');
    // The draft's order would put it first, so the list as it stands means it was left out.
    listPage.names().should('deep.equal', NAMES);
    // The same question finds a study that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture public study').should('eq', true);
    sitePage.mentions('Fixture draft study').should('eq', false);
    sitePage.mentions('Fixture draft quest').should('eq', false);
  });

  it('a case study opens its page', () => {
    listActions.visit('/side-quests');
    listActions.openEntry('Fixture sanitized study');
    sitePage.address().should('eq', '/side-quests/fixture-sanitized');
    sitePage.h1Texts().should('deep.equal', ['Fixture sanitized study']);
  });

  it('links every entry to its page on this site', () => {
    listActions.visit('/side-quests');
    listPage.contents().should((shelves) => {
      expect(shelves.map(({ to }) => to)).to.deep.equal(TARGETS);
    });
  });

  it('a side quest opens its page', () => {
    listActions.visit('/side-quests');
    listActions.openEntry('Fixture script');
    sitePage.address().should('eq', '/side-quests/fixture-script');
    sitePage.h1Texts().should('deep.equal', ['Fixture script']);
  });

  it('says under the heading what the list is', () => {
    listActions.visit('/side-quests');
    listPage
      .line()
      .should(
        'eq',
        'Smaller projects, one piece of coursework, and a long write-up of how I test Reel Raffle in the browser.',
      );
  });

  it('Side quests is the current page in the header on the index', () => {
    listActions.visit('/side-quests');
    sitePage.navLink('Side quests').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('the header reaches the index, and the site name returns home', () => {
    homeActions.visit();
    siteActions.followNavLink('Side quests');
    sitePage.address().should('eq', '/side-quests');
    siteActions.followHomeLink();
    sitePage.address().should('eq', '/');
  });

  it('is titled with the page name and the site name', () => {
    listActions.visit('/side-quests');
    sitePage.title().should('eq', 'Side quests · Thomas Southcott');
  });

  it('is described as what the list holds', () => {
    servedPage
      .metas('/side-quests', 'description')
      .should('deep.equal', [
        'Smaller projects, one piece of coursework, and a long write-up of how I test Reel Raffle in the browser.',
      ]);
  });

  it('has one h1, "Side quests"', () => {
    listActions.visit('/side-quests');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Side quests']);
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    servedPage.lang('/side-quests').should('eq', 'en-GB');
    // The shelves' and the one that loads a cartridge.
    servedPage.moduleScripts('/side-quests').should('have.length', 2);
    servedPage.scripts('/side-quests').should('have.length', 2);
    servedPage.styleAttributes('/side-quests').should('have.length', 0);
    servedPage.styleElements('/side-quests').should('have.length', 0);
  });

  it('serves nothing at the old work addresses', () => {
    // The new addresses are served, so a 404 at the old ones means those pages are gone.
    servedPage.status('/side-quests').should('eq', 200);
    servedPage.status('/side-quests/fixture-public').should('eq', 200);
    servedPage.status('/work').should('eq', 404);
    servedPage.status('/work/fixture-public').should('eq', 404);
  });
});
