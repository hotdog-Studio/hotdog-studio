import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';
import * as homePage from '../pages/home';
import * as polaroidsPage from '../pages/polaroids';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Home', () => {
  it('shows the open-to-work banner with the configured message', () => {
    homeActions.visit();
    homePage.bannerText().should('eq', 'Fixture: open to QA automation roles.');
  });

  it('the hero links to the products, the CV and email', () => {
    homeActions.visit();
    homePage.heroLink("See what I've built").should('have.attr', 'href', '/products');
    homePage.heroLink('Download CV').should('have.attr', 'href', '/cv/thomas-southcott-cv.pdf');
    homePage.heroLink('Email me').should('have.attr', 'href', 'mailto:hello@example.com');
  });

  it('shows a card for every published product under Built and shipped, in their order', () => {
    homeActions.visit();
    homePage.shippedProductNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    homePage.shippedProductLink('Fixture app').should('have.attr', 'href', '/products/fixture-app');
  });

  it('a product card opens its product page', () => {
    homeActions.visit();
    homeActions.openShippedProduct('Fixture private product');
    sitePage.address().should('eq', '/products/fixture-private');
    sitePage.h1Texts().should('deep.equal', ['Fixture private product']);
  });

  it('lists the side projects under their heading: the case studies in order, then the side projects', () => {
    homeActions.visit();
    homePage
      .sideProjectNames()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Fixture live study',
        'Fixture tool',
        'Fixture gadget',
        'Fixture script',
      ]);
  });

  it('links every side project to its page on this site', () => {
    homeActions.visit();
    homePage
      .sideProjectTargets()
      .should('deep.equal', [
        '/side-projects/fixture-public',
        '/side-projects/fixture-sanitized',
        '/side-projects/fixture-private',
        '/side-projects/fixture-live',
        '/side-projects/fixture-tool',
        '/side-projects/fixture-gadget',
        '/side-projects/fixture-script',
      ]);
  });

  it('shows Built and shipped, then Side projects, then Latest photos, and no Featured work', () => {
    homeActions.visit();
    sitePage
      .sectionHeadings()
      .should('deep.equal', ['Built and shipped', 'Side projects', 'Latest photos']);
  });

  it('a side project with a write-up opens it', () => {
    homeActions.visit();
    homeActions.openSideProject('Fixture public study');
    sitePage.address().should('eq', '/side-projects/fixture-public');
    sitePage.h1Texts().should('deep.equal', ['Fixture public study']);
  });

  it('a side project with a short page opens it', () => {
    homeActions.visit();
    homeActions.openSideProject('Fixture gadget');
    sitePage.address().should('eq', '/side-projects/fixture-gadget');
    sitePage.h1Texts().should('deep.equal', ['Fixture gadget']);
  });

  it('the front side project is centred on one line with the front product card', () => {
    siteActions.resizeTo(1280, 800);
    homeActions.visit();
    deckPage.frontCentre('Built and shipped').then((product) => {
      deckPage.frontCentre('Side projects').should('be.closeTo', product, 0.5);
    });
  });

  it('shows the latest photos from the newest published album', () => {
    homeActions.visit();
    // The whole name: the third thumbnail's fallback alt also contains the album title.
    homePage
      .latestPhotosLink('Fixture newer album')
      .should('have.attr', 'href', '/photos/album-newer');
    homePage.latestThumbnailHrefs().should((hrefs) => {
      expect(hrefs).to.have.length(3);
      for (const href of hrefs) {
        expect(href).to.match(/^\/photos\/album-newer#[0-9a-f]{10}$/);
      }
    });
  });

  it('shows the latest photos as polaroids with their camera data, five at the most', () => {
    homeActions.visit();
    const line = 'FixtureCam X1 | Fixture 35mm F1.8 | 35 mm · f/1.8 · 1/250 s · ISO 100';
    // The fixture album has three.
    polaroidsPage.margins('home').should('deep.equal', [line, line, line]);
  });

  for (const { width, height, inRows } of [
    { width: 1280, height: 800, inRows: [3] },
    { width: 390, height: 844, inRows: [2, 1] },
  ]) {
    it(`sets the latest photos out in rows of ${inRows.join(' and ')} at ${width} wide, none over another's camera data`, () => {
      siteActions.resizeTo(width, height);
      homeActions.visit();
      polaroidsPage.rows('home').should('deep.equal', inRows);
      polaroidsPage.coveredData('home').should('deep.equal', []);
    });
  }

  it("declares en-GB and ships the decks' script as a file, with no inline script or style", () => {
    servedPage.lang('/').should('eq', 'en-GB');
    // One script for both decks, and it is the module in a file of its own: none is inline.
    servedPage.moduleScripts('/').should('have.length', 1);
    servedPage.scripts('/').should('have.length', 1);
    servedPage.styleAttributes('/').should('have.length', 0);
    servedPage.styleElements('/').should('have.length', 0);
  });

  it('the primary hero action is filled in the text colour, leaving mustard to links', () => {
    homeActions.visit();
    sitePage.bodyColour().then((text) => {
      homePage.heroLink("See what I've built").should('have.css', 'background-color', text);
    });
  });
});
