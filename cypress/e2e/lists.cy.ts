// The three lists as pages of shelves: Products, Side projects and Photos.
import * as homeActions from '../actions/home';
import * as listActions from '../actions/list-shelves';
import type { ListPath } from '../actions/list-shelves';
import * as siteActions from '../actions/site';
import * as listPage from '../pages/list-shelves';
import * as sitePage from '../pages/site';
import * as slotBarPage from '../pages/slot-bar';

const PRODUCTS = ['Fixture private product', 'Fixture app'];
const SIDE_PROJECTS = [
  'Fixture public study',
  'Fixture sanitized study',
  'Fixture private study',
  'Fixture tool',
  'Fixture live study',
  'Fixture gadget',
  'Fixture script',
];
const ALBUMS = ['Fixture newer album', 'Fixture older album'];
// Each list, its entries from the top down, and what the lights of its rail are called.
const LISTS: { path: ListPath; names: string[]; lights: string[] }[] = [
  { path: '/products', names: PRODUCTS, lights: PRODUCTS },
  { path: '/side-projects', names: SIDE_PROJECTS, lights: SIDE_PROJECTS },
  { path: '/photos', names: ALBUMS, lights: ['June 2025', 'September 2024'] },
];

describe('The lists', () => {
  it('gives a shelf to every product, numbered, with its cartridge and what it is', () => {
    listActions.visit('/products');
    listPage.contents().should('deep.equal', [
      {
        id: 'row-fixture-private',
        no: '01 / 02',
        name: 'Fixture private product',
        to: '/products/fixture-private',
        cartridge: {
          title: 'Fixture private product',
          kind: 'Fixture web app',
          badge: 'Private source',
          emblem: 'window',
          hue: '1',
        },
        lead: 'Fixture tagline for a product whose source is private.',
        summary:
          'A made-up product with no repository, only the required keys and one tall screenshot.',
        stack: ['PostgreSQL'],
      },
      {
        id: 'row-fixture-app',
        no: '02 / 02',
        name: 'Fixture app',
        to: '/products/fixture-app',
        cartridge: {
          title: 'Fixture app',
          kind: 'Fixture desktop app',
          badge: 'Open source',
          emblem: 'window',
          hue: '2',
        },
        lead: 'Fixture tagline for an open-source product.',
        summary:
          'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
        stack: ['TypeScript', 'Vitest'],
      },
    ]);
  });

  it('gives a shelf to every case study and side project, with a tagline where there is one', () => {
    listActions.visit('/side-projects');
    listPage.contents().should((shelves) => {
      expect(shelves.map(({ no, name }) => `${no} ${name}`)).to.deep.equal(
        SIDE_PROJECTS.map((name, index) => `0${index + 1} / 07 ${name}`),
      );
      expect(shelves.map(({ cartridge }) => cartridge.hue)).to.deep.equal([
        '1',
        '2',
        '3',
        '4',
        '5',
        '1',
        '2',
      ]);
      expect(shelves[0]).to.deep.include({
        id: 'row-fixture-public',
        to: '/side-projects/fixture-public',
        cartridge: {
          title: 'Fixture public study',
          kind: '',
          badge: 'Public',
          emblem: 'code',
          hue: '1',
        },
        lead: '',
        summary:
          'A public fixture study with a repository link, status badges and a highlighted code sample.',
        stack: ['Playwright', 'TypeScript'],
      });
      expect(shelves[3]).to.deep.include({
        id: 'row-fixture-tool',
        cartridge: {
          title: 'Fixture tool',
          kind: 'Fixture command-line tool',
          badge: 'Open source',
          emblem: 'code',
          hue: '4',
        },
        lead: 'Fixture tagline for a side project with a licence and a screenshot.',
        stack: ['Python', 'pytest'],
      });
    });
  });

  it('gives a shelf to every album, with its camera, its month and its count', () => {
    listActions.visit('/photos');
    listPage.line().should('eq', 'Hikes, trips and days out with a camera. One album for each.');
    listPage.contents().should('deep.equal', [
      {
        id: 'row-album-newer',
        no: '01 / 02',
        name: 'Fixture newer album',
        to: '/photos/album-newer',
        cartridge: {
          title: 'Fixture newer album',
          kind: 'June 2025',
          badge: '3 photos',
          emblem: 'camera',
          hue: '1',
        },
        lead: '',
        summary: 'Fixture album with three photos, one stored sideways and one without alt text.',
        stack: [],
      },
      {
        id: 'row-album-older',
        no: '02 / 02',
        name: 'Fixture older album',
        to: '/photos/album-older',
        cartridge: {
          title: 'Fixture older album',
          kind: 'September 2024',
          badge: '2 photos',
          emblem: 'camera',
          hue: '2',
        },
        lead: '',
        summary: '2 photos from September 2024.',
        stack: [],
      },
    ]);
  });

  it('tells a screen reader the name once, the facts, the lead, the summary and the stack', () => {
    listActions.visit('/products');
    listPage
      .announced('Fixture app')
      .should('deep.equal', [
        'Fixture app',
        'Fixture desktop app',
        'Open source',
        'Fixture tagline for an open-source product.',
        'A made-up open-source product with a repository, a licence, a badge, extra links and three screenshots.',
        'TypeScript',
        'Vitest',
      ]);
  });

  describe('an entry’s colour', () => {
    for (const { list, name, path, deck } of [
      {
        list: '/products',
        name: 'Fixture app',
        path: '/products/fixture-app',
        deck: 'Built and shipped',
      },
      {
        list: '/side-projects',
        name: 'Fixture tool',
        path: '/side-projects/fixture-tool',
        deck: 'Side projects',
      },
    ] as const) {
      it(`is one on the home page, on its list and in the slot of its page: ${name}`, () => {
        homeActions.visit();
        slotBarPage.onTheHomePage(deck, name).then(({ hue }) => {
          listActions.visit(list);
          listPage.cartridge(name).should('have.attr', 'data-hue', hue);
          siteActions.visit(path);
          slotBarPage.inTheSlot().its('hue').should('eq', hue);
        });
      });
    }

    it('is one on the Photos list and in the slot of its album’s page, with the same facts', () => {
      listActions.visit('/photos');
      listPage.contents().then(([, older]) => {
        siteActions.visit('/photos/album-older');
        slotBarPage.inTheSlot().should('deep.include', older?.cartridge);
      });
    });
  });

  // Chrome alone can be given a real turn of the wheel.
  describe('the wheel', { browser: { family: 'chromium' } }, () => {
    for (const { path, names, lights } of LISTS) {
      it(`moves ${path} a shelf at a time at 1280 by 800, the title and the first shelf first`, () => {
        siteActions.resizeTo(1280, 800);
        listActions.visit(path);
        listPage.rest().should((rest) => {
          expect(rest, 'paged').to.include({ paged: true, together: true, scrolled: 0 });
          expect(rest.firstFoot, 'the first shelf is in view').to.be.at.most(rest.barTop);
        });
        listPage.litNames().should('deep.equal', [lights[0]]);
        siteActions.wheelOneNotch();
        listPage.rest().should(({ tops, lead, atEnd }) => {
          const [, second = 0] = tops;
          // A short list ends before its second shelf can reach the lead.
          if (atEnd) expect(second, 'the second shelf').to.be.at.least(lead - 1);
          else expect(second, 'the second shelf').to.be.closeTo(lead, 1);
        });
        listPage.wholeShelf(names[1] ?? '').should('eq', true);
        listPage.litNames().should('deep.equal', [lights[1]]);
      });
    }
  });

  describe('the rail', () => {
    for (const { path, lights } of LISTS) {
      it(`has a light for each part of ${path}, the current one lit, and leads to it`, () => {
        siteActions.resizeTo(1280, 800);
        listActions.visit(path);
        listPage.lightNames().should('deep.equal', lights);
        listPage.litNames().should('deep.equal', [lights[0]]);
        listActions.followLight(lights[1] ?? '');
        listPage.litNames().should('deep.equal', [lights[1]]);
      });
    }

    it('shows only in a window at least 40rem tall', () => {
      siteActions.resizeTo(1280, 640);
      listActions.visit('/side-projects');
      listPage.rail().should('be.visible');
      siteActions.resizeTo(1280, 639);
      listPage.rail().should('not.be.visible');
    });
  });

  // Tab is sent through the browser, which WebKit is not given (cy.press).
  describe('the keyboard', { browser: '!webkit' }, () => {
    for (const { path, names, lights } of LISTS) {
      it(`goes from entry to entry of ${path}, one stop each, the page following`, () => {
        siteActions.resizeTo(1280, 800);
        listActions.visit(path);
        listPage.rest().should('include', { paged: true });
        listActions.focusEntry(names[0] ?? '');
        for (const [index, name] of names.entries()) {
          if (index > 0) siteActions.pressTab();
          listPage.focusedShelf().should('eq', name);
          listPage.wholeShelf(name).should('eq', true);
          listPage.outlines(name).should('deep.equal', { shelf: 'solid', link: 'none' });
        }
        // Past the last entry comes the rail, which is after the shelves.
        siteActions.pressTab();
        listPage.light(lights[0] ?? '').should('have.focus');
      });
    }
  });

  describe('a click on a shelf', () => {
    for (const part of ['title line', 'cartridge', 'text'] as const) {
      it(`opens the entry's page from its ${part}`, () => {
        siteActions.resizeTo(1280, 800);
        listActions.visit('/side-projects');
        listActions.clickShelf('Fixture public study', part);
        sitePage.address().should('eq', '/side-projects/fixture-public');
      });
    }

    // At the first stop the second shelf is still coming up from under the bar.
    for (const part of ['title line', 'text'] as const) {
      it(`opens it from the ${part} of a shelf that is only partly in view`, () => {
        siteActions.resizeTo(1280, 1000);
        listActions.visit('/side-projects');
        listPage.wholeShelf('Fixture sanitized study').should('eq', false);
        listActions.clickShelf('Fixture sanitized study', part);
        sitePage.address().should('eq', '/side-projects/fixture-sanitized');
      });
    }

    // Only Chrome draws a shelf smaller as it comes and goes.
    it(
      'is on a stage that is drawn smaller, while the shelf is partly in view',
      { browser: 'chrome' },
      () => {
        siteActions.resizeTo(1280, 1000);
        listActions.visit('/side-projects');
        listPage.rest().should('include', { paged: true });
        listPage.stageScale('Fixture sanitized study').should('be.lessThan', 1);
        listPage.stageScale('Fixture public study').should('eq', 1);
      },
    );
  });

  for (const width of [390, 320]) {
    for (const { path, names } of LISTS) {
      it(`stands ${path} in one column at ${width} wide, nothing out of the window`, () => {
        siteActions.resizeTo(width, 844);
        listActions.visit(path);
        for (const name of names) listPage.stacked(name).should('eq', true);
        sitePage.scrollWidth().should('be.at.most', width);
      });
    }
  }

  for (const { path } of LISTS) {
    it(`does not page ${path} where a shelf is taller than the room`, () => {
      siteActions.resizeTo(390, 560);
      listActions.visit(path);
      listPage.room().should((found) => {
        expect(found.tallest).to.be.greaterThan(found.room);
        expect(found.paged).to.equal(false);
      });
    });
  }
});
