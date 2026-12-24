import * as homeActions from '../actions/home';
import * as productsActions from '../actions/products';
import * as siteActions from '../actions/site';
import * as productsPage from '../pages/products';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Products', () => {
  it('lists the published products in their order, leaving out the draft', () => {
    productsActions.visit();
    // By `order`. Sorted by name or by file name, the app would come first.
    productsPage.productNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    // The same question finds a product that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture app').should('eq', true);
    sitePage.mentions('Fixture draft product').should('eq', false);
  });

  it('each card gives the summary, the kind and the source badge', () => {
    productsActions.visit();
    productsPage
      .cardText('Fixture app')
      .should(
        'contain',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
      );
    productsPage.cardText('Fixture app').should('contain', 'Fixture desktop app');
    productsPage.cardText('Fixture private product').should('contain', 'Fixture web app');
    productsPage.badges().should('deep.equal', ['Private source', 'Open source']);
  });

  it('each card shows its lead screenshot, drawn and cropped to one shape', () => {
    productsActions.visit();
    productsPage.cardImageWidth('Fixture app').should('be.greaterThan', 0);
    productsPage.cardImageWidth('Fixture private product').should('be.greaterThan', 0);
    // One source is wide and the other tall, so equal shapes mean both were cropped.
    productsPage.cardImageShapes().should((shapes) => {
      expect(shapes).to.have.length(2);
      for (const shape of shapes) expect(shape).to.be.closeTo(1.6, 0.02);
    });
  });

  it('a card opens its product page', () => {
    productsActions.visit();
    productsActions.openProduct('Fixture app');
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
    productsActions.visit();
    sitePage.title().should('eq', 'Products · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Products']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/products').should('eq', 'en-GB');
    servedPage.scripts('/products').should('have.length', 0);
    servedPage.styleAttributes('/products').should('have.length', 0);
    servedPage.styleElements('/products').should('have.length', 0);
  });
});
