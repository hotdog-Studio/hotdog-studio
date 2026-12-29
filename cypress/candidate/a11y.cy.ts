// Accessibility (spec §8.5): every page of the real build, in both schemes, and the lightbox open, on
// an album and on a project page.
import * as a11yActions from '../actions/a11y';
import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as projectActions from '../actions/project';
import * as siteActions from '../actions/site';
import * as a11yPage from '../pages/a11y';
import * as buildPage from '../pages/build';
import * as lightboxPage from '../pages/lightbox';

const SCHEMES = ['light', 'dark'] as const;
const routes = buildPage.routes();

describe('the accessibility of the real build', () => {
  it('has pages to check', () => {
    expect(routes).to.have.length.greaterThan(0);
  });

  for (const route of routes) {
    for (const scheme of SCHEMES) {
      it(`${route} has no violation in the ${scheme} scheme`, () => {
        chromeActions.showIn(scheme);
        siteActions.visit(route);
        a11yPage.scheme().should('equal', scheme);
        a11yPage.violations({ route, scheme, state: 'as opened' }).should('equal', 'none');
      });
    }
  }

  for (const scheme of SCHEMES) {
    it(`the newest album has no violation with the lightbox open, in the ${scheme} scheme`, () => {
      const route = buildPage.newestAlbum();
      chromeActions.showIn(scheme);
      siteActions.visit(route);
      albumActions.openPhoto(1);
      lightboxPage.dialog().should('be.visible');
      a11yPage.scheme().should('equal', scheme);
      a11yPage.violations({ route, scheme, state: 'lightbox open' }).should('equal', 'none');
    });
  }

  for (const scheme of SCHEMES) {
    it(`the first project has no violation with a screenshot open, in the ${scheme} scheme`, () => {
      const route = buildPage.firstProject();
      chromeActions.showIn(scheme);
      siteActions.visit(route);
      projectActions.openScreenshot(1);
      lightboxPage.dialog().should('be.visible');
      a11yPage.scheme().should('equal', scheme);
      a11yPage.violations({ route, scheme, state: 'lightbox open' }).should('equal', 'none');
    });
  }

  // Not left to the audit of the plain grid, which has no panel: there the description lies under its
  // cartridge, on the page. The cards behind are not drawn: with some systems' fonts the lines of the
  // front card's words lie over different ones, and axe then cannot say what is behind the words.
  for (const scheme of SCHEMES) {
    it(`the description on the front card of each deck passes on its panel, in the ${scheme} scheme`, () => {
      chromeActions.showIn(scheme);
      siteActions.visit('/');
      a11yPage.scheme().should('equal', scheme);
      a11yActions.hideCardsBehind();
      a11yPage.frontDescriptions().should((found) => {
        expect(found).to.have.length(2);
        for (const { said, behind, label } of found) {
          expect(said).to.equal('passes');
          expect(behind).to.match(/^#[0-9a-f]{6}$/);
          expect(behind, 'behind the words, not the label itself').not.to.equal(label);
        }
      });
    });
  }

  it('control: a picture with no text for it is reported', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.addPictureWithNoText();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('equal', 'image-alt: img[src$="favicon.svg"]');
  });

  // The home page has the decks: what is set aside there, and what is not.
  it('control: undecided contrast on the cards of a deck is set aside in its layout, and counted', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yPage
      .setAside({ route: '/', scheme: 'light', state: 'control' })
      .should('be.greaterThan', 0);
  });

  it('control: a violation on a card of a deck is reported', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.addPictureWithNoTextToACard();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('equal', 'image-alt: img[src$="favicon.svg"]');
  });

  // The deck's own layout cannot show this one, so only the audit of the plain grid can find it.
  it('control: contrast that fails where the cards lie in the plain grid is reported', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.fadeSummariesInTheGrid();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('match', /^color-contrast: [^;]*\.summary/);
  });

  // A scheme or a media type that has just changed is not there all at once (global.css).
  it('control: the page is audited once it has stopped changing', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.addWordsStillFading();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('equal', 'color-contrast: #words-still-fading');
  });

  it('control: a check that axe cannot decide is reported', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.addTextOverAPicture();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('equal', 'color-contrast, undecided: #text-over-a-picture');
  });
});
