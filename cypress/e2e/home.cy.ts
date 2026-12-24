import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as homePage from '../pages/home';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Home', () => {
  it('shows the open-to-work banner with the configured message', () => {
    siteActions.visit('/');
    homePage.bannerText().should('eq', 'Fixture: open to QA automation roles.');
  });

  it('features exactly the three featured case studies, in featuredOrder', () => {
    siteActions.visit('/');
    homePage
      .featuredTitles()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
      ]);
  });

  it('each featured card shows its source badge', () => {
    siteActions.visit('/');
    homePage.featuredBadges().should('deep.equal', ['Public', 'Public edition', 'Private']);
  });

  it('the hero links to the work index, the CV and email', () => {
    siteActions.visit('/');
    homePage.heroLink('See my work').should('have.attr', 'href', '/work');
    homePage.heroLink('Download CV').should('have.attr', 'href', '/cv/thomas-southcott-cv.pdf');
    homePage.heroLink('Email me').should('have.attr', 'href', 'mailto:hello@example.com');
  });

  it('the Reel Raffle card links to the product and to its published case study', () => {
    siteActions.visit('/');
    homePage
      .reelRaffleLink('Visit reelraffle.org')
      .should('have.attr', 'href', 'https://reelraffle.org');
    homePage.reelRaffleLink('Read the case study').should('have.attr', 'href', '/work/reel-raffle');
  });

  it('shows the latest photos from the newest published album', () => {
    siteActions.visit('/');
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

  it('a featured card opens its case study', () => {
    siteActions.visit('/');
    homeActions.openFeaturedStudy('Fixture public study');
    sitePage.address().should('eq', '/work/fixture-public');
    sitePage.h1Texts().should('deep.equal', ['Fixture public study']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/').should('eq', 'en-GB');
    servedPage.scripts('/').should('have.length', 0);
    servedPage.styleAttributes('/').should('have.length', 0);
    servedPage.styleElements('/').should('have.length', 0);
  });

  it('the primary hero action is filled in the text colour, leaving mustard to links', () => {
    siteActions.visit('/');
    homePage.bodyColour().then((text) => {
      homePage.heroLink('See my work').should('have.css', 'background-color', text);
    });
  });
});
