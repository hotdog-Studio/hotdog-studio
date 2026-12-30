// A page of shelves on a phone: a finger moves it a shelf at a time, also where not all of it fits. The
// sizes are of browser windows, which are a good deal shorter than the screens they are on.
import * as chromeActions from '../actions/chrome';
import * as fingerActions from '../actions/finger';
import type { Made } from '../actions/finger';
import * as shelvesActions from '../actions/shelves';
import * as siteActions from '../actions/site';
import * as homePage from '../pages/home';
import * as listPage from '../pages/list-shelves';
import * as shelvesPage from '../pages/shelves';
import * as sitePage from '../pages/site';

const { SHELF_IDS } = shelvesPage;
const [BUILT, SIDE, PHOTOS] = Object.values(SHELF_IDS) as [string, string, string];
const [FIRST, SECOND] = ['row-fixture-private', 'row-fixture-app'];
const FIRST_NAME = 'Fixture private project';
const SECOND_NAME = 'Fixture app';

// As tall as the real pages' are at 390 by 663, which leaves a room of 555px: the introduction, and the
// tallest shelves of the projects.
const HOME: Made = { over: 642 };
const PROJECTS: Made = { shelves: [650, 600] };
// With the home page's decks as tall as this, the bar lies across the link in the title line of the
// next, where the snapping takes back a scroll by no more than the link needs.
const CUT: Made = { ...HOME, shelves: [480, 480] };

function open(path: string, width: number, height: number, made: Made): void {
  siteActions.resizeTo(width, height);
  fingerActions.visit(path, made);
  shelvesPage.currentShelves().should('have.length', 1);
}

// At rest on a shelf, its title the lead under the header, or a pixel more: the stop that no flick
// passes is a mark just above the shelf.
function isAtTheTitleOf(id: string): void {
  shelvesPage.underTheLead(id).should('be.closeTo', 0, 1.5);
  shelvesPage.currentShelves().should('deep.equal', [id]);
}

function isAtTheEnd(): void {
  shelvesPage.offEnd().should('be.closeTo', 0, 1);
}

describe('A page of shelves under a finger', () => {
  // Only Chrome can be given one.
  describe('a real one', { browser: { family: 'chromium' } }, () => {
    beforeEach(() => chromeActions.useAFinger());
    afterEach(() => chromeActions.useTheMouse());

    it('goes a row for each flick on the home page, to its end and back up, not all of it fitting', () => {
      open('/', 390, 663, HOME);
      shelvesPage.root().should('not.have.attr', 'data-paged');
      shelvesPage.swiped().should('equal', true);
      // The introduction is taller than the window, and its buttons are at its foot, 147px down.
      fingerActions.drag(190);
      shelvesPage.showsInFull(homePage.heroLink('Email me')).should('equal', true);
      for (const id of [BUILT, SIDE, PHOTOS]) {
        fingerActions.flick(1);
        isAtTheTitleOf(id);
      }
      fingerActions.flick(1);
      isAtTheEnd();
      for (const id of [PHOTOS, SIDE, BUILT]) {
        fingerActions.flick(-1);
        isAtTheTitleOf(id);
      }
      fingerActions.flick(-1);
      shelvesPage.showsInFull(homePage.heroLink('Email me')).should('equal', true);
      // Further than the introduction is taller than the window.
      fingerActions.flick(-1, 170);
      sitePage.scrolled().should('equal', 0);
    });

    // At the top of the page the first title is in view here and its stage is not yet. What reads the
    // page without scrolling it, as Lighthouse does, judges the contrast of its words.
    it('has a stage on its way up small, and at its full strength', () => {
      open('/', 390, 844, {});
      shelvesPage.root().should('have.attr', 'data-paged');
      shelvesPage.swiped().should('equal', true);
      sitePage.scrolled().should('equal', 0);
      shelvesPage
        .looks()
        .its(1)
        .should('match', /^1 0\.9\d*$/);
    });

    it('goes a row for each flick on a list whose shelves are a little too tall', () => {
      open('/projects', 390, 663, PROJECTS);
      shelvesPage.root().should('not.have.attr', 'data-paged');
      // The end of the introduction and the two titles, not the foot of a shelf.
      shelvesPage.stopsNoFlickPasses().should('equal', 3);
      fingerActions.flick(1);
      isAtTheTitleOf(FIRST);
      // As far as a thumb goes, which is past what of a shelf is under the bar at its title.
      fingerActions.flick(1, 130);
      isAtTheTitleOf(SECOND);
      fingerActions.flick(1, 130);
      isAtTheEnd();
      // On the way up the foot of a shelf comes first, and that may be as far as the page goes.
      for (const [id, by, more] of [
        [SECOND, 40, 45],
        [FIRST, 130, 95],
      ] as const) {
        fingerActions.flick(-1, by);
        shelvesPage.offStop(id).should('be.within', -1.5, more + 1);
        shelvesPage.currentShelves().should('deep.equal', [id]);
      }
    });

    it('stays where a slow drag leaves it in a shelf a little too tall, down to the foot of that', () => {
      open('/projects', 390, 663, PROJECTS);
      fingerActions.flick(1);
      isAtTheTitleOf(FIRST);
      fingerActions.drag(60);
      shelvesPage.offStop(FIRST).should('be.within', 30, 60);
      // Further than the shelf goes.
      fingerActions.drag(100);
      shelvesPage.offStop(FIRST).should('be.closeTo', 95, 1);
      shelvesPage.underTheBar(listPage.shelf(FIRST_NAME)).should('be.at.most', 1);
    });

    it('goes from the title of a shelf far too tall to its end, and on to the next title', () => {
      open('/projects', 375, 553, PROJECTS);
      shelvesPage.stopsNoFlickPasses().should('equal', 5);
      fingerActions.flick(1);
      isAtTheTitleOf(FIRST);
      // A gentler one may leave the page anywhere in between.
      fingerActions.flick(1, 130);
      shelvesPage.underTheBar(listPage.shelf(FIRST_NAME)).should('be.closeTo', 0, 1.5);
      fingerActions.flick(1, 130);
      isAtTheTitleOf(SECOND);
    });

    it('goes a row for each flick where all of it fits and the script moves it for a wheel too', () => {
      open('/photos', 390, 663, { shelves: [500, 500], count: 5 });
      shelvesPage.root().should('have.attr', 'data-paged');
      shelvesPage.swiped().should('equal', true);
      for (const [way, row] of [
        [1, 0],
        [1, 1],
        [1, 2],
        [-1, 1],
        [-1, 0],
      ] as const) {
        fingerActions.flick(way);
        shelvesPage.shelvesAtTheLead().should('deep.equal', [row]);
      }
    });

    it('goes past rows of a long list for a fast flick, and a row again for an ordinary one', () => {
      open('/photos', 390, 663, { shelves: [500, 500], count: 29 });
      shelvesPage.stopsNoFlickPasses().should('equal', 30);
      fingerActions.flick(1);
      shelvesPage.shelvesAtTheLead().should('deep.equal', [0]);
      // How fast a finger is, a busy computer may be out by a good deal.
      const goes = (way: 1 | -1, least: number, most: number): void => {
        shelvesPage.shelvesAtTheLead().then(([from = 0]) => {
          if (most > 1) fingerActions.flickFast(way);
          else fingerActions.flick(way);
          shelvesPage.shelvesAtTheLead().should((at) => {
            expect(at).to.have.length(1);
            expect(way * ((at[0] ?? 0) - from), 'rows on').to.be.within(least, most);
          });
        });
      };
      for (let flick = 0; flick < 3; flick += 1) goes(1, 2, 6);
      goes(1, 1, 1);
      goes(-1, 2, 6);
    });

    it('moves as any page while a pinch has enlarged it, and by rows again at its own size', () => {
      open('/projects', 390, 663, PROJECTS);
      shelvesPage.swiped().should('equal', true);
      shelvesActions.enlargeWithAPinch();
      shelvesPage.swiped().should('equal', false);
      shelvesPage.snapping().should('equal', 'none');
      shelvesActions.pinchBackToItsOwnSize();
      shelvesPage.swiped().should('equal', true);
      shelvesPage.snapping().should('equal', 'y mandatory');
    });

    it('moves as any page once the main pointer is a mouse', () => {
      open('/projects', 390, 663, PROJECTS);
      shelvesPage.swiped().should('equal', true);
      chromeActions.useTheMouse();
      shelvesPage.swiped().should('equal', false);
      shelvesPage.snapping().should('equal', 'none');
    });
  });

  // A keyboard, or a switch, joined to a phone.
  describe('with a keyboard beside it', { browser: { family: 'chromium' } }, () => {
    beforeEach(() => chromeActions.useAFinger());
    afterEach(() => chromeActions.useTheMouse());

    for (const [path, width, height, made] of [
      ['/', 390, 663, CUT],
      ['/', 375, 553, HOME],
      ['/projects', 390, 663, PROJECTS],
      ['/projects', 375, 553, PROJECTS],
    ] as const) {
      it(`has all that Tab and Shift+Tab go to in sight on ${path} at ${width} by ${height}`, () => {
        open(path, width, height, made);
        shelvesPage.root().should('not.have.attr', 'data-paged');
        shelvesPage.swiped().should('equal', true);
        shelvesPage.tabStops().then(({ length: count }) => {
          for (let press = 1; press < count * 2; press += 1) {
            if (press <= count) siteActions.pressTab();
            else siteActions.pressTabBack();
            siteActions.letThePageComeToRest();
            shelvesPage.focusOutOfSight().should('equal', '');
          }
        });
      });
    }
  });

  // A browser with no finger to give is told that it has one. What it does with a scroll of a script's
  // is as near as this suite comes to what it does with a finger's.
  describe('in a browser that says it has one', () => {
    const told = (made: Made): Made => ({ ...made, sayFinger: true });

    // The page scrolled to `at`, and what the browser's snapping makes of that seen to its end.
    function scrollTo(at: number): void {
      siteActions.scrollDownTo(Math.round(at));
      siteActions.letThePageComeToRest();
    }

    // Without that the same flick goes one shelf in Chrome or four, by what of a frame it had left.
    it('has no place to rest where a fast finger is carrying it past, and the more the faster', () => {
      const made = told({ ...HOME, shelves: [500], count: 12 });
      for (const [speed, passed, feet] of [
        [0.8, [], 1],
        [3, [0], 0],
        [4.5, [0, 1], 0],
      ] as const) {
        open('/photos', 390, 663, made);
        shelvesPage.placesToRest().should('deep.equal', { passed: [], feet: 1 });
        fingerActions.pull(speed, 'lifted');
        shelvesPage.placesToRestUnderTheFinger().should('deep.equal', { passed, feet });
        // The page has begun to run on by then, or has come to rest.
        shelvesPage.placesToRest().should('deep.equal', { passed: [], feet: 1 });
      }
    });

    it('has them all again as soon as a fast finger is held still', () => {
      open('/photos', 390, 663, told({ ...HOME, shelves: [500], count: 12 }));
      fingerActions.pull(4.5, 'held');
      shelvesPage.placesToRestUnderTheFinger().should('deep.equal', { passed: [0, 1], feet: 0 });
      shelvesPage.placesToRest().should('deep.equal', { passed: [], feet: 1 });
    });

    // Nobody tells such a page that the finger which was on it has gone.
    it('has them all, however fast it goes, once it is back from the browser’s cache', () => {
      open('/photos', 390, 663, told({ ...HOME, shelves: [500], count: 12 }));
      fingerActions.pull(4.5, 'held');
      shelvesPage.placesToRest().should('deep.equal', { passed: [], feet: 1 });
      shelvesActions.leaveAndReturnFromTheCache();
      fingerActions.runOn(4.5);
      shelvesPage.placesToRestUnderTheFinger().should('deep.equal', { passed: [], feet: 1 });
    });

    // How far past the end of what is taller than the window a page may rest, browsers do not agree on:
    // Firefox was seen to leave the 60px of the lead out of account.
    it('comes to rest on the title of a shelf from near it', () => {
      open('/', 390, 663, told(HOME));
      shelvesPage.root().should('not.have.attr', 'data-paged');
      for (const id of [BUILT, SIDE, PHOTOS]) {
        shelvesPage.stop(id).then((stop) => scrollTo(stop - 30));
        isAtTheTitleOf(id);
      }
    });

    it('comes to rest at the end of the introduction, its buttons clear of the bar', () => {
      open('/', 390, 663, told(HOME));
      scrollTo(240);
      shelvesPage.showsInFull(homePage.heroLink('Email me')).should('equal', true);
      shelvesPage.introductionUnderTheBar().should('be.within', -61, 1.5);
    });

    // WebKit lets the page rest nowhere between the two, so without a stop there none of the last 95px
    // could be read at rest.
    it('comes to rest at the foot of a shelf a little too tall', () => {
      open('/projects', 390, 663, told(PROJECTS));
      shelvesPage.stop(FIRST).then((stop) => scrollTo(stop + 95));
      shelvesPage.offStop(FIRST).should('be.closeTo', 95, 1.5);
      shelvesPage.underTheBar(listPage.shelf(FIRST_NAME)).should('be.closeTo', 0, 1.5);
    });

    it('comes to rest at the title and at the end of a shelf far too tall', () => {
      open('/projects', 375, 553, told(PROJECTS));
      shelvesPage.stop(FIRST).then((stop) => scrollTo(stop - 30));
      isAtTheTitleOf(FIRST);
      shelvesPage.stop(FIRST).then((stop) => scrollTo(stop + 290));
      shelvesPage.underTheBar(listPage.shelf(FIRST_NAME)).should('be.within', -61, 1.5);
    });

    // 830px where the room is 445: about as tall as a shelf may be on a page that a finger moves so.
    it('shows all of the tallest shelf at its two ends, wherever in it a script leaves the page', () => {
      open('/projects', 375, 553, told({ shelves: [830, 600] }));
      shelvesPage.swiped().should('equal', true);
      shelvesPage.stop(FIRST).then(scrollTo);
      isAtTheTitleOf(FIRST);
      shelvesPage.underTheBar(listPage.shelf(FIRST_NAME)).then((toTheFoot) => {
        shelvesPage.partInView(FIRST).then((atTheTitle) => {
          expect(atTheTitle.from, 'first seen').to.be.lessThan(1.5);
          shelvesPage.stop(FIRST).then((stop) => scrollTo(stop + toTheFoot));
          shelvesPage.partInView(FIRST).should(({ from, to, height }) => {
            expect(to, 'last seen').to.be.closeTo(height, 1.5);
            expect(from, 'seen at both ends').to.be.lessThan(atTheTitle.to - 47);
          });
        });
        for (const share of [0.25, 0.5, 0.75]) {
          const into = toTheFoot * share;
          shelvesPage.stop(FIRST).then((stop) => scrollTo(stop + into));
          shelvesPage.offStop(FIRST).should((rests) => {
            const near = [0, into, toTheFoot].map((place) => Math.abs(rests - place));
            expect(Math.min(...near), `${rests} from an end or ${into}`).to.be.lessThan(2);
          });
        }
      });
    });

    // As tall as the real pages' introduction and first project are there.
    for (const [path, made] of [
      ['/', { over: 424 }],
      ['/projects', { shelves: [523] }],
    ] as const) {
      it(`moves ${path} as any page on a phone held sideways, two rooms being too short for it`, () => {
        open(path, 750, 342, told(made));
        shelvesPage.root().should('not.have.attr', 'data-paged');
        shelvesPage.swiped().should('equal', false);
        shelvesPage.snapping().should('equal', 'none');
        scrollTo(300);
        sitePage.scrolled().should('equal', 300);
      });
    }

    // The next title is cut by the bar there: a browser that scrolls by no more than the link needs is
    // taken back by its own snapping.
    it('goes on to a shelf whose link takes the focus with the bar across it', () => {
      const height = 798;
      open('/projects', 390, height, told({ shelves: [640, 860] }));
      shelvesPage.stop(FIRST).then(scrollTo);
      // How far down in its shelf the link is depends on the fonts, so the window is made to suit it.
      shelvesPage.underTheBar(listPage.entryLink(SECOND_NAME)).then((under) => {
        siteActions.resizeTo(390, Math.round(height + under - 12));
      });
      siteActions.letThePageComeToRest();
      shelvesPage.root().should('not.have.attr', 'data-paged');
      isAtTheTitleOf(FIRST);
      shelvesPage.underTheBar(listPage.entryLink(SECOND_NAME)).should('be.within', 4, 20);
      siteActions.focus(listPage.entryLink(SECOND_NAME));
      siteActions.letThePageComeToRest();
      shelvesPage.showsInFull(listPage.entryLink(SECOND_NAME)).should('equal', true);
    });

    // Not every browser can be sent a Tab: the focus is given by a script.
    for (const [path, width, height, made] of [
      ['/', 390, 663, CUT],
      ['/projects', 375, 553, PROJECTS],
    ] as const) {
      it(`has all that takes the focus in sight, down and back up ${path} at ${width} by ${height}`, () => {
        open(path, width, height, told(made));
        shelvesPage.root().should('not.have.attr', 'data-paged');
        shelvesPage.swiped().should('equal', true);
        shelvesPage.tabStops().then(({ length: count }) => {
          const down = Array.from({ length: count }, (_, stop) => stop);
          for (const stop of [...down, ...down.toReversed()]) {
            siteActions.focus(shelvesPage.tabStop(stop));
            siteActions.letThePageComeToRest();
            shelvesPage.focusOutOfSight().should('equal', '');
          }
        });
      });
    }
  });

  // It moves the page by stops only where everything fits, and here the browser scrolls it.
  it('is one that a mouse moves as before, with no snapping, where not all of it fits', () => {
    open('/', 390, 663, HOME);
    shelvesPage.root().should('not.have.attr', 'data-paged');
    shelvesPage.swiped().should('equal', false);
    shelvesPage.snapping().should('equal', 'none');
    siteActions.scrollDownTo(300);
    siteActions.letThePageComeToRest();
    sitePage.scrolled().should('equal', 300);
    shelvesActions.notch(1, 1000);
    shelvesPage.wheelsTaken().should('equal', 0);
  });
});
