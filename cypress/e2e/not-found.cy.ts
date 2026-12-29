import * as homeActions from '../actions/home';
import * as notFoundActions from '../actions/not-found';
import * as siteActions from '../actions/site';
import * as notFoundPage from '../pages/not-found';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Page not found', () => {
  it('answers an unknown address with a 404 and a page that says so, with no header item current', () => {
    servedPage.status('/no-such-page').should('eq', 404);
    notFoundActions.visitMissing('/no-such-page');
    sitePage.title().should('eq', 'Page not found · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Page not found']);
    notFoundPage
      .message()
      .should(
        'eq',
        'There is no page at this address: it may have moved, or the link that led here may be wrong.',
      );
    // A renamed or removed nav matches nothing and would pass the check after it, so find it first.
    sitePage.navLinks().should('have.length', 4);
    sitePage.currentNavItems().should('have.length', 0);
  });

  it('an old Work address lands on it, a deep one too, and its links lead back into the site: Home, then the links of the header', () => {
    notFoundActions.visitMissing('/work/fixture-public');
    sitePage.h1Texts().should('deep.equal', ['Page not found']);
    notFoundPage
      .linkNames()
      .should('deep.equal', ['Home', 'About', 'Products', 'Side projects', 'Photos']);
    notFoundPage
      .linkAddresses()
      .should('deep.equal', ['/', '/about', '/products', '/side-projects', '/photos']);
    notFoundActions.followLink('Products');
    sitePage.address().should('eq', '/products');
  });

  it('asks search engines to leave it out, as an ordinary page does not', () => {
    notFoundActions.visitMissing('/no-such-page');
    sitePage.robots().should('deep.equal', ['noindex']);
    homeActions.visit();
    sitePage.robots().should('deep.equal', []);
  });

  // Read under the file's own name, where the server answers 200: those are the bytes an unknown
  // address gets with its 404.
  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/404.html').should('eq', 'en-GB');
    servedPage.scripts('/404.html').should('have.length', 0);
    servedPage.styleAttributes('/404.html').should('have.length', 0);
    servedPage.styleElements('/404.html').should('have.length', 0);
  });

  it('fits a 320px window, with each link at least 24px tall', () => {
    siteActions.resizeTo(320, 640);
    notFoundActions.visitMissing('/no-such-page');
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
    notFoundPage.linkNames().then((names) => {
      notFoundPage.linkHeights().should((heights) => {
        expect(heights).to.have.length(names.length);
        expect(Math.min(...heights)).to.be.at.least(24);
      });
    });
  });
});
