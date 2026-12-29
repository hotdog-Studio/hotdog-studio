import * as homeActions from '../actions/home';
import * as sideProjectsActions from '../actions/side-projects';
import * as siteActions from '../actions/site';
import * as servedPage from '../pages/served';
import * as sideProjectsPage from '../pages/side-projects';
import * as sitePage from '../pages/site';

// Case studies and side projects, by `order`: a write-up stands between two of the side projects.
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
  '/side-projects/fixture-public',
  '/side-projects/fixture-sanitized',
  '/side-projects/fixture-private',
  '/side-projects/fixture-tool',
  '/side-projects/fixture-live',
  '/side-projects/fixture-gadget',
  '/side-projects/fixture-script',
];

describe('Side projects', () => {
  it('lists the published case studies and side projects as one, by their order', () => {
    sideProjectsActions.visit();
    sideProjectsPage.names().should('deep.equal', NAMES);
  });

  it('gives each one its summary', () => {
    sideProjectsActions.visit();
    sideProjectsPage
      .descriptions()
      .should('deep.equal', [
        'A public fixture study with a repository link, status badges and a highlighted code sample.',
        'A fixture study that links a repository and carries a note about what was changed.',
        'A private fixture study whose source stays closed, so it carries no code links.',
        'A made-up side project with a repository, a licence, its own button, a link and a screenshot.',
        'A private fixture study of a product with a live site and no repository.',
        'A made-up side project with no repository, no button, no link and no screenshot.',
        'A made-up side project with a repository, no licence, no screenshot and no button of its own.',
      ]);
  });

  it('does not list drafts', () => {
    sideProjectsActions.visit();
    // The draft's order would put it first, so the list as it stands means it was left out.
    sideProjectsPage.names().should('deep.equal', NAMES);
    // The same question finds a study that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture public study').should('eq', true);
    sitePage.mentions('Fixture draft study').should('eq', false);
    sitePage.mentions('Fixture draft project').should('eq', false);
  });

  it('a case study opens its page', () => {
    sideProjectsActions.visit();
    sideProjectsActions.openItem('Fixture sanitized study');
    sitePage.address().should('eq', '/side-projects/fixture-sanitized');
    sitePage.h1Texts().should('deep.equal', ['Fixture sanitized study']);
  });

  it('links every entry to its page on this site', () => {
    sideProjectsActions.visit();
    sideProjectsPage.targets().should('deep.equal', TARGETS);
  });

  it('a side project opens its page', () => {
    sideProjectsActions.visit();
    sideProjectsActions.openItem('Fixture script');
    sitePage.address().should('eq', '/side-projects/fixture-script');
    sitePage.h1Texts().should('deep.equal', ['Fixture script']);
  });

  it('says under the heading what the list is', () => {
    sideProjectsActions.visit();
    sideProjectsPage
      .introText()
      .should('eq', 'Smaller things I have built for myself. Each has a short page of its own.');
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

  it('is described as a list of short pages', () => {
    servedPage
      .metas('/side-projects', 'description')
      .should('deep.equal', [
        'Smaller things I have built for myself, each with a short page of its own.',
      ]);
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
