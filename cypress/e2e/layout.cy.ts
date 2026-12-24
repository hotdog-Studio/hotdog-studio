import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as sitePage from '../pages/site';

describe('Layout', () => {
  it(
    'the skip link comes first and moves focus to the main content',
    { browser: '!webkit' },
    () => {
      homeActions.visit();
      sitePage.firstFocusable().should('have.text', 'Skip to content');
      siteActions.pressTab();
      sitePage.skipLink().should('have.focus');
      // Clipped to 1px until focused, which still counts as visible, so check the width.
      sitePage.skipLinkWidth().should('be.greaterThan', 1);
      siteActions.pressEnter();
      sitePage.main().should('have.focus');
    },
  );

  it('the home page is titled with the site name', () => {
    homeActions.visit();
    sitePage.title().should('eq', 'Thomas Southcott');
  });

  it('no navigation item is current on the home page', () => {
    homeActions.visit();
    // A renamed or removed nav matches nothing and would pass the check below, so find it first.
    sitePage.navLinks().should('have.length', 3);
    sitePage.currentNavItems().should('have.length', 0);
  });

  it('the footer shows the build stamp and links to the quality page', () => {
    homeActions.visit();
    sitePage.footerText('local build').should('be.visible');
    sitePage
      .footerLink('Built with Astro, tested with Cypress')
      .should('have.attr', 'href', '/quality');
  });

  it('keeps a 16px gutter across phone widths and widens on the desktop', () => {
    for (const [width, gutter] of [
      [320, 16],
      [390, 16],
      [430, 16],
      [1280, 64],
    ] as const) {
      siteActions.resizeTo(width, 800);
      homeActions.visit();
      // A callback, because the typed should('be.closeTo') takes no message, and a failure has to
      // name its width.
      sitePage.mainLeftEdge().should((left) => {
        expect(left, `${width}px`).to.be.closeTo(gutter, 0.5);
      });
    }
  });
});
