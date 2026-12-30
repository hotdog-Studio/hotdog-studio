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

  it('the hero links to the projects, the CV and email', () => {
    homeActions.visit();
    homePage.heroLink("See what I've built").should('have.attr', 'href', '/projects');
    homePage.heroLink('Download CV').should('have.attr', 'href', '/cv/thomas-southcott-cv.pdf');
    homePage.heroLink('Email me').should('have.attr', 'href', 'mailto:hello@example.com');
  });

  // From 1528px on the page gets no wider, so 1920 stands for every larger window.
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    it(`gives the hero's words the whole width of the rows below, at ${width} by ${height}`, () => {
      siteActions.resizeTo(width, height);
      homeActions.visit();
      homePage.heroTextShortOfTheRow().should('deep.equal', [0, 0]);
    });
  }

  it('shows a card for every published project under Built and shipped, in their order', () => {
    homeActions.visit();
    homePage.shippedProjectNames().should('deep.equal', ['Fixture private project', 'Fixture app']);
    homePage.shippedProjectLink('Fixture app').should('have.attr', 'href', '/projects/fixture-app');
  });

  it('a project card opens its project page', () => {
    homeActions.visit();
    homeActions.openShippedProject('Fixture private project');
    sitePage.address().should('eq', '/projects/fixture-private');
    sitePage.h1Texts().should('deep.equal', ['Fixture private project']);
  });

  it('lists the case studies and side quests under their heading as one, by their order', () => {
    homeActions.visit();
    homePage
      .sideQuestNames()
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

  it('links every side quest to its page on this site', () => {
    homeActions.visit();
    homePage
      .sideQuestTargets()
      .should('deep.equal', [
        '/side-quests/fixture-public',
        '/side-quests/fixture-sanitized',
        '/side-quests/fixture-private',
        '/side-quests/fixture-tool',
        '/side-quests/fixture-live',
        '/side-quests/fixture-gadget',
        '/side-quests/fixture-script',
      ]);
  });

  it('shows Built and shipped, then Side quests, then Latest photos, and no Featured work', () => {
    homeActions.visit();
    sitePage
      .sectionHeadings()
      .should('deep.equal', ['Built and shipped', 'Side quests', 'Latest photos']);
  });

  it('a side quest with a write-up opens it', () => {
    homeActions.visit();
    homeActions.openSideQuest('Fixture public study');
    sitePage.address().should('eq', '/side-quests/fixture-public');
    sitePage.h1Texts().should('deep.equal', ['Fixture public study']);
  });

  it('a side quest with a short page opens it', () => {
    homeActions.visit();
    homeActions.openSideQuest('Fixture gadget');
    sitePage.address().should('eq', '/side-quests/fixture-gadget');
    sitePage.h1Texts().should('deep.equal', ['Fixture gadget']);
  });

  it('the front side quest is centred on one line with the front project card', () => {
    siteActions.resizeTo(1280, 800);
    // A deck whose shelf is all in view soon turns by itself, and its front card is then on its way.
    // The first shelf is all in view as the page opens at 1280 by 900, though not at this size.
    clockActions.takeClock();
    homeActions.visit();
    deckPage.frontCentre('Built and shipped').then((project) => {
      deckPage.frontCentre('Side quests').should('be.closeTo', project, 0.5);
    });
  });

  it('leads from each shelf to its whole list', () => {
    homeActions.visit();
    for (const [shelf, link, to] of [
      ['Built and shipped', 'All projects', '/projects'],
      ['Side quests', 'All side quests', '/side-quests'],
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
    // One for the decks and the shelves, and one for the way a card is loaded. Neither is inline. What
    // several ask for is split off into files of its own, each with headers of 740 bytes, and the page
    // has a budget for what it sends (scripts/prod/lighthouse-config.ts).
    servedPage.moduleScripts('/').should('have.length', 2);
    servedPage.scripts('/').should('have.length', 2);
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
