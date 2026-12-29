import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

// By `order`. Sorted by name or by file name, the app would come first.
const NAMES = ['Fixture private product', 'Fixture app'];

describe('Products', () => {
  it('lists the published products in their order, leaving out the draft', () => {
    listActions.visit('/products');
    listPage.names().should('deep.equal', NAMES);
    // The same question finds a product that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture app').should('eq', true);
    sitePage.mentions('Fixture draft product').should('eq', false);
  });

  it('each cartridge shows its lead screenshot, drawn and cropped to one shape', () => {
    listActions.visit('/products');
    // One source is wide and the other tall, so equal shapes mean both were cropped.
    for (const name of NAMES) {
      listPage.imageWidth(name).should('be.greaterThan', 0);
      listPage.shape(name).should('be.closeTo', 1.6, 0.02);
    }
  });

  it('an entry’s name opens its product page', () => {
    listActions.visit('/products');
    listActions.openEntry('Fixture app');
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
    listActions.visit('/products');
    sitePage.title().should('eq', 'Products · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Products']);
  });

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    servedPage.lang('/products').should('eq', 'en-GB');
    // The shelves' and the one that loads a cartridge.
    servedPage.moduleScripts('/products').should('have.length', 2);
    servedPage.scripts('/products').should('have.length', 2);
    servedPage.styleAttributes('/products').should('have.length', 0);
    servedPage.styleElements('/products').should('have.length', 0);
  });
});
