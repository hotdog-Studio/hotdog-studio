import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

// By `order`. Sorted by name or by file name, the app would come first.
const NAMES = ['Fixture private project', 'Fixture app'];

describe('Projects', () => {
  it('lists the published projects in their order, leaving out the draft', () => {
    listActions.visit('/projects');
    listPage.names().should('deep.equal', NAMES);
    // The same question finds a project that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture app').should('eq', true);
    sitePage.mentions('Fixture draft project').should('eq', false);
  });

  it('each cartridge shows its lead screenshot, drawn and cropped to one shape', () => {
    listActions.visit('/projects');
    // One source is wide and the other tall, so equal shapes mean both were cropped.
    for (const name of NAMES) {
      listPage.imageWidth(name).should('be.greaterThan', 0);
      listPage.shape(name).should('be.closeTo', 1.6, 0.02);
    }
  });

  it('an entry’s name opens its project page', () => {
    listActions.visit('/projects');
    listActions.openEntry('Fixture app');
    sitePage.address().should('eq', '/projects/fixture-app');
    sitePage.h1Texts().should('deep.equal', ['Fixture app']);
  });

  it('Projects is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('Projects');
    sitePage.address().should('eq', '/projects');
    sitePage.navLink('Projects').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the page name and the site name, and has one h1, "Projects"', () => {
    listActions.visit('/projects');
    sitePage.title().should('eq', 'Projects · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Projects']);
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    servedPage.lang('/projects').should('eq', 'en-GB');
    // The shelves' and the one that loads a cartridge.
    servedPage.moduleScripts('/projects').should('have.length', 2);
    servedPage.scripts('/projects').should('have.length', 2);
    servedPage.styleAttributes('/projects').should('have.length', 0);
    servedPage.styleElements('/projects').should('have.length', 0);
  });
});
