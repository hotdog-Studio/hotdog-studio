import * as aboutActions from '../actions/about';
import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as aboutPage from '../pages/about';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('About', () => {
  it('shows the bio', () => {
    aboutActions.visit();
    aboutPage
      .bioParagraphs()
      .should('deep.equal', [
        'A fixture bio for the tests.',
        'It has a second paragraph, so the page shows more than one.',
      ]);
  });

  it('shows its sections in order: work history, skills, education, CV and contact', () => {
    aboutActions.visit();
    sitePage
      .sectionHeadings()
      .should('deep.equal', [
        'Work history',
        'Skills',
        'Education and certificates',
        'CV and contact',
      ]);
  });

  it('lists the education and certificates in file order, each with its issuer and period', () => {
    aboutActions.visit();
    aboutPage.qualificationTitles().should('deep.equal', ['Fixture degree', 'Fixture certificate']);
    aboutPage
      .qualificationLines()
      .should('deep.equal', ['Fixture University, 2016 to 2019', 'Fixture Institute, 2022']);
  });

  it('lists the roles in file order, each with its job title and period on one line', () => {
    aboutActions.visit();
    aboutPage.employers().should('deep.equal', ['Fixture Employer Two', 'Fixture Employer One']);
    aboutPage
      .roleLines()
      .should('deep.equal', [
        'Fixture senior engineer, March 2023 to now',
        'Fixture engineer, 2019 to 2023',
      ]);
  });

  it('a role shows its summary and its points of interest', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer Two')
      .should('deep.equal', [
        'Fixture senior engineer, March 2023 to now',
        'A fixture summary of the newer role.',
      ]);
    aboutPage
      .rolePoints('Fixture Employer Two')
      .should('deep.equal', [
        'First fixture point of interest.',
        'Second fixture point of interest.',
      ]);
  });

  it('a role with neither shows only its employer and its line', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer One')
      .should('deep.equal', ['Fixture engineer, 2019 to 2023']);
    // The same question finds two points in the other role, so finding none here is an answer.
    aboutPage.rolePointItems('Fixture Employer Two').should('have.length', 2);
    aboutPage.rolePointItems('Fixture Employer One').should('have.length', 0);
  });

  it('names each skill group, with its items on one line', () => {
    aboutActions.visit();
    aboutPage.skillGroups().should('deep.equal', ['Fixture tools', 'Fixture languages']);
    aboutPage
      .skillItems()
      .should('deep.equal', [
        'Alpha, Beta, Gamma',
        'Delta, Averyveryverylongunbrokenfixtureskillnamethatmustwrapinsteadofscrollingsideways',
      ]);
  });

  it('offers the CV as a download and links email, GitHub and LinkedIn', () => {
    aboutActions.visit();
    aboutPage
      .contactLinkNames()
      .should('deep.equal', ['Download CV', 'Email', 'GitHub', 'LinkedIn']);
    aboutPage.contactLink('Download CV').should('have.attr', 'href', '/cv/thomas-southcott-cv.pdf');
    aboutPage.contactLink('Download CV').should('have.attr', 'download');
    aboutPage.contactLink('Email').should('have.attr', 'href', 'mailto:hello@example.com');
    aboutPage
      .contactLink('GitHub')
      .should('have.attr', 'href', 'https://github.com/thomassouthcott');
    aboutPage
      .contactLink('LinkedIn')
      .should('have.attr', 'href', 'https://www.linkedin.com/in/fixture');
  });

  it('the CV button is at least 44px tall and each contact link at least 24px, at 320px', () => {
    siteActions.resizeTo(320, 640);
    aboutActions.visit();
    aboutPage.contactTargetHeights().should(({ button, links }) => {
      expect(button).to.be.at.least(44);
      expect(links).to.have.length(3);
      expect(Math.min(...links)).to.be.at.least(24);
    });
  });

  it('About is the current page in the header, and the header reaches it', () => {
    homeActions.visit();
    siteActions.followNavLink('About');
    sitePage.address().should('eq', '/about');
    sitePage.navLink('About').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the page name and the site name, and has one h1, "About"', () => {
    aboutActions.visit();
    sitePage.title().should('eq', 'About · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['About']);
  });

  it('declares en-GB and ships no client-side JavaScript or inline styles', () => {
    servedPage.lang('/about').should('eq', 'en-GB');
    servedPage.scripts('/about').should('have.length', 0);
    servedPage.styleAttributes('/about').should('have.length', 0);
    servedPage.styleElements('/about').should('have.length', 0);
  });

  it('a table in the bio that is wider than a phone scrolls inside its own box, and the page does not scroll sideways', () => {
    siteActions.resizeTo(320, 640);
    aboutActions.visit();
    sitePage.layoutWidth().should('eq', 320);
    sitePage.scrollWidth().should('be.at.most', 320);
    // And that means something only because the table is wider than its box.
    aboutPage.bioTableBoxOverflows().should('eq', true);
  });
});
