import * as aboutActions from '../actions/about';
import * as caseStudyActions from '../actions/case-study';
import * as chromeActions from '../actions/chrome';
import * as homeActions from '../actions/home';
import * as siteActions from '../actions/site';
import * as aboutPage from '../pages/about';
import * as servedPage from '../pages/served';
import * as shelvesPage from '../pages/shelves';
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

  // From 1528px on the page gets no wider, so 1920 stands for every larger window.
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    it(`gives the bio the whole width of the rows below, at ${width} by ${height}`, () => {
      siteActions.resizeTo(width, height);
      aboutActions.visit();
      aboutPage.bioShortOfTheRow().should('deep.equal', [0, 0]);
    });
  }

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
      .qualificationIssuers()
      .should('deep.equal', ['Fixture University', 'Fixture Institute']);
    aboutPage.qualificationPeriods().should('deep.equal', ['2016 to 2019', '2022']);
  });

  it('lists the roles in file order, each with its job title and period', () => {
    aboutActions.visit();
    aboutPage.employers().should('deep.equal', ['Fixture Employer Two', 'Fixture Employer One']);
    aboutPage.jobTitles().should('deep.equal', ['Fixture senior engineer', 'Fixture engineer']);
    aboutPage.periods().should('deep.equal', ['March 2023 to now', '2019 to 2023']);
  });

  it('a role shows its summary and its points of interest', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer Two')
      .should('deep.equal', [
        'March 2023 to now',
        'Fixture senior engineer',
        'A fixture summary of the newer role.',
      ]);
    aboutPage
      .rolePoints('Fixture Employer Two')
      .should('deep.equal', [
        'First fixture point of interest.',
        'Second fixture point of interest.',
      ]);
  });

  it('the points of a role keep clear of its summary, no less than of each other', () => {
    aboutActions.visit();
    aboutPage
      .roomOverPoints('Fixture Employer Two')
      .should(([underSummary = 0, betweenPoints = 0]) => {
        expect(betweenPoints).to.be.greaterThan(0);
        expect(underSummary).to.be.at.least(betweenPoints);
      });
  });

  it('a role with neither shows only its employer, period and job title', () => {
    aboutActions.visit();
    aboutPage
      .roleParagraphs('Fixture Employer One')
      .should('deep.equal', ['2019 to 2023', 'Fixture engineer']);
    // The same questions find a text and two points in the other role, so finding none here is an
    // answer.
    aboutPage.rolePointItems('Fixture Employer Two').should('have.length', 2);
    aboutPage.rolePointItems('Fixture Employer One').should('have.length', 0);
    aboutPage.roleText('Fixture Employer Two').should('have.length', 1);
    aboutPage.roleText('Fixture Employer One').should('have.length', 0);
  });

  it('names each skill group, with its skills in order', () => {
    aboutActions.visit();
    aboutPage.skillGroups().should('deep.equal', ['Fixture tools', 'Fixture languages']);
    aboutPage.skillsIn('Fixture tools').should('deep.equal', ['Alpha', 'Beta', 'Gamma']);
    aboutPage
      .skillsIn('Fixture languages')
      .should('deep.equal', [
        'Delta',
        'Averyveryverylongunbrokenfixtureskillnamethatmustwrapinsteadofscrollingsideways',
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

  it('is titled with the page name and the site name, and has one h1, "About me"', () => {
    aboutActions.visit();
    sitePage.title().should('eq', 'About me · Thomas Southcott');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['About me']);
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

  it('numbers its title lines for the eye, and names each section by its heading alone', () => {
    aboutActions.visit();
    aboutPage.titleLineNumbers().should('deep.equal', ['01 / 04', '02 / 04', '03 / 04', '04 / 04']);
    aboutPage.titleLineTagsHidden().should('deep.equal', ['true', 'true', 'true', 'true']);
    // region() takes a whole name, so a number in one would not be found.
    for (const name of ['Work history', 'Skills', 'Education and certificates', 'CV and contact']) {
      sitePage.region(name).should('exist');
    }
  });

  it('lights the period of the job they have now, and no other', () => {
    aboutActions.visit();
    aboutPage.jobLights().should('deep.equal', ['rgb(242, 194, 48)', 'rgb(92, 92, 92)']);
    aboutPage.certificateLights().should('have.length', 0);
  });

  it('draws each period above the heading it follows in the page', () => {
    aboutActions.visit();
    // Two jobs and two certificates.
    aboutPage.periodsAboveHeadings().should('deep.equal', [true, true, true, true]);
  });

  it("sets its title in a list page's type, a rem under the header", () => {
    siteActions.resizeTo(1280, 720);
    aboutActions.visit();
    aboutPage
      .titleType()
      .should('deep.equal', { size: 64, weight: 800, lineHeight: 60.8, spacing: -2.56 });
    aboutPage.mainTopPadding().should('eq', '16px');
  });

  it("sets a job's name beside its text, and a skill group's, in a wide window", () => {
    siteActions.resizeTo(1280, 720);
    aboutActions.visit();
    for (const sides of [
      () => aboutPage.jobSides('Fixture Employer Two'),
      () => aboutPage.skillSides('Fixture languages'),
    ]) {
      sides().should(({ name, text }) => {
        expect(text.x).to.be.at.least(name.x + name.width);
        expect(text.y).to.be.closeTo(name.y, 1);
      });
    }
  });

  it('sets the one under the other on a phone, and nothing leaves the window sideways', () => {
    for (const width of [390, 320]) {
      siteActions.resizeTo(width, 720);
      aboutActions.visit();
      for (const sides of [
        () => aboutPage.jobSides('Fixture Employer Two'),
        () => aboutPage.skillSides('Fixture languages'),
      ]) {
        sides().should(({ name, text }) => {
          expect(text.y, `${width}px`).to.be.at.least(name.y + name.height);
          expect(text.x, `${width}px`).to.be.closeTo(name.x, 0.5);
        });
      }
      // The long skill name and the wide table of the fixtures are on the page.
      aboutPage.skillPlates().should('deep.equal', { plates: 5, outside: [] });
      sitePage.layoutWidth().should('eq', width);
      sitePage.scrollWidth().should('be.at.most', width);
    }
  });

  // A column of a grid that hugs its content is as wide as its longest word, however narrow the page.
  it('wraps an employer, a job title, a certificate and its issuer of one long word, at 320px', () => {
    siteActions.resizeTo(320, 720);
    aboutActions.visit();
    aboutActions.writeForNames('Averyveryverylongunbrokennamewithnowheretobreakitatall');
    aboutPage.longNames().should('deep.equal', { names: 4, spilling: [] });
    sitePage.scrollWidth().should('be.at.most', 320);
  });

  // None of the moving parts of a page of shelves: the owner found them too much here.
  it('is a page that scrolls like any other: no rail, no stops, nothing marked to move', () => {
    // The same question finds every one of them on the home page, so finding none is an answer.
    siteActions.resizeTo(1280, 800);
    homeActions.visit();
    shelvesPage.root().should('have.attr', 'data-paged');
    aboutPage
      .movingParts()
      .should('deep.equal', { rails: 1, shelves: 4, paged: true, snap: 'y mandatory' });
    aboutActions.visit();
    aboutPage
      .movingParts()
      .should('deep.equal', { rails: 0, shelves: 0, paged: false, snap: 'none' });
    // Nothing grows or fades as it comes into view: an animation that scrolling drives would be
    // listed here for as long as the page is open.
    aboutPage.animations().should('have.length', 0);
  });

  // Only Chromium can be given a real turn of the wheel.
  it(
    'one notch of the wheel moves it as far as it moves a plain page',
    { browser: { family: 'chromium' } },
    () => {
      caseStudyActions.visit('fixture-public');
      siteActions.wheelOneNotch();
      sitePage.scrolled().then((plain) => {
        expect(plain).to.be.greaterThan(0);
        aboutActions.visit();
        siteActions.wheelOneNotch();
        sitePage.scrolled().should('eq', plain);
      });
    },
  );

  // Only Chromium can be told that it is printing. Paper leaves backgrounds out, so a tag that kept
  // its light text would print faint. Printing as emulated keeps the ground of the dark scheme, so a
  // tag's dark text needs a ground of its own there.
  describe('on paper', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('prints every tag as dark text on white, in either scheme', () => {
      aboutActions.visit();
      (['dark', 'light'] as const).forEach((scheme) => {
        chromeActions.showPrinted(scheme);
        // Four title lines, two jobs and two certificates.
        aboutPage
          .tagInks()
          .should('deep.equal', Array(8).fill('rgb(26, 26, 26) on rgb(255, 255, 255)'));
      });
    });
  });
});
