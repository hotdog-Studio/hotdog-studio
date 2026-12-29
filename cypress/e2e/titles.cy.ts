// The titles of every page: one set of them for the whole site. Each role is set the same wherever
// it stands, has room under it and stays in the window (the README, under Titles).
import * as notFoundActions from '../actions/not-found';
import * as siteActions from '../actions/site';
import * as titleActions from '../actions/titles';
import * as sitePage from '../pages/site';
import * as titlesPage from '../pages/titles';

type Role = titlesPage.Role;

const MISSING = '/no-such-page';

// Every kind of page of the fixtures, with the roles that each has beside the site's name.
const PAGES: readonly [path: string, roles: Role[]][] = [
  ['/', ['page title', 'section title', 'cartridge title']],
  ['/about', ['page title', 'section title', 'smaller title', 'lead of a few lines']],
  ['/products', ['page title', 'section title', 'cartridge title']],
  ['/side-projects', ['page title', 'section title', 'cartridge title']],
  ['/photos', ['page title', 'section title', 'cartridge title']],
  [
    '/products/fixture-app',
    [
      'page title',
      'one-line lead',
      'section title in a long text',
      'smaller title',
      'section title',
      'cartridge title',
    ],
  ],
  [
    '/side-projects/fixture-tool',
    ['page title', 'one-line lead', 'section title in a long text', 'cartridge title'],
  ],
  [
    '/side-projects/fixture-public',
    [
      'page title',
      'lead of a few lines',
      'section title in a long text',
      'smaller title',
      'cartridge title',
    ],
  ],
  ['/photos/album-newer', ['page title', 'cartridge title']],
  ['/quality', ['page title', 'section title']],
  [MISSING, ['page title']],
];

// What each role is set in. The line height and the letter spacing are shares of the size.
const SET: Record<Role, Partial<titlesPage.Setting>> = {
  'page title': { weight: 800, lineHeight: 0.95, spacing: -0.04, wrap: 'balance' },
  'section title': { weight: 800, lineHeight: 1, spacing: -0.03, wrap: 'balance' },
  'section title in a long text': {
    weight: 800,
    lineHeight: 1.05,
    spacing: -0.03,
    wrap: 'balance',
  },
  'smaller title': { weight: 800, lineHeight: 1.1, spacing: -0.02, wrap: 'balance' },
  'cartridge title': { weight: 800, lineHeight: 1.1, spacing: -0.02, wrap: 'balance' },
  'one-line lead': { weight: 700, lineHeight: 1.2, spacing: -0.02 },
  'lead of a few lines': { weight: 700, lineHeight: 1.3, spacing: -0.015 },
  // Its line is the header's own.
  'site name': { weight: 800, spacing: -0.02 },
};

function visit(path: string): void {
  if (path === MISSING) notFoundActions.visitMissing(MISSING);
  else siteActions.visit(path);
}

// A browser rounds a length to a unit of its own, so a share worked out from it may be out by a
// thousandth or two, the more for a title drawn small, as the slot's cartridge is. No two roles are
// closer than five thousandths.
const NEAR = 0.0025;

// What of `one` is not as its role asks, a line for each.
function notAsSet(one: titlesPage.Setting): string[] {
  return Object.entries(SET[one.role]).flatMap(([what, asked]) => {
    const has = one[what as keyof titlesPage.Setting];
    const same =
      typeof has === 'number' && typeof asked === 'number'
        ? Math.abs(has - asked) < NEAR
        : has === asked;
    return same ? [] : [`${one.role} "${one.text}": ${what} ${has}, not ${asked}`];
  });
}

describe('Titles', () => {
  for (const [path, roles] of PAGES) {
    it(`sets every title of ${path} as its role is set`, () => {
      visit(path);
      titlesPage.settings().then((found) => {
        expect([...new Set(found.map(({ role }) => role))]).to.include.members([
          'site name',
          ...roles,
        ]);
        expect(found.flatMap(notAsSet).join('; ')).to.equal('');
      });
    });
  }

  // The sizes at 1280 wide, the widest a page title grows to 64px and a section title to 40px. The
  // home page's name is larger, and the gates of the Quality page keep a size of their own.
  it('sets each role at its size', () => {
    siteActions.resizeTo(1280, 800);
    for (const [path, role, size] of [
      ['/', 'page title', 76],
      ['/about', 'page title', 64],
      ['/about', 'lead of a few lines', 22.5],
      ['/products/fixture-app', 'page title', 64],
      ['/products/fixture-app', 'one-line lead', 28.1],
      ['/products/fixture-app', 'section title in a long text', 35.2],
      ['/products/fixture-app', 'section title', 40],
      ['/side-projects/fixture-public', 'lead of a few lines', 22.5],
      ['/products', 'section title', 40],
      ['/quality', 'section title', 22.5],
    ] as const) {
      visit(path);
      titlesPage.settings().then((found) => {
        const sizes = found.filter((one) => one.role === role).map((one) => one.size);
        expect([...new Set(sizes)], `${role} on ${path}`).to.deep.equal([size]);
      });
    }
  });

  it('writes a lead in the colour of the text', () => {
    for (const [path, role] of [
      ['/products/fixture-app', 'one-line lead'],
      ['/side-projects/fixture-tool', 'one-line lead'],
      ['/side-projects/fixture-public', 'lead of a few lines'],
      ['/about', 'lead of a few lines'],
    ] as const) {
      visit(path);
      titlesPage.textColour().then((colour) => {
        titlesPage.settings().then((found) => {
          const colours = found.filter((one) => one.role === role).map((one) => one.colour);
          expect(colours, `${role} on ${path}`).to.deep.equal([colour]);
        });
      });
    }
  });

  // Half a rem under every heading at the least, and the letters that hang below its line stay out of
  // what stands under it. The cards inside a deck's stage are left out: they are turned in space.
  for (const [width, height] of [
    [1280, 800],
    [320, 800],
  ] as const) {
    for (const [path] of PAGES) {
      it(`leaves room under every title of ${path} at ${width} wide`, () => {
        siteActions.resizeTo(width, height);
        visit(path);
        titlesPage.room().then((rooms) => {
          expect(rooms.length, 'headings with something under them').to.be.greaterThan(0);
          const short = rooms.filter(({ gap, tails }) => gap < 7.95 || tails < 0);
          expect(short.map((one) => JSON.stringify(one)).join('; ')).to.equal('');
        });
      });
    }
  }

  // No name of the fixtures or of the site's own content is as long as this, and it has no place to
  // break at. Twice over, because once is a pixel short of a lead's line at 320.
  const LONG = 'Supercalifragilisticexpialidocious'.repeat(2);

  for (const [path] of PAGES) {
    it(`keeps every title of ${path} in the window and in its box at 320`, () => {
      siteActions.resizeTo(320, 800);
      visit(path);
      const stays = (): void => {
        sitePage.layoutWidth().should('eq', 320);
        sitePage.scrollWidth().should('be.at.most', 320);
        titlesPage.fit().then(({ titles, leaving }) => {
          expect(titles).to.be.greaterThan(0);
          expect(leaving.join('; ')).to.equal('');
        });
      };
      stays();
      if (path === '/quality' || path === MISSING) return;
      titleActions.writeLongNames(LONG);
      stays();
    });
  }
});
