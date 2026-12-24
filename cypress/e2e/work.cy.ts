import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as workActions from '../actions/work';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';
import * as workPage from '../pages/work';

describe('Work', () => {
  it('lists every published case study, featured first', () => {
    workActions.visit();
    workPage
      .studyTitles()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Reel Raffle (fixture)',
      ]);
  });

  it('does not list drafts', () => {
    workActions.visit();
    // The published studies are listed, so finding no draft among them means something.
    workPage
      .studyTitles()
      .should('deep.equal', [
        'Fixture public study',
        'Fixture sanitized study',
        'Fixture private study',
        'Reel Raffle (fixture)',
      ]);
    // The same question finds a study that is listed, so "no" for the draft is an answer.
    sitePage.mentions('Fixture public study').should('eq', true);
    sitePage.mentions('Fixture draft study').should('eq', false);
  });

  it('a card opens its case study', () => {
    workActions.visit();
    workActions.openStudy('Fixture sanitized study');
    sitePage.address().should('eq', '/work/fixture-sanitized');
    sitePage.h1Texts().should('deep.equal', ['Fixture sanitized study']);
  });

  it('shows the Other things I build strip with repo links', () => {
    workActions.visit();
    workPage.projectNames().should('deep.equal', ['Fixture project one', 'Fixture project two']);
    workPage
      .projectLink('Fixture project one')
      .should('have.attr', 'href', 'https://github.com/example/fixture-one');
  });

  it('Work is the current page in the header on the work index', () => {
    workActions.visit();
    sitePage.navLink('Work').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('the header reaches the work index, and the site name returns home', () => {
    homeActions.visit();
    siteActions.followNavLink('Work');
    sitePage.address().should('eq', '/work');
    siteActions.followHomeLink();
    sitePage.address().should('eq', '/');
  });

  it('is titled with the page name and the site name', () => {
    workActions.visit();
    sitePage.title().should('eq', 'Work · Thomas Southcott');
  });

  it('has one h1, "Work"', () => {
    workActions.visit();
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Work']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/work').should('eq', 'en-GB');
    servedPage.scripts('/work').should('have.length', 0);
    servedPage.styleAttributes('/work').should('have.length', 0);
    servedPage.styleElements('/work').should('have.length', 0);
  });

  it('the Other things I build columns line up with the case-study cards', () => {
    siteActions.resizeTo(1280, 800);
    workActions.visit();
    workPage.firstColumns().should(({ card, project }) => {
      expect(project.x).to.be.closeTo(card.x, 0.5);
      expect(project.width).to.be.closeTo(card.width, 0.5);
    });
  });

  it('shows the Products strip above Other things I build, linking each product to its page', () => {
    workActions.visit();
    workPage.stripHeadings().should('deep.equal', ['Products', 'Other things I build']);
    workPage.productNames().should('deep.equal', ['Fixture private product', 'Fixture app']);
    workPage.productLink('Fixture app').should('have.attr', 'href', '/products/fixture-app');
    workPage
      .productSummaries()
      .should('deep.equal', [
        'A made-up product with no repository, only the required keys and one tall screenshot.',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
      ]);
  });

  it('the Products strip lines up with the Other things I build strip', () => {
    siteActions.resizeTo(1280, 800);
    workActions.visit();
    workPage.firstStripColumns().should(({ product, project }) => {
      expect(product.x).to.be.closeTo(project.x, 0.5);
      expect(product.width).to.be.closeTo(project.width, 0.5);
    });
  });
});
