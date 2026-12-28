import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as servedPage from '../pages/served';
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

  it('the home page is titled with the name and the job title', () => {
    homeActions.visit();
    sitePage.title().should('eq', 'Thomas Southcott · Fixture QA Engineer');
  });

  it('no navigation item is current on the home page', () => {
    homeActions.visit();
    // A renamed or removed nav matches nothing and would pass the check below, so find it first.
    sitePage.navLinks().should('have.length', 4);
    sitePage.currentNavItems().should('have.length', 0);
  });

  it('the footer shows the build stamp and links to the quality page', () => {
    homeActions.visit();
    sitePage.footerText('local build').should('be.visible');
    sitePage
      .footerLink('Built with Astro, tested with Cypress')
      .should('have.attr', 'href', '/quality');
  });

  it('the footer links to Open Macro Builder and to AIM', () => {
    homeActions.visit();
    sitePage
      .footerLink('Open Macro Builder')
      .should('have.attr', 'href', 'https://omb.hotdog.studio');
    sitePage.footerLink('AIM').should('have.attr', 'href', 'https://github.com/hotdog-Studio/aim');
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

  it('declares the icon three ways, and the server has each file', () => {
    servedPage
      .iconLinks('/')
      .should('deep.equal', [
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      ]);
    servedPage.contentType('/favicon.ico').should('eq', 'image/x-icon');
    servedPage.contentType('/favicon.svg').should('eq', 'image/svg+xml');
    servedPage.contentType('/apple-touch-icon.png').should('eq', 'image/png');
  });

  it('draws the icon inside the home link, 40 pixels square', () => {
    homeActions.visit();
    sitePage.homeIconDecodes().should('eq', true);
    sitePage.homeIconBox().should(({ width, height }) => {
      expect([width, height]).to.deep.equal([40, 40]);
    });
  });

  it('the header reads Products, Side projects, Photos, About', () => {
    homeActions.visit();
    sitePage.navLabels().should('deep.equal', ['Products', 'Side projects', 'Photos', 'About']);
  });

  it('every header item stays on one line at 320px', () => {
    siteActions.resizeTo(320, 800);
    homeActions.visit();
    // "Photos" cannot wrap, so four equal heights mean the two-word item did not either.
    sitePage.navLinkHeights().should((heights) => {
      expect(heights).to.have.length(4);
      expect(Math.max(...heights) - Math.min(...heights)).to.be.at.most(0.5);
    });
  });

  it('the header and its icon fit a 320px window', () => {
    siteActions.resizeTo(320, 800);
    homeActions.visit();
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
  });
});
