import * as clockActions from '../actions/clock';
import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as deckPage from '../pages/deck';
import * as homePage from '../pages/home';
import * as polaroidsPage from '../pages/polaroids';
import * as servedPage from '../pages/served';
import * as shelvesPage from '../pages/shelves';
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

  it('lists the case studies and side projects under their heading as one, by their order', () => {
    homeActions.visit();
    homePage
      .sideProjectNames()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Fixture tool',
        'Fixture live study',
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
        '/side-projects/fixture-tool',
        '/side-projects/fixture-live',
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
    // A deck whose shelf is all in view soon turns by itself, and its front card is then on its way.
    // The first shelf is all in view as the page opens at 1280 by 900, though not at this size.
    clockActions.takeClock();
    homeActions.visit();
    deckPage.frontCentre('Built and shipped').then((product) => {
      deckPage.frontCentre('Side projects').should('be.closeTo', product, 0.5);
    });
  });

  it('leads from each shelf to its whole list', () => {
    homeActions.visit();
    for (const [shelf, link, to] of [
      ['Built and shipped', 'All products', '/products'],
      ['Side projects', 'All side projects', '/side-projects'],
      ['Latest photos', 'All photos', '/photos'],
    ] as const) {
      shelvesPage.shelfLink(shelf, link).should('have.attr', 'href', to);
    }
    shelvesPage.shelfNumbers().should('deep.equal', ['01 / 03', '02 / 03', '03 / 03']);
  });

  it('shows the latest photos from the newest published album, with no line under the heading', () => {
    homeActions.visit();
    homePage.latestPhotosParagraphs().should('not.exist');
    homePage.latestThumbnailHrefs().should((hrefs) => {
      expect(hrefs).to.have.length(3);
      for (const href of hrefs) {
        expect(href).to.match(/^\/photos\/album-newer#[0-9a-f]{10}$/);
      }
    });
  });

  it('shows the latest photos as polaroids with their camera data, six at the most', () => {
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

  // As the site has it: the fixture's newest album has three photos.
  for (const { width, height, inRows, holds } of [
    { width: 1280, height: 800, inRows: [6], holds: 'one row' },
    { width: 390, height: 844, inRows: [2, 2], holds: 'two rows, the last two left out,' },
  ]) {
    it(`sets six latest photos out in ${holds} at ${width} wide, none over another's camera data`, () => {
      siteActions.resizeTo(width, height);
      homeActions.visitWithSixLatestPhotos();
      polaroidsPage.rows('home').should('deep.equal', inRows);
      polaroidsPage.coveredData('home').should('deep.equal', []);
    });
  }

  it('declares en-GB and ships its scripts as files, with no inline script or style', () => {
    servedPage.lang('/').should('eq', 'en-GB');
    // For the decks, the shelves and the way a card is loaded, each a module in a file of its own:
    // none is inline.
    servedPage.moduleScripts('/').should('have.length', 3);
    servedPage.scripts('/').should('have.length', 3);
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
