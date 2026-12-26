// Accessibility (spec §8.5): every page of the real build, in both schemes, and the lightbox open.
import * as a11yActions from '../actions/a11y';
import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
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

  it('control: a picture with no text for it is reported', () => {
    chromeActions.showIn('light');
    siteActions.visit('/');
    a11yActions.addPictureWithNoText();
    a11yPage
      .violations({ route: '/', scheme: 'light', state: 'control' })
      .should('equal', 'image-alt: body > img[src$="favicon.svg"]');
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
