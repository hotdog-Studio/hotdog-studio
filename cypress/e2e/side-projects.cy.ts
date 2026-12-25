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
