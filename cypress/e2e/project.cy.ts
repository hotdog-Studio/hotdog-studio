import * as lightboxActions from '../actions/lightbox';
import * as projectActions from '../actions/project';
import * as siteActions from '../actions/site';
import * as lightboxPage from '../pages/lightbox';
import * as projectPage from '../pages/project';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Project', () => {
  it('the header gives the kind, the name, the tagline and the summary', () => {
    projectActions.visit('fixture-app');
    projectPage.kind().should('eq', 'Fixture desktop app');
    // Every h1 is listed, so a second one fails this too.
    sitePage.h1Texts().should('deep.equal', ['Fixture app']);
    projectPage.tagline().should('eq', 'Fixture tagline for an open-source project.');
    projectPage
      .summary()
      .should(
        'eq',
        'A made-up open-source project with a repository, a licence, a badge, extra links and three screenshots.',
      );
  });

  it('the header leads with the main button, then the repository and the extra links', () => {
    projectActions.visit('fixture-app');
    projectPage
      .headerLinkNames()
      .should('deep.equal', [
        'Open the fixture configurator page',
        'Repository',
        'Releases',
        'Wiki',
      ]);
    projectPage
      .headerLink('Open the fixture configurator page')
      .should('have.attr', 'href', 'https://example.com/fixture-app');
    projectPage
      .headerLink('Repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app');
    projectPage
      .headerLink('Releases')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app/releases');
    projectPage
      .headerLink('Wiki')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app/wiki');
  });

  it('the main button is filled in the text colour, leaving mustard to links', () => {
    projectActions.visit('fixture-app');
    sitePage.bodyColour().then((text) => {
      projectPage
        .headerLink('Open the fixture configurator page')
        .should('have.css', 'background-color', text);
    });
  });

  it('the header lists the stack and badges an open-source project', () => {
    projectActions.visit('fixture-app');
    projectPage.stackNames().should('deep.equal', ['TypeScript', 'Vitest']);
    projectPage.sourceBadge().should('eq', 'Open source');
  });

  it('with a repository: the source panel names the licence, links the repository and shows the badge', () => {
    projectActions.visit('fixture-app');
    projectPage.sourceText().should('contain', 'Open source under the MIT licence.');
    projectPage
      .sourceLink('View the repository')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app');
    projectPage.sourceImage('release').should('be.visible');
  });

  // Another server draws a badge, and a slow one must not keep the page from being finished: the
  // visit ends once the page has loaded, and the badge is kept back until after that. The window is
  // tall enough to have the badge in view, so the browser asks for it at once.
  it(
    'has loaded while a badge is still on its way, and nothing moves when it comes',
    // Cypress lets an answer be kept back for this long, and a slow machine needs longer than usual.
    { defaultCommandTimeout: 30_000 },
    () => {
      siteActions.holdBadges(94);
      sitePage.viewportSize().then(({ width }) => siteActions.resizeTo(width, 8000));
      projectActions.visit('fixture-app');
      projectPage.leadNaturalWidth().should('be.greaterThan', 0);
      projectPage.badgeNaturalWidth('release').should('eq', 0);
      projectPage.badgePlace('release').then((held) => {
        siteActions.releaseBadges();
        projectPage.badgeNaturalWidth('release').should('eq', 94);
        projectPage.badgePlace('release').should('deep.equal', held);
      });
    },
  );

  it('a badge that never comes leaves its text, on one line, in the place held for it', () => {
    siteActions.sendBadges(94);
    sitePage.viewportSize().then(({ width }) => siteActions.resizeTo(width, 8000));
    projectActions.visit('fixture-app');
    projectPage.badgeNaturalWidth('release').should('eq', 94);
    projectPage.badgePlace('release').then((held) => {
      siteActions.refuseBadges();
      projectActions.visit('fixture-app');
      projectPage.badgeSettled('release').should('eq', true);
      projectPage.badgeNaturalWidth('release').should('eq', 0);
      projectPage.badgePlace('release').should('deep.equal', held);
      // The place is the link: 20 pixels of badge, and 2 above and below to be pressed.
      expect(held.link.height, 'the link').to.be.closeTo(24, 0.5);
      projectPage.badgeText('release').should((text) => {
        // Readable: the type is no smaller than 11 pixels.
        expect(text.size, 'the type').to.be.at.least(11);
        expect(text.wraps, 'may wrap').to.equal(false);
        expect(text.lineHeight, 'the line').to.be.at.most(20);
        // Room beside the text for the mark a browser draws for a picture that failed.
        expect(text.width + 24, 'the text').to.be.at.most(held.link.width);
        // WebKit writes a failed picture's text only above its mark, which it draws in the middle
        // of the box, 16 pixels tall in a border of 1. A line has to fit above it, and the mark has
        // to begin under what the link leaves of the box: all of itself but the 2 above the box.
        // It begins just there, so a browser's fraction of a pixel is let pass.
        const above = (text.room - 18) / 2;
        expect(above, 'room for the line above the mark').to.be.at.least(text.fontHeight);
        expect(above + 1, 'the mark, under the cut').to.be.at.least(held.link.height - 2 - 0.5);
      });
    });
  });

  // The place is the badge's own width, 100 pixels for this one, so on a phone there is room for it
  // beside the repository link, and what a finger or the keyboard finds there is the badge.
  it('on a phone a badge stays beside the repository link, and its link is as wide as the badge', () => {
    // A phone's width, and tall enough to have the badge in view, to try what a pointer finds there.
    siteActions.resizeTo(390, 8000);
    projectActions.visit('fixture-app');
    projectPage.badgeRow('release').should(({ repository, link, picture }) => {
      expect(link.y + link.height / 2, 'on the line of the repository link').to.be.closeTo(
        repository.y + repository.height / 2,
        1,
      );
      expect(link.x, 'after it').to.be.greaterThan(repository.x + repository.width);
      expect(link.width, 'the link').to.be.closeTo(100, 0.5);
      expect(link.height, 'a target tall enough to press').to.be.closeTo(24, 0.5);
      expect(picture.width, 'the picture').to.be.closeTo(100, 0.5);
    });
    // The link goes by the badge's text, and ends where its place does.
    projectPage
      .sourceLink('release')
      .should('have.attr', 'href', 'https://github.com/example/fixture-app/releases/latest');
    projectPage.badgeReach('release').should('deep.equal', { inPlace: true, under: false });
    // The rest of the picture's box lies under the link, and must not be scrolled up into it.
    projectActions.scrollToFootOfBadge('release');
    projectPage.badgeRow('release').should(({ link, picture }) => {
      expect(picture.y - link.y, 'the picture, at the top of its place').to.be.closeTo(2, 0.5);
    });
  });

  it('without a repository: says the source is private and links no repository anywhere', () => {
    // The same question finds both links on the open-source page, so finding none is an answer.
    projectActions.visit('fixture-app');
    projectPage.repositoryLinks().should('have.length', 2);
    projectActions.visit('fixture-private');
    projectPage.sourceBadge().should('eq', 'Private source');
    projectPage
      .sourceText()
      .should('eq', 'Source is private. Happy to walk through it in interview.');
    projectPage.repositoryLinks().should('have.length', 0);
  });

  it('renders the three sections in order', () => {
    projectActions.visit('fixture-app');
    // Smart punctuation renders the source's straight apostrophe as U+2019.
    projectPage
      .sectionTitles()
      .should('deep.equal', ['What it does', 'How it’s built', 'How it’s tested']);
  });

  it('shows the lead screenshot and the gallery, with their captions', () => {
    projectActions.visit('fixture-app');
    projectPage
      .screenshotAlts()
      .should('deep.equal', [
        'Fixture: the wide lead screenshot',
        'Fixture: a second wide screenshot',
        'Fixture: a tall phone screenshot',
      ]);
    // The third screenshot has no caption, so there are two.
    projectPage
      .captions()
      .should('deep.equal', [
        'The lead screenshot, as wide as a desktop window.',
        'A second screenshot, the same shape as the lead.',
      ]);
  });

  it('every screenshot links to its own full-size picture, which is served as a PNG', () => {
    projectActions.visit('fixture-app');
    projectPage.screenshotTargets().then((targets) => {
      expect(targets).to.have.length(3);
      expect(new Set(targets).size, 'different pictures').to.equal(3);
      for (const target of targets) {
        servedPage.contentType(target).should('eq', 'image/png');
      }
    });
  });

  it('draws the lead screenshot, no wider than 60rem', () => {
    projectActions.visit('fixture-app');
    projectPage.leadNaturalWidth().should('be.greaterThan', 0);
    projectPage.leadBox().should(({ width }) => {
      expect(width).to.be.at.most(960.5);
    });
  });

  it('gives the gallery tiles one shape, whatever the shape of the screenshot', () => {
    projectActions.visit('fixture-app');
    // One screenshot is wide and one is tall, so equal shapes mean the tile sets the shape.
    projectPage.galleryTileShapes().should((shapes) => {
      expect(shapes).to.have.length(2);
      for (const shape of shapes) expect(shape).to.be.closeTo(1.6, 0.02);
    });
  });

  it('a project with one screenshot has no gallery, and its tall lead stays inside the window', () => {
    // The gallery is found on the other page, so finding none here is an answer.
    projectActions.visit('fixture-app');
    projectPage.galleries().should('have.length', 1);
    projectActions.visit('fixture-private');
    projectPage
      .screenshotAlts()
      .should('deep.equal', ['Fixture: a tall screenshot that is the only one']);
    projectPage.galleries().should('have.length', 0);
    sitePage.viewportSize().then((viewport) => {
      projectPage.leadBox().should(({ height }) => {
        expect(height).to.be.at.most(viewport.height);
      });
    });
  });

  it("draws a tall lead in the picture's own shape, and no larger than its pixels", () => {
    // The fixture's only screenshot is 780 pixels wide and 1688 tall.
    const shape = 780 / 1688;
    projectActions.visit('fixture-private');
    projectPage.leadNaturalWidth().should('be.greaterThan', 0);
    projectPage.leadBox().should(({ width, height }) => {
      expect(width / height, "in the pass's own window").to.be.closeTo(shape, 0.02);
    });
    // A window tall enough to leave the picture uncapped: it must stop at its own width.
    siteActions.resizeTo(1280, 2400);
    projectActions.visit('fixture-private');
    projectPage.leadNaturalWidth().should('be.greaterThan', 0);
    projectPage.leadBox().should(({ width, height }) => {
      expect(width / height, 'in a tall window').to.be.closeTo(shape, 0.02);
      expect(width, 'in a tall window').to.be.at.most(780.5);
    });
  });

  // What holds the page still while the picture loads: the box's height comes from the picture's
  // `height` attribute and the window, never from the picture once it has arrived. A window too
  // narrow for the width that goes with that height shows it: the box keeps the height, and the
  // picture is fitted inside the box, not stretched to it.
  it("settles a tall lead's height without waiting for the picture", () => {
    siteActions.resizeTo(320, 900);
    projectActions.visit('fixture-private');
    projectPage.leadNaturalWidth().should('be.greaterThan', 0);
    projectPage.leadBox().should(({ width, height }) => {
      expect(height, '80% of a window 900 pixels tall').to.be.closeTo(720, 0.5);
      expect(width, 'held in by a window 320 pixels wide').to.be.below(300);
    });
    projectPage.leadFit().should((fit) => {
      expect(fit, "how the lead's picture is fitted into a box of another shape").to.equal(
        'contain',
      );
    });
  });

  it('More projects lists the other projects and not the page’s own', () => {
    projectActions.visit('fixture-app');
    projectPage.moreProjectNames().should('deep.equal', ['Fixture private project']);
    projectPage
      .moreProjectLink('Fixture private project')
      .should('have.attr', 'href', '/projects/fixture-private');
    projectActions.visit('fixture-private');
    projectPage.moreProjectNames().should('deep.equal', ['Fixture app']);
  });

  // The private project is first of the two in the list, so it has the first colour wherever it is.
  it('each other project is a cartridge in the colour of its place among the projects', () => {
    for (const [slug, other] of [
      [
        'fixture-app',
        {
          title: 'Fixture private project',
          kind: 'Fixture web app',
          badge: 'Private source',
          emblem: 'window',
          hue: '1',
        },
      ],
      [
        'fixture-private',
        {
          title: 'Fixture app',
          kind: 'Fixture desktop app',
          badge: 'Open source',
          emblem: 'window',
          hue: '2',
        },
      ],
    ] as const) {
      projectActions.visit(slug);
      projectPage.moreProjectCartridges().should((cartridges) => {
        // Which files it offers is the build's to name, so only that it offers some.
        expect(cartridges).to.deep.equal([
          { ...other, sizes: ['15rem'], picture: cartridges[0]?.picture },
        ]);
        expect(cartridges[0]?.picture, 'has a picture').not.to.equal('');
      });
    }
  });

  it('a click on another project’s cartridge, away from its title, opens its page', () => {
    projectActions.visit('fixture-app');
    projectActions.openMoreProjectByItsCartridge('Fixture private project');
    sitePage.address().should('eq', '/projects/fixture-private');
  });

  it('another project’s cartridge rises while its link has the focus', () => {
    projectActions.visit('fixture-app');
    projectPage.moreProjectLift('Fixture private project').should('eq', 'none');
    projectActions.focusMoreProject('Fixture private project');
    projectActions.finishMoreProjectRise('Fixture private project');
    projectPage.moreProjectLift('Fixture private project').should('eq', '0px -4px');
  });

  it('keeps inside the window on a phone, down to 320px', () => {
    for (const width of [390, 320]) {
      siteActions.resizeTo(width, 800);
      projectActions.visit('fixture-app');
      sitePage.layoutWidth().should('eq', width);
      sitePage.scrollWidth().should('be.at.most', width);
    }
  });

  it('Projects stays the current page in the header on a project page', () => {
    projectActions.visit('fixture-app');
    sitePage.navLink('Projects').should('have.attr', 'aria-current', 'page');
    sitePage.currentNavItems().should('have.length', 1);
  });

  it('is titled with the project name and the site name', () => {
    projectActions.visit('fixture-app');
    sitePage.title().should('eq', 'Fixture app · Thomas Southcott');
  });

  it('does not build a draft project', () => {
    // A published project is served, so the draft's 404 means it was left out, not that none was built.
    servedPage.status('/projects/fixture-app').should('eq', 200);
    servedPage.status('/projects/fixture-draft').should('eq', 404);
  });

  it('declares en-GB and ships its three scripts as files, with no inline script or style', () => {
    for (const path of ['/projects/fixture-app', '/projects/fixture-private']) {
      servedPage.lang(path).should('eq', 'en-GB');
      // The script of the cartridges at the foot of the page, the slot's and the picture viewer's.
      servedPage.moduleScripts(path).should('have.length', 3);
      servedPage.scripts(path).should('have.length', 3);
      // The pictures, the highlighted code sample and the badge all get by without inline styles.
      servedPage.styleAttributes(path).should('have.length', 0);
      servedPage.styleElements(path).should('have.length', 0);
    }
  });
});

// The fixture app's screenshots: two 1600 by 1000, the lead first, and one 780 by 1688 with no
// caption. What the viewer's script does on every page is held in lightbox.cy.ts.
describe("A project's picture viewer", () => {
  it('opens on a click on a screenshot, with that picture, its counter and caption', () => {
    projectActions.visit('fixture-app');
    projectActions.openScreenshot(2);
    lightboxPage.dialog().should('be.visible').and('have.attr', 'aria-label', 'Picture viewer');
    // Only a photo has a file to download.
    lightboxPage.links().should('have.length', 0);
    lightboxPage.image().should('have.attr', 'alt', 'Fixture: a second wide screenshot');
    lightboxPage.shownAddress().should('match', /\/_astro\/second\..+\.(avif|webp)$/);
    lightboxPage.counter().should('have.text', '2 / 3');
    lightboxPage.caption().should('have.text', 'A second screenshot, the same shape as the lead.');
    lightboxPage.exif().should('not.be.visible');
    sitePage.address().should('eq', '/projects/fixture-app#shot-2');
  });

  it('goes round with Previous and Next, and shows no line for a picture with no caption', () => {
    projectActions.visit('fixture-app');
    projectActions.openScreenshot(1);
    lightboxPage.counter().should('have.text', '1 / 3');
    lightboxActions.previous();
    lightboxPage.counter().should('have.text', '3 / 3');
    lightboxPage.image().should('have.attr', 'alt', 'Fixture: a tall phone screenshot');
    lightboxPage.caption().should('not.be.visible');
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '1 / 3');
    lightboxPage.caption().should('have.text', 'The lead screenshot, as wide as a desktop window.');
    lightboxActions.next();
    lightboxActions.next();
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '1 / 3');
  });

  it('goes back to the link that opened it on Close', () => {
    projectActions.visit('fixture-app');
    projectActions.openScreenshot(2);
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '3 / 3');
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    projectPage.screenshotLink(2).should('have.focus');
    sitePage.address().should('eq', '/projects/fixture-app');
  });

  // WebKit cannot be sent a real key.
  it('does the same on Esc', { browser: '!webkit' }, () => {
    projectActions.visit('fixture-app');
    projectActions.openScreenshot(3);
    lightboxPage.counter().should('have.text', '3 / 3');
    lightboxActions.closeWithEsc();
    lightboxPage.dialog().should('not.be.visible');
    projectPage.screenshotLink(3).should('have.focus');
    sitePage.address().should('eq', '/projects/fixture-app');
  });

  it('leaves a modified click to the browser', () => {
    projectActions.visit('fixture-app');
    projectActions.ctrlClickScreenshot(2);
    // A Ctrl+click belongs to the browser, which opens the file in a new tab.
    projectPage.lastClickWasLeftToTheBrowser().should('eq', true);
    lightboxPage.dialog().should('not.be.visible');
  });

  it('opens the picture whose address the page is visited at', () => {
    projectActions.visit('fixture-app', 'shot-3');
    lightboxPage.dialog().should('be.visible');
    lightboxPage.counter().should('have.text', '3 / 3');
    lightboxActions.close();
    projectPage.screenshotLink(3).should('have.focus');
  });

  it('has neither Previous nor Next for a single screenshot', () => {
    projectActions.visit('fixture-private');
    projectActions.openScreenshot(1);
    lightboxPage.counter().should('have.text', '1 / 1');
    lightboxPage.buttonNames().should('deep.equal', ['Close']);
  });

  it('draws no picture larger than its pixels, and a larger one as large as there is room', () => {
    siteActions.resizeTo(2560, 1440);
    projectActions.visit('fixture-app');
    projectActions.openScreenshot(1);
    lightboxPage.drawn().should(({ width, height, room }) => {
      expect(room.width, 'room to spare across').to.be.greaterThan(1600);
      expect(room.height, 'room to spare down').to.be.greaterThan(1000);
      expect(width, 'the wide one, its own width').to.be.closeTo(1600, 0.5);
      expect(height, 'and its own height').to.be.closeTo(1000, 0.5);
    });
    lightboxActions.previous();
    lightboxPage.drawn().should(({ width, height, room }) => {
      expect(height, 'the tall one, as tall as the room').to.be.closeTo(room.height, 0.5);
      expect(width).to.be.below(780);
    });

    siteActions.resizeTo(390, 663);
    lightboxPage.drawn().should(({ height, room }) => {
      expect(height, 'the tall one on a phone').to.be.closeTo(room.height, 0.5);
    });
    lightboxActions.next();
    lightboxPage.drawn().should(({ width, room }) => {
      expect(width, 'the wide one on a phone').to.be.closeTo(room.width, 0.5);
    });
  });

  // What the viewer asks for is its own doing: nothing else on the page knows these addresses.
  it('fetches each neighbour once, and as the file that it then shows', () => {
    siteActions.resizeTo(2560, 1440);
    projectActions.visit('fixture-app');
    projectPage.screenshotsLoaded().should('deep.equal', [true, true, true]);
    projectActions.readdressViewerFiles(3);
    // The two neighbours of the third screenshot: the files their links offer the viewer.
    projectPage.viewerFiles(1).then((lead) => {
      projectPage.viewerFiles(2).then((second) => {
        // Of what has been asked for since, only those: the page's own cartridges load late.
        const theirs = (files: string[]) =>
          files.filter((file) => lead.includes(file) || second.includes(file)).sort();
        lightboxActions.noteFetches();
        projectActions.openScreenshot(3);
        // Asked for before either is shown, and as wide as they will say they are.
        lightboxPage
          .preloadSizes()
          .should('deep.equal', ['min(100vw, 1600px)', 'min(100vw, 1600px)']);
        lightboxPage.fetched().should((files) => {
          expect(theirs(files)).to.have.length(2);
        });

        const shown: string[] = [];
        for (const counter of ['1 / 3', '2 / 3']) {
          lightboxActions.next();
          lightboxPage.counter().should('have.text', counter);
          lightboxPage.shownSizes().should('deep.equal', Array(2).fill('min(100vw, 1600px)'));
          lightboxPage.drawn().its('width').should('be.greaterThan', 0);
          lightboxPage.shownAddress().then((address) => {
            shown.push(address);
          });
        }
        lightboxPage.fetched().should((files) => {
          expect(theirs(files)).to.deep.equal(shown.toSorted());
        });
      });
    });
  });
});
