import * as homeActions from '../actions/home';
import * as photosActions from '../actions/photos';
import * as siteActions from '../actions/site';
import * as photosPage from '../pages/photos';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Photos', () => {
  it('lists the albums newest first, leaving out the draft', () => {
    photosActions.visit();
    photosPage.albumTitles().should('deep.equal', ['Fixture newer album', 'Fixture older album']);
  });

  it('each album shows its cover, month and photo count', () => {
    photosActions.visit();
    photosPage
      .albumCover('Fixture newer album')
      .should('have.attr', 'alt', 'Fixture: a mustard gradient');
    photosPage.albumText('Fixture newer album').should('contain', 'June 2025 · 3 photos');
    photosPage
      .albumCover('Fixture older album')
      .should('have.attr', 'alt', 'Fixture: older photo two');
    photosPage.albumText('Fixture older album').should('contain', 'September 2024 · 2 photos');
  });

  it('placeholder colours come from a stylesheet, not inline styles', () => {
    photosActions.visit();
    photosPage.firstCoverBackground().should('not.eq', 'rgba(0, 0, 0, 0)');
    servedPage.styleAttributes('/photos').should('have.length', 0);
    servedPage.scripts('/photos').should('have.length', 0);
  });

  it('Photos is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('Photos');
    sitePage.address().should('eq', '/photos');
    sitePage.navLink('Photos').should('have.attr', 'aria-current', 'page');
  });

  it('does not build the draft album', () => {
    // A published album is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/photos/album-newer').should('eq', 200);
    servedPage.status('/photos/album-draft').should('eq', 404);
  });
});
