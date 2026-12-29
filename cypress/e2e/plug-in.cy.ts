// The cartridge of an entry's page on its way out of the slot, and what that page holds coming in
// once the cartridge is in.
import * as albumActions from '../actions/album';
import * as chromeActions from '../actions/chrome';
import * as clockActions from '../actions/clock';
import * as homeActions from '../actions/home';
import * as lightboxActions from '../actions/lightbox';
import * as plugInActions from '../actions/plug-in';
import * as productActions from '../actions/product';
import * as siteActions from '../actions/site';
import * as slotBarActions from '../actions/slot-bar';
import * as albumPage from '../pages/album';
import * as lightboxPage from '../pages/lightbox';
import * as plugInPage from '../pages/plug-in';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

const OFF = 'rgb(92, 92, 92)';
const ON = 'rgb(242, 194, 48)';

const PRODUCT = '/products/fixture-app';

// The way in, in milliseconds: the stylesheet's wait and the cartridge's way down (tokens.css), and
// how long what the page holds takes to come in after them (global.css).
const WAIT = 100;
const WAY_DOWN = 190;
const COMING_IN = 360;

const EJECT = {
  frames: 3,
  duration: 340,
  easing: 'cubic-bezier(0.3, 0, 0.6, 1)',
  fill: 'forwards',
};

/** A page with its cartridge in, ready to be left when the test says. */
function openAndSettle(path: string): void {
  clockActions.takeClock();
  siteActions.visit(path);
  slotBarActions.finishWayIn();
  plugInActions.watchForLeaving();
}

const cartridgeIsClearOfTheBar = (): void => {
  slotBarPage.wayIn().should(({ barTop, cartFoot }) => {
    expect(barTop - cartFoot, 'from the foot of the cartridge to the bar').to.be.closeTo(10, 0.5);
  });
};

describe("Leaving an entry's page", () => {
  for (const [path, label, to] of [
    [PRODUCT, 'Photos', '/photos'],
    ['/photos/album-newer', 'Side projects', '/side-projects'],
  ] as const) {
    it(`takes the cartridge out of the slot before it goes from ${path} to ${to}`, () => {
      openAndSettle(path);
      plugInActions.holdEjectAsItStarts();
      siteActions.followNavLink(label);
      slotBarPage.plugged().should('eq', false);
      plugInPage.ejects().should('deep.equal', [EJECT]);
      plugInActions.holdEjectAt(0.7);
      cartridgeIsClearOfTheBar();
      // The link is followed a moment after the cartridge is out, and not before.
      plugInActions.finishEject();
      clockActions.passTime(59);
      plugInPage.leavingBegan().should('eq', false);
      clockActions.passTime(1);
      plugInPage.leavingBegan().should('eq', true);
      sitePage.address().should('eq', to);
    });
  }

  it('goes when the give-up time is up, whatever became of the eject', () => {
    openAndSettle(PRODUCT);
    plugInActions.holdEjectAsItStarts();
    siteActions.followNavLink('Photos');
    clockActions.passTime(1199);
    plugInPage.leavingBegan().should('eq', false);
    clockActions.passTime(1);
    plugInPage.leavingBegan().should('eq', true);
    sitePage.address().should('eq', '/photos');
  });

  it('takes the cartridge all the way out for a click made while it is still going in', () => {
    openAndSettle(PRODUCT);
    slotBarActions.holdWayInAtItsStart();
    plugInActions.holdEjectAsItStarts();
    siteActions.followNavLink('Photos');
    plugInActions.holdEjectAt(0.7);
    cartridgeIsClearOfTheBar();
  });

  it('does nothing with another click while the page is on its way out', () => {
    openAndSettle(PRODUCT);
    siteActions.followNavLink('Photos');
    plugInActions.watchNextClick();
    siteActions.followNavLink('Side projects');
    plugInPage.lastClickWasLeftToTheBrowser().should('eq', false);
    plugInPage.ejects().should('have.length', 1);
    clockActions.passTime(1200);
    sitePage.address().should('eq', '/photos');
  });

  it('puts a page that is still here 5 seconds after asking for its address back as it was', () => {
    openAndSettle(PRODUCT);
    // Held, so that the give-up time decides when the address is asked for, however long that takes.
    plugInActions.holdEjectAsItStarts();
    plugInActions.followNavLinkThatGoesNowhere('Photos');
    clockActions.passTime(1200);
    sitePage.address().should('eq', '/photos#main');
    // The leave is over: the next click is the browser's, and the cartridge is not taken out twice.
    plugInActions.watchNextClick();
    siteActions.followNavLink('Side projects');
    plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
    clockActions.passTime(4999);
    slotBarPage.plugged().should('eq', false);
    clockActions.passTime(1);
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
    // Nothing is played again: the cartridge is in, the light on and the content there.
    // Read once: a light that came on only after its wait would pass a check that is retried.
    slotBarPage.wayIn().then(({ barTop, cartFoot, light }) => {
      expect(light, 'the light').to.eq(ON);
      expect(cartFoot, 'in the slot').to.be.greaterThan(barTop);
    });
    plugInPage.seen().its('content').should('eq', 1);
    plugInPage.wayInTimes().its('content').should('deep.equal', []);
    // And the page takes its cartridge out for the next click again.
    siteActions.followNavLink('Side projects');
    plugInPage.ejects().should('deep.equal', [EJECT]);
  });

  it('forgets that wait on a page shown again from the back-forward cache', () => {
    openAndSettle(PRODUCT);
    plugInActions.holdEjectAsItStarts();
    plugInActions.followNavLinkThatGoesNowhere('Photos');
    clockActions.passTime(1200);
    plugInActions.showAgain();
    clockActions.passTime(5000);
    // Nothing has put the page back: the way in is still at its start, and the light off.
    slotBarPage.wayIn().then(({ barTop, cartFoot, light }) => {
      expect(light, 'the light').to.eq(OFF);
      expect(cartFoot, 'clear of the bar').to.be.lessThan(barTop);
    });
    siteActions.followNavLink('Side projects');
    plugInPage.ejects().should('deep.equal', [EJECT]);
  });

  it('leaves a click that something else has taken alone', () => {
    siteActions.visit(PRODUCT);
    slotBarActions.finishWayIn();
    plugInActions.takeClicksOnNavLink('Photos');
    siteActions.followNavLink('Photos');
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
  });

  for (const [kind, follow] of [
    ['the skip link', () => plugInActions.followSkipLink()],
    ['a link to another site', () => plugInActions.followRepositoryLink()],
    ['a link to a file', () => plugInActions.followFileLink()],
    ['a link to an e-mail address', () => siteActions.followFooterLink('Email')],
    ['a link clicked with Control held', () => plugInActions.followNavLinkWithControl('Photos')],
  ] as const) {
    it(`leaves ${kind} to the browser`, () => {
      siteActions.visit(PRODUCT);
      slotBarActions.finishWayIn();
      plugInActions.watchNextClick();
      follow();
      plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
      slotBarPage.plugged().should('eq', true);
      plugInPage.ejects().should('deep.equal', []);
    });
  }

  it('leaves a photo that opens the viewer to the viewer', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.counter().should('have.text', '1 / 3');
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
  });

  it('keeps the cartridge in its slot, lit, while a screenshot is opened and closed', () => {
    siteActions.visit(PRODUCT);
    slotBarActions.finishWayIn();
    productActions.openScreenshot(1);
    lightboxPage.counter().should('have.text', '1 / 3');
    slotBarPage.lightColour().should('eq', ON);
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    slotBarPage.lightColour().should('eq', ON);
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
    sitePage.address().should('eq', PRODUCT);
  });

  it('lets the cartridge in again on a page shown again from the back-forward cache', () => {
    openAndSettle(PRODUCT);
    siteActions.followNavLink('Photos');
    plugInActions.showAgain();
    slotBarPage.plugged().should('eq', true);
    plugInPage.ejects().should('deep.equal', []);
    // The way in and what follows it have started again from the beginning.
    plugInPage.wayInTimes().should(({ cartridge, content }) => {
      expect([cartridge.length, content.length]).to.deep.equal([1, 1]);
      for (const { at } of [...cartridge, ...content]) expect(at).to.be.lessThan(WAIT);
    });
    slotBarPage.lightColour().should('eq', OFF);
    plugInPage.seen().its('content').should('eq', 0);
    slotBarActions.finishWayIn();
    slotBarPage.lightColour().should('eq', ON);
    plugInPage.seen().its('content').should('eq', 1);
    // The leave was called off with it: its timers do nothing, and the next click is a new one.
    clockActions.passTime(1200);
    plugInPage.leavingBegan().should('eq', false);
    siteActions.followNavLink('Photos');
    plugInPage.ejects().should('deep.equal', [EJECT]);
    clockActions.passTime(1200);
    sitePage.address().should('eq', '/photos');
  });

  it('leaves a page shown again as it is in a browser that cannot say which animations play', () => {
    openAndSettle(PRODUCT);
    plugInActions.forgetGetAnimations();
    plugInActions.tellShownAgain();
    slotBarPage.plugged().should('eq', true);
    plugInPage.seen().its('name').should('eq', 'main-comes-in');
  });

  // Only Chrome can be asked for reduced motion.
  describe('with reduced motion wanted', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('follows the link at once, as any link', () => {
      chromeActions.showIn('light');
      siteActions.visit(PRODUCT);
      plugInActions.watchNextClick();
      siteActions.followNavLink('Photos');
      plugInPage.lastClickWasLeftToTheBrowser().should('eq', true);
      slotBarPage.plugged().should('eq', true);
    });
  });
});

describe("What an entry's page holds", () => {
  for (const path of [
    PRODUCT,
    '/side-projects/fixture-script',
    '/side-projects/fixture-public',
    '/photos/album-newer',
  ]) {
    it(`comes in on ${path} once the cartridge is in the slot`, () => {
      plugInActions.visitHeldAtTheStart(path);
      plugInPage.seen().should('deep.equal', {
        content: 0,
        header: 1,
        name: 'main-comes-in',
        easing: 'ease-out',
      });
      // Its wait is the cartridge's wait and way down, whatever those are.
      plugInPage.wayInTimes().should(({ cartridge, content }) => {
        expect(cartridge.map(({ delay, duration }) => delay + duration)).to.deep.equal([
          WAIT + WAY_DOWN,
        ]);
        expect(content.map(({ delay }) => Math.round(delay))).to.deep.equal([WAIT + WAY_DOWN]);
        expect(content.map(({ duration, fill }) => [duration, fill])).to.deep.equal([
          [COMING_IN, 'backwards'],
        ]);
      });
      slotBarActions.moveWayInTo(WAIT + WAY_DOWN);
      slotBarPage.wayIn().should(({ barTop, cartFoot }) => {
        expect(cartFoot, 'in the slot').to.be.greaterThan(barTop);
      });
      plugInPage.seen().its('content').should('eq', 0);
      slotBarActions.moveWayInTo(WAIT + WAY_DOWN + COMING_IN / 2);
      plugInPage.seen().its('content').should('be.within', 0.1, 0.9);
      slotBarActions.finishWayIn();
      plugInPage.seen().its('content').should('eq', 1);
      // Nothing of it is left, so `main` is no stacking context of its own.
      plugInPage.wayInTimes().its('content').should('deep.equal', []);
    });
  }

  it('has the photo viewer over header and bar all the while, on a page opened at a photo', () => {
    albumActions.visit('album-newer');
    albumPage.photoId(2).then((id) => {
      // A visit that changes only the hash does not load the page again.
      homeActions.visit();
      plugInActions.visitHeldAtTheStart(`/photos/album-newer#${id}`);
    });
    lightboxPage.counter().should('have.text', '2 / 3');
    for (const time of [0, WAIT + WAY_DOWN + COMING_IN / 2, WAIT + WAY_DOWN + COMING_IN]) {
      slotBarActions.moveWayInTo(time);
      plugInPage.viewer().should('deep.equal', { modal: true, atTheTop: 'dialog' });
      slotBarPage.onTopOfTheBar().should('eq', 'dialog');
    }
  });

  // Only Chrome can be asked for reduced motion, or told that it is printing.
  describe('with reduced motion wanted, or on paper', { browser: { family: 'chromium' } }, () => {
    afterEach(() => chromeActions.showAsUsual());

    it('is there from the start', () => {
      for (const show of [() => chromeActions.showIn('light'), chromeActions.printWithMotion]) {
        show();
        siteActions.visit(PRODUCT);
        // By its name and not by the moment: the fade, being `backwards`, leaves nothing once over.
        plugInPage.seen().should(({ content, name }) => {
          expect([content, name]).to.deep.equal([1, 'none']);
        });
        plugInPage.wayInTimes().its('content').should('deep.equal', []);
      }
    });
  });
});
